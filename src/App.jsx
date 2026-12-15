import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Search, Send, Sparkles, Users } from 'lucide-react';
import * as api from './api';
import AssignmentPanel from './components/AssignmentPanel';
import AuthGate from './components/AuthGate';
import CreateAssignmentModal from './components/CreateAssignmentModal';
import Header from './components/Header';
import SubmissionCard from './components/SubmissionCard';
import SubmissionModal from './components/SubmissionModal';
import SubmitHomeworkModal from './components/SubmitHomeworkModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('feed');
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authStatus, setAuthStatus] = useState({
    teacherConfigured: false,
    teacherName: '',
    students: [],
  });

  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(false);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [activeSubmissionId, setActiveSubmissionId] = useState(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [submitDefaultAssignmentId, setSubmitDefaultAssignmentId] = useState('');
  const [createAssignmentOpen, setCreateAssignmentOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await api.fetchAuthStatus();
      setAuthStatus(status);
    } catch {
      // Ignore transient status fetch failure
    }
  }, []);

  const handleLogout = useCallback(() => {
    api.clearAuthToken();
    setCurrentUser(null);
    setAssignments([]);
    setSubmissions([]);
    setActiveSubmissionId(null);
    setSubmitModalOpen(false);
    setCreateAssignmentOpen(false);
    setSelectedAssignmentId('');
    setActiveTab('feed');
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      handleLogout();
      showToast('로그인이 만료되었습니다. 다시 로그인해 주세요.', 'error');
    });
    return () => api.setUnauthorizedHandler(null);
  }, [handleLogout, showToast]);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      const token = api.getAuthToken();
      if (token) {
        try {
          const res = await api.fetchMe();
          if (active && res.user) {
            setCurrentUser(res.user);
            setAuthChecking(false);
            return;
          }
        } catch {
          api.clearAuthToken();
        }
      }
      await refreshAuthStatus();
      if (active) {
        setAuthChecking(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, [refreshAuthStatus]);

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const [asgRes, subRes] = await Promise.all([
        api.fetchAssignments(),
        api.fetchSubmissions(),
      ]);
      setAssignments(asgRes.assignments || []);
      setSubmissions(subRes.submissions || []);
    } catch (err) {
      showToast(err.message || '데이터를 불러오지 못했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentUser, showToast]);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser, loadData]);

  const assignmentMap = useMemo(() => {
    const map = new Map();
    for (const asg of assignments) {
      map.set(asg.id, asg);
    }
    return map;
  }, [assignments]);

  const filteredSubmissions = useMemo(() => {
    if (!currentUser) return [];
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (activeTab === 'mine' && sub.author !== currentUser.name) return false;
      if (
        activeTab === 'feed' &&
        currentUser.role !== 'teacher' &&
        sub.visibility === 'private' &&
        sub.author !== currentUser.name
      ) {
        return false;
      }
      if (selectedAssignmentId && sub.assignmentId !== selectedAssignmentId) return false;
      if (featuredOnly && !sub.featured) return false;
      if (q) {
        const hay = `${sub.title} ${sub.summary} ${sub.content} ${sub.author}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [submissions, activeTab, currentUser, selectedAssignmentId, featuredOnly, searchQuery]);

  const activeSubmission = useMemo(
    () => submissions.find((s) => s.id === activeSubmissionId) || null,
    [submissions, activeSubmissionId],
  );

  const stats = useMemo(() => {
    const userName = currentUser?.name || '';
    const myCount = submissions.filter((s) => s.author === userName).length;
    const sharedCount = submissions.filter((s) => s.visibility === 'public').length;
    const reviewedCount = submissions.filter((s) => s.status === 'reviewed').length;
    return {
      assignments: assignments.length,
      shared: sharedCount,
      mine: myCount,
      reviewed: reviewedCount,
    };
  }, [assignments.length, submissions, currentUser?.name]);

  function handleOpenSubmit(assignmentId = '') {
    setSubmitDefaultAssignmentId(assignmentId || selectedAssignmentId || assignments[0]?.id || '');
    setSubmitModalOpen(true);
  }

  async function handleCreateSubmission(payload) {
    await api.createSubmission(payload);
    await loadData();
    showToast('숙제가 성공적으로 제출되었습니다!');
  }

  async function handleCreateAssignment(payload) {
    await api.createAssignment(payload);
    await loadData();
    showToast('새 과제가 등록되었습니다.');
  }

  async function handleDeleteAssignment(id) {
    if (!window.confirm('이 과제와 연결된 제출물을 모두 삭제할까요?')) return;
    try {
      await api.deleteAssignment(id);
      if (selectedAssignmentId === id) setSelectedAssignmentId('');
      await loadData();
      showToast('과제가 삭제되었습니다.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleRenameProfile(newName) {
    try {
      const { user } = await api.updateProfile({ name: newName });
      setCurrentUser(user);
      await Promise.all([loadData(), refreshAuthStatus()]);
      showToast('이름이 변경되었습니다.');
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    }
  }

  async function handleToggleReaction(submissionId, type) {
    try {
      const { submission } = await api.toggleReaction(submissionId, type);
      setSubmissions((prev) => prev.map((s) => (s.id === submission.id ? submission : s)));
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddComment(submissionId, text) {
    try {
      const { submission } = await api.addComment(submissionId, { text });
      setSubmissions((prev) => prev.map((s) => (s.id === submission.id ? submission : s)));
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleUpdateSubmission(submissionId, patch) {
    try {
      const { submission } = await api.updateSubmission(submissionId, patch);
      setSubmissions((prev) => prev.map((s) => (s.id === submission.id ? submission : s)));
      showToast('제출물 상태가 업데이트되었습니다.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteSubmission(submissionId) {
    if (!window.confirm('이 제출물을 삭제할까요?')) return;
    try {
      await api.deleteSubmission(submissionId);
      setActiveSubmissionId(null);
      await loadData();
      showToast('제출물이 삭제되었습니다.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        계정 정보를 확인하는 중...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthGate
          authStatus={authStatus}
          onAuthenticated={(user) => {
            setCurrentUser(user);
            refreshAuthStatus();
          }}
          onRefreshStatus={refreshAuthStatus}
        />
        {toast && (
          <div
            className={`fixed right-5 bottom-5 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'
            }`}
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        currentUser={currentUser}
        onRenameProfile={handleRenameProfile}
        onLogout={handleLogout}
        onOpenSubmit={handleOpenSubmit}
        onOpenCreateAssignment={() => setCreateAssignmentOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Hero / Quick Stats */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">전체 과제</p>
              <p className="text-xl font-bold text-slate-900">{stats.assignments}개</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">공유된 제출물</p>
              <p className="text-xl font-bold text-slate-900">{stats.shared}건</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">선생님 확인 완료</p>
              <p className="text-xl font-bold text-slate-900">{stats.reviewed}건</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{currentUser.name}님 제출</p>
              <p className="text-xl font-bold text-slate-900">{stats.mine}건</p>
            </div>
          </div>
        </section>

        {activeTab === 'assignments' ? (
          <AssignmentPanel
            assignments={assignments}
            selectedAssignmentId={selectedAssignmentId}
            onSelectAssignment={(id) => {
              setSelectedAssignmentId(id);
              setActiveTab('feed');
            }}
            onSubmitForAssignment={(id) => handleOpenSubmit(id)}
            onDeleteAssignment={handleDeleteAssignment}
            onOpenCreateAssignment={() => setCreateAssignmentOpen(true)}
            isTeacher={currentUser.role === 'teacher'}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <AssignmentPanel
              compact
              assignments={assignments}
              selectedAssignmentId={selectedAssignmentId}
              onSelectAssignment={setSelectedAssignmentId}
              onSubmitForAssignment={(id) => handleOpenSubmit(id)}
              onDeleteAssignment={handleDeleteAssignment}
              onOpenCreateAssignment={() => setCreateAssignmentOpen(true)}
              isTeacher={currentUser.role === 'teacher'}
            />

            <section className="space-y-4">
              {/* Feed Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="제목, 내용, 작성자로 검색..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFeaturedOnly((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      featuredOnly
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5" />
                    우수 과제만
                  </button>

                  {selectedAssignmentId && (
                    <button
                      type="button"
                      onClick={() => handleOpenSubmit(selectedAssignmentId)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Send className="h-3.5 w-3.5" />이 과제 제출
                    </button>
                  )}
                </div>
              </div>

              {/* Feed Header */}
              <div className="flex items-center justify-between px-1">
                <h2 className="text-base font-bold text-slate-900">
                  {activeTab === 'mine'
                    ? `${currentUser.name}님의 제출 내역`
                    : selectedAssignmentId
                      ? assignmentMap.get(selectedAssignmentId)?.title || '과제별 공유 피드'
                      : '클래스 숙제 공유 피드'}
                  <span className="ml-2 text-sm font-medium text-slate-400">
                    ({filteredSubmissions.length})
                  </span>
                </h2>
              </div>

              {/* Submission Cards */}
              {loading ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <p className="text-sm font-medium text-slate-600">
                    조건에 맞는 숙제 제출물이 아직 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenSubmit(selectedAssignmentId)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Send className="h-4 w-4" />첫 숙제 제출하기
                  </button>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredSubmissions.map((sub) => (
                    <SubmissionCard
                      key={sub.id}
                      submission={sub}
                      assignmentTitle={assignmentMap.get(sub.assignmentId)?.title}
                      currentUserName={currentUser.name}
                      onOpen={(item) => setActiveSubmissionId(item.id)}
                      onToggleReaction={handleToggleReaction}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Modals */}
      <SubmissionModal
        submission={activeSubmission}
        assignment={activeSubmission ? assignmentMap.get(activeSubmission.assignmentId) : null}
        currentUser={currentUser}
        onClose={() => setActiveSubmissionId(null)}
        onToggleReaction={handleToggleReaction}
        onAddComment={handleAddComment}
        onUpdateSubmission={handleUpdateSubmission}
        onDeleteSubmission={handleDeleteSubmission}
      />

      <SubmitHomeworkModal
        isOpen={submitModalOpen}
        assignments={assignments}
        defaultAssignmentId={submitDefaultAssignmentId}
        defaultAuthor={currentUser.name}
        onClose={() => setSubmitModalOpen(false)}
        onSubmit={handleCreateSubmission}
      />

      <CreateAssignmentModal
        isOpen={createAssignmentOpen}
        defaultAuthor={currentUser.name}
        onClose={() => setCreateAssignmentOpen(false)}
        onCreate={handleCreateAssignment}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
