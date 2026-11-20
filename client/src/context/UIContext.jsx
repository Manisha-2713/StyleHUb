import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [toastMsg, setToastMsg] = useState('');
  const [toastShown, setToastShown] = useState(false);
  const timer = useRef();

  const [drawer, setDrawer] = useState(null); // 'cart' | 'wishlist' | null
  const [authView, setAuthView] = useState(null); // 'login' | 'signup' | 'profile' | null
  const [sizePickerProduct, setSizePickerProduct] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const afterLogin = useRef(null);

  const toast = useCallback((message) => {
    setToastMsg(message);
    setToastShown(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastShown(false), 2200);
  }, []);

  /** Opens the login popup; `then` runs after a successful login/sign-up. */
  const openAuth = useCallback((view = 'login', then = null) => {
    afterLogin.current = then;
    setAuthView(view);
  }, []);

  const closeAuth = useCallback(() => setAuthView(null), []);

  const runAfterLogin = useCallback(() => {
    const fn = afterLogin.current;
    afterLogin.current = null;
    if (fn) fn();
  }, []);

  // Lock page scroll while any overlay is open (fixes the old scroll-lock conflicts)
  const anyOverlay = Boolean(drawer || authView || sizePickerProduct || menuOpen);
  useEffect(() => {
    document.body.style.overflow = anyOverlay ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [anyOverlay]);

  // Escape closes the top-most overlay
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (sizePickerProduct) setSizePickerProduct(null);
      else if (authView) setAuthView(null);
      else if (drawer) setDrawer(null);
      else setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, authView, sizePickerProduct]);

  const value = useMemo(() => ({
    toast,
    drawer, openDrawer: (d) => { setMenuOpen(false); setDrawer(d); }, closeDrawer: () => setDrawer(null),
    authView, openAuth, closeAuth, setAuthView, runAfterLogin,
    sizePickerProduct, openSizePicker: setSizePickerProduct, closeSizePicker: () => setSizePickerProduct(null),
    menuOpen, setMenuOpen,
  }), [toast, drawer, authView, openAuth, closeAuth, runAfterLogin, sizePickerProduct, menuOpen]);

  return (
    <UIContext.Provider value={value}>
      {children}
      <div className={`toast${toastShown ? ' show' : ''}`} role="status" aria-live="polite">{toastMsg}</div>
    </UIContext.Provider>
  );
}

export const useUI = () => useContext(UIContext);
