const COLORS: Record<string, string> = {
  active: 'success',
  inactive: 'secondary',
  graduated: 'info',
  transferred: 'warning',
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge text-bg-${COLORS[status] ?? 'secondary'} text-capitalize`}>
      {status}
    </span>
  );
}