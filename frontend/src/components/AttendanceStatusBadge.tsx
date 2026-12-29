import { STATUS_OPTIONS } from '../constants/attendance';

export default function AttendanceStatusBadge({ status }: { status: string }) {
  const option = STATUS_OPTIONS.find((o) => o.value === status);
  return <span className={`badge text-bg-${option?.variant ?? 'secondary'}`}>{option?.label ?? status}</span>;
}