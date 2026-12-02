import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

function hasSession() {
  return Boolean(localStorage.getItem('accessToken'));
}

export default function Navbar() {
  const { readingList } = useReadingList();
  const [authenticated, setAuthenticated] = useState(hasSession);
  const navigate = useNavigate();

  useEffect(() => {
    const syncSession = () => setAuthenticated(hasSession());
    window.addEventListener('auth-changed', syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener('auth-changed', syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  function signOut() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('currentUser');
    setAuthenticated(false);
    window.dispatchEvent(new Event('auth-changed'));
    navigate('/');
  }

  return (
    <nav className="site-nav" aria-label="Main navigation">
      <Link className="brand-mark" to="/">Stacks<span> / </span>Library</Link>
      <div className="nav-links">
        <NavLink to="/">Catalog</NavLink>
        <NavLink to="/reading-list">Reading list <span className="nav-count">{readingList.length}</span></NavLink>
        <NavLink to="/space-booking">Book a space</NavLink>
      </div>
      <div className="nav-account">
        {authenticated ? (
          <button className="nav-signout" type="button" onClick={signOut}>Sign out</button>
        ) : (
          <>
            <Link to="/login">Sign in</Link>
            <Link className="nav-register" to="/register">Create account</Link>
          </>
        )}
      </div>
    </nav>
  );
}