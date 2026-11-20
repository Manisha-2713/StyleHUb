import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { CartIcon, HeartIcon, SearchIcon, UserIcon } from './Icons.jsx';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/men', label: 'Men' },
  { to: '/women', label: 'Women' },
  { to: '/accessories', label: 'Accessories' },
  { to: '/new-arrivals', label: 'New Arrivals' },
  { to: '/sale', label: 'Sale' },
];

export function Topbar() {
  return (
    <div className="topbar">
      <div className="topbar-inner">
        <span className="topbar-item">🚚 Free Shipping on Orders Above ₹999</span>
        <span className="topbar-item topbar-center">🏷️ Big Fashion. Better Prices.</span>
        <span className="topbar-item">❤️ Easy Returns | 7 Days</span>
      </div>
    </div>
  );
}

export default function Header() {
  const { user, isAdmin } = useAuth();
  const { totals, wishlist } = useShop();
  const { openDrawer, openAuth, menuOpen, setMenuOpen } = useUI();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');

  // Keep the box in sync with the search page URL
  useEffect(() => {
    setQuery(location.pathname === '/search' ? params.get('q') || '' : '');
  }, [location.pathname, params]);

  // Close the mobile menu on navigation and when growing past the mobile breakpoint
  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search, setMenuOpen]);
  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 1024) setMenuOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setMenuOpen]);

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          <span className="logo-text">'styleHUb'</span>
          <span className="logo-tagline">Fashion for Every You</span>
        </Link>

        <button
          className={`hamburger${menuOpen ? ' open' : ''}`}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="mainNav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span /><span /><span />
        </button>

        <nav className={`nav${menuOpen ? ' open' : ''}`} id="mainNav">
          <ul className="nav-list">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>{n.label}</NavLink>
              </li>
            ))}
            {isAdmin && (
              <li>
                <NavLink to="/admin" className={({ isActive }) => `nav-link nav-admin${isActive ? ' active' : ''}`}>Admin</NavLink>
              </li>
            )}
          </ul>

          <form className="nav-search" role="search" onSubmit={onSearch}>
            <input
              type="search"
              placeholder="Search for products..."
              aria-label="Search for products"
              value={query}
              maxLength={80}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" aria-label="Search"><SearchIcon /></button>
          </form>

          <div className="nav-icons">
            <button
              type="button"
              className={`icon-btn${user ? ' logged-in' : ''}`}
              aria-label={user ? `Account: ${user.name}` : 'Login or sign up'}
              title={user ? user.name : undefined}
              onClick={() => openAuth(user ? 'profile' : 'login')}
            >
              {user ? <span className="user-initial">{user.name.charAt(0).toUpperCase()}</span> : <UserIcon />}
            </button>
            <button
              type="button"
              className={`icon-btn${wishlist.length ? ' wishlisted' : ''}`}
              aria-label={`Wishlist (${wishlist.length} items)`}
              onClick={() => openDrawer('wishlist')}
            >
              <HeartIcon />
              {wishlist.length > 0 && <span className="cart-count">{wishlist.length}</span>}
            </button>
            <button
              type="button"
              className="icon-btn cart-btn"
              aria-label={`Cart (${totals.count} items)`}
              onClick={() => openDrawer('cart')}
            >
              <CartIcon />
              <span className="cart-count">{totals.count}</span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
