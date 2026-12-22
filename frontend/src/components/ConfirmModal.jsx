import { X } from 'lucide-react';
import { formatDate } from '../utils/dates';

export default function ConfirmModal({ reading, busy, onCancel, onConfirm }) {
  if (!reading) return null;

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <div className="modal">
        <div className="modal-top">
          <h3 id="delete-title">Delete reading?</h3>
          <button
            type="button"
            className="close-btn"
            aria-label="Close"
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>

        <p className="modal-text">
          Are you sure you want to delete your <strong>{reading.time_slot}</strong> reading of{' '}
          <strong>{reading.value} mg/dl</strong> on{' '}
          <strong>{formatDate(reading.reading_date)}</strong>? This cannot be undone.
        </p>

        <div className="modal-actions">
          <button type="button" className="btn btn-light" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
