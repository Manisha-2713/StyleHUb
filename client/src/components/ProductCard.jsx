import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { rupee, stars } from '../utils/format.js';
import { CardHeartIcon, CartIcon } from './Icons.jsx';

const availableSizes = (p) => p.sizes.filter((s) => s.stock > 0);

/** Same markup + classes as the original site's product cards. */
export default function ProductCard({ product: p, badgeMode = 'default' }) {
  const { addToCart, isWishlisted, toggleWishlist } = useShop();
  const { openSizePicker, toast } = useUI();
  const soldOut = availableSizes(p).length === 0;
  const liked = isWishlisted(p.id);

  let badge = null;
  if (soldOut) badge = <span className="product-badge">Sold out</span>;
  else if (badgeMode === 'sale') badge = <span className="product-badge sale">{p.discountPercent}% OFF</span>;
  else if (badgeMode === 'new') badge = <span className="product-badge">New</span>;
  else if (p.badge) badge = <span className={`product-badge${p.badge === 'Sale' ? ' sale' : ''}`}>{p.badge}</span>;

  const onAdd = async () => {
    const sizes = availableSizes(p);
    if (p.sizes.length === 1 && sizes.length === 1) {
      try { await addToCart(p, sizes[0].label); } catch (err) { toast(err.message); }
    } else {
      openSizePicker(p);
    }
  };

  return (
    <div className={`product-card${soldOut ? ' is-sold-out' : ''}`}>
      <div className="product-media">
        {badge}
        <Link to={`/product/${p.slug}`} className="product-media-link" aria-label={p.name} tabIndex={-1}>
          <img src={p.images[0]} alt={p.name} loading="lazy" />
        </Link>
        <button
          type="button"
          className={`wish-btn${liked ? ' active' : ''}`}
          aria-label={liked ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          aria-pressed={liked}
          onClick={() => toggleWishlist(p)}
        >
          <CardHeartIcon />
        </button>
      </div>
      <div className="product-info">
        {p.brand && <p className="product-brand">{p.brand}</p>}
        <Link to={`/product/${p.slug}`} className="product-name">{p.name}</Link>
        <p className="product-rating"><span className="stars" aria-hidden="true">{stars(p.rating)}</span> ({p.rating})</p>
        <div className="product-footer">
          <div className="product-price">
            <span className="price-now">{rupee(p.price)}</span>
            {p.oldPrice > p.price && <span className="price-old">{rupee(p.oldPrice)}</span>}
          </div>
          <button
            type="button"
            className="add-cart-btn"
            aria-label={soldOut ? `${p.name} is sold out` : `Add ${p.name} to cart`}
            disabled={soldOut}
            onClick={onAdd}
          >
            <CartIcon size={16} stroke={2} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, badgeMode, empty }) {
  if (!products.length) return empty || null;
  return (
    <div className="product-grid">
      {products.map((p) => <ProductCard key={p.id} product={p} badgeMode={badgeMode} />)}
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div className="product-card skeleton-card" key={i}>
          <div className="product-media skeleton" />
          <div className="product-info">
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        </div>
      ))}
    </div>
  );
}
