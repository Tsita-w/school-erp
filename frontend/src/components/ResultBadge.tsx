interface ResultBadgeProps {
  absent: boolean;
  passed: boolean | null;
}

export default function ResultBadge({ absent, passed }: ResultBadgeProps) {
  if (absent) return <span className="badge text-bg-secondary">Absent</span>;
  if (passed === null) return <span className="text-muted">-</span>;
  return <span className={`badge text-bg-${passed ? 'success' : 'danger'}`}>{passed ? 'Pass' : 'Fail'}</span>;
}