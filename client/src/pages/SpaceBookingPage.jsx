import axios from 'axios';
import { useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const spaces = ['Study Room A', 'Study Room B', 'Quiet Study Pod'];

export default function SpaceBookingPage() {
  const [form, setForm] = useState({ space: '', date: '', startTime: '', endTime: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.endTime <= form.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API_URL}/bookings`, form, {
        headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
      });
      const serverMessage = response.data?.message ?? response.data;
      setMessage(typeof serverMessage === 'string' ? serverMessage : JSON.stringify(serverMessage));
    } catch (requestError) {
      const serverError = requestError.response?.data?.message;
      setError(Array.isArray(serverError) ? serverError.join(', ') : serverError || 'Could not submit the booking. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page auth-page">
      <form className="form-panel booking-panel" onSubmit={handleSubmit}>
        <p className="eyebrow">Make time to focus</p>
        <h1>Book a space</h1>
        <label className="form-field">
          <span>Space</span>
          <select name="space" value={form.space} onChange={updateField} required>
            <option value="">Choose a space</option>
            {spaces.map((space) => <option key={space} value={space}>{space}</option>)}
          </select>
        </label>
        <label className="form-field">
          <span>Date</span>
          <input name="date" type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={updateField} required />
        </label>
        <div className="time-fields">
          <label className="form-field">
            <span>Start time</span>
            <input name="startTime" type="time" value={form.startTime} onChange={updateField} required />
          </label>
          <label className="form-field">
            <span>End time</span>
            <input name="endTime" type="time" value={form.endTime} onChange={updateField} required />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : 'Request booking'}
        </button>
      </form>
    </main>
  );
}