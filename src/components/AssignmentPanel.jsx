import { Calendar, CheckCircle2, Lock, Plus, Send, Trash2, Users } from 'lucide-react';
import { formatDueBadge, formatFullDate } from '../utils/format';

export default function AssignmentPanel({
  assignments,
  selectedAssignmentId,
  onSelectAssignment,
  onSubmitForAssignment,
  onDeleteAssignment,
  onOpenCreateAssignment,
  isTeacher,
  compact = false,
}) {
  if (compact) {
    return (
      <aside className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">과제별 필터</h2>
          {isTeacher && (
            <button
              type="button"
              onClick={onOpenCreateAssignment}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              과제 등록
            </button>
          )}
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onSelectAssignment('')}
            className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
              selectedAssignmentId === ''
                ? 'border-indigo-600 bg-indigo-50/70 font-semibold text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            전체 과제 모아보기
          </button>

          {assignments.map((asg) => {
            const due = formatDueBadge(asg.dueDate);
            const active = selectedAssignmentId === asg.id;
            return (
              <div
                key={asg.id}
                className={`rounded-xl border p-3 transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/60 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectAssignment(asg.id)}
                  className="w-full text-left"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {asg.subject}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        due.overdue
                          ? 'bg-slate-100 text-slate-500'
                          : due.urgent
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {due.label}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm font-semibold text-slate-900">{asg.title}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>공유 {asg.sharedCount}건</span>
                    <span>총 제출 {asg.submissionCount}건</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">과제 목록</h2>
          <p className="text-sm text-slate-500">
            진행 중인 과제를 확인하고 숙제를 제출하거나 다른 친구들의 풀이를 살펴보세요.
          </p>
        </div>
        {isTeacher && (
          <button
            type="button"
            onClick={onOpenCreateAssignment}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />새 과제 만들기
          </button>
        )}
      </div>

      {assignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          아직 등록된 과제가 없습니다.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((asg) => {
            const due = formatDueBadge(asg.dueDate);
            return (
              <article
                key={asg.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      {asg.subject}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        due.overdue
                          ? 'bg-slate-100 text-slate-500'
                          : due.urgent
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {due.label}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{asg.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {asg.description || '상세 안내가 없습니다.'}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      마감: {formatFullDate(asg.dueDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {asg.allowSharing ? (
                        <>
                          <Users className="h-3.5 w-3.5 text-emerald-600" />
                          공유 허용
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 text-amber-600" />
                          비공개 제출 전용
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span>
                      전체 제출 {asg.submissionCount}건 · 공유 {asg.sharedCount}건
                    </span>
                    <span>{asg.author}</span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSubmitForAssignment(asg.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Send className="h-3.5 w-3.5" />이 과제 제출하기
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectAssignment(asg.id)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      제출물 보기
                    </button>
                    {isTeacher && (
                      <button
                        type="button"
                        title="과제 삭제"
                        onClick={() => onDeleteAssignment(asg.id)}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
