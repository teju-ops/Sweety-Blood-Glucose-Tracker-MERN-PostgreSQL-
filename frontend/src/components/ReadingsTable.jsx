import { Droplets, Plus } from 'lucide-react';
import { formatDate, getValueStatus } from '../utils/dates';

export default function ReadingsTable({
  readings,
  onEdit,
  onDelete,
  onAddFirst,
  emptyTitle = 'No readings recorded',
  emptyText = 'Add a blood glucose reading to start tracking your progress.',
}) {
  if (!readings || readings.length === 0) {
    return (
      <div className="empty-box">
        <div className="empty-icon">
          <Droplets size={22} />
        </div>
        <h3>{emptyTitle}</h3>
        <p>{emptyText}</p>
        {onAddFirst && (
          <button type="button" className="btn btn-primary btn-small" onClick={onAddFirst}>
            <Plus size={15} />
            Add Reading
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="table-box">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Glucose value (mg/dl)</th>
            <th className="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((item) => {
            const status = getValueStatus(item.value);
            return (
              <tr key={item.id}>
                <td>{formatDate(item.reading_date)}</td>
                <td className="bold">{item.time_slot}</td>
                <td>
                  <span className="value-tag">
                    <span className={`dot dot-${status}`} />
                    {item.value} mg/dl
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-light btn-small"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-text btn-small"
                      onClick={() => onDelete(item)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
