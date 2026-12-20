import { Link } from 'react-router-dom';

export default function ForbiddenPage() {
  return (
    <div className="text-center py-5">
      <h1 className="display-4">403</h1>
      <p className="lead">You do not have permission to view this page.</p>
      <Link to="/" className="btn btn-primary">Back to dashboard</Link>
    </div>
  );
}