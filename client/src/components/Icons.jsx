// SVG icons copied from the original styleHUb HTML
const HEART = 'M12 20s-7.5-4.6-10-9.3C.4 7.3 2 3.8 5.6 3.2 8 2.8 10 4 12 6c2-2 4-3.2 6.4-2.8 3.6.6 5.2 4.1 3.6 7.5C19.5 15.4 12 20 12 20z';
const CART = 'M3 4h2l2.4 12.4a2 2 0 002 1.6h8.2a2 2 0 002-1.6L21 8H6';

export const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
);

export const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
);

export const HeartIcon = ({ size = 21 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={HEART} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
);

// Card heart: fill/stroke come from the .wish-btn CSS
export const CardHeartIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={HEART} strokeWidth="1.8" strokeLinejoin="round" /></svg>
);

export const CartIcon = ({ size = 22, stroke = 1.8 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={CART} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" /><circle cx="10" cy="21" r="1.4" fill="currentColor" /><circle cx="18" cy="21" r="1.4" fill="currentColor" /></svg>
);

export const TruckIcon = () => (
  <svg className="trust-icon" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M2 8h11v8H2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M13 11h4l4 3v2h-8z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="17.5" cy="18" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

export const ShieldIcon = () => (
  <svg className="trust-icon" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.5 12l2.3 2.3L15.5 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const ReturnIcon = () => (
  <svg className="trust-icon" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 4l16 16M4 4v6h6M20 20v-6h-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const SupportIcon = () => (
  <svg className="trust-icon" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M4 14v-2a8 8 0 0116 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><rect x="2.5" y="13" width="4" height="6" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="17.5" y="13" width="4" height="6" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

export const FilterIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 5h18M6 12h12M10 19h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
);
