export interface NavItem {
  label: string;
  path: string;
  icon: string; // Bootstrap Icons class name
  permissions?: string[]; // Show only if the user has at least one of these permissions
}

export const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/',
    icon: 'bi-speedometer2',
  },
  {
    label: 'Students',
    path: '/students',
    icon: 'bi-people',
    permissions: ['students:read'],
  },
  {
    label: 'Create User',
    path: '/users/new',
    icon: 'bi-person-plus',
    permissions: ['users:create'],
  },
  { label: 'Teachers',
    path: '/teachers',
    icon: 'bi-person-workspace',
    permissions: ['teachers:read'] },
  { label: 'Staff',
    path: '/staff',
    icon: 'bi-briefcase',
    permissions: ['staff:read'] },
  { label: 'Classes',
    path: '/classes',
    icon: 'bi-diagram-3',
    permissions: ['classes:read'] },
  { label: 'Subjects',
    path: '/subjects',
    icon: 'bi-journal-text',
    permissions: ['classes:read'] },
  { label: 'Timetable',
    path: '/timetable',
    icon: 'bi-calendar-week',
    permissions: ['schedules:read'] },
  { label: 'Classrooms',
    path: '/classrooms',
    icon: 'bi-door-open',
    permissions: ['classes:read'] },
  { label: 'Attendance',
    path: '/attendance',
    icon: 'bi-calendar-check',
    permissions: ['attendance:read'] },
  { label: 'Assignments',
    path: '/assignments',
    icon: 'bi-journal-check',
    permissions: ['assignments:read'] },
  { label: 'Examinations', path: '/exams', icon: 'bi-clipboard-check', permissions: ['exams:read'] },
];