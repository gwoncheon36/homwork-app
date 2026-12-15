import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DEFAULT_TEACHER_PASSWORD = '3447';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(String(password), salt, 32);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function isValidFourCharPassword(password) {
  return typeof password === 'string' && password.length === 4 && !/\s/.test(password);
}

function daysFromNowIso(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 0, 0);
  return date.toISOString();
}

function hoursAgoIso(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createSeedData() {
  return {
    authSecret: crypto.randomBytes(32).toString('hex'),
    teacher: {
      id: 'teacher-1',
      name: '',
      role: 'teacher',
    },
    users: [],
    assignments: [
      {
        id: 'asg-react-card',
        title: '재사용 가능한 카드 컴포넌트 설계',
        subject: '프론트엔드',
        description:
          'Tailwind CSS와 React를 활용해 상태(진행 중/완료/마감)에 따라 스타일이 달라지는 카드 컴포넌트를 구현하고, 접근성(aria-label, 키보드 포커스)을 챙긴 포인트를 공유해 주세요.',
        dueDate: daysFromNowIso(4),
        allowSharing: true,
        author: '김멘토 선생님',
        createdAt: hoursAgoIso(72),
      },
      {
        id: 'asg-algo-bfs',
        title: '3주차 그래프 탐색(BFS/DFS) 풀이 공유',
        subject: '알고리즘',
        description:
          '최단 거리 문제를 BFS로 해결한 코드와 시간/공간 복잡도 분석을 정리해 제출하세요. 다른 친구들의 풀이와 비교할 수 있도록 핵심 아이디어를 3줄 이내로 요약해 주세요.',
        dueDate: daysFromNowIso(2),
        allowSharing: true,
        author: '이코치 선생님',
        createdAt: hoursAgoIso(48),
      },
      {
        id: 'asg-ux-interview',
        title: '사용자 인터뷰 요약 & 페인포인트 도출',
        subject: 'UX 리서치',
        description:
          '타깃 사용자 2명과의 짧은 인터뷰 내용을 바탕으로 핵심 문제 3가지를 정리해 주세요. 민감한 인터뷰 원문은 "선생님만 보기"로 제출해도 됩니다.',
        dueDate: daysFromNowIso(-1),
        allowSharing: true,
        author: '김멘토 선생님',
        createdAt: hoursAgoIso(120),
      },
    ],
    submissions: [
      {
        id: 'sub-101',
        assignmentId: 'asg-react-card',
        author: '박서연',
        title: 'StatusBadge 분리 + 키보드 포커스 링 적용기',
        summary: '배지 역할을 분리하고 focus-visible 스타일로 키보드 탐색성을 높였습니다.',
        content:
          '카드 내부의 상태 표시를 StatusBadge 컴포넌트로 분리해 재사용성을 높였습니다.\n\n특히 마우스 클릭 시에는 포커스 링이 과하게 보이지 않고, Tab 키로 이동할 때만 선명하게 보이도록 `focus-visible:ring-2`를 적용한 점이 핵심입니다.\n\n아쉬운 점은 다크 모드 대비 테스트를 아직 못 해본 것인데, 피드백 주시면 반영하겠습니다!',
        externalUrl: 'https://github.com/example/react-card-homework',
        attachments: [],
        visibility: 'public',
        status: 'reviewed',
        featured: true,
        reactions: {
          like: ['김지훈', '이수민', '김멘토 선생님'],
          insight: ['김지훈', '최도윤'],
          fire: ['이수민'],
        },
        comments: [
          {
            id: 'cmt-1',
            author: '김멘토 선생님',
            role: 'teacher',
            text: 'focus-visible을 세심하게 챙긴 점이 아주 좋습니다. 우수 과제로 선정했어요!',
            createdAt: hoursAgoIso(6),
          },
          {
            id: 'cmt-2',
            author: '김지훈',
            role: 'student',
            text: '저도 focus-visible 적용 방식 참고해서 제 코드 리팩터링해봐야겠어요 👍',
            createdAt: hoursAgoIso(4),
          },
        ],
        createdAt: hoursAgoIso(14),
        updatedAt: hoursAgoIso(6),
      },
      {
        id: 'sub-102',
        assignmentId: 'asg-algo-bfs',
        author: '김지훈',
        title: '큐(Queue) 인덱스 포인터로 shift() O(N) 병목 줄이기',
        summary: 'Array.shift() 대신 head 포인터를 사용해 시간 초과를 해결했습니다.',
        content:
          '처음에는 `queue.shift()`로 구현했다가 N=100,000 케이스에서 시간 초과가 발생했습니다.\n\n`let head = 0; const cur = queue[head++];` 패턴으로 바꾸니 O(V+E)에 안정적으로 통과했습니다. 방문 배열을 큐에 넣는 시점에 마킹해 중복 삽입을 막은 것도 중요했습니다.',
        externalUrl: 'https://gist.github.com/example/bfs-queue-pointer',
        attachments: [],
        visibility: 'public',
        status: 'submitted',
        featured: false,
        reactions: {
          like: ['박서연', '최도윤'],
          insight: ['박서연', '이수민'],
          fire: [],
        },
        comments: [
          {
            id: 'cmt-3',
            author: '이수민',
            role: 'student',
            text: '방문 체크를 pop할 때가 아니라 push할 때 해야 중복이 안 생기는 부분 완전 공감합니다!',
            createdAt: hoursAgoIso(2),
          },
        ],
        createdAt: hoursAgoIso(9),
        updatedAt: hoursAgoIso(9),
      },
      {
        id: 'sub-103',
        assignmentId: 'asg-ux-interview',
        author: '이수민',
        title: '대학생 스터디원 2명 인터뷰 원본 및 정리',
        summary: '실제 인터뷰 녹취 요약이 포함되어 있어 선생님께만 비공개로 제출합니다.',
        content:
          '인터뷰이 A, B 모두 과제 마감 알림보다 "다른 사람이 어떤 방향으로 풀었는지" 궁금해하는 니즈가 가장 컸습니다.\n\n1. 제출 전 기준 예시를 보고 싶어함\n2. 제출 후 다른 팀원 피드백 알림이 한눈에 안 보임\n3. 모바일에서 첨부파일 미리보기가 불편함',
        externalUrl: '',
        attachments: [],
        visibility: 'private',
        status: 'reviewed',
        featured: false,
        reactions: {
          like: ['김멘토 선생님'],
          insight: [],
          fire: [],
        },
        comments: [
          {
            id: 'cmt-4',
            author: '김멘토 선생님',
            role: 'teacher',
            text: '핵심 페인포인트 3가지가 아주 명확합니다. 다음 스프린트 주제와 잘 연결되네요.',
            createdAt: hoursAgoIso(18),
          },
        ],
        createdAt: hoursAgoIso(26),
        updatedAt: hoursAgoIso(18),
      },
      {
        id: 'sub-104',
        assignmentId: 'asg-react-card',
        author: '최도윤',
        title: '모바일 그리드 반응형 레이아웃 테스트',
        summary: '1열 -> 2열 -> 3열 브레이크포인트 전환 시 카드 높이 정렬 해결',
        content:
          '카드 설명 길이가 다를 때 버튼 위치가 들쑥날쑥하던 문제를 `flex flex-col justify-between h-full`로 정리했습니다.',
        externalUrl: '',
        attachments: [],
        visibility: 'public',
        status: 'submitted',
        featured: false,
        reactions: {
          like: ['박서연'],
          insight: [],
          fire: ['김지훈'],
        },
        comments: [],
        createdAt: hoursAgoIso(5),
        updatedAt: hoursAgoIso(5),
      },
    ],
  };
}

export function createStore(dataFilePath, { teacherPassword } = {}) {
  const dir = path.dirname(dataFilePath);
  const rawTeacherPassword =
    teacherPassword !== undefined ? teacherPassword : process.env.TEACHER_PASSWORD;
  const effectiveTeacherPassword =
    rawTeacherPassword !== undefined && rawTeacherPassword !== ''
      ? String(rawTeacherPassword)
      : DEFAULT_TEACHER_PASSWORD;

  if (!isValidFourCharPassword(effectiveTeacherPassword)) {
    throw new Error('TEACHER_PASSWORD must be 4 characters without whitespace.');
  }

  function ensureInitialized() {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(dataFilePath)) {
      writeData(createSeedData());
    }
  }

  function normalizeData(raw) {
    const data = raw && typeof raw === 'object' ? raw : {};
    let changed = false;

    if (!data.authSecret || typeof data.authSecret !== 'string') {
      data.authSecret = crypto.randomBytes(32).toString('hex');
      changed = true;
    }
    if (!data.teacher || typeof data.teacher !== 'object') {
      data.teacher = { id: 'teacher-1', name: '', role: 'teacher' };
      changed = true;
    }
    if (!Array.isArray(data.users)) {
      data.users = [];
      changed = true;
    }
    if (!Array.isArray(data.assignments)) {
      data.assignments = [];
      changed = true;
    }
    if (!Array.isArray(data.submissions)) {
      data.submissions = [];
      changed = true;
    }

    return { data, changed };
  }

  function readData() {
    ensureInitialized();
    const raw = fs.readFileSync(dataFilePath, 'utf8');
    const { data, changed } = normalizeData(JSON.parse(raw));
    if (changed) {
      writeData(data);
    }
    return data;
  }

  function writeData(data) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${dataFilePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, dataFilePath);
  }

  function propagateRename(data, oldName, newName, role) {
    if (!oldName || oldName === newName) return;
    if (role === 'teacher') {
      for (const asg of data.assignments) {
        if (asg.author === oldName) asg.author = newName;
      }
    }
    for (const sub of data.submissions) {
      if (sub.author === oldName) sub.author = newName;
      for (const key of ['like', 'insight', 'fire']) {
        const list = sub.reactions?.[key];
        if (Array.isArray(list)) {
          sub.reactions[key] = list.map((u) => (u === oldName ? newName : u));
        }
      }
      for (const cmt of sub.comments || []) {
        if (cmt.author === oldName && cmt.role === role) {
          cmt.author = newName;
        }
      }
    }
  }

  function getAuthSecret() {
    const data = readData();
    return data.authSecret;
  }

  function getAuthStatus() {
    const data = readData();
    return {
      teacherConfigured: Boolean(data.teacher?.name),
      teacherName: data.teacher?.name || '',
      students: data.users.map((u) => ({ id: u.id, name: u.name })),
    };
  }

  function getUserByIdAndRole(id, role) {
    const data = readData();
    if (role === 'teacher' && id === 'teacher-1' && data.teacher?.name) {
      return { id: 'teacher-1', name: data.teacher.name, role: 'teacher' };
    }
    if (role === 'student') {
      const user = data.users.find((u) => u.id === id);
      if (user) {
        return { id: user.id, name: user.name, role: 'student' };
      }
    }
    return null;
  }

  function registerStudent({ name, password }) {
    const cleanName = (name || '').trim();
    if (!cleanName || cleanName.length > 30) {
      return { error: 'INVALID_NAME' };
    }
    if (!isValidFourCharPassword(password)) {
      return { error: 'INVALID_PASSWORD_FORMAT' };
    }

    const data = readData();
    if (data.teacher?.name === cleanName || data.users.some((u) => u.name === cleanName)) {
      return { error: 'NAME_CONFLICT' };
    }

    const user = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      role: 'student',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    writeData(data);
    return { user: { id: user.id, name: user.name, role: 'student' } };
  }

  function authenticateStudent({ name, password }) {
    const cleanName = (name || '').trim();
    if (!cleanName || !isValidFourCharPassword(password)) {
      return { error: 'INVALID_CREDENTIALS' };
    }

    const data = readData();
    const user = data.users.find((u) => u.name === cleanName);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return { error: 'INVALID_CREDENTIALS' };
    }
    return { user: { id: user.id, name: user.name, role: 'student' } };
  }

  function authenticateTeacher({ name, password }) {
    if (password !== effectiveTeacherPassword) {
      return { error: 'INVALID_TEACHER_PASSWORD' };
    }

    const cleanName = (name || '').trim();
    const data = readData();

    if (!data.teacher?.name) {
      if (!cleanName || cleanName.length > 30) {
        return { error: 'TEACHER_NAME_REQUIRED' };
      }
      if (data.users.some((u) => u.name === cleanName)) {
        return { error: 'NAME_CONFLICT' };
      }
      data.teacher = { id: 'teacher-1', name: cleanName, role: 'teacher' };
      writeData(data);
    } else if (cleanName && cleanName !== data.teacher.name) {
      if (cleanName.length > 30) {
        return { error: 'INVALID_NAME' };
      }
      if (data.users.some((u) => u.name === cleanName)) {
        return { error: 'NAME_CONFLICT' };
      }
      const oldName = data.teacher.name;
      data.teacher.name = cleanName;
      propagateRename(data, oldName, cleanName, 'teacher');
      writeData(data);
    }

    return { user: { id: 'teacher-1', name: data.teacher.name, role: 'teacher' } };
  }

  function renameUser({ id, role, name }) {
    const cleanName = (name || '').trim();
    if (!cleanName || cleanName.length > 30) {
      return { error: 'INVALID_NAME' };
    }

    const data = readData();
    if (role === 'teacher' && id === 'teacher-1') {
      if (data.users.some((u) => u.name === cleanName)) {
        return { error: 'NAME_CONFLICT' };
      }
      const oldName = data.teacher.name;
      data.teacher.name = cleanName;
      propagateRename(data, oldName, cleanName, 'teacher');
      writeData(data);
      return { user: { id: 'teacher-1', name: cleanName, role: 'teacher' } };
    }

    const user = data.users.find((u) => u.id === id);
    if (!user) {
      return { error: 'USER_NOT_FOUND' };
    }
    if (data.teacher?.name === cleanName || data.users.some((u) => u.id !== id && u.name === cleanName)) {
      return { error: 'NAME_CONFLICT' };
    }
    const oldName = user.name;
    user.name = cleanName;
    propagateRename(data, oldName, cleanName, 'student');
    writeData(data);
    return { user: { id: user.id, name: user.name, role: 'student' } };
  }

  function listAssignments() {
    const data = readData();
    return [...data.assignments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  function getAssignment(id) {
    const data = readData();
    return data.assignments.find((item) => item.id === id) || null;
  }

  function createAssignment({ title, subject, description, dueDate, allowSharing = true, author }) {
    const data = readData();
    const assignment = {
      id: `asg-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim(),
      subject: (subject || '일반').trim(),
      description: (description || '').trim(),
      dueDate: dueDate || daysFromNowIso(7),
      allowSharing: Boolean(allowSharing),
      author: (author || '선생님').trim(),
      createdAt: new Date().toISOString(),
    };
    data.assignments.unshift(assignment);
    writeData(data);
    return assignment;
  }

  function deleteAssignment(id) {
    const data = readData();
    const before = data.assignments.length;
    data.assignments = data.assignments.filter((item) => item.id !== id);
    if (data.assignments.length === before) {
      return null;
    }
    const removedSubmissions = data.submissions.filter((sub) => sub.assignmentId === id);
    data.submissions = data.submissions.filter((sub) => sub.assignmentId !== id);
    writeData(data);
    return { removedSubmissions };
  }

  function canViewSubmission(submission, { viewer = '', role = 'student' } = {}) {
    if (submission.visibility === 'public') return true;
    if (role === 'teacher') return true;
    return Boolean(viewer && submission.author === viewer);
  }

  function listSubmissions({ assignmentId, visibility, viewer, role, q, featuredOnly } = {}) {
    const data = readData();
    const normalizedQ = (q || '').trim().toLowerCase();

    return data.submissions
      .filter((sub) => canViewSubmission(sub, { viewer, role }))
      .filter((sub) => (!assignmentId ? true : sub.assignmentId === assignmentId))
      .filter((sub) => (!visibility ? true : sub.visibility === visibility))
      .filter((sub) => (!featuredOnly ? true : Boolean(sub.featured)))
      .filter((sub) => {
        if (!normalizedQ) return true;
        return (
          sub.title.toLowerCase().includes(normalizedQ) ||
          sub.summary.toLowerCase().includes(normalizedQ) ||
          sub.content.toLowerCase().includes(normalizedQ) ||
          sub.author.toLowerCase().includes(normalizedQ)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  function getSubmission(id) {
    const data = readData();
    return data.submissions.find((sub) => sub.id === id) || null;
  }

  function createSubmission({
    assignmentId,
    author,
    title,
    summary,
    content,
    externalUrl,
    attachments = [],
    visibility = 'public',
  }) {
    const data = readData();
    const assignment = data.assignments.find((a) => a.id === assignmentId);
    if (!assignment) {
      return { error: 'ASSIGNMENT_NOT_FOUND' };
    }

    const effectiveVisibility =
      assignment.allowSharing === false ? 'private' : visibility === 'private' ? 'private' : 'public';

    const now = new Date().toISOString();
    const submission = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      assignmentId,
      author: author.trim(),
      title: title.trim(),
      summary: (summary || '').trim(),
      content: (content || '').trim(),
      externalUrl: (externalUrl || '').trim(),
      attachments,
      visibility: effectiveVisibility,
      status: 'submitted',
      featured: false,
      reactions: {
        like: [],
        insight: [],
        fire: [],
      },
      comments: [],
      createdAt: now,
      updatedAt: now,
    };

    data.submissions.unshift(submission);
    writeData(data);
    return { submission };
  }

  function updateSubmission(id, patch) {
    const data = readData();
    const index = data.submissions.findIndex((sub) => sub.id === id);
    if (index === -1) return null;

    const current = data.submissions[index];
    const next = {
      ...current,
      ...(patch.title !== undefined ? { title: String(patch.title).trim() } : {}),
      ...(patch.summary !== undefined ? { summary: String(patch.summary).trim() } : {}),
      ...(patch.content !== undefined ? { content: String(patch.content).trim() } : {}),
      ...(patch.externalUrl !== undefined ? { externalUrl: String(patch.externalUrl).trim() } : {}),
      ...(patch.visibility !== undefined
        ? { visibility: patch.visibility === 'private' ? 'private' : 'public' }
        : {}),
      ...(patch.status !== undefined
        ? { status: patch.status === 'reviewed' ? 'reviewed' : 'submitted' }
        : {}),
      ...(patch.featured !== undefined ? { featured: Boolean(patch.featured) } : {}),
      updatedAt: new Date().toISOString(),
    };

    data.submissions[index] = next;
    writeData(data);
    return next;
  }

  function deleteSubmission(id) {
    const data = readData();
    const target = data.submissions.find((sub) => sub.id === id);
    if (!target) return null;
    data.submissions = data.submissions.filter((sub) => sub.id !== id);
    writeData(data);
    return target;
  }

  function toggleReaction(submissionId, type, userName) {
    if (!['like', 'insight', 'fire'].includes(type)) {
      return { error: 'INVALID_REACTION' };
    }
    const cleanUser = (userName || '').trim();
    if (!cleanUser) {
      return { error: 'USER_REQUIRED' };
    }

    const data = readData();
    const submission = data.submissions.find((sub) => sub.id === submissionId);
    if (!submission) {
      return { error: 'SUBMISSION_NOT_FOUND' };
    }

    const list = submission.reactions[type] || [];
    if (list.includes(cleanUser)) {
      submission.reactions[type] = list.filter((u) => u !== cleanUser);
    } else {
      submission.reactions[type] = [...list, cleanUser];
    }

    writeData(data);
    return { submission };
  }

  function addComment(submissionId, { author, role = 'student', text }) {
    const cleanAuthor = (author || '').trim();
    const cleanText = (text || '').trim();
    if (!cleanAuthor || !cleanText) {
      return { error: 'INVALID_COMMENT' };
    }

    const data = readData();
    const submission = data.submissions.find((sub) => sub.id === submissionId);
    if (!submission) {
      return { error: 'SUBMISSION_NOT_FOUND' };
    }

    const comment = {
      id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
      author: cleanAuthor,
      role: role === 'teacher' ? 'teacher' : 'student',
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    submission.comments.push(comment);
    submission.updatedAt = new Date().toISOString();
    writeData(data);
    return { comment, submission };
  }

  ensureInitialized();

  return {
    getAuthSecret,
    getAuthStatus,
    getUserByIdAndRole,
    registerStudent,
    authenticateStudent,
    authenticateTeacher,
    renameUser,
    listAssignments,
    getAssignment,
    createAssignment,
    deleteAssignment,
    canViewSubmission,
    listSubmissions,
    getSubmission,
    createSubmission,
    updateSubmission,
    deleteSubmission,
    toggleReaction,
    addComment,
  };
}
