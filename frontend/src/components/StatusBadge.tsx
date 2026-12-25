const COLORS: Record<string, string> = {
  active: 'success',
  inactive: 'secondary',
  graduated: 'info',
  transferred: 'warning',
  on_leave: 'warning',
  resigned: 'dark',
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge text-bg-${COLORS[status] ?? 'secondary'} text-capitalize`}>
      {status.replace('_', ' ')}
    </span>
  );
}