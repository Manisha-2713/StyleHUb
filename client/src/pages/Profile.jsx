import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { usePageTitle } from '../components/Layout.jsx';
import { formatDate } from '../utils/format.js';

/** Account page. `embedded` renders it inside the admin panel (/admin/profile). */
export default function Profile({ embedded = false }) {
  usePageTitle('My Profile');
  const { user, updateProfile, logout, isAdmin } = useAuth();
  const { toast } = useUI();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [nameMsg, setNameMsg] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [emailForm, setEmailForm] = useState({ email: '', password: '' });
  const [emailMsg, setEmailMsg] = useState('');
  const [busy, setBusy] = useState('');

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setNameMsg('Please enter your name.');
    setBusy('name');
    try {
      await updateProfile({ name: name.trim() });
      setNameMsg('');
      toast('Profile updated');
    } catch (err) {
      setNameMsg(err.message);
    } finally {
      setBusy('');
    }
  };

  const saveEmail = async (e) => {
    e.preventDefault();
    const email = emailForm.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setEmailMsg('Please enter a valid email.');
    if (email === user.email) return setEmailMsg('That is already your email.');
    if (!emailForm.password) return setEmailMsg('Enter your current password to confirm.');
    setBusy('email');
    try {
      await updateProfile({ email, currentPassword: emailForm.password });
      setEmailForm({ email: '', password: '' });
      setEmailMsg('');
      toast('Email updated');
    } catch (err) {
      setEmailMsg(err.message);
    } finally {
      setBusy('');
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.next.length < 6) return setPwMsg('New password must be at least 6 characters.');
    if (pw.next !== pw.confirm) return setPwMsg('New passwords do not match.');
    setBusy('pw');
    try {
      await updateProfile({ currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg('');
      toast('Password changed');
    } catch (err) {
      setPwMsg(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className={embedded ? 'admin-profile' : 'page-wrap narrow'}>
      <h1 className={embedded ? 'admin-title' : 'page-title'}>{embedded ? 'Admin profile' : 'My Profile'}</h1>
      <div className="card profile-card">
        <div className="auth-avatar">{user.name.charAt(0).toUpperCase()}</div>
        <p className="profile-email">{user.email}</p>
        <p className="order-date">Member since {formatDate(user.createdAt)}</p>
        <div className="profile-links">
          <Link to="/orders">My Orders</Link>
          <Link to="/wishlist">My Wishlist</Link>
          {isAdmin && <Link to="/admin">Admin Panel</Link>}
        </div>
      </div>

      <form className="card" onSubmit={saveName} noValidate>
        <h2 className="card-title">Personal details</h2>
        <div className="field">
          <label htmlFor="pName">Full name</label>
          <input id="pName" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </div>
        <p className="form-error" role="alert">{nameMsg}</p>
        <button type="submit" className="btn btn-dark" disabled={busy === 'name' || name.trim() === user.name}>Save</button>
      </form>

      <form className="card" onSubmit={saveEmail} noValidate>
        <h2 className="card-title">Change email</h2>
        <p className="muted-text card-note">Currently <strong>{user.email}</strong>. You'll use the new email to log in.</p>
        <div className="row2">
          <div className="field">
            <label htmlFor="pEmail">New email</label>
            <input id="pEmail" type="email" autoComplete="email" value={emailForm.email} onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pEmailPw">Current password</label>
            <input id="pEmailPw" type="password" autoComplete="current-password" value={emailForm.password} onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })} />
          </div>
        </div>
        <p className="form-error" role="alert">{emailMsg}</p>
        <button type="submit" className="btn btn-dark" disabled={busy === 'email' || !emailForm.email}>Update email</button>
      </form>

      <form className="card" onSubmit={savePassword} noValidate>
        <h2 className="card-title">Change password</h2>
        <div className="field">
          <label htmlFor="pCur">Current password</label>
          <input id="pCur" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        </div>
        <div className="row2">
          <div className="field">
            <label htmlFor="pNew">New password</label>
            <input id="pNew" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pConf">Confirm new password</label>
            <input id="pConf" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
        </div>
        <p className="form-error" role="alert">{pwMsg}</p>
        <button type="submit" className="btn btn-dark" disabled={busy === 'pw' || !pw.current || !pw.next}>Change password</button>
      </form>

      <button type="button" className="btn btn-outline danger" onClick={() => { navigate('/'); logout(); toast('You have been logged out'); }}>Logout</button>
    </div>
  );
}
