const LABELS: Record<string, { text: string; variant: string }> = {
  pending: { text: 'Not submitted', variant: 'secondary' },
  submitted: { text: 'Submitted', variant: 'info' },
  late: { text: 'Late', variant: 'warning' },
  graded: { text: 'Graded', variant: 'success' },
};

export default function SubmissionBadge({ status }: { status: string }) {
  const item = LABELS[status] ?? { text: status, variant: 'secondary' };
  return <span className={`badge text-bg-${item.variant}`}>{item.text}</span>;
}