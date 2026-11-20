import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { ProductGrid } from '../components/ProductCard.jsx';
import { usePageTitle } from '../components/Layout.jsx';

export default function Wishlist() {
  usePageTitle('My Wishlist');
  const { wishlist } = useShop();

  if (!wishlist.length) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Your wishlist is empty</h1>
        <p className="empty-sub">Tap the heart on any product to save it here.</p>
        <Link to="/shop" className="btn btn-dark">Explore Products <span className="arrow">&#8594;</span></Link>
      </div>
    );
  }

  return (
    <section className="featured-section page-top">
      <div className="featured-header">
        <h1 className="featured-title">My Wishlist</h1>
        <p className="result-count">{wishlist.length} item{wishlist.length !== 1 ? 's' : ''}</p>
      </div>
      <ProductGrid products={wishlist} />
    </section>
  );
}
