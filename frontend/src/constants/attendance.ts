import type { AttendanceStatus } from '../types';

export const STATUS_OPTIONS: { value: AttendanceStatus; label: string; variant: string }[] = [
  { value: 'present', label: 'Present', variant: 'success' },
  { value: 'absent', label: 'Absent', variant: 'danger' },
  { value: 'late', label: 'Late', variant: 'warning' },
  { value: 'excused', label: 'Excused', variant: 'secondary' },
];