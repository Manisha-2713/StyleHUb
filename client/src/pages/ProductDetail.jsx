import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { ProductGrid } from '../components/ProductCard.jsx';
import { SizeChips } from '../components/SizePicker.jsx';
import { CartIcon, HeartIcon } from '../components/Icons.jsx';
import { usePageTitle } from '../components/Layout.jsx';
import { rupee, stars } from '../utils/format.js';
import NotFound from './NotFound.jsx';

const SECTION_LINK = { Men: '/men', Women: '/women' };

export default function ProductDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ok | notfound | error
  const [error, setError] = useState('');
  const [size, setSize] = useState('');
  const [sizeError, setSizeError] = useState('');
  const [activeImg, setActiveImg] = useState(0);
  const [busy, setBusy] = useState(false);
  const { addToCart, isWishlisted, toggleWishlist, cartItems } = useShop();
  const { toast, openDrawer } = useUI();
  usePageTitle(data?.product?.name);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus('loading');
    setSize('');
    setSizeError('');
    setActiveImg(0);
    api(`/products/${encodeURIComponent(slug)}`, { signal: ctrl.signal })
      .then((d) => {
        setData(d);
        setStatus('ok');
        const inStock = d.product.sizes.filter((s) => s.stock > 0);
        if (d.product.sizes.length === 1 && inStock.length === 1) setSize(inStock[0].label);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setStatus(err.status === 404 ? 'notfound' : 'error');
        setError(err.message);
      });
    return () => ctrl.abort();
  }, [slug]);

  if (status === 'notfound') return <NotFound message="This product is no longer available." />;
  if (status === 'error') return <div className="page-narrow"><p className="form-error">{error}</p></div>;
  if (status === 'loading' || !data) {
    return (
      <section className="pdp">
        <div className="pdp-gallery skeleton" style={{ aspectRatio: '1 / 1' }} />
        <div className="pdp-info"><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line short" /></div>
      </section>
    );
  }

  const { product: p, similar } = data;
  const soldOut = p.sizes.every((s) => s.stock === 0);
  const liked = isWishlisted(p.id);
  const inCart = cartItems.some((i) => i.productId === p.id && i.size === size);
  const sectionLink = SECTION_LINK[p.gender];

  const onAdd = async () => {
    if (!size) {
      setSizeError('Please select a size');
      return;
    }
    if (inCart) {
      openDrawer('cart');
      return;
    }
    setBusy(true);
    try {
      await addToCart(p, size);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="page-banner pdp-crumbs">
        <p className="breadcrumb">
          <Link to="/">Home</Link> <span>/</span>{' '}
          {sectionLink ? <><Link to={sectionLink}>{p.gender}</Link> <span>/</span>{' '}</> : null}
          <Link to={`/shop?category=${encodeURIComponent(p.category)}`}>{p.category}</Link> <span>/</span> {p.name}
        </p>
      </section>

      <section className="pdp">
        <div className="pdp-gallery">
          <div className="pdp-main-img">
            {p.badge && !soldOut && <span className={`product-badge${p.badge === 'Sale' ? ' sale' : ''}`}>{p.badge}</span>}
            {soldOut && <span className="product-badge">Sold out</span>}
            <img src={p.images[activeImg] || p.images[0]} alt={p.name} />
          </div>
          {p.images.length > 1 && (
            <div className="pdp-thumbs">
              {p.images.map((src, i) => (
                <button type="button" key={src} className={i === activeImg ? 'active' : ''} onClick={() => setActiveImg(i)} aria-label={`Show image ${i + 1}`}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp-info">
          {p.brand && <p className="pdp-brand">{p.brand}</p>}
          <h1 className="pdp-name">{p.name}</h1>
          <p className="pdp-category">{p.gender} · {p.category}</p>
          <p className="product-rating pdp-rating"><span className="stars" aria-hidden="true">{stars(p.rating)}</span> {p.rating} rating</p>

          <div className="pdp-price">
            <span className="pdp-now">{rupee(p.price)}</span>
            {p.oldPrice > p.price && (
              <>
                <span className="pdp-mrp">MRP <s>{rupee(p.oldPrice)}</s></span>
                <span className="pdp-off">({p.discountPercent}% OFF)</span>
              </>
            )}
          </div>
          <p className="pdp-tax">Inclusive of all taxes</p>

          <div className="pdp-sizes">
            <p className="size-label">{p.sizes.length === 1 ? 'Size' : 'Select size'}</p>
            <SizeChips sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setSizeError(''); }} />
            <p className="auth-error" role="alert">{sizeError}</p>
          </div>

          <div className="pdp-actions">
            <button type="button" className="btn btn-dark pdp-add" onClick={onAdd} disabled={soldOut || busy}>
              <CartIcon size={18} stroke={2} />
              {soldOut ? 'Sold Out' : inCart ? 'Go to Cart' : busy ? 'Adding…' : 'Add to Cart'}
            </button>
            <button type="button" className={`btn btn-outline pdp-wish${liked ? ' active' : ''}`} onClick={() => toggleWishlist(p)} aria-pressed={liked}>
              <HeartIcon size={18} /> {liked ? 'Wishlisted' : 'Wishlist'}
            </button>
          </div>

          <ul className="pdp-perks">
            <li>🚚 Free delivery on orders above ₹999</li>
            <li>💵 Cash on Delivery available</li>
            <li>↩️ Easy 7 day returns &amp; exchanges</li>
            <li>✅ 100% original products</li>
          </ul>

          {p.description && (
            <div className="pdp-desc">
              <h2>Product details</h2>
              <p>{p.description}</p>
            </div>
          )}
        </div>
      </section>

      {similar.length > 0 && (
        <section className="featured-section">
          <div className="featured-header"><h2 className="featured-title">Similar Products</h2></div>
          <ProductGrid products={similar} />
        </section>
      )}
    </>
  );
}
