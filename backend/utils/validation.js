const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'Morning (fasting)' THEN 1
    WHEN 'After breakfast' THEN 2
    WHEN 'After lunch' THEN 3
    WHEN 'After dinner' THEN 4
  END ASC
`;

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateReadingInput({ reading_date, time_slot, value }) {
  if (value === undefined || value === null || value === '') {
    return 'Please enter a glucose value.';
  }

  if (typeof value === 'boolean' || (typeof value !== 'number' && typeof value !== 'string')) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const text = String(value).trim();
  if (text === '') {
    return 'Please enter a glucose value.';
  }

  if (!/^-?\d+$/.test(text)) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const numValue = Number(text);
  if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!TIME_SLOTS.includes(time_slot)) {
    return 'Please select a valid time slot.';
  }

  if (!isValidDateString(reading_date)) {
    return 'Please enter a valid date (YYYY-MM-DD).';
  }

  if (reading_date > getTodayDateString()) {
    return 'Date cannot be in the future.';
  }

  return null;
}

module.exports = {
  TIME_SLOTS,
  SLOT_ORDER_SQL,
  getTodayDateString,
  isValidDateString,
  validateReadingInput,
};
