import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';

export function PageLoader() {
  return <div className="page-loader" role="status" aria-label="Loading"><span className="spinner" /></div>;
}

/** Shows a login prompt (and opens the login popup) instead of a page that needs an account. */
export default function RequireAuth({ children, admin = false, reason = 'continue' }) {
  const { user, ready, isAdmin } = useAuth();
  const { openAuth } = useUI();

  useEffect(() => {
    if (ready && !user) openAuth('login');
  }, [ready, user, openAuth]);

  if (!ready) return <PageLoader />;

  if (!user) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Please log in</h1>
        <p className="empty-sub">Log in or create an account to {reason}.</p>
        <button type="button" className="btn btn-dark" onClick={() => openAuth('login')}>Login / Sign Up</button>
      </div>
    );
  }

  if (admin && !isAdmin) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Admins only</h1>
        <p className="empty-sub">Your account doesn't have access to the admin panel.</p>
        <Link to="/" className="btn btn-dark">Go to Home</Link>
      </div>
    );
  }
  return children;
}
