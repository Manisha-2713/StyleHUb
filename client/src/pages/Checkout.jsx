import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { BillSummary } from '../components/Drawer.jsx';
import { PageLoader } from '../components/RequireAuth.jsx';
import { usePageTitle } from '../components/Layout.jsx';
import { rupee } from '../utils/format.js';

const ADDRESS_KEY = 'stylehub_last_address';
const EMPTY = { fullName: '', phone: '', pincode: '', addressLine: '', city: '', state: '' };

function loadAddress(name) {
  try {
    return { ...EMPTY, fullName: name || '', ...(JSON.parse(localStorage.getItem(ADDRESS_KEY)) || {}) };
  } catch {
    return { ...EMPTY, fullName: name || '' };
  }
}

function validate(a) {
  if (!a.fullName.trim()) return 'Please enter your name.';
  if (!/^[6-9]\d{9}$/.test(a.phone)) return 'Enter a valid 10 digit mobile number.';
  if (!/^[1-9]\d{5}$/.test(a.pincode)) return 'Enter a valid 6 digit pincode.';
  if (a.addressLine.trim().length < 10) return 'Please enter your full address (house no, street, area).';
  if (!a.city.trim()) return 'Please enter your city.';
  if (!a.state.trim()) return 'Please enter your state.';
  return '';
}

export default function Checkout() {
  usePageTitle('Checkout');
  const { user } = useAuth();
  const { cartItems, totals, syncing, refreshCart, clearLocalCart } = useShop();
  const [address, setAddress] = useState(() => loadAddress(user?.name));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [loaded, setLoaded] = useState(false);

  // Always show fresh server prices/stock before ordering
  useEffect(() => {
    refreshCart().catch((err) => setError(err.message)).finally(() => setLoaded(true));
  }, [refreshCart]);

  // Digits-only fields: strip spaces/dashes first, then trim (so a pasted "+91 98765 43210" works)
  const set = (k, maxDigits = 0) => (e) => {
    let v = e.target.value;
    if (maxDigits) {
      v = v.replace(/\D/g, '');
      if (k === 'phone' && v.length > 10 && v.startsWith('91')) v = v.slice(2);
      v = v.slice(0, maxDigits);
    }
    setAddress((a) => ({ ...a, [k]: v }));
    setError('');
  };

  const placeOrder = async () => {
    const err = validate(address);
    if (err) return setError(err);
    setBusy(true);
    setError('');
    try {
      const { order } = await api('/orders', { method: 'POST', body: { address, paymentMethod: 'COD' } });
      try { localStorage.setItem(ADDRESS_KEY, JSON.stringify(address)); } catch { /* ignore */ }
      clearLocalCart();
      setPlaced(order);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e.message);
      refreshCart().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  if (placed) {
    return (
      <div className="empty-state success">
        <div className="tick" aria-hidden="true">✓</div>
        <h1 className="empty-title">Order placed successfully!</h1>
        <p className="empty-sub">
          Order ID: <strong>{placed.orderNumber}</strong> • {rupee(placed.amounts.total)} • Pay on delivery
        </p>
        <div className="empty-actions">
          <Link to={`/orders/${placed._id}`} className="btn btn-dark">View Order</Link>
          <Link to="/shop" className="btn btn-outline">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  if (!loaded || syncing) return <PageLoader />;

  if (!cartItems.length) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Your cart is empty</h1>
        <p className="empty-sub">Add some products before checking out.</p>
        <Link to="/shop" className="btn btn-dark">Continue Shopping</Link>
      </div>
    );
  }

  const blocked = cartItems.some((i) => !i.inStock);

  return (
    <div className="page-wrap">
      <div className="checkout-head">
        <h1 className="page-title">Checkout</h1>
        <span className="pay-secure">🔒 Secure Checkout</span>
      </div>
      <div className="two-col">
        <section>
          <div className="card">
            <h2 className="card-title">Delivery Address</h2>
            <div className="field">
              <label htmlFor="fName">Full name</label>
              <input id="fName" type="text" autoComplete="name" maxLength={60} value={address.fullName} onChange={set('fullName')} placeholder="Your name" />
            </div>
            <div className="row2">
              <div className="field">
                <label htmlFor="fPhone">Mobile number</label>
                <input id="fPhone" type="tel" inputMode="numeric" autoComplete="tel-national" value={address.phone} onChange={set('phone', 10)} placeholder="10 digit number" />
              </div>
              <div className="field">
                <label htmlFor="fPin">Pincode</label>
                <input id="fPin" type="text" inputMode="numeric" autoComplete="postal-code" value={address.pincode} onChange={set('pincode', 6)} placeholder="6 digit pincode" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="fAddress">Address</label>
              <textarea id="fAddress" rows={3} maxLength={300} autoComplete="street-address" value={address.addressLine} onChange={set('addressLine')} placeholder="House no, building, street, area" />
            </div>
            <div className="row2">
              <div className="field">
                <label htmlFor="fCity">City</label>
                <input id="fCity" type="text" autoComplete="address-level2" maxLength={60} value={address.city} onChange={set('city')} placeholder="City" />
              </div>
              <div className="field">
                <label htmlFor="fState">State</label>
                <input id="fState" type="text" autoComplete="address-level1" maxLength={60} value={address.state} onChange={set('state')} placeholder="State" />
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Payment Method</h2>
            <label className="method selected">
              <input type="radio" name="pm" value="COD" checked readOnly /> Cash on Delivery
            </label>
            <p className="method-note">Pay in cash when your order is delivered.</p>
          </div>
        </section>

        <aside className="card summary-card">
          <h2 className="card-title">Order Summary</h2>
          {cartItems.map((i) => (
            <div className="summary-item" key={i.id}>
              <img src={i.image} alt="" />
              <div>
                <p className="summary-name">{i.name}</p>
                <p>Size: {i.size} • Qty: {i.qty} • {rupee(i.price * i.qty)}</p>
                {!i.inStock && <p className="stock-warning">{i.stock === 0 ? 'Out of stock' : `Only ${i.stock} left`}</p>}
              </div>
            </div>
          ))}
          <BillSummary totals={totals} />
          <p className="form-error" role="alert">{error}</p>
          {blocked && <p className="stock-warning">Update your <Link to="/cart">cart</Link> to remove out-of-stock items.</p>}
          <button type="button" className="btn btn-dark drawer-btn" onClick={placeOrder} disabled={busy || blocked}>
            {busy ? 'Placing order…' : `Place Order • ${rupee(totals.total)}`}
          </button>
        </aside>
      </div>
    </div>
  );
}
