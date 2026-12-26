import { useState, type FormEvent } from 'react';
import { createSection, updateSection } from '../../api/classes.api';
import FormModal from '../../components/FormModal';
import type { SectionSummary } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface SectionFormModalProps {
  classId: number;
  item: SectionSummary | null; // null = create a new section
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function SectionFormModal({ classId, item, onClose, onSaved }: SectionFormModalProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [capacity, setCapacity] = useState(item ? String(item.capacity) : '30');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Section name is required';
    const capacityNumber = Number(capacity);
    if (!Number.isInteger(capacityNumber) || capacityNumber < 1 || capacityNumber > 100) {
      found.capacity = 'Capacity must be a whole number from 1 to 100';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const payload = { name: name.trim(), capacity: capacityNumber };
      if (item) await updateSection(item.id, payload);
      else await createSection(classId, payload);
      onSaved(item ? `Section ${payload.name} updated` : `Section ${payload.name} created`);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <FormModal title={item ? 'Edit section' : 'Add section'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}
          <div className="mb-3">
            <label htmlFor="secName" className="form-label">Section name</label>
            <input id="secName" className={`form-control ${errors.name ? 'is-invalid' : ''}`} placeholder="e.g. C" value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>
          <div>
            <label htmlFor="secCap" className="form-label">Capacity</label>
            <input id="secCap" type="number" className={`form-control ${errors.capacity ? 'is-invalid' : ''}`} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            {errors.capacity && <div className="invalid-feedback">{errors.capacity}</div>}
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