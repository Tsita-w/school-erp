import { useState, type FormEvent } from 'react';
import { createClass, updateClass } from '../../api/classes.api';
import FormModal from '../../components/FormModal';
import type { ClassListItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface ClassFormModalProps {
  item: ClassListItem | null; // null = create a new class
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function ClassFormModal({ item, onClose, onSaved }: ClassFormModalProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [level, setLevel] = useState(item ? String(item.level) : '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Class name is required';
    const levelNumber = Number(level);
    if (!Number.isInteger(levelNumber) || levelNumber < 1 || levelNumber > 20) {
      found.level = 'Level must be a whole number from 1 to 20';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const payload = { name: name.trim(), level: levelNumber, description: description.trim() };
      if (item) await updateClass(item.id, payload);
      else await createClass(payload);
      onSaved(item ? `${payload.name} updated` : `${payload.name} created`);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <FormModal title={item ? 'Edit class' : 'Add class'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}
          <div className="mb-3">
            <label htmlFor="className" className="form-label">Class name</label>
            <input id="className" className={`form-control ${errors.name ? 'is-invalid' : ''}`} placeholder="e.g. Grade 7" value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>
          <div className="mb-3">
            <label htmlFor="classLevel" className="form-label">Level (used for sorting)</label>
            <input id="classLevel" type="number" className={`form-control ${errors.level ? 'is-invalid' : ''}`} value={level} onChange={(e) => setLevel(e.target.value)} />
            {errors.level && <div className="invalid-feedback">{errors.level}</div>}
          </div>
          <div>
            <label htmlFor="classDesc" className="form-label">Description</label>
            <input id="classDesc" className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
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