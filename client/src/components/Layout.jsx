import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header, { Topbar } from './Header.jsx';
import Drawer from './Drawer.jsx';
import AuthModal from './AuthModal.jsx';
import SizePickerModal from './SizePicker.jsx';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function Footer() {
  return (
    <footer className="footer">
      <p>&copy; {new Date().getFullYear()} styleHUb. All rights reserved.</p>
    </footer>
  );
}

export default function Layout() {
  return (
    <>
      <Topbar />
      <Header />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
      <Drawer />
      <AuthModal />
      <SizePickerModal />
    </>
  );
}

/** Sets document.title for a page. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — styleHUb` : 'styleHUb — Fashion for Every You';
  }, [title]);
}
