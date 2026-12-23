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
];