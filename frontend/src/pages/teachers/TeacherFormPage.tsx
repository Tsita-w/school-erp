import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createTeacher, fetchTeacher, updateTeacher } from '../../api/teachers.api';
import FormField from '../../components/FormField';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { EmployeeStatus, Gender, TeacherPayload } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface FormValues {
  firstName: string;
  lastName: string;
  gender: Gender | '';
  dateOfBirth: string;
  phone: string;
  address: string;
  qualification: string;
  hireDate: string;
  status: EmployeeStatus;
  createAccount: boolean;
  accountEmail: string;
  accountPassword: string;
}

type FormErrors = Record<string, string>;

const emptyForm: FormValues = {
  firstName: '',
  lastName: '',
  gender: '',
  dateOfBirth: '',
  phone: '',
  address: '',
  qualification: '',
  hireDate: '',
  status: 'active',
  createAccount: false,
  accountEmail: '',
  accountPassword: '',
};

export default function TeacherFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchTeacher(id)
      .then((t) => {
        if (cancelled) return;
        setForm({
          ...emptyForm,
          firstName: t.first_name,
          lastName: t.last_name,
          gender: t.gender,
          dateOfBirth: t.date_of_birth ?? '',
          phone: t.phone ?? '',
          address: t.address ?? '',
          qualification: t.qualification ?? '',
          hireDate: t.hire_date,
          status: t.status,
        });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setServerError(getErrorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const setField = (name: keyof FormValues, value: string) =>
    setForm((f) => ({ ...f, [name]: value }));

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    const today = new Date().toISOString().slice(0, 10);

    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.gender) e.gender = 'Choose a gender';
    if (form.dateOfBirth && form.dateOfBirth > today) e.dateOfBirth = 'Date of birth cannot be in the future';

    if (!isEdit && form.createAccount) {
      if (!/^\S+@\S+\.\S+$/.test(form.accountEmail.trim())) e.accountEmail = 'Enter a valid email address';
      if (form.accountPassword.length < 8) e.accountPassword = 'Password must be at least 8 characters';
      else if (!/[A-Za-z]/.test(form.accountPassword) || !/[0-9]/.test(form.accountPassword))
        e.accountPassword = 'Password must contain a letter and a number';
    }
    return e;
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const base: TeacherPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender as Gender,
      dateOfBirth: form.dateOfBirth || null,
      phone: form.phone.trim(),
      address: form.address.trim(),
      qualification: form.qualification.trim(),
      hireDate: form.hireDate || null,
    };

    setSubmitting(true);
    try {
      if (id) {
        await updateTeacher(id, { ...base, status: form.status });
        navigate(`/teachers/${id}`);
      } else {
        const created = await createTeacher({
          ...base,
          account: form.createAccount
            ? { email: form.accountEmail.trim(), password: form.accountPassword }
            : null,
        });
        navigate('/teachers', {
          state: { notice: `${created.first_name} ${created.last_name} registered with number ${created.employee_number}` },
        });
      }
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const input = (field: string) => `form-control ${errors[field] ? 'is-invalid' : ''}`;

  return (
    <>
      <h1 className="h3 mb-4">{isEdit ? 'Edit Teacher' : 'Register Teacher'}</h1>

      {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card shadow-sm border-0 mb-3">
          <div className="card-body p-4">
            <h2 className="h6 mb-3">Personal and contact information</h2>
            <div className="row g-3">
              <FormField id="tFirst" label="First name" required error={errors.firstName}>
                <input id="tFirst" className={input('firstName')} value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} />
              </FormField>
              <FormField id="tLast" label="Last name" required error={errors.lastName}>
                <input id="tLast" className={input('lastName')} value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} />
              </FormField>
              <FormField id="tGender" label="Gender" required error={errors.gender}>
                <select id="tGender" className={`form-select ${errors.gender ? 'is-invalid' : ''}`} value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </FormField>
              <FormField id="tDob" label="Date of birth" error={errors.dateOfBirth}>
                <input id="tDob" type="date" className={input('dateOfBirth')} value={form.dateOfBirth} onChange={(e) => setField('dateOfBirth', e.target.value)} />
              </FormField>
              <FormField id="tQual" label="Qualification">
                <input id="tQual" className="form-control" placeholder="e.g. BSc Mathematics" value={form.qualification} onChange={(e) => setField('qualification', e.target.value)} />
              </FormField>
              <FormField id="tPhone" label="Phone">
                <input id="tPhone" className="form-control" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </FormField>
              <FormField id="tHire" label="Hire date">
                <input id="tHire" type="date" className="form-control" value={form.hireDate} onChange={(e) => setField('hireDate', e.target.value)} />
              </FormField>
              {isEdit && (
                <FormField id="tStatus" label="Status">
                  <select id="tStatus" className="form-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EmployeeStatus }))}>
                    <option value="active">Active</option>
                    <option value="on_leave">On leave</option>
                    <option value="inactive">Inactive</option>
                    <option value="resigned">Resigned</option>
                  </select>
                </FormField>
              )}
              <FormField id="tAddress" label="Address" className="col-12">
                <input id="tAddress" className="form-control" value={form.address} onChange={(e) => setField('address', e.target.value)} />
              </FormField>
            </div>
          </div>
        </div>

        {!isEdit && (
          <div className="card shadow-sm border-0 mb-3">
            <div className="card-body p-4">
              <div className="form-check mb-2">
                <input
                  id="tAccount"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.createAccount}
                  onChange={(e) => setForm((f) => ({ ...f, createAccount: e.target.checked }))}
                />
                <label htmlFor="tAccount" className="form-check-label fw-semibold">
                  Create a login account for this teacher
                </label>
              </div>
              <p className="text-muted small">The account gets the Teacher role. The teacher can then record attendance and enter marks.</p>

              {form.createAccount && (
                <div className="row g-3">
                  <FormField id="tAccEmail" label="Login email" required error={errors.accountEmail}>
                    <input id="tAccEmail" type="email" className={input('accountEmail')} value={form.accountEmail} onChange={(e) => setField('accountEmail', e.target.value)} />
                  </FormField>
                  <FormField id="tAccPass" label="Temporary password" required error={errors.accountPassword}>
                    <input id="tAccPass" type="password" autoComplete="new-password" className={input('accountPassword')} value={form.accountPassword} onChange={(e) => setField('accountPassword', e.target.value)} />
                  </FormField>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Register teacher'}
          </button>
          <Link to={isEdit ? `/teachers/${id}` : '/teachers'} className="btn btn-outline-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}