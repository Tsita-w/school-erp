import { useState, type FormEvent } from 'react';
import { registerUser } from '../../api/auth.api';
import { ROLE_LABELS, ROLE_OPTIONS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface FormErrors {
  email?: string;
  password?: string;
  roleId?: string;
}

export default function CreateUserPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Only a super admin may create another super admin (the backend enforces this too)
  const roleChoices = ROLE_OPTIONS.filter(
    (role) => role.name !== 'super_admin' || user?.role === 'super_admin'
  );

  const validate = (): FormErrors => {
    const found: FormErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = 'Enter a valid email address';
    if (password.length < 8) found.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
      found.password = 'Password must contain a letter and a number';
    if (!roleId) found.roleId = 'Choose a role';
    return found;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');
    setSuccess('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const created = await registerUser({
        email: email.trim(),
        password,
        roleId: Number(roleId),
      });
      setSuccess(`Account created for ${created.email} (${ROLE_LABELS[created.role]})`);
      setEmail('');
      setPassword('');
      setRoleId('');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="h3 mb-4">Create User Account</h1>

      <div className="card shadow-sm border-0" style={{ maxWidth: 560 }}>
        <div className="card-body p-4">
          {success && <div className="alert alert-success py-2">{success}</div>}
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="newEmail" className="form-label">Email</label>
              <input
                id="newEmail"
                type="email"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && <div className="invalid-feedback">{errors.email}</div>}
            </div>

            <div className="mb-3">
              <label htmlFor="newPassword" className="form-label">Temporary password</label>
              <input
                id="newPassword"
                type="password"
                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
              {errors.password && <div className="invalid-feedback">{errors.password}</div>}
            </div>

            <div className="mb-4">
              <label htmlFor="role" className="form-label">Role</label>
              <select
                id="role"
                className={`form-select ${errors.roleId ? 'is-invalid' : ''}`}
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
              >
                <option value="">Select a role...</option>
                {roleChoices.map((role) => (
                  <option key={role.id} value={role.id}>
                    {ROLE_LABELS[role.name]}
                  </option>
                ))}
              </select>
              {errors.roleId && <div className="invalid-feedback">{errors.roleId}</div>}
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}