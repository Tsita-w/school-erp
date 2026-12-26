import type { ReactNode } from 'react';

interface FormModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function FormModal({ title, onClose, children }: FormModalProps) {
  return (
    <>
      <div className="modal d-block" tabIndex={-1} role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5">{title}</h2>
              <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
            </div>
            {children}
          </div>
        </div>
      </div>
      <div className="modal-backdrop show"></div>
    </>
  );
}