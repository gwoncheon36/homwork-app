import { useEffect, useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  User,
  UserPlus,
} from 'lucide-react';
import * as api from '../api';

export default function AuthGate({ authStatus, onAuthenticated, onRefreshStatus }) {
  const students = authStatus?.students || [];
  const teacherConfigured = Boolean(authStatus?.teacherConfigured);
  const teacherName = authStatus?.teacherName || '';

  const [roleTab, setRoleTab] = useState('student'); // 'student' | 'teacher'
  const [studentMode, setStudentMode] = useState(students.length === 0 ? 'register' : 'login');

  // Student fields
  const [studentName, setStudentName] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentPasswordConfirm, setStudentPasswordConfirm] = useState('');

  // Teacher fields
  const [teacherInputName, setTeacherInputName] = useState(teacherName);
  const [editingTeacherName, setEditingTeacherName] = useState(!teacherConfigured);
  const [teacherPassword, setTeacherPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (students.length === 0) {
      setStudentMode('register');
    }
  }, [students.length]);

  useEffect(() => {
    setTeacherInputName(teacherName);
    setEditingTeacherName(!teacherConfigured);
  }, [teacherName, teacherConfigured]);

  function resetFeedback() {
    setError('');
  }

  function handleSwitchRole(nextRole) {
    setRoleTab(nextRole);
    setError('');
    setStudentPassword('');
    setStudentPasswordConfirm('');
    setTeacherPassword('');
  }

  function handleSelectStudent(name) {
    setStudentName(name);
    setStudentMode('login');
    setError('');
  }

  async function handleStudentSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanName = studentName.trim();
    if (!cleanName) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (studentPassword.length !== 4 || /\s/.test(studentPassword)) {
      setError('비밀번호는 공백 없이 4자리로 입력해 주세요.');
      return;
    }

    if (studentMode === 'register' && studentPassword !== studentPasswordConfirm) {
      setError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      const res =
        studentMode === 'register'
          ? await api.registerStudent({ name: cleanName, password: studentPassword })
          : await api.loginStudent({ name: cleanName, password: studentPassword });

      api.setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || '인증에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTeacherSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanName = teacherInputName.trim();
    if (!teacherConfigured && !cleanName) {
      setError('처음 로그인 시 선생님 이름을 입력해 주세요.');
      return;
    }
    if (editingTeacherName && !cleanName) {
      setError('선생님 이름을 입력해 주세요.');
      return;
    }
    if (teacherPassword.length !== 4 || /\s/.test(teacherPassword)) {
      setError('선생님 비밀번호 4자리를 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        password: teacherPassword,
        ...(editingTeacherName || !teacherConfigured ? { name: cleanName } : {}),
      };
      const res = await api.loginTeacher(payload);
      api.setAuthToken(res.token);
      if (onRefreshStatus) {
        onRefreshStatus();
      }
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || '선생님 로그인에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">클래스노트</h1>
          <p className="mt-1 text-sm text-slate-500">
            계정 이름과 4자리 비밀번호로 로그인해야 숙제 확인 및 제출이 가능합니다.
          </p>
        </div>

        {/* Auth Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Role Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-100 bg-slate-50 p-1.5">
            <button
              type="button"
              onClick={() => handleSwitchRole('student')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition ${
                roleTab === 'student'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-4 w-4" />
              학생 계정
            </button>
            <button
              type="button"
              onClick={() => handleSwitchRole('teacher')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition ${
                roleTab === 'teacher'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              선생님 (1계정)
            </button>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            {roleTab === 'student' ? (
              <div className="space-y-5">
                {/* Student Login / Register Switcher */}
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('login');
                      resetFeedback();
                    }}
                    className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                      studentMode === 'login'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    기존 계정 로그인
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStudentMode('register');
                      resetFeedback();
                    }}
                    className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 transition ${
                      studentMode === 'register'
                        ? 'bg-white text-indigo-600 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    새 계정 만들기
                  </button>
                </div>

                {/* Quick pick existing students in login mode */}
                {studentMode === 'login' && students.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-600">등록된 학생 선택</p>
                    <div className="flex flex-wrap gap-1.5">
                      {students.map((s) => {
                        const selected = studentName.trim() === s.name;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSelectStudent(s.name)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {studentMode === 'login' && students.length === 0 && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-800">
                    아직 등록된 학생 계정이 없습니다. <strong>새 계정 만들기</strong>에서 이름과 4자리
                    비밀번호를 정해 시작해 보세요.
                  </div>
                )}

                <form onSubmit={handleStudentSubmit} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      이름 *
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      maxLength={30}
                      placeholder="본인 이름을 직접 입력하세요"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        {studentMode === 'register'
                          ? '사용할 4자리 비밀번호 설정 *'
                          : '4자리 비밀번호 *'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700"
                      >
                        {showPassword ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            숨기기
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            보기
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value.slice(0, 4))}
                      maxLength={4}
                      inputMode="numeric"
                      autoComplete={
                        studentMode === 'register' ? 'new-password' : 'current-password'
                      }
                      placeholder="4자리 비밀번호"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {studentMode === 'register' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        비밀번호 확인 (4자리) *
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={studentPasswordConfirm}
                        onChange={(e) => setStudentPasswordConfirm(e.target.value.slice(0, 4))}
                        maxLength={4}
                        inputMode="numeric"
                        autoComplete="new-password"
                        placeholder="비밀번호 4자리 재입력"
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <KeyRound className="h-4 w-4" />
                    {submitting
                      ? '처리 중...'
                      : studentMode === 'register'
                        ? '계정 만들고 시작하기'
                        : '로그인하여 숙제 확인하기'}
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={handleTeacherSubmit} className="space-y-4">
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
                  선생님 계정은 <strong>1개만</strong> 운영됩니다. 지정된 선생님 4자리 비밀번호를
                  입력해야 로그인할 수 있습니다.
                </div>

                {teacherConfigured && !editingTeacherName ? (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">선생님 계정 이름</p>
                      <p className="text-sm font-bold text-slate-900">{teacherName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingTeacherName(true)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      이름 변경
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        선생님 이름 *
                      </label>
                      {teacherConfigured && (
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherInputName(teacherName);
                            setEditingTeacherName(false);
                          }}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-700"
                        >
                          변경 취소
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={teacherInputName}
                      onChange={(e) => setTeacherInputName(e.target.value)}
                      maxLength={30}
                      placeholder="선생님 이름을 직접 입력하세요 (예: 김선생)"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      선생님 비밀번호 (4자리) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          숨기기
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          보기
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={teacherPassword}
                    onChange={(e) => setTeacherPassword(e.target.value.slice(0, 4))}
                    maxLength={4}
                    inputMode="numeric"
                    autoComplete="current-password"
                    placeholder="선생님 4자리 비밀번호 입력"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700 disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                  {submitting ? '확인 중...' : '선생님 계정으로 로그인'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
