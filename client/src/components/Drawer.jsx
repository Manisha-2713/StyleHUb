import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { FREE_SHIPPING_ABOVE, rupee } from '../utils/format.js';

export function CartLine({ item, onNavigate }) {
  const { updateCartItem, removeCartItem } = useShop();
  return (
    <div className="drawer-item">
      <Link to={`/product/${item.slug}`} onClick={onNavigate}><img src={item.image} alt={item.name} /></Link>
      <div className="drawer-item-info">
        <Link to={`/product/${item.slug}`} className="drawer-item-name" onClick={onNavigate}>{item.name}</Link>
        <p className="drawer-item-price">
          {rupee(item.price)}
          {item.oldPrice > item.price && <span className="drawer-item-old">{rupee(item.oldPrice)}</span>}
        </p>
        <div className="drawer-item-controls">
          {item.sizes.length > 1 ? (
            <label className="size-select">
              <span>Size</span>
              <select value={item.size} onChange={(e) => updateCartItem(item.id, { size: e.target.value })} aria-label={`Size for ${item.name}`}>
                {item.sizes.map((s) => (
                  <option key={s.label} value={s.label} disabled={s.stock === 0 && s.label !== item.size}>
                    {s.label}{s.stock === 0 ? ' (sold out)' : ''}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="size-tag">{item.size}</span>
          )}
          <div className="qty">
            <button type="button" aria-label="Decrease quantity" onClick={() => (item.qty <= 1 ? removeCartItem(item.id) : updateCartItem(item.id, { qty: item.qty - 1 }))}>&minus;</button>
            <span aria-live="polite">{item.qty}</span>
            <button type="button" aria-label="Increase quantity" disabled={item.qty >= Math.min(10, item.stock)} onClick={() => updateCartItem(item.id, { qty: item.qty + 1 })}>+</button>
          </div>
        </div>
        {!item.inStock && (
          <p className="stock-warning">{item.stock === 0 ? 'Out of stock in this size' : `Only ${item.stock} left in this size`}</p>
        )}
      </div>
      <div className="drawer-item-side">
        <p className="drawer-item-total">{rupee(item.price * item.qty)}</p>
        <button type="button" className="drawer-remove" onClick={() => removeCartItem(item.id)}>Remove</button>
      </div>
    </div>
  );
}

export function BillSummary({ totals }) {
  return (
    <>
      <div className="bill-row"><span>Price ({totals.count} item{totals.count !== 1 ? 's' : ''})</span><span>{rupee(totals.mrp)}</span></div>
      <div className="bill-row bill-discount"><span>Discount</span><span>− {rupee(totals.discount)}</span></div>
      <div className="bill-row"><span>Shipping</span><span>{totals.shipping === 0 ? 'FREE' : rupee(totals.shipping)}</span></div>
      <div className="bill-row bill-total"><span>Total Amount</span><span>{rupee(totals.total)}</span></div>
      {totals.discount > 0 && <p className="bill-save">You save {rupee(totals.discount)} on this order</p>}
      {totals.shipping > 0 && <p className="bill-note">Add items worth {rupee(FREE_SHIPPING_ABOVE - totals.subtotal)} more for free shipping</p>}
    </>
  );
}

export default function Drawer() {
  const { drawer, closeDrawer, toast, openSizePicker } = useUI();
  const { cartItems, totals, wishlist, toggleWishlist, addToCart } = useShop();
  const navigate = useNavigate();
  const open = Boolean(drawer);
  const isCart = drawer === 'cart';

  const goCheckout = () => {
    closeDrawer();
    navigate('/checkout');
  };

  const moveToCart = async (p) => {
    const inStock = p.sizes.filter((s) => s.stock > 0);
    if (!inStock.length) { toast('This product is sold out'); return; }
    if (p.sizes.length === 1) {
      try {
        await addToCart(p, inStock[0].label);
        await toggleWishlist(p);
      } catch (err) { toast(err.message); }
    } else {
      openSizePicker({ ...p, removeFromWishlistOnAdd: true });
    }
  };

  return (
    <>
      <div className={`drawer-overlay${open ? ' open' : ''}`} onClick={closeDrawer} />
      <aside className={`drawer${open ? ' open' : ''}`} aria-hidden={!open} aria-label={isCart ? 'Cart' : 'Wishlist'} inert={open ? undefined : ''}>
        <div className="drawer-head">
          <h2 className="drawer-title">{isCart ? `My Cart (${totals.count})` : `My Wishlist (${wishlist.length})`}</h2>
          <button type="button" className="drawer-close" aria-label="Close" onClick={closeDrawer}>&times;</button>
        </div>

        <div className="drawer-body">
          {isCart && cartItems.length === 0 && (
            <div className="drawer-empty">
              <p className="drawer-empty-title">Your cart is empty</p>
              <p className="drawer-empty-sub">Add some products and they will show up here.</p>
            </div>
          )}
          {isCart && cartItems.map((item) => <CartLine key={item.id} item={item} onNavigate={closeDrawer} />)}

          {!isCart && wishlist.length === 0 && (
            <div className="drawer-empty">
              <p className="drawer-empty-title">Your wishlist is empty</p>
              <p className="drawer-empty-sub">Tap the heart on any product to save it here.</p>
            </div>
          )}
          {!isCart && wishlist.map((p) => (
            <div className="drawer-item" key={p.id}>
              <Link to={`/product/${p.slug}`} onClick={closeDrawer}><img src={p.images[0]} alt={p.name} /></Link>
              <div className="drawer-item-info">
                <Link to={`/product/${p.slug}`} className="drawer-item-name" onClick={closeDrawer}>{p.name}</Link>
                <p className="drawer-item-price">
                  {rupee(p.price)}
                  {p.oldPrice > p.price && <span className="drawer-item-old">{rupee(p.oldPrice)}</span>}
                </p>
                <button type="button" className="drawer-move" onClick={() => moveToCart(p)}>Move to Cart</button>
              </div>
              <div className="drawer-item-side">
                <button type="button" className="drawer-remove" onClick={() => toggleWishlist(p)}>Remove</button>
              </div>
            </div>
          ))}
        </div>

        {isCart && cartItems.length > 0 && (
          <div className="drawer-foot">
            <BillSummary totals={totals} />
            <button type="button" className="btn btn-dark drawer-btn" onClick={goCheckout}>Place Order</button>
            <Link to="/cart" className="drawer-link" onClick={closeDrawer}>View full cart</Link>
          </div>
        )}
        {!isCart && wishlist.length > 0 && (
          <div className="drawer-foot">
            <Link to="/wishlist" className="btn btn-dark drawer-btn" onClick={closeDrawer}>View Wishlist</Link>
          </div>
        )}
      </aside>
    </>
  );
}
