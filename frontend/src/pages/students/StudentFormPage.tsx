import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchSections } from '../../api/lookups.api';
import { createStudent, fetchStudent, updateStudent } from '../../api/students.api';
import FormField from '../../components/FormField';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { Gender, Relationship, SectionOption, StudentPayload, StudentStatus } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface GuardianForm {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  relationship: Relationship | '';
}

interface FormValues {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender | '';
  phone: string;
  address: string;
  sectionId: string;
  enrollmentDate: string;
  status: StudentStatus;
  guardian: GuardianForm;
}

type FormErrors = Record<string, string>;

const emptyForm: FormValues = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  phone: '',
  address: '',
  sectionId: '',
  enrollmentDate: '',
  status: 'active',
  guardian: { firstName: '', lastName: '', phone: '', email: '', relationship: '' },
};

export default function StudentFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState<FormValues>(emptyForm);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchSections().then(setSections).catch(() => undefined);
  }, []);

  // Edit mode: load the student into the form
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchStudent(id)
      .then((s) => {
        if (cancelled) return;
        setForm({
          ...emptyForm,
          firstName: s.first_name,
          lastName: s.last_name,
          dateOfBirth: s.date_of_birth,
          gender: s.gender,
          phone: s.phone ?? '',
          address: s.address ?? '',
          sectionId: s.section_id ? String(s.section_id) : '',
          enrollmentDate: s.enrollment_date,
          status: s.status,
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

  const setField = (name: keyof Omit<FormValues, 'guardian'>, value: string) =>
    setForm((f) => ({ ...f, [name]: value }));

  const setGuardian = (name: keyof GuardianForm, value: string) =>
    setForm((f) => ({ ...f, guardian: { ...f.guardian, [name]: value } }));

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    const today = new Date().toISOString().slice(0, 10);

    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.dateOfBirth) e.dateOfBirth = 'Date of birth is required';
    else if (form.dateOfBirth > today) e.dateOfBirth = 'Date of birth cannot be in the future';
    if (!form.gender) e.gender = 'Choose a gender';

    // The guardian block is optional, but if any field is filled the main ones are required
    const g = form.guardian;
    if (!isEdit && [g.firstName, g.lastName, g.phone, g.email].some((v) => v.trim())) {
      if (!g.firstName.trim()) e['guardian.firstName'] = 'Guardian first name is required';
      if (!g.lastName.trim()) e['guardian.lastName'] = 'Guardian last name is required';
      if (g.phone.trim().length < 5) e['guardian.phone'] = 'Enter the guardian phone number';
      if (g.email.trim() && !/^\S+@\S+\.\S+$/.test(g.email.trim())) e['guardian.email'] = 'Enter a valid email';
      if (!g.relationship) e['guardian.relationship'] = 'Choose the relationship';
    }
    return e;
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const base: StudentPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender as Gender,
      phone: form.phone.trim(),
      address: form.address.trim(),
      sectionId: form.sectionId ? Number(form.sectionId) : null,
      enrollmentDate: form.enrollmentDate || null,
    };

    setSubmitting(true);
    try {
      if (id) {
        await updateStudent(id, { ...base, status: form.status });
        navigate(`/students/${id}`);
      } else {
        const g = form.guardian;
        const hasGuardian = g.firstName.trim() !== '';
        const created = await createStudent({
          ...base,
          guardian: hasGuardian
            ? {
                firstName: g.firstName.trim(),
                lastName: g.lastName.trim(),
                phone: g.phone.trim(),
                email: g.email.trim(),
                relationship: g.relationship as Relationship,
              }
            : null,
        });
        navigate('/students', {
          state: { notice: `${created.first_name} ${created.last_name} registered with number ${created.student_number}` },
        });
      }
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const input = (field: string) => `form-control ${errors[field] ? 'is-invalid' : ''}`;
  const select = (field: string) => `form-select ${errors[field] ? 'is-invalid' : ''}`;

  return (
    <>
      <h1 className="h3 mb-4">{isEdit ? 'Edit Student' : 'Register Student'}</h1>

      {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card shadow-sm border-0 mb-3">
          <div className="card-body p-4">
            <h2 className="h6 mb-3">Student information</h2>
            <div className="row g-3">
              <FormField id="firstName" label="First name" required error={errors.firstName}>
                <input id="firstName" className={input('firstName')} value={form.firstName} onChange={(e) => setField('firstName', e.target.value)} />
              </FormField>
              <FormField id="lastName" label="Last name" required error={errors.lastName}>
                <input id="lastName" className={input('lastName')} value={form.lastName} onChange={(e) => setField('lastName', e.target.value)} />
              </FormField>
              <FormField id="dob" label="Date of birth" required error={errors.dateOfBirth}>
                <input id="dob" type="date" className={input('dateOfBirth')} value={form.dateOfBirth} onChange={(e) => setField('dateOfBirth', e.target.value)} />
              </FormField>
              <FormField id="gender" label="Gender" required error={errors.gender}>
                <select id="gender" className={select('gender')} value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </FormField>
              <FormField id="section" label="Class and section">
                <select id="section" className="form-select" value={form.sectionId} onChange={(e) => setField('sectionId', e.target.value)}>
                  <option value="">Not assigned</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.class_name} - Section {s.section_name}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField id="enrollment" label="Enrollment date">
                <input id="enrollment" type="date" className="form-control" value={form.enrollmentDate} onChange={(e) => setField('enrollmentDate', e.target.value)} />
              </FormField>
              <FormField id="phone" label="Phone">
                <input id="phone" className="form-control" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
              </FormField>
              {isEdit && (
                <FormField id="status" label="Status">
                  <select id="status" className="form-select" value={form.status} onChange={(e) => setField('status', e.target.value)}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="graduated">Graduated</option>
                    <option value="transferred">Transferred</option>
                  </select>
                </FormField>
              )}
              <FormField id="address" label="Address" className="col-12">
                <input id="address" className="form-control" value={form.address} onChange={(e) => setField('address', e.target.value)} />
              </FormField>
            </div>
          </div>
        </div>

        {!isEdit && (
          <div className="card shadow-sm border-0 mb-3">
            <div className="card-body p-4">
              <h2 className="h6 mb-1">Parent / guardian</h2>
              <p className="text-muted small">
                Optional. If this phone number is already registered (for example a brother or sister), the existing guardian is linked instead of creating a duplicate.
              </p>
              <div className="row g-3">
                <FormField id="gFirst" label="First name" error={errors['guardian.firstName']}>
                  <input id="gFirst" className={input('guardian.firstName')} value={form.guardian.firstName} onChange={(e) => setGuardian('firstName', e.target.value)} />
                </FormField>
                <FormField id="gLast" label="Last name" error={errors['guardian.lastName']}>
                  <input id="gLast" className={input('guardian.lastName')} value={form.guardian.lastName} onChange={(e) => setGuardian('lastName', e.target.value)} />
                </FormField>
                <FormField id="gPhone" label="Phone" error={errors['guardian.phone']}>
                  <input id="gPhone" className={input('guardian.phone')} value={form.guardian.phone} onChange={(e) => setGuardian('phone', e.target.value)} />
                </FormField>
                <FormField id="gEmail" label="Email" error={errors['guardian.email']}>
                  <input id="gEmail" type="email" className={input('guardian.email')} value={form.guardian.email} onChange={(e) => setGuardian('email', e.target.value)} />
                </FormField>
                <FormField id="gRel" label="Relationship" error={errors['guardian.relationship']}>
                  <select id="gRel" className={select('guardian.relationship')} value={form.guardian.relationship} onChange={(e) => setGuardian('relationship', e.target.value)}>
                    <option value="">Select...</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="guardian">Guardian</option>
                    <option value="other">Other</option>
                  </select>
                </FormField>
              </div>
            </div>
          </div>
        )}

        <div className="d-flex gap-2">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Register student'}
          </button>
          <Link to={isEdit ? `/students/${id}` : '/students'} className="btn btn-outline-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}