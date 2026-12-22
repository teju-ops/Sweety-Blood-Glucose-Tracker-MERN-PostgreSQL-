import { useEffect, useState } from 'react';
import { api } from '../api';
import { getToday, TIME_SLOTS } from '../utils/dates';

export default function ReadingForm({
  editingReading,
  defaultDate,
  onCancelEdit,
  onSaved,
  isModal = false,
}) {
  const [readingDate, setReadingDate] = useState(defaultDate || getToday());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setReadingDate(editingReading.reading_date);
      setTimeSlot(editingReading.time_slot);
      setValue(String(editingReading.value));
    } else {
      setReadingDate(defaultDate || getToday());
      setTimeSlot(TIME_SLOTS[0]);
      setValue('');
    }
    setError('');
  }, [editingReading, defaultDate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const text = value.trim();
    if (text === '') {
      setError('Please enter a glucose value.');
      return;
    }

    if (!/^-?\d+$/.test(text)) {
      setError('Value must be between 40 and 600 mg/dl.');
      return;
    }

    const numValue = Number(text);
    if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
      setError('Value must be between 40 and 600 mg/dl.');
      return;
    }

    if (!readingDate) {
      setError('Please enter a valid date.');
      return;
    }

    if (readingDate > getToday()) {
      setError('Date cannot be in the future.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        reading_date: readingDate,
        time_slot: timeSlot,
        value: numValue,
      };

      if (editingReading) {
        await api.updateReading(editingReading.id, payload);
      } else {
        await api.addReading(payload);
      }

      setValue('');
      if (onSaved) {
        onSaved(payload, Boolean(editingReading));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  let buttonText = editingReading ? 'Update Reading' : 'Add Reading';
  if (saving) {
    buttonText = 'Saving...';
  }

  const dateId = isModal ? 'modal-date' : 'reading-date';
  const slotId = isModal ? 'modal-slot' : 'reading-slot';
  const valueId = isModal ? 'modal-value' : 'reading-value';

  const formBody = (
    <>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={isModal ? 'form' : 'form-grid'}
        noValidate
      >
        <div className="field">
          <label htmlFor={dateId}>Date</label>
          <input
            id={dateId}
            className="input"
            type="date"
            max={getToday()}
            value={readingDate}
            onChange={(e) => setReadingDate(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={slotId}>Time slot</label>
          <select
            id={slotId}
            className="input"
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={valueId}>
            Glucose value (mg/dl)
          </label>
          <input
            id={valueId}
            className="input"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 110"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>

        <div className={isModal ? 'form-buttons align-right' : 'form-buttons'}>
          {onCancelEdit && (isModal || editingReading) && (
            <button type="button" className="btn btn-light" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {buttonText}
          </button>
        </div>
      </form>
    </>
  );

  if (isModal) {
    return formBody;
  }

  return (
    <section className="card">
      <div className="card-top">
        <h2>{editingReading ? 'Edit Reading' : 'Add Blood Glucose Reading'}</h2>
        <span className="muted">Whole number, 40-600 mg/dl</span>
      </div>
      {formBody}
    </section>
  );
}
