import { useState } from 'react';
import {
  BookOpen,
  Check,
  GraduationCap,
  LogOut,
  Pencil,
  Plus,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';

export default function Header({
  activeTab,
  onTabChange,
  currentUser,
  onRenameProfile,
  onLogout,
  onOpenSubmit,
  onOpenCreateAssignment,
}) {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser.name);
  const [savingName, setSavingName] = useState(false);

  async function handleSaveName(e) {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean || clean === currentUser.name) {
      setEditingName(false);
      setNameInput(currentUser.name);
      return;
    }
    setSavingName(true);
    try {
      await onRenameProfile(clean);
      setEditingName(false);
    } catch {
      // Toast handled by parent
    } finally {
      setSavingName(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900">클래스노트</h1>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                초기 버전
              </span>
            </div>
            <p className="text-xs text-slate-500">숙제 제출 · 클래스 공유 · 피드백</p>
          </div>
        </div>

        {/* Nav tabs */}
        <nav className="order-3 flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1 md:order-2 md:w-auto">
          {[
            { id: 'feed', label: '공유 피드', icon: Sparkles },
            { id: 'assignments', label: '과제 목록', icon: BookOpen },
            { id: 'mine', label: '내 제출함', icon: User },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition md:flex-initial ${
                  active
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* User profile & Actions */}
        <div className="order-2 flex flex-wrap items-center gap-2 md:order-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            {currentUser.role === 'teacher' ? (
              <GraduationCap className="h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <User className="h-4 w-4 shrink-0 text-indigo-600" />
            )}

            {editingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={30}
                  autoFocus
                  className="w-28 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  title="이름 저장"
                  className="rounded-md bg-indigo-600 p-1 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Check className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="취소"
                  onClick={() => {
                    setEditingName(false);
                    setNameInput(currentUser.name);
                  }}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </form>
            ) : (
              <>
                <span className="text-xs font-semibold text-slate-800">{currentUser.name}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    currentUser.role === 'teacher'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {currentUser.role === 'teacher' ? '선생님' : '학생'}
                </span>
                <button
                  type="button"
                  title="이름 수정"
                  onClick={() => {
                    setNameInput(currentUser.name);
                    setEditingName(true);
                  }}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="로그아웃 / 계정 전환"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">계정 전환</span>
          </button>

          {currentUser.role === 'teacher' && (
            <button
              type="button"
              onClick={onOpenCreateAssignment}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">새 과제</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenSubmit()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Send className="h-4 w-4" />
            <span>숙제 제출</span>
          </button>
        </div>
      </div>
    </header>
  );
}
