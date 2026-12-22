import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import ReadingForm from './ReadingForm';
import { api } from '../api';

vi.mock('../api', () => ({
  api: {
    addReading: vi.fn(),
    updateReading: vi.fn(),
  },
}));

describe('ReadingForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('shows error when glucose value is empty', async () => {
    const user = userEvent.setup();
    render(<ReadingForm defaultDate="2026-10-15" onSaved={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(api.addReading).not.toHaveBeenCalled();
  });

  test('shows error when glucose value is outside 40-600 or decimal', async () => {
    const user = userEvent.setup();
    render(<ReadingForm defaultDate="2026-10-15" onSaved={vi.fn()} />);

    const valueInput = screen.getByLabelText(/glucose value/i);

    await user.type(valueInput, '30');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );

    await user.clear(valueInput);
    await user.type(valueInput, '125.5');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Value must be between 40 and 600 mg/dl.'
    );
  });

  test('shows error when date is in the future', async () => {
    const user = userEvent.setup();
    render(<ReadingForm defaultDate="2026-10-15" onSaved={vi.fn()} />);

    const dateInput = screen.getByLabelText(/^date$/i);
    await user.clear(dateInput);
    await user.type(dateInput, '2099-01-01');
    await user.type(screen.getByLabelText(/glucose value/i), '120');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(api.addReading).not.toHaveBeenCalled();
  });

  test('surfaces server duplicate slot error message', async () => {
    const user = userEvent.setup();
    api.addReading.mockRejectedValueOnce(
      new Error('You already have an After lunch reading for this date.')
    );

    render(<ReadingForm defaultDate="2026-10-15" onSaved={vi.fn()} />);

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'After lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '141');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You already have an After lunch reading for this date.'
      );
    });
  });

  test('surfaces server max 4 readings per day error message', async () => {
    const user = userEvent.setup();
    api.addReading.mockRejectedValueOnce(
      new Error('You can add only 4 readings per day.')
    );

    render(<ReadingForm defaultDate="2026-10-15" onSaved={vi.fn()} />);

    await user.type(screen.getByLabelText(/glucose value/i), '110');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You can add only 4 readings per day.'
      );
    });
  });

  test('submits valid reading and calls onSaved', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    api.addReading.mockResolvedValueOnce({
      id: 1,
      reading_date: '2026-10-15',
      time_slot: 'Morning (fasting)',
      value: 95,
    });

    render(<ReadingForm defaultDate="2026-10-15" onSaved={onSaved} />);

    await user.type(screen.getByLabelText(/glucose value/i), '95');
    await user.click(screen.getByRole('button', { name: /add reading/i }));

    await waitFor(() => {
      expect(api.addReading).toHaveBeenCalledWith({
        reading_date: '2026-10-15',
        time_slot: 'Morning (fasting)',
        value: 95,
      });
      expect(onSaved).toHaveBeenCalled();
    });
  });

  test('pre-fills fields and calls updateReading when editing', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    api.updateReading.mockResolvedValueOnce({
      id: 7,
      reading_date: '2026-10-15',
      time_slot: 'After dinner',
      value: 132,
    });

    render(
      <ReadingForm
        editingReading={{
          id: 7,
          reading_date: '2026-10-15',
          time_slot: 'After dinner',
          value: 127,
        }}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />
    );

    const valueInput = screen.getByLabelText(/glucose value/i);
    expect(valueInput).toHaveValue('127');

    await user.clear(valueInput);
    await user.type(valueInput, '132');
    await user.click(screen.getByRole('button', { name: /update reading/i }));

    await waitFor(() => {
      expect(api.updateReading).toHaveBeenCalledWith(7, {
        reading_date: '2026-10-15',
        time_slot: 'After dinner',
        value: 132,
      });
      expect(onSaved).toHaveBeenCalled();
    });
  });
});
