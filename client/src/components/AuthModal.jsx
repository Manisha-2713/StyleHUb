import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';

const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

export default function AuthModal() {
  const { authView, setAuthView, closeAuth, runAfterLogin, toast } = useUI();
  const { user, login, register, logout, isAdmin } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const firstInput = useRef(null);
  const modalRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const open = Boolean(authView);
  const view = authView === 'profile' && !user ? 'login' : authView;

  useEffect(() => {
    setError('');
    if (!open || view === 'profile') return undefined;
    // Focus the first field once the popup is open — but never pull focus away from a field the
    // user (or a password manager) already moved to, which sent their typing into the wrong box.
    const t = setTimeout(() => {
      if (!modalRef.current?.contains(document.activeElement)) firstInput.current?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [open, view]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const done = (message) => {
    setForm({ name: '', email: '', password: '', confirm: '' });
    closeAuth();
    toast(message);
    runAfterLogin();
  };

  const onLogin = async (e) => {
    e.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!isValidEmail(email)) return setError('Please enter a valid email.');
    if (!form.password) return setError('Please enter your password.');
    setBusy(true);
    try {
      const u = await login(email, form.password);
      done(`Welcome back, ${u.name}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onSignup = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    if (!name) return setError('Please enter your name.');
    if (!isValidEmail(email)) return setError('Please enter a valid email.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const u = await register(name, email, form.password);
      done(`Welcome to styleHUb, ${u.name}!`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onLogout = () => {
    // leaving an account-only page first stops it from popping the login box straight back up
    if (/^\/(orders|checkout|profile|admin)(\/|$)/.test(location.pathname)) navigate('/');
    logout();
    closeAuth();
    toast('You have been logged out');
  };

  return (
    <div className={`auth-overlay${open ? ' open' : ''}`} onClick={(e) => e.target === e.currentTarget && closeAuth()} aria-hidden={!open}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="authTitle" ref={modalRef}>
        <button type="button" className="auth-close" aria-label="Close" onClick={closeAuth}>&times;</button>

        {view === 'login' && (
          <div className="auth-view">
            <h2 className="auth-title" id="authTitle">Welcome back</h2>
            <p className="auth-sub">Login to your styleHUb account</p>
            <form onSubmit={onLogin} noValidate>
              <div className="auth-field">
                <label htmlFor="loginEmail">Email</label>
                <input ref={firstInput} type="email" id="loginEmail" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={set('email')} />
              </div>
              <div className="auth-field">
                <label htmlFor="loginPassword">Password</label>
                <input type="password" id="loginPassword" placeholder="Your password" autoComplete="current-password" value={form.password} onChange={set('password')} />
              </div>
              <p className="auth-error" role="alert">{error}</p>
              <button type="submit" className="btn btn-dark auth-submit" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
            </form>
            <p className="auth-switch">New here? <button type="button" className="link-btn-inline" onClick={() => setAuthView('signup')}>Create account</button></p>
          </div>
        )}

        {view === 'signup' && (
          <div className="auth-view">
            <h2 className="auth-title" id="authTitle">Create account</h2>
            <p className="auth-sub">Join styleHUb in a few seconds</p>
            <form onSubmit={onSignup} noValidate>
              <div className="auth-field">
                <label htmlFor="signupName">Full name</label>
                <input ref={firstInput} type="text" id="signupName" placeholder="Your name" autoComplete="name" maxLength={60} value={form.name} onChange={set('name')} />
              </div>
              <div className="auth-field">
                <label htmlFor="signupEmail">Email</label>
                <input type="email" id="signupEmail" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={set('email')} />
              </div>
              <div className="auth-field">
                <label htmlFor="signupPassword">Password</label>
                <input type="password" id="signupPassword" placeholder="At least 6 characters" autoComplete="new-password" value={form.password} onChange={set('password')} />
              </div>
              <div className="auth-field">
                <label htmlFor="signupConfirm">Confirm password</label>
                <input type="password" id="signupConfirm" placeholder="Repeat password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
              </div>
              <p className="auth-error" role="alert">{error}</p>
              <button type="submit" className="btn btn-dark auth-submit" disabled={busy}>{busy ? 'Creating account…' : 'Sign Up'}</button>
            </form>
            <p className="auth-switch">Already have an account? <button type="button" className="link-btn-inline" onClick={() => setAuthView('login')}>Login</button></p>
          </div>
        )}

        {view === 'profile' && user && (
          <div className="auth-view" id="viewProfile">
            <div className="auth-avatar">{user.name.charAt(0).toUpperCase()}</div>
            <h2 className="auth-title" id="authTitle">{user.name}</h2>
            <p className="auth-sub">{user.email}</p>
            <div className="profile-links">
              <Link to="/orders" onClick={closeAuth}>My Orders</Link>
              <Link to="/wishlist" onClick={closeAuth}>My Wishlist</Link>
              <Link to="/profile" onClick={closeAuth}>Profile &amp; Password</Link>
              {isAdmin && <Link to="/admin" onClick={closeAuth}>Admin Panel</Link>}
            </div>
            <button type="button" className="btn btn-dark auth-submit" onClick={onLogout}>Logout</button>
          </div>
        )}
      </div>
    </div>
  );
}
