import {
  Award,
  CheckCircle2,
  ExternalLink,
  Flame,
  Globe,
  Lightbulb,
  Lock,
  MessageSquare,
  Paperclip,
  ThumbsUp,
} from 'lucide-react';
import { formatRelativeTime, isImageAttachment, safeExternalUrl } from '../utils/format';

const REACTIONS = [
  { key: 'like', label: '좋아요', icon: ThumbsUp },
  { key: 'insight', label: '배움', icon: Lightbulb },
  { key: 'fire', label: '최고', icon: Flame },
];

export default function SubmissionCard({
  submission,
  assignmentTitle,
  currentUserName,
  onOpen,
  onToggleReaction,
}) {
  const firstImage = (submission.attachments || []).find(isImageAttachment);
  const validLink = safeExternalUrl(submission.externalUrl);

  return (
    <article
      onClick={() => onOpen(submission)}
      className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
    >
      <div>
        {/* Top meta */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {submission.author.slice(0, 1)}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{submission.author}</p>
              <p className="text-[11px] text-slate-400">{formatRelativeTime(submission.createdAt)}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {submission.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                <Award className="h-3 w-3" />
                우수 과제
              </span>
            )}
            {submission.status === 'reviewed' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                확인 완료
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                submission.visibility === 'public'
                  ? 'bg-sky-50 text-sky-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {submission.visibility === 'public' ? (
                <>
                  <Globe className="h-3 w-3" />
                  전체 공유
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  선생님만 보기
                </>
              )}
            </span>
          </div>
        </div>

        {/* Assignment tag */}
        {assignmentTitle && (
          <p className="mb-1.5 truncate text-xs font-medium text-indigo-600">{assignmentTitle}</p>
        )}

        {/* Title & summary */}
        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600">
          {submission.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {submission.summary || submission.content}
        </p>

        {/* Image preview */}
        {firstImage && (
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
            <img
              src={firstImage.url}
              alt={firstImage.name}
              className="h-40 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          </div>
        )}

        {/* Attachment & link indicators */}
        {(submission.attachments?.length > 0 || validLink) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {submission.attachments?.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
                <Paperclip className="h-3.5 w-3.5" />
                첨부 {submission.attachments.length}개
              </span>
            )}
            {validLink && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1">
                <ExternalLink className="h-3.5 w-3.5" />
                링크 포함
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer reactions & comments */}
      <div
        className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5">
          {REACTIONS.map((r) => {
            const Icon = r.icon;
            const users = submission.reactions?.[r.key] || [];
            const reacted = users.includes(currentUserName);
            return (
              <button
                key={r.key}
                type="button"
                title={r.label}
                onClick={() => onToggleReaction(submission.id, r.key)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
                  reacted
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{users.length}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onOpen(submission)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>댓글 {submission.comments?.length || 0}</span>
        </button>
      </div>
    </article>
  );
}
