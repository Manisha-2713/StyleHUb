import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ProductGrid, ProductGridSkeleton } from '../components/ProductCard.jsx';
import { ReturnIcon, ShieldIcon, SupportIcon, TruckIcon } from '../components/Icons.jsx';
import { usePageTitle } from '../components/Layout.jsx';

const U = (id, w) => `https://images.unsplash.com/photo-${id}?q=80&w=${w}&auto=format&fit=crop`;

const SLIDES = [
  { eyebrow: 'Trending Now', title: 'styleHUb', subtitle: 'Your One-Stop Fashion Destination', features: 'Trendy Clothes  |  Best Quality  |  Great Prices', cta: 'Shop Now', to: '/shop', img: U('1521572163474-6864f9cf17ab', 1200), alt: 'Fashion models wearing trending outfits', script: true },
  { eyebrow: 'New Season', title: 'Arrivals', subtitle: 'Fresh Styles Just Landed', features: 'Limited Stock  |  Free Delivery  |  New Drops Weekly', cta: 'Explore', to: '/new-arrivals', img: U('1490114538077-0a7f8cb49891', 1200), alt: 'New season fashion arrivals' },
  { eyebrow: 'Season Sale', title: 'Sale', subtitle: 'Up to 50% Off Storewide', features: 'Big Discounts  |  Top Brands  |  Shop Now', cta: 'Grab Deals', to: '/sale', img: U('1483985988355-763728e1935b', 1200), alt: 'Fashion sale collection' },
];

// Every circle now links somewhere (several were "#" before)
const CATEGORIES = [
  { name: 'Men', to: '/men', img: U('1618886614638-80e3c103d31a', 300) },
  { name: 'Women', to: '/women', img: U('1595777457583-95e059d581b8', 300) },
  { name: 'Footwear', to: '/shop?category=Footwear', img: U('1600185365483-26d7a4cc7519', 300) },
  { name: 'Bags', to: '/shop?category=Bags', img: U('1584917865442-de89df76afd3', 300) },
  { name: 'Watches', to: '/shop?category=Watches', img: U('1524805444758-089113d48a6d', 300) },
  { name: 'Accessories', to: '/accessories', img: U('1511499767150-a48a237f0083', 300) },
  { name: 'Winter Wear', to: '/shop?category=Winter%20Wear', img: U('1516762689617-e1cffcef479d', 300) },
  { name: 'Kids', to: '/shop?gender=Kids', img: U('1519238263530-99bdd11df2ea', 300) },
];

function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const timer = useRef();

  const go = useCallback((i) => setCurrent((i + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    clearInterval(timer.current);
    timer.current = setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 5000);
    return () => clearInterval(timer.current);
  }, [current]);

  return (
    <section className="hero" aria-roledescription="carousel" aria-label="Highlights">
      <button className="hero-arrow hero-arrow-left" aria-label="Previous slide" onClick={() => go(current - 1)}>&#10094;</button>
      <div className="hero-slides">
        {SLIDES.map((s, i) => (
          <div className={`hero-slide${i === current ? ' active' : ''}`} key={s.title} aria-hidden={i !== current}>
            <div className="hero-content">
              <p className="hero-eyebrow">{s.eyebrow}</p>
              {i === 0 ? <h1 className="hero-title">{s.title}</h1> : <h2 className="hero-title">{s.title}</h2>}
              <p className="hero-subtitle">{s.subtitle}</p>
              <p className="hero-features">{s.features}</p>
              <Link to={s.to} className="btn btn-dark" tabIndex={i === current ? 0 : -1}>{s.cta} <span className="arrow">&#8594;</span></Link>
            </div>
            <div className="hero-image">
              <img src={s.img} alt={s.alt} loading={i === 0 ? 'eager' : 'lazy'} />
              {s.script && <p className="hero-script">Dress<br />Your<br />Story</p>}
            </div>
          </div>
        ))}
      </div>
      <button className="hero-arrow hero-arrow-right" aria-label="Next slide" onClick={() => go(current + 1)}>&#10095;</button>
      <div className="hero-dots">
        {SLIDES.map((s, i) => (
          <button key={s.title} className={`hero-dot${i === current ? ' active' : ''}`} aria-label={`Go to slide ${i + 1}`} aria-current={i === current} onClick={() => go(i)} />
        ))}
      </div>
    </section>
  );
}

export function TrustStrip() {
  return (
    <section className="trust-strip">
      <div className="trust-item"><TruckIcon /><div><p className="trust-title">Free Shipping</p><p className="trust-sub">On Orders Above ₹999</p></div></div>
      <div className="trust-item"><ShieldIcon /><div><p className="trust-title">Cash on Delivery</p><p className="trust-sub">Pay When It Arrives</p></div></div>
      <div className="trust-item"><ReturnIcon /><div><p className="trust-title">Easy Returns</p><p className="trust-sub">7 Days Hassle Free</p></div></div>
      <div className="trust-item"><SupportIcon /><div><p className="trust-title">24/7 Support</p><p className="trust-sub">We're Here to Help</p></div></div>
    </section>
  );
}

export default function Home() {
  usePageTitle('');
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    api('/products?section=featured&limit=6', { signal: ctrl.signal })
      .then((d) => setProducts(d.products))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => ctrl.abort();
  }, []);

  return (
    <>
      <HeroSlider />
      <TrustStrip />

      <section className="category-section">
        <h2 className="section-title"><span className="line" />Shop by Category<span className="line" /></h2>
        <div className="category-grid">
          {CATEGORIES.map((c) => (
            <Link to={c.to} className="category-item" key={c.name}>
              <div className="category-circle"><img src={c.img} alt="" loading="lazy" /></div>
              <p className="category-name">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="featured-section" id="featured">
        <div className="featured-header">
          <h2 className="featured-title">Featured Products</h2>
          <Link to="/shop" className="view-all">View All <span className="arrow">&#8594;</span></Link>
        </div>
        {error && <p className="form-error">{error}</p>}
        {!products && !error && <ProductGridSkeleton count={6} />}
        {products && <ProductGrid products={products} />}
      </section>
    </>
  );
}
