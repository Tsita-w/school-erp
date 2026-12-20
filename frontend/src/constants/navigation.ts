export interface NavItem {
  label: string;
  path: string;
  icon: string; // Bootstrap Icons class name
  permissions?: string[]; // show only if the user has at least one of these
}

export const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: 'bi-speedometer2' },
  { label: 'Create User', path: '/users/new', icon: 'bi-person-plus', permissions: ['users:create'] },
 
];