import axios from 'axios';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const { data } = await axios.post(`${API_URL}/auth/register`, form);
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('currentUser', JSON.stringify(data.user));
      window.dispatchEvent(new Event('auth-changed'));
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create your account. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page auth-page">
      <form className="form-panel" onSubmit={handleSubmit}>
        <p className="eyebrow">Join the library</p>
        <h1>Create account</h1>
        <label className="form-field">
          <span>Name</span>
          <input name="name" type="text" autoComplete="name" value={form.name} onChange={updateField} required />
        </label>
        <label className="form-field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required />
        </label>
        <label className="form-field">
          <span>Password</span>
          <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={updateField} minLength={8} required />
          <small>Use at least 8 characters.</small>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="form-footnote">Already registered? <Link to="/login">Sign in</Link></p>
      </form>
    </main>
  );
}