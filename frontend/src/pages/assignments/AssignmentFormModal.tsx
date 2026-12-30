import { useEffect, useState, type FormEvent } from 'react';
import { createAssignment, fetchAssignmentOptions, updateAssignment } from '../../api/assignments.api';
import FormModal from '../../components/FormModal';
import type { AssignmentDetail, AssignmentOption } from '../../types';
import { toDateTimeLocal } from '../../utils/dates';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface AssignmentFormModalProps {
  item: AssignmentDetail | null; // null = create a new assignment
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function AssignmentFormModal({ item, onClose, onSaved }: AssignmentFormModalProps) {
  const [options, setOptions] = useState<AssignmentOption[] | null>(item ? [] : null);
  const [optionKey, setOptionKey] = useState('');
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [due, setDue] = useState(item ? toDateTimeLocal(item.due_date) : '');
  const [maxMarks, setMaxMarks] = useState(item ? String(Number(item.max_marks)) : '100');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Only needed when creating
  useEffect(() => {
    if (item) return;
    fetchAssignmentOptions()
      .then(setOptions)
      .catch((err) => {
        setOptions([]);
        setServerError(getErrorMessage(err));
      });
  }, [item]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!item && !optionKey) found.option = 'Choose a class and subject';
    if (!title.trim()) found.title = 'Title is required';
    if (!due || Number.isNaN(new Date(due).getTime())) found.due = 'Choose a due date and time';
    const maxNumber = Number(maxMarks);
    if (!Number.isFinite(maxNumber) || maxNumber <= 0) found.maxMarks = 'Maximum marks must be above 0';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const common = {
      title: title.trim(),
      description: description.trim(),
      dueDate: new Date(due).toISOString(),
      maxMarks: maxNumber,
    };

    setSubmitting(true);
    try {
      if (item) {
        await updateAssignment(item.id, common);
      } else {
        const [sectionId, subjectId] = optionKey.split(':').map(Number);
        await createAssignment({ ...common, sectionId, subjectId });
      }
      onSaved(item ? 'Assignment updated' : 'Assignment created');
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <FormModal title={item ? 'Edit assignment' : 'New assignment'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

          {item ? (
            <p className="text-muted small">
              {item.class_name} - Section {item.section_name} · {item.subject_name}
            </p>
          ) : (
            <div className="mb-3">
              <label htmlFor="asOption" className="form-label">Class and subject</label>
              <select
                id="asOption"
                className={`form-select ${errors.option ? 'is-invalid' : ''}`}
                value={optionKey}
                onChange={(e) => setOptionKey(e.target.value)}
                disabled={options === null}
              >
                <option value="">{options === null ? 'Loading...' : 'Select...'}</option>
                {options?.map((o) => (
                  <option key={`${o.section_id}:${o.subject_id}`} value={`${o.section_id}:${o.subject_id}`}>
                    {o.class_name} - Section {o.section_name} · {o.subject_name} ({o.teacher_name})
                  </option>
                ))}
              </select>
              {errors.option && <div className="invalid-feedback">{errors.option}</div>}
              {options !== null && options.length === 0 && (
                <div className="form-text">No teaching assignments found. Assign teachers on the Teachers page first.</div>
              )}
            </div>
          )}

          <div className="mb-3">
            <label htmlFor="asTitle" className="form-label">Title</label>
            <input id="asTitle" className={`form-control ${errors.title ? 'is-invalid' : ''}`} value={title} onChange={(e) => setTitle(e.target.value)} />
            {errors.title && <div className="invalid-feedback">{errors.title}</div>}
          </div>

          <div className="mb-3">
            <label htmlFor="asDesc" className="form-label">Instructions</label>
            <textarea id="asDesc" rows={3} className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="row g-3">
            <div className="col-12 col-sm-7">
              <label htmlFor="asDue" className="form-label">Due date and time</label>
              <input id="asDue" type="datetime-local" className={`form-control ${errors.due ? 'is-invalid' : ''}`} value={due} onChange={(e) => setDue(e.target.value)} />
              {errors.due && <div className="invalid-feedback">{errors.due}</div>}
            </div>
            <div className="col-12 col-sm-5">
              <label htmlFor="asMax" className="form-label">Maximum marks</label>
              <input id="asMax" type="number" step="0.5" className={`form-control ${errors.maxMarks ? 'is-invalid' : ''}`} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
              {errors.maxMarks && <div className="invalid-feedback">{errors.maxMarks}</div>}
            </div>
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