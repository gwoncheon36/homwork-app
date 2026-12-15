import { useEffect, useState } from 'react';
import { Globe, Lock, Paperclip, Send, Trash2, X } from 'lucide-react';
import { formatBytes } from '../utils/format';

export default function SubmitHomeworkModal({
  isOpen,
  assignments,
  defaultAssignmentId,
  defaultAuthor,
  onClose,
  onSubmit,
}) {
  const [assignmentId, setAssignmentId] = useState(defaultAssignmentId || '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setAssignmentId(defaultAssignmentId || assignments[0]?.id || '');
    setTitle('');
    setSummary('');
    setContent('');
    setExternalUrl('');
    setVisibility('public');
    setFiles([]);
    setError('');
  }, [isOpen, defaultAssignmentId, defaultAuthor, assignments]);

  if (!isOpen) return null;

  const selectedAssignment = assignments.find((a) => a.id === assignmentId);
  const sharingAllowed = selectedAssignment?.allowSharing !== false;

  function handleFileChange(e) {
    const incoming = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...incoming].slice(0, 5));
    e.target.value = '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!assignmentId) {
      setError('과제를 선택해 주세요.');
      return;
    }
    if (!title.trim()) {
      setError('제출 제목을 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        assignmentId,
        title: title.trim(),
        summary: summary.trim(),
        content: content.trim(),
        externalUrl: externalUrl.trim(),
        visibility: sharingAllowed ? visibility : 'private',
        files,
      });
      onClose();
    } catch (err) {
      setError(err.message || '숙제 제출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">숙제 제출하기</h2>
            <p className="text-xs text-slate-500">
              풀이 과정이나 결과물을 올리고 클래스와 공유할지 선택하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">과제 선택 *</label>
              <select
                value={assignmentId}
                onChange={(e) => setAssignmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {assignments.length === 0 && <option value="">등록된 과제가 없습니다</option>}
                {assignments.map((asg) => (
                  <option key={asg.id} value={asg.id}>
                    [{asg.subject}] {asg.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                작성자 (로그인 계정)
              </label>
              <input
                type="text"
                value={defaultAuthor || ''}
                readOnly
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">제출 제목 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="핵심 접근 방식이나 작업 제목을 적어주세요"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">한 줄 요약</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="피드 카드에 보일 짧은 요약을 입력해 주세요 (선택)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">본문 내용</label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="구현 내용, 배운 점, 막혔던 부분 등을 자유롭게 작성하세요."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              참고/결과물 링크 (GitHub, Figma, Notion 등)
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* File upload */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                파일 첨부 (최대 5개, 파일당 10MB)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">
                <Paperclip className="h-3.5 w-3.5" />
                파일 선택
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            {files.length > 0 && (
              <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                {files.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs"
                  >
                    <span className="truncate font-medium text-slate-700">
                      {file.name}{' '}
                      <span className="text-slate-400">({formatBytes(file.size)})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Visibility */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">공유 범위</label>
            {!sharingAllowed ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                이 과제는 선생님 설정에 의해 <strong>비공개(선생님만 보기)</strong>로만 제출됩니다.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    visibility === 'public'
                      ? 'border-indigo-600 bg-indigo-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Globe
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      visibility === 'public' ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900">전체 공개 (공유 피드)</p>
                    <p className="text-[11px] text-slate-500">다른 친구들도 보고 댓글을 달아요</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    visibility === 'private'
                      ? 'border-indigo-600 bg-indigo-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Lock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      visibility === 'private' ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900">선생님만 보기</p>
                    <p className="text-[11px] text-slate-500">나와 선생님만 확인할 수 있어요</p>
                  </div>
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting || assignments.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? '제출 중...' : '숙제 제출하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
