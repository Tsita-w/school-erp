import { useState, type FormEvent } from 'react';
import { createClassroom, updateClassroom } from '../../api/classrooms.api';
import FormModal from '../../components/FormModal';
import type { ClassroomItem, RoomType } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface ClassroomFormModalProps {
  item: ClassroomItem | null; // null = create
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function ClassroomFormModal({ item, onClose, onSaved }: ClassroomFormModalProps) {
  const [name, setName] = useState(item?.name ?? '');
  const [building, setBuilding] = useState(item?.building ?? '');
  const [capacity, setCapacity] = useState(item ? String(item.capacity) : '30');
  const [roomType, setRoomType] = useState<RoomType>(item?.room_type ?? 'classroom');
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Classroom name is required';
    const capacityNumber = Number(capacity);
    if (!Number.isInteger(capacityNumber) || capacityNumber < 1 || capacityNumber > 500) {
      found.capacity = 'Capacity must be a whole number from 1 to 500';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const payload = { name: name.trim(), building: building.trim(), capacity: capacityNumber, roomType, isActive };
      if (item) await updateClassroom(item.id, payload);
      else await createClassroom(payload);
      onSaved(item ? `${payload.name} updated` : `${payload.name} created`);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <FormModal title={item ? 'Edit classroom' : 'Add classroom'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}
          <div className="mb-3">
            <label htmlFor="roomName" className="form-label">Name</label>
            <input id="roomName" className={`form-control ${errors.name ? 'is-invalid' : ''}`} placeholder="e.g. Room 103" value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>
          <div className="row g-3 mb-3">
            <div className="col-6">
              <label htmlFor="roomBuilding" className="form-label">Building</label>
              <input id="roomBuilding" className="form-control" value={building} onChange={(e) => setBuilding(e.target.value)} />
            </div>
            <div className="col-6">
              <label htmlFor="roomCap" className="form-label">Capacity</label>
              <input id="roomCap" type="number" className={`form-control ${errors.capacity ? 'is-invalid' : ''}`} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
              {errors.capacity && <div className="invalid-feedback">{errors.capacity}</div>}
            </div>
          </div>
          <div className="mb-3">
            <label htmlFor="roomType" className="form-label">Type</label>
            <select id="roomType" className="form-select" value={roomType} onChange={(e) => setRoomType(e.target.value as RoomType)}>
              <option value="classroom">Classroom</option>
              <option value="lab">Laboratory</option>
              <option value="library">Library</option>
              <option value="gym">Gym</option>
              <option value="hall">Hall</option>
            </select>
          </div>
          {item && (
            <div className="form-check">
              <input id="roomActive" type="checkbox" className="form-check-input" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <label htmlFor="roomActive" className="form-check-label">Active</label>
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