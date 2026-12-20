import { ROLE_LABELS } from '../constants/roles';
import { useAuth } from '../hooks/useAuth';

export default function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();

  return (
    <header className="topbar bg-white border-bottom px-3 py-2 d-flex align-items-center">
      <button
        className="btn btn-outline-secondary d-lg-none me-2"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <i className="bi bi-list"></i>
      </button>

      <div className="ms-auto d-flex align-items-center gap-3">
        <div className="text-end lh-sm d-none d-sm-block">
          <div className="small fw-semibold">{user?.email}</div>
          {user && <span className="badge text-bg-primary">{ROLE_LABELS[user.role]}</span>}
        </div>
        <button className="btn btn-outline-danger btn-sm" onClick={logout}>
          <i className="bi bi-box-arrow-right me-1"></i>
          Logout
        </button>
      </div>
    </header>
  );
}