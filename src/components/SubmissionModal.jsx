import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Flame,
  Globe,
  GraduationCap,
  Lightbulb,
  Lock,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBytes,
  formatRelativeTime,
  isImageAttachment,
  safeExternalUrl,
} from '../utils/format';

const REACTIONS = [
  { key: 'like', label: '좋아요', icon: ThumbsUp },
  { key: 'insight', label: '배움', icon: Lightbulb },
  { key: 'fire', label: '최고', icon: Flame },
];

export default function SubmissionModal({
  submission,
  assignment,
  currentUser,
  onClose,
  onToggleReaction,
  onAddComment,
  onUpdateSubmission,
  onDeleteSubmission,
}) {
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  if (!submission) return null;

  const isTeacher = currentUser.role === 'teacher';
  const isOwner = submission.author === currentUser.name;
  const validLink = safeExternalUrl(submission.externalUrl);
  const images = (submission.attachments || []).filter(isImageAttachment);
  const files = (submission.attachments || []).filter((att) => !isImageAttachment(att));

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment(submission.id, commentText.trim());
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div className="space-y-1">
            {assignment && (
              <span className="inline-block rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {assignment.subject} · {assignment.title}
              </span>
            )}
            <h2 className="text-xl font-bold text-slate-900">{submission.title}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{submission.author}</span>
              <span>·</span>
              <span>{formatRelativeTime(submission.createdAt)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                {submission.visibility === 'public' ? (
                  <>
                    <Globe className="h-3.5 w-3.5 text-sky-600" />
                    전체 공유
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                    선생님만 보기
                  </>
                )}
              </span>
              {submission.status === 'reviewed' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  선생님 확인 완료
                </span>
              )}
              {submission.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                  <Award className="h-3 w-3" />
                  우수 과제
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Teacher / Owner Controls */}
          {(isTeacher || isOwner) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
              <span className="text-xs font-medium text-slate-600">
                {isTeacher ? '선생님 검토 도구' : '내 제출물 관리'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {isTeacher && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSubmission(submission.id, {
                          status: submission.status === 'reviewed' ? 'submitted' : 'reviewed',
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        submission.status === 'reviewed'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {submission.status === 'reviewed' ? '확인 완료됨' : '확인 완료 표시'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSubmission(submission.id, { featured: !submission.featured })
                      }
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        submission.featured
                          ? 'bg-amber-500 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Award className="h-3.5 w-3.5" />
                      {submission.featured ? '우수 과제 해제' : '우수 과제 선정'}
                    </button>
                  </>
                )}

                {isOwner && assignment?.allowSharing !== false && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSubmission(submission.id, {
                        visibility: submission.visibility === 'public' ? 'private' : 'public',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {submission.visibility === 'public' ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        비공개로 전환
                      </>
                    ) : (
                      <>
                        <Globe className="h-3.5 w-3.5" />
                        전체 공유로 전환
                      </>
                    )}
                  </button>
                )}

                {(isOwner || isTeacher) && (
                  <button
                    type="button"
                    onClick={() => onDeleteSubmission(submission.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    삭제
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Summary */}
          {submission.summary && (
            <div className="rounded-xl bg-indigo-50/70 px-4 py-3 text-sm font-medium text-indigo-900">
              {submission.summary}
            </div>
          )}

          {/* Main Content */}
          <div className="whitespace-pre-wrap text-sm leading-7 text-slate-800">
            {submission.content || '작성된 본문이 없습니다.'}
          </div>

          {/* External Link */}
          {validLink && (
            <a
              href={validLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition hover:border-indigo-300 hover:bg-indigo-50/40"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500">첨부 링크</p>
                <p className="truncate font-medium text-indigo-600">{validLink}</p>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
            </a>
          )}

          {/* Image Attachments */}
          {images.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                첨부 이미지
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {images.map((img) => (
                  <a
                    key={img.id}
                    href={img.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      className="max-h-64 w-full object-contain bg-slate-100"
                    />
                    <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-600">
                      <span className="truncate">{img.name}</span>
                      <span>{formatBytes(img.size)}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Other File Attachments */}
          {files.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                첨부 파일
              </h3>
              <div className="space-y-2">
                {files.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    download={file.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm transition hover:bg-slate-50"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                      <span className="truncate font-medium text-slate-800">{file.name}</span>
                      <span className="text-xs text-slate-400">({formatBytes(file.size)})</span>
                    </span>
                    <Download className="h-4 w-4 shrink-0 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Reactions */}
          <div className="flex flex-wrap items-center gap-2 border-y border-slate-100 py-3">
            {REACTIONS.map((r) => {
              const Icon = r.icon;
              const users = submission.reactions?.[r.key] || [];
              const reacted = users.includes(currentUser.name);
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => onToggleReaction(submission.id, r.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    reacted
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{r.label}</span>
                  <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px]">
                    {users.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Comments */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              피드백 & 댓글 ({submission.comments?.length || 0})
            </h3>

            {submission.comments?.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
                아직 댓글이 없습니다. 첫 피드백을 남겨 보세요!
              </p>
            ) : (
              <div className="space-y-2.5">
                {submission.comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className={`rounded-xl border px-4 py-3 ${
                      cmt.role === 'teacher'
                        ? 'border-amber-200 bg-amber-50/50'
                        : 'border-slate-100 bg-slate-50'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{cmt.author}</span>
                        {cmt.role === 'teacher' && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            <GraduationCap className="h-3 w-3" />
                            선생님
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(cmt.createdAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-slate-700">{cmt.text}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleCommentSubmit} className="flex gap-2 pt-1">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`${currentUser.name}님으로 피드백 남기기...`}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submittingComment}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                등록
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
