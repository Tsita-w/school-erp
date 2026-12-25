import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createStaff, fetchStaffMember, updateStaff } from '../../api/staff.api';
import FormField from '../../components/FormField';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { EmployeeStatus, Gender, StaffPayload } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface FormValues {
  firstName: string;
  lastName: string;
  gender: Gender | '';
  jobTitle: string;
  department: string;
  responsibilities: string;
  phone: string;
  address: string;
  hireDate: string;
  status: EmployeeStatus;
}

type FormErrors = Record<string, string>;

const emptyForm: FormValues = {
  firstName: '',
  lastName: '',
  gender: '',
  jobTitle: '',
  department: '',
  responsibilities: '',
  phone: '',
  address: '',
  hireDate: '',
  status: 'active',
};

export default function StaffFormPage() {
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
    fetchStaffMember(id)
      .then((m) => {
        if (cancelled) return;
        setForm({
          firstName: m.first_name,
          lastName: m.last_name,
          gender: m.gender,
          jobTitle: m.job_title,
          department: m.department ?? '',
          responsibilities: m.responsibilities ?? '',
          phone: m.phone ?? '',
          address: m.address ?? '',
          hireDate: m.hire_date,
          status: m.status,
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
    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.gender) e.gender = 'Choose a gender';
    if (!form.jobTitle.trim()) e.jobTitle = 'Job title is required';
    return e;
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload: StaffPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      gender: form.gender as Gender,
      jobTitle: form.jobTitle.trim(),
      department: form.department.trim(),
      responsibilities: form.responsibilities.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      hireDate: form.hireDate || null,
    };

    setSubmitting(true);
    try {
      if (id) {
        await updateStaff(id, { ...payload, status: form.status });
        navigate('/staff', { state: { notice: `${payload.firstName} ${payload.lastName} updated` } });
      } else {
        const created = await createStaff(payload);
        navigate('/staff', {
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
      <h1 className="h3 mb-4">{isEdit ? 'Edit Staff Member' : 'Register Staff Member'}</h1>

      {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card shadow-sm border-0 mb-3">
          <div className="card-body p-4">
            <div className="row g-3">
              <FormField id="sFirst" label="First name" required error={errors.firstName}>
                <input id="sFirst" className={input('firstName')} value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} />
              </FormField>
              <FormField id="sLast" label="Last name" required error={errors.lastName}>
                <input id="sLast" className={input('lastName')} value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} />
              </FormField>
              <FormField id="sGender" label="Gender" required error={errors.gender}>
                <select id="sGender" className={`form-select ${errors.gender ? 'is-invalid' : ''}`} value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </FormField>
              <FormField id="sJob" label="Job title" required error={errors.jobTitle}>
                <input id="sJob" className={input('jobTitle')} placeholder="e.g. Librarian" value={form.jobTitle} onChange={(e) => setField('jobTitle', e.target.value)} />
              </FormField>
              <FormField id="sDept" label="Department">
                <input id="sDept" className="form-control" value={form.department} onChange={(e) => setField('department', e.target.value)} />
              </FormField>
              <FormField id="sPhone" label="Phone">
                <input id="sPhone" className="form-control" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </FormField>
              <FormField id="sHire" label="Hire date">
                <input id="sHire" type="date" className="form-control" value={form.hireDate} onChange={(e) => setField('hireDate', e.target.value)} />
              </FormField>
              {isEdit && (
                <FormField id="sStatus" label="Status">
                  <select id="sStatus" className="form-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as EmployeeStatus }))}>
                    <option value="active">Active</option>
                    <option value="on_leave">On leave</option>
                    <option value="inactive">Inactive</option>
                    <option value="resigned">Resigned</option>
                  </select>
                </FormField>
              )}
              <FormField id="sAddress" label="Address" className="col-12">
                <input id="sAddress" className="form-control" value={form.address} onChange={(e) => setField('address', e.target.value)} />
              </FormField>
              <FormField id="sResp" label="Responsibilities" className="col-12">
                <textarea id="sResp" rows={3} className="form-control" value={form.responsibilities} onChange={(e) => setField('responsibilities', e.target.value)} />
              </FormField>
            </div>
          </div>
        </div>

        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Register staff member'}
          </button>
          <Link to="/staff" className="btn btn-outline-secondary">Cancel</Link>
        </div>
      </form>
    </>
  );
}