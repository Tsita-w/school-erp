import { ROLE_LABELS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <h1 className="h3 mb-1">Welcome back</h1>
      <p className="text-muted">{user.email}</p>

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <div className="text-muted small">Your role</div>
              <div className="fs-5 fw-semibold">{ROLE_LABELS[user.role]}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <div className="text-muted small">Permissions granted</div>
              <div className="fs-5 fw-semibold">{user.permissions.length}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h6">What you can do</h2>
          <div className="d-flex flex-wrap gap-2">
            {user.permissions.map((code) => (
              <span key={code} className="badge text-bg-light border">{code}</span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}