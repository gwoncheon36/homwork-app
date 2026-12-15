import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createStore } from './store.js';

function signAuthToken(user, secret) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, role: user.role, iat: Date.now() }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!decoded?.id || !decoded?.role) return null;
    return decoded;
  } catch {
    return null;
  }
}

function decodeFilename(originalName) {
  try {
    const decoded = Buffer.from(originalName, 'latin1').toString('utf8');
    // Use decoded UTF-8 if original looks mojibake or contains replacement characters only after decode check
    if (decoded && !decoded.includes('\ufffd')) {
      return decoded;
    }
  } catch {
    // Fallback to raw original name
  }
  return originalName;
}

export function resolveStoragePaths({ dataFilePath, uploadDir, distDir } = {}) {
  const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : null;

  const resolvedDataFilePath = dataFilePath
    ? path.resolve(dataFilePath)
    : process.env.DATA_FILE_PATH
      ? path.resolve(process.env.DATA_FILE_PATH)
      : dataDir
        ? path.join(dataDir, 'db.json')
        : path.resolve(process.cwd(), 'data', 'db.json');

  const resolvedUploadDir = uploadDir
    ? path.resolve(uploadDir)
    : process.env.UPLOAD_DIR
      ? path.resolve(process.env.UPLOAD_DIR)
      : dataDir
        ? path.join(dataDir, 'uploads')
        : path.resolve(process.cwd(), 'uploads');

  const resolvedDistDir = distDir
    ? path.resolve(distDir)
    : process.env.DIST_DIR
      ? path.resolve(process.env.DIST_DIR)
      : path.resolve(process.cwd(), 'dist');

  return {
    dataFilePath: resolvedDataFilePath,
    uploadDir: resolvedUploadDir,
    distDir: resolvedDistDir,
  };
}

function removeUploadedFilenames(filenames, uploadDir) {
  for (const name of filenames) {
    if (!name) continue;
    const filePath = path.join(uploadDir, path.basename(name));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

export function createApp({
  dataFilePath,
  uploadDir,
  distDir,
  teacherPassword,
} = {}) {
  const paths = resolveStoragePaths({ dataFilePath, uploadDir, distDir });

  if (!fs.existsSync(paths.uploadDir)) {
    fs.mkdirSync(paths.uploadDir, { recursive: true });
  }

  const store = createStore(paths.dataFilePath, { teacherPassword });
  const app = express();

  app.set('trust proxy', 1);

  const corsOrigin = (process.env.CORS_ORIGIN || '').trim();
  app.use(
    cors(
      corsOrigin && corsOrigin !== '*'
        ? {
            origin: corsOrigin
              .split(',')
              .map((item) => item.trim())
              .filter(Boolean),
          }
        : undefined,
    ),
  );
  app.use(express.json({ limit: '2mb' }));

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, paths.uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').slice(0, 16);
      cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: {
      files: 5,
      fileSize: 10 * 1024 * 1024, // 10MB per file
    },
  });

  app.use('/uploads', express.static(paths.uploadDir));
  app.use('/uploads', (_req, res) => {
    res.status(404).json({ error: '첨부 파일을 찾을 수 없습니다.' });
  });

  function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const decoded = verifyAuthToken(token, store.getAuthSecret());
    if (!decoded) {
      return res.status(401).json({ error: '계정 인증이 필요합니다. 4자리 비밀번호로 로그인해 주세요.' });
    }
    const user = store.getUserByIdAndRole(decoded.id, decoded.role);
    if (!user) {
      return res.status(401).json({ error: '유효하지 않은 계정 세션입니다. 다시 로그인해 주세요.' });
    }
    req.user = user;
    return next();
  }

  function requireTeacher(req, res, next) {
    if (req.user?.role !== 'teacher') {
      return res.status(403).json({ error: '선생님 계정만 사용할 수 있는 기능입니다.' });
    }
    return next();
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Auth
  app.get('/api/auth/status', (_req, res) => {
    res.json(store.getAuthStatus());
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, password } = req.body || {};
    const result = store.registerStudent({
      name: name ? String(name) : '',
      password: password !== undefined && password !== null ? String(password) : '',
    });

    if (result.error === 'INVALID_NAME') {
      return res.status(400).json({ error: '사용할 이름을 1~30자로 입력해 주세요.' });
    }
    if (result.error === 'INVALID_PASSWORD_FORMAT') {
      return res.status(400).json({ error: '비밀번호는 공백 없이 정확히 4자리로 입력해 주세요.' });
    }
    if (result.error === 'NAME_CONFLICT') {
      return res.status(409).json({ error: '이미 등록된 이름입니다. 기존 계정으로 로그인해 주세요.' });
    }

    const token = signAuthToken(result.user, store.getAuthSecret());
    return res.status(201).json({ token, user: result.user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { name, password } = req.body || {};
    const result = store.authenticateStudent({
      name: name ? String(name) : '',
      password: password !== undefined && password !== null ? String(password) : '',
    });

    if (result.error === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ error: '이름 또는 4자리 비밀번호가 올바르지 않습니다.' });
    }

    const token = signAuthToken(result.user, store.getAuthSecret());
    return res.json({ token, user: result.user });
  });

  app.post('/api/auth/teacher/login', (req, res) => {
    const { name, password } = req.body || {};
    const result = store.authenticateTeacher({
      name: name ? String(name) : '',
      password: password !== undefined && password !== null ? String(password) : '',
    });

    if (result.error === 'INVALID_TEACHER_PASSWORD') {
      return res.status(401).json({ error: '선생님 비밀번호 4자리가 올바르지 않습니다.' });
    }
    if (result.error === 'TEACHER_NAME_REQUIRED') {
      return res.status(400).json({ error: '처음 로그인 시 선생님 이름을 입력해 주세요.' });
    }
    if (result.error === 'INVALID_NAME') {
      return res.status(400).json({ error: '선생님 이름은 1~30자로 입력해 주세요.' });
    }
    if (result.error === 'NAME_CONFLICT') {
      return res.status(409).json({ error: '학생 계정과 중복되는 이름은 사용할 수 없습니다.' });
    }

    const token = signAuthToken(result.user, store.getAuthSecret());
    return res.json({ token, user: result.user });
  });

  app.patch('/api/auth/profile', requireAuth, (req, res) => {
    const { name } = req.body || {};
    const result = store.renameUser({
      id: req.user.id,
      role: req.user.role,
      name: name ? String(name) : '',
    });

    if (result.error === 'INVALID_NAME') {
      return res.status(400).json({ error: '이름은 1~30자로 입력해 주세요.' });
    }
    if (result.error === 'NAME_CONFLICT') {
      return res.status(409).json({ error: '이미 사용 중인 이름입니다.' });
    }
    if (result.error === 'USER_NOT_FOUND') {
      return res.status(404).json({ error: '계정을 찾을 수 없습니다.' });
    }

    return res.json({ user: result.user });
  });

  // Assignments
  app.get('/api/assignments', requireAuth, (_req, res) => {
    const assignments = store.listAssignments();
    const allSubmissions = store.listSubmissions({ role: 'teacher' });
    const countByAssignment = new Map();
    const publicCountByAssignment = new Map();

    for (const sub of allSubmissions) {
      countByAssignment.set(sub.assignmentId, (countByAssignment.get(sub.assignmentId) || 0) + 1);
      if (sub.visibility === 'public') {
        publicCountByAssignment.set(
          sub.assignmentId,
          (publicCountByAssignment.get(sub.assignmentId) || 0) + 1,
        );
      }
    }

    res.json({
      assignments: assignments.map((asg) => ({
        ...asg,
        submissionCount: countByAssignment.get(asg.id) || 0,
        sharedCount: publicCountByAssignment.get(asg.id) || 0,
      })),
    });
  });

  app.post('/api/assignments', requireAuth, requireTeacher, (req, res) => {
    const { title, subject, description, dueDate, allowSharing } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: '과제 제목을 입력해 주세요.' });
    }
    const assignment = store.createAssignment({
      title: String(title),
      subject,
      description,
      dueDate,
      allowSharing: allowSharing !== false,
      author: req.user.name,
    });
    return res.status(201).json({ assignment });
  });

  app.delete('/api/assignments/:id', requireAuth, requireTeacher, (req, res) => {
    const result = store.deleteAssignment(req.params.id);
    if (!result) {
      return res.status(404).json({ error: '과제를 찾을 수 없습니다.' });
    }
    const filenames = result.removedSubmissions.flatMap((sub) =>
      (sub.attachments || []).map((att) => att.filename),
    );
    removeUploadedFilenames(filenames, paths.uploadDir);
    return res.json({ ok: true });
  });

  // Submissions
  app.get('/api/submissions', requireAuth, (req, res) => {
    const { assignmentId, visibility, q, featuredOnly } = req.query;
    const submissions = store.listSubmissions({
      assignmentId: assignmentId ? String(assignmentId) : undefined,
      visibility: visibility ? String(visibility) : undefined,
      viewer: req.user.name,
      role: req.user.role,
      q: q ? String(q) : undefined,
      featuredOnly: featuredOnly === 'true',
    });
    res.json({ submissions });
  });

  app.post('/api/submissions', requireAuth, upload.array('files', 5), (req, res) => {
    const { assignmentId, title, summary, content, externalUrl, visibility } = req.body || {};
    const uploadedFilenames = (req.files || []).map((file) => file.filename);

    if (!assignmentId || !String(assignmentId).trim()) {
      removeUploadedFilenames(uploadedFilenames, paths.uploadDir);
      return res.status(400).json({ error: '과제를 선택해 주세요.' });
    }
    if (!title || !String(title).trim()) {
      removeUploadedFilenames(uploadedFilenames, paths.uploadDir);
      return res.status(400).json({ error: '제출 제목을 입력해 주세요.' });
    }

    const attachments = (req.files || []).map((file) => ({
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      name: decodeFilename(file.originalname),
      filename: file.filename,
      url: `/uploads/${file.filename}`,
      mimeType: file.mimetype,
      size: file.size,
    }));

    const result = store.createSubmission({
      assignmentId: String(assignmentId),
      author: req.user.name,
      title: String(title),
      summary: summary ? String(summary) : '',
      content: content ? String(content) : '',
      externalUrl: externalUrl ? String(externalUrl) : '',
      attachments,
      visibility: visibility === 'private' ? 'private' : 'public',
    });

    if (result.error === 'ASSIGNMENT_NOT_FOUND') {
      removeUploadedFilenames(uploadedFilenames, paths.uploadDir);
      return res.status(404).json({ error: '선택한 과제를 찾을 수 없습니다.' });
    }

    return res.status(201).json({ submission: result.submission });
  });

  app.patch('/api/submissions/:id', requireAuth, (req, res) => {
    const { title, summary, content, externalUrl, visibility, status, featured } = req.body || {};
    const existing = store.getSubmission(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }

    if (!store.canViewSubmission(existing, { viewer: req.user.name, role: req.user.role })) {
      return res.status(403).json({ error: '접근 권한이 없습니다.' });
    }

    const isTeacherAction = status !== undefined || featured !== undefined;
    if (isTeacherAction && req.user.role !== 'teacher') {
      return res.status(403).json({ error: '선생님 계정만 검토 상태를 변경할 수 있습니다.' });
    }

    const isContentEdit =
      title !== undefined ||
      summary !== undefined ||
      content !== undefined ||
      externalUrl !== undefined ||
      visibility !== undefined;
    if (isContentEdit && existing.author !== req.user.name && req.user.role !== 'teacher') {
      return res.status(403).json({ error: '본인의 제출물만 수정할 수 있습니다.' });
    }

    const updated = store.updateSubmission(req.params.id, {
      title,
      summary,
      content,
      externalUrl,
      visibility,
      status,
      featured,
    });
    return res.json({ submission: updated });
  });

  app.delete('/api/submissions/:id', requireAuth, (req, res) => {
    const existing = store.getSubmission(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }
    if (existing.author !== req.user.name && req.user.role !== 'teacher') {
      return res.status(403).json({ error: '본인의 제출물만 삭제할 수 있습니다.' });
    }

    const removed = store.deleteSubmission(req.params.id);
    removeUploadedFilenames(
      (removed.attachments || []).map((att) => att.filename),
      paths.uploadDir,
    );
    return res.json({ ok: true });
  });

  app.post('/api/submissions/:id/reactions', requireAuth, (req, res) => {
    const { type } = req.body || {};
    const existing = store.getSubmission(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }
    if (!store.canViewSubmission(existing, { viewer: req.user.name, role: req.user.role })) {
      return res.status(403).json({ error: '접근 권한이 없습니다.' });
    }

    const result = store.toggleReaction(req.params.id, type, req.user.name);
    if (result.error === 'INVALID_REACTION') {
      return res.status(400).json({ error: '지원하지 않는 반응 유형입니다.' });
    }
    if (result.error === 'USER_REQUIRED') {
      return res.status(400).json({ error: '사용자 이름이 필요합니다.' });
    }
    if (result.error === 'SUBMISSION_NOT_FOUND') {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }
    return res.json({ submission: result.submission });
  });

  app.post('/api/submissions/:id/comments', requireAuth, (req, res) => {
    const { text } = req.body || {};
    const existing = store.getSubmission(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }
    if (!store.canViewSubmission(existing, { viewer: req.user.name, role: req.user.role })) {
      return res.status(403).json({ error: '접근 권한이 없습니다.' });
    }

    const result = store.addComment(req.params.id, {
      author: req.user.name,
      role: req.user.role,
      text,
    });
    if (result.error === 'INVALID_COMMENT') {
      return res.status(400).json({ error: '작성자와 댓글 내용을 모두 입력해 주세요.' });
    }
    if (result.error === 'SUBMISSION_NOT_FOUND') {
      return res.status(404).json({ error: '제출물을 찾을 수 없습니다.' });
    }
    return res.status(201).json({ comment: result.comment, submission: result.submission });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: '요청한 API 경로를 찾을 수 없습니다.' });
  });

  // Error handler for Multer & JSON errors
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: '첨부 파일은 파일당 최대 10MB까지 업로드할 수 있습니다.' });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ error: '첨부 파일은 최대 5개까지 업로드할 수 있습니다.' });
      }
      return res.status(400).json({ error: `파일 업로드 오류: ${err.message}` });
    }
    return res.status(500).json({ error: '서버 내부 오류가 발생했습니다.' });
  });

  // Serve built frontend if available (production mode)
  const indexHtml = path.join(paths.distDir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(paths.distDir));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  return { app, store, paths };
}
