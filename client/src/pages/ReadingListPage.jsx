import axios from 'axios';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submitBorrowRequest() {
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      const response = await axios.post(
        `${API_URL}/borrow-requests`,
        { bookIds: readingList.map((book) => book.id) },
        { headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` } },
      );
      setMessage(response.data?.message || 'Borrow request submitted.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The borrow-request service is unavailable.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page feature-page">
      <header className="feature-heading">
        <div>
          <p className="eyebrow">Your selections</p>
          <h1>Reading list</h1>
          <p className="hero-copy">{readingList.length} {readingList.length === 1 ? 'book' : 'books'} saved for later.</p>
        </div>
        {readingList.length > 0 && <button className="quiet-button" type="button" onClick={clearList}>Clear list</button>}
      </header>

      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {readingList.length === 0 ? (
        <div className="empty-panel">
          <p>Your reading list is empty.</p>
          <Link className="primary-button inline-button" to="/">Browse the catalog</Link>
        </div>
      ) : (
        <>
          <ul className="reading-list">
            {readingList.map((book) => (
              <li className="reading-list-item" key={book.id}>
                <div className="list-book-cover" aria-hidden="true">{book.title.charAt(0)}</div>
                <div className="list-book-details">
                  <Link to={`/books/${book.id}`}>{book.title}</Link>
                  <span>by {book.author}</span>
                </div>
                <button className="text-button" type="button" onClick={() => removeBook(book.id)}>Remove</button>
              </li>
            ))}
          </ul>
          <button className="primary-button" type="button" onClick={submitBorrowRequest} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit borrow request'}
          </button>
        </>
      )}
    </main>
  );
}