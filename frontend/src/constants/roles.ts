import type { RoleName } from '../types';

export const ROLE_LABELS: Record<RoleName, string> = {
  super_admin: 'Super Administrator',
  school_admin: 'School Administrator',
  principal: 'Principal / Director',
  teacher: 'Teacher',
  registrar: 'Registrar',
  student: 'Student',
  parent: 'Parent / Guardian',
};

// These IDs match the order in your seed.sql.
// (In a later phase we'll load them from the API instead of hard-coding.)
export const ROLE_OPTIONS: { id: number; name: RoleName }[] = [
  { id: 1, name: 'super_admin' },
  { id: 2, name: 'school_admin' },
  { id: 3, name: 'principal' },
  { id: 4, name: 'teacher' },
  { id: 5, name: 'registrar' },
  { id: 6, name: 'student' },
  { id: 7, name: 'parent' },
];