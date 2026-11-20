import { useEffect, useState } from 'react';
import { useShop } from '../context/ShopContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { rupee } from '../utils/format.js';

/** Size chips (used in the popup and on the product page). */
export function SizeChips({ sizes, value, onChange }) {
  return (
    <div className="size-chips" role="radiogroup" aria-label="Select size">
      {sizes.map((s) => {
        const out = s.stock === 0;
        return (
          <button
            key={s.label}
            type="button"
            role="radio"
            aria-checked={value === s.label}
            className={`size-chip${value === s.label ? ' selected' : ''}${out ? ' out' : ''}`}
            disabled={out}
            onClick={() => onChange(s.label)}
            title={out ? 'Sold out' : s.stock <= 3 ? `Only ${s.stock} left` : undefined}
          >
            {s.label}
            {!out && s.stock <= 3 && <span className="size-left">{s.stock} left</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Popup that asks for a size when "add to cart" is clicked on a card. */
export default function SizePickerModal() {
  const { sizePickerProduct: p, closeSizePicker, toast } = useUI();
  const { addToCart, toggleWishlist } = useShop();
  const [size, setSize] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setSize(''); setError(''); }, [p]);

  const onAdd = async () => {
    if (!size) return setError('Please select a size');
    setBusy(true);
    try {
      await addToCart(p, size);
      if (p.removeFromWishlistOnAdd) await toggleWishlist(p);
      closeSizePicker();
    } catch (err) {
      setError(err.message);
      toast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`auth-overlay${p ? ' open' : ''}`} onClick={(e) => e.target === e.currentTarget && closeSizePicker()} aria-hidden={!p}>
      {p && (
        <div className="auth-modal size-modal" role="dialog" aria-modal="true" aria-labelledby="sizeTitle">
          <button type="button" className="auth-close" aria-label="Close" onClick={closeSizePicker}>&times;</button>
          <div className="size-modal-head">
            <img src={p.images[0]} alt="" />
            <div>
              <h2 className="auth-title" id="sizeTitle">{p.name}</h2>
              <p className="size-modal-price">
                <strong>{rupee(p.price)}</strong>
                {p.oldPrice > p.price && <><span className="price-old">{rupee(p.oldPrice)}</span><span className="pdp-off">{p.discountPercent}% OFF</span></>}
              </p>
            </div>
          </div>
          <p className="size-label">Select size</p>
          <SizeChips sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setError(''); }} />
          <p className="auth-error" role="alert">{error}</p>
          <button type="button" className="btn btn-dark auth-submit" onClick={onAdd} disabled={busy}>
            {busy ? 'Adding…' : 'Add to Cart'}
          </button>
        </div>
      )}
    </div>
  );
}
