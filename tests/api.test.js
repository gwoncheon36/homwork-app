import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp, resolveStoragePaths } from '../server/app.js';

describe('Homework App API', () => {
  let tempDir;
  let server;
  let baseUrl;

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homework-app-test-'));
    const { app } = createApp({
      dataFilePath: path.join(tempDir, 'db.json'),
      uploadDir: path.join(tempDir, 'uploads'),
      distDir: path.join(tempDir, 'dist-missing'),
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('requires 4-digit password authentication for student registration, login, and single teacher account', async () => {
    // Unauthenticated access should be blocked
    const unauthAsg = await fetch(`${baseUrl}/api/assignments`);
    assert.equal(unauthAsg.status, 401);
    const unauthSub = await fetch(`${baseUrl}/api/submissions`);
    assert.equal(unauthSub.status, 401);

    // Teacher cannot login without name on first setup, nor with wrong password
    const badTeacherPw = await fetch(`${baseUrl}/api/auth/teacher/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '홍선생', password: '1234' }),
    });
    assert.equal(badTeacherPw.status, 401);

    const missingTeacherName = await fetch(`${baseUrl}/api/auth/teacher/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', password: '3447' }),
    });
    assert.equal(missingTeacherName.status, 400);

    // Teacher logs in with custom name and password 3447
    const teacherLogin = await fetch(`${baseUrl}/api/auth/teacher/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '홍선생', password: '3447' }),
    });
    assert.equal(teacherLogin.status, 200);
    const teacherAuth = await teacherLogin.json();
    assert.equal(teacherAuth.user.name, '홍선생');
    assert.equal(teacherAuth.user.role, 'teacher');
    assert.ok(teacherAuth.token);

    // Student password must be 4 chars
    const badStudentPw = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '박서연', password: '123' }),
    });
    assert.equal(badStudentPw.status, 400);

    // Register student 1 ('박서연') & student 2 ('이수민')
    const reg1 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '박서연', password: '1111' }),
    });
    assert.equal(reg1.status, 201);
    const student1 = await reg1.json();

    // Duplicate name rejected
    const dupReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '박서연', password: '2222' }),
    });
    assert.equal(dupReg.status, 409);

    const reg2 = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '이수민', password: '5678' }),
    });
    assert.equal(reg2.status, 201);
    const student2 = await reg2.json();

    // Wrong password login rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '이수민', password: '9999' }),
    });
    assert.equal(badLogin.status, 401);

    // Valid student login succeeds
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '이수민', password: '5678' }),
    });
    assert.equal(goodLogin.status, 200);

    // Auth status reflects 1 teacher + 2 students
    const statusRes = await fetch(`${baseUrl}/api/auth/status`);
    assert.equal(statusRes.status, 200);
    const statusData = await statusRes.json();
    assert.equal(statusData.teacherConfigured, true);
    assert.equal(statusData.teacherName, '홍선생');
    assert.equal(statusData.students.length, 2);

    // Visibility checks using authenticated tokens
    const asgRes = await fetch(`${baseUrl}/api/assignments`, {
      headers: { Authorization: `Bearer ${student1.token}` },
    });
    assert.equal(asgRes.status, 200);
    const asgData = await asgRes.json();
    assert.ok(asgData.assignments.length >= 3);

    // Student 1 (박서연) should NOT see private submission sub-103 (authored by 이수민)
    const studentView = await fetch(`${baseUrl}/api/submissions`, {
      headers: { Authorization: `Bearer ${student1.token}` },
    });
    assert.equal(studentView.status, 200);
    const studentSubs = (await studentView.json()).submissions;
    assert.equal(studentSubs.some((s) => s.id === 'sub-103'), false);

    // Student 2 (이수민) SHOULD see sub-103
    const ownerView = await fetch(`${baseUrl}/api/submissions`, {
      headers: { Authorization: `Bearer ${student2.token}` },
    });
    const ownerSubs = (await ownerView.json()).submissions;
    assert.equal(ownerSubs.some((s) => s.id === 'sub-103'), true);

    // Teacher SHOULD see sub-103
    const teacherView = await fetch(`${baseUrl}/api/submissions`, {
      headers: { Authorization: `Bearer ${teacherAuth.token}` },
    });
    const teacherSubs = (await teacherView.json()).submissions;
    assert.equal(teacherSubs.some((s) => s.id === 'sub-103'), true);
  });

  it('creates an assignment and submits homework with file upload, reaction, and comment', async () => {
    const teacherRes = await fetch(`${baseUrl}/api/auth/teacher/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '김멘토 선생님', password: '3447' }),
    });
    assert.equal(teacherRes.status, 200);
    const { token: teacherToken } = await teacherRes.json();

    const studentRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '테스트학생', password: '2468' }),
    });
    assert.equal(studentRes.status, 201);
    const { token: studentToken } = await studentRes.json();

    // Student cannot create assignment
    const forbiddenAsg = await fetch(`${baseUrl}/api/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ title: '권한없는 과제' }),
    });
    assert.equal(forbiddenAsg.status, 403);

    // 1. Teacher creates assignment
    const createAsgRes = await fetch(`${baseUrl}/api/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({
        title: '테스트 과제',
        subject: '백엔드',
        description: '테스트용 과제입니다.',
        allowSharing: true,
      }),
    });
    assert.equal(createAsgRes.status, 201);
    const { assignment } = await createAsgRes.json();
    assert.equal(assignment.title, '테스트 과제');
    assert.equal(assignment.author, '김멘토 선생님');

    // 2. Student submits homework with multipart file
    const form = new FormData();
    form.append('assignmentId', assignment.id);
    form.append('title', 'API 테스트 제출물');
    form.append('summary', '파일 첨부 테스트');
    form.append('content', '본문 내용입니다.');
    form.append('visibility', 'public');
    form.append('files', new Blob(['console.log("hello");'], { type: 'text/plain' }), 'solution.js');

    const submitRes = await fetch(`${baseUrl}/api/submissions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: form,
    });
    assert.equal(submitRes.status, 201);
    const { submission } = await submitRes.json();
    assert.equal(submission.author, '테스트학생');
    assert.equal(submission.attachments.length, 1);
    assert.equal(submission.attachments[0].name, 'solution.js');

    // Verify uploaded file is served
    const fileRes = await fetch(`${baseUrl}${submission.attachments[0].url}`);
    assert.equal(fileRes.status, 200);
    assert.equal(await fileRes.text(), 'console.log("hello");');

    // 3. Toggle reaction on & off (as student)
    const reactOn = await fetch(`${baseUrl}/api/submissions/${submission.id}/reactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ type: 'like' }),
    });
    assert.equal(reactOn.status, 200);
    const afterOn = (await reactOn.json()).submission;
    assert.deepEqual(afterOn.reactions.like, ['테스트학생']);

    const reactOff = await fetch(`${baseUrl}/api/submissions/${submission.id}/reactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ type: 'like' }),
    });
    const afterOff = (await reactOff.json()).submission;
    assert.deepEqual(afterOff.reactions.like, []);

    // 4. Add comment as teacher
    const commentRes = await fetch(`${baseUrl}/api/submissions/${submission.id}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({
        text: '잘 작성하셨습니다!',
      }),
    });
    assert.equal(commentRes.status, 201);
    const afterComment = (await commentRes.json()).submission;
    assert.equal(afterComment.comments.length, 1);
    assert.equal(afterComment.comments[0].author, '김멘토 선생님');
    assert.equal(afterComment.comments[0].role, 'teacher');

    // 5. Student cannot mark reviewed; Teacher marks reviewed & featured
    const studentPatch = await fetch(`${baseUrl}/api/submissions/${submission.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ status: 'reviewed' }),
    });
    assert.equal(studentPatch.status, 403);

    const patchRes = await fetch(`${baseUrl}/api/submissions/${submission.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({ status: 'reviewed', featured: true }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()).submission;
    assert.equal(patched.status, 'reviewed');
    assert.equal(patched.featured, true);

    // 6. Delete submission and verify attachment file cleanup
    const delRes = await fetch(`${baseUrl}/api/submissions/${submission.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(delRes.status, 200);
    const fileAfterDelete = await fetch(`${baseUrl}${submission.attachments[0].url}`);
    assert.equal(fileAfterDelete.status, 404);
  });

  it('supports DATA_DIR storage paths, TEACHER_PASSWORD override, attachment cleanup, and production SPA/404 routing', async () => {
    const prodTempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homework-app-prod-'));
    const prevDataDir = process.env.DATA_DIR;
    const prevTeacherPw = process.env.TEACHER_PASSWORD;
    let prodServer;

    try {
      const customDataDir = path.join(prodTempDir, 'persistent-disk');
      const fakeDistDir = path.join(prodTempDir, 'dist');
      fs.mkdirSync(fakeDistDir, { recursive: true });
      fs.writeFileSync(path.join(fakeDistDir, 'index.html'), '<!doctype html><html><body>SPA</body></html>');

      process.env.DATA_DIR = customDataDir;
      process.env.TEACHER_PASSWORD = '9876';

      const resolved = resolveStoragePaths();
      assert.equal(resolved.dataFilePath, path.join(customDataDir, 'db.json'));
      assert.equal(resolved.uploadDir, path.join(customDataDir, 'uploads'));

      const { app, paths } = createApp({ distDir: fakeDistDir });
      assert.equal(paths.dataFilePath, path.join(customDataDir, 'db.json'));
      assert.equal(paths.uploadDir, path.join(customDataDir, 'uploads'));
      assert.equal(fs.existsSync(paths.dataFilePath), true);

      await new Promise((resolve) => {
        prodServer = app.listen(0, '127.0.0.1', () => resolve());
      });
      const prodUrl = `http://127.0.0.1:${prodServer.address().port}`;

      // Production SPA route serves index.html, while missing /api and /uploads return 404 JSON
      const spaRes = await fetch(`${prodUrl}/`);
      assert.equal(spaRes.status, 200);
      assert.match(await spaRes.text(), /SPA/);

      const missingApiRes = await fetch(`${prodUrl}/api/unknown-endpoint`);
      assert.equal(missingApiRes.status, 404);
      assert.match(missingApiRes.headers.get('content-type') || '', /application\/json/);

      const missingUploadRes = await fetch(`${prodUrl}/uploads/not-found.png`);
      assert.equal(missingUploadRes.status, 404);

      // Custom TEACHER_PASSWORD works and default '3447' is rejected
      const wrongPwRes = await fetch(`${prodUrl}/api/auth/teacher/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '박선생', password: '3447' }),
      });
      assert.equal(wrongPwRes.status, 401);

      const okPwRes = await fetch(`${prodUrl}/api/auth/teacher/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '박선생', password: '9876' }),
      });
      assert.equal(okPwRes.status, 200);
      const { token: teacherToken } = await okPwRes.json();

      // Failed submission cleans up uploaded temp files
      const badForm = new FormData();
      badForm.append('assignmentId', 'non-existent-assignment');
      badForm.append('title', '실패할 제출물');
      badForm.append('files', new Blob(['orphan-test'], { type: 'text/plain' }), 'orphan.txt');
      const badSubmitRes = await fetch(`${prodUrl}/api/submissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${teacherToken}` },
        body: badForm,
      });
      assert.equal(badSubmitRes.status, 404);
      assert.deepEqual(fs.readdirSync(paths.uploadDir), []);

      // Deleting assignment cleans up attachment files of its submissions
      const asgRes = await fetch(`${prodUrl}/api/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${teacherToken}`,
        },
        body: JSON.stringify({ title: '삭제 테스트 과제' }),
      });
      assert.equal(asgRes.status, 201);
      const { assignment } = await asgRes.json();

      const goodForm = new FormData();
      goodForm.append('assignmentId', assignment.id);
      goodForm.append('title', '과제 삭제시 함께 지워질 제출물');
      goodForm.append('files', new Blob(['keep-then-delete'], { type: 'text/plain' }), 'attach.txt');
      const subRes = await fetch(`${prodUrl}/api/submissions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${teacherToken}` },
        body: goodForm,
      });
      assert.equal(subRes.status, 201);
      assert.equal(fs.readdirSync(paths.uploadDir).length, 1);

      const delAsgRes = await fetch(`${prodUrl}/api/assignments/${assignment.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${teacherToken}` },
      });
      assert.equal(delAsgRes.status, 200);
      assert.deepEqual(fs.readdirSync(paths.uploadDir), []);
    } finally {
      if (prodServer) {
        await new Promise((resolve) => prodServer.close(resolve));
      }
      if (prevDataDir === undefined) {
        delete process.env.DATA_DIR;
      } else {
        process.env.DATA_DIR = prevDataDir;
      }
      if (prevTeacherPw === undefined) {
        delete process.env.TEACHER_PASSWORD;
      } else {
        process.env.TEACHER_PASSWORD = prevTeacherPw;
      }
      if (fs.existsSync(prodTempDir)) {
        fs.rmSync(prodTempDir, { recursive: true, force: true });
      }
    }
  });
});
