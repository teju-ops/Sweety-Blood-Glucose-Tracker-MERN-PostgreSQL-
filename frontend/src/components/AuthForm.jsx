import { useState } from 'react';
import { Droplet } from 'lucide-react';
import { api } from '../api';
import loginHero from '../assets/login-hero.jpg';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ onAuthSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  function switchForm(showSignup) {
    setIsSignup(showSignup);
    setMessage(null);
    setPassword('');
    setConfirmPassword('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);

    if (isSignup && !name.trim()) {
      setMessage({ type: 'error', text: 'Please enter your full name.' });
      return;
    }

    if (!email.trim() || !EMAIL_REGEX.test(email.trim())) {
      setMessage({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    if (!password) {
      setMessage({ type: 'error', text: 'Please enter your password.' });
      return;
    }

    if (isSignup && password.length < 6) {
      setMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      const data = isSignup
        ? await api.register({ name: name.trim(), email: email.trim(), password })
        : await api.login({ email: email.trim(), password });

      localStorage.setItem('sweety_token', data.token);
      localStorage.setItem('sweety_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) {
      if (err.code === 'USER_NOT_FOUND') {
        setMessage({
          type: 'info',
          text: err.message,
          actionText: 'Sign up now',
          onAction: () => switchForm(true),
        });
      } else if (err.code === 'EMAIL_EXISTS') {
        setMessage({
          type: 'info',
          text: err.message,
          actionText: 'Log in now',
          onAction: () => switchForm(false),
        });
      } else {
        setMessage({ type: 'error', text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }

  let buttonText = isSignup ? 'Create account' : 'Login';
  if (loading) {
    buttonText = isSignup ? 'Creating account...' : 'Logging in...';
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-image-box">
          <img
            src={loginHero}
            alt="Healthcare worker holding a clipboard"
            className="auth-image"
          />
        </div>

        <div className="auth-body">
          <div className="brand">
            <div className="logo">
              <Droplet size={20} />
            </div>
            <div>
              <div className="brand-title">Sweety</div>
              <div className="muted small">Blood Glucose Tracker</div>
            </div>
          </div>

          <h1 className="auth-title">
            {isSignup ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="auth-text">
            {isSignup
              ? 'Sign up to start tracking your daily blood glucose readings.'
              : 'Log in with your email and password to view your readings.'}
          </p>

          {message && (
            <div className={`alert alert-${message.type}`} role="alert">
              <span>{message.text}</span>
              {message.actionText && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={message.onAction}
                >
                  {message.actionText}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="form" noValidate>
            {isSignup && (
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  className="input"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
              />
            </div>

            {isSignup && (
              <div className="field">
                <label htmlFor="confirm-password">Confirm password</label>
                <input
                  id="confirm-password"
                  className="input"
                  type="password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {buttonText}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account? ' : 'New to Sweety? '}
            <button
              type="button"
              className="link-btn"
              onClick={() => switchForm(!isSignup)}
            >
              {isSignup ? 'Log in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
