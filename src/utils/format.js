export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return new Date(isoString).toLocaleDateString('ko-KR', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDueBadge(isoString) {
  if (!isoString) return { label: '마감일 없음', overdue: false, urgent: false };
  const due = new Date(isoString);
  const now = new Date();
  const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (due.getTime() < now.getTime()) {
    return { label: '마감됨', overdue: true, urgent: false };
  }
  if (diffDays <= 1) {
    return { label: '오늘 마감', overdue: false, urgent: true };
  }
  if (diffDays <= 3) {
    return { label: `D-${diffDays}`, overdue: false, urgent: true };
  }
  return { label: `D-${diffDays}`, overdue: false, urgent: false };
}

export function formatFullDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageAttachment(att) {
  return Boolean(att?.mimeType && att.mimeType.startsWith('image/'));
}

export function safeExternalUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
