import { NavLink } from 'react-router-dom';
import { navItems } from '../constants/navigation';
import { useAuth } from '../hooks/useAuth';

interface SidebarProps {
  open: boolean;      // only matters on small screens
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { hasPermission } = useAuth();

  // Show an item if it needs no permission, or the user has one of them
  const visibleItems = navItems.filter(
    (item) => !item.permissions || hasPermission(...item.permissions)
  );

  return (
    <aside className={`sidebar p-3 ${open ? 'open' : ''}`}>
      <div className="d-flex align-items-center gap-2 mb-4 px-2 text-white">
        <i className="bi bi-mortarboard-fill fs-3"></i>
        <span className="fs-5 fw-semibold">School ERP</span>
      </div>

      <nav className="nav flex-column gap-1">
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className="nav-link"
            onClick={onClose}
          >
            <i className={`bi ${item.icon}`}></i>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}