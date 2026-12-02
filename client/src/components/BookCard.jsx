import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

export default function BookCard({ book }) {
  const { readingList, addBook, removeBook } = useReadingList();
  const isSaved = readingList.some((item) => item.id === book.id);

  return (
    <article className="book-card">
      <div className="book-cover" aria-hidden={book.coverImage ? undefined : true}>
        {book.coverImage ? (
          <img src={book.coverImage} alt={book.title} />
        ) : (
          <span>{book.title.charAt(0)}</span>
        )}
      </div>

      <div className="book-card-content">
        <span className="genre-pill">{book.genre?.name ?? 'Uncategorized'}</span>
        <h2>{book.title}</h2>
        <p className="author">by {book.author}</p>
        <p className="copies">
          {book.availableCopies} of {book.totalCopies} copies available
        </p>
        <Link className="details-link" to={`/books/${book.id}`}>
          View details
        </Link>
        <button
          className="text-button"
          type="button"
          onClick={() => (isSaved ? removeBook(book.id) : addBook(book))}
          aria-pressed={isSaved}
        >
          {isSaved ? 'Remove from list' : 'Add to reading list'}
        </button>
      </div>
    </article>
  );
}
