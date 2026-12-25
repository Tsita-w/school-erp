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
];