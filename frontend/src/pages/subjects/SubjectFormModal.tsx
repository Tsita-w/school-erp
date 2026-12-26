import { useState, type FormEvent } from 'react';
import { createSubject, updateSubject } from '../../api/subjects.api';
import FormModal from '../../components/FormModal';
import type { SubjectItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface SubjectFormModalProps {
  item: SubjectItem | null; // null = create a new subject
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function SubjectFormModal({ item, onClose, onSaved }: SubjectFormModalProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [code, setCode] = useState(item?.code ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Subject name is required';
    if (code.trim().length < 2) found.code = 'Code must be at least 2 characters';
    else if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) found.code = 'Use letters, numbers, - or _ only';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const payload = { name: name.trim(), code: code.trim(), description: description.trim(), isActive };
      if (item) await updateSubject(item.id, payload);
      else await createSubject(payload);
      onSaved(item ? `${payload.name} updated` : `${payload.name} created`);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <FormModal title={item ? 'Edit subject' : 'Add subject'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}
          <div className="mb-3">
            <label htmlFor="subName" className="form-label">Subject name</label>
            <input id="subName" className={`form-control ${errors.name ? 'is-invalid' : ''}`} value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>
          <div className="mb-3">
            <label htmlFor="subCode" className="form-label">Code</label>
            <input id="subCode" className={`form-control ${errors.code ? 'is-invalid' : ''}`} placeholder="e.g. ART" value={code} onChange={(e) => setCode(e.target.value)} />
            {errors.code && <div className="invalid-feedback">{errors.code}</div>}
          </div>
          <div className="mb-3">
            <label htmlFor="subDesc" className="form-label">Description</label>
            <input id="subDesc" className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {item && (
            <div className="form-check">
              <input id="subActive" type="checkbox" className="form-check-input" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="subActive" className="form-check-label">Active</label>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </FormModal>
  );
}