import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import AuthForm from './AuthForm';
import { api } from '../api';

vi.mock('../api', () => ({
  api: {
    login: vi.fn(),
    register: vi.fn(),
  },
}));

describe('AuthForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('prompts new user to sign up when login email is not found and keeps email', async () => {
    const user = userEvent.setup();
    const err = new Error(
      'No account found with this email. Please sign up if you are a new user.'
    );
    err.status = 404;
    err.code = 'USER_NOT_FOUND';
    api.login.mockRejectedValueOnce(err);

    render(<AuthForm onAuthSuccess={vi.fn()} />);

    await user.type(screen.getByLabelText(/^email$/i), 'new@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /^login$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'No account found with this email. Please sign up if you are a new user.'
      );
    });

    await user.click(screen.getByRole('button', { name: /sign up now/i }));

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^email$/i)).toHaveValue('new@example.com');
  });

  test('prompts existing user to log in when email already exists and keeps email', async () => {
    const user = userEvent.setup();
    const err = new Error(
      'You are already signed up with this email. Please log in instead.'
    );
    err.status = 409;
    err.code = 'EMAIL_EXISTS';
    api.register.mockRejectedValueOnce(err);

    render(<AuthForm onAuthSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /sign up/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Maya Lin');
    await user.type(screen.getByLabelText(/^email$/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'You are already signed up with this email. Please log in instead.'
      );
    });

    await user.click(screen.getByRole('button', { name: /log in now/i }));

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^email$/i)).toHaveValue('maya@example.com');
  });
});
