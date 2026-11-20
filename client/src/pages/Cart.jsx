import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { BillSummary, CartLine } from '../components/Drawer.jsx';
import { usePageTitle } from '../components/Layout.jsx';

export default function Cart() {
  usePageTitle('My Cart');
  const { cartItems, totals } = useShop();
  const navigate = useNavigate();
  const blocked = cartItems.some((i) => !i.inStock);

  if (!cartItems.length) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Your cart is empty</h1>
        <p className="empty-sub">Add some products and they will show up here.</p>
        <Link to="/shop" className="btn btn-dark">Start Shopping <span className="arrow">&#8594;</span></Link>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <h1 className="page-title">My Cart <span className="title-count">({totals.count} item{totals.count !== 1 ? 's' : ''})</span></h1>
      <div className="two-col">
        <section className="card">
          {cartItems.map((item) => <CartLine key={item.id} item={item} />)}
        </section>
        <aside className="card summary-card">
          <h2 className="card-title">Price Details</h2>
          <BillSummary totals={totals} />
          {blocked && <p className="stock-warning">Some items are out of stock. Change the size or remove them to continue.</p>}
          <button type="button" className="btn btn-dark drawer-btn" disabled={blocked} onClick={() => navigate('/checkout')}>Place Order</button>
        </aside>
      </div>
    </div>
  );
}
