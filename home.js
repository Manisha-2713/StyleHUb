/* =========================================================
   styleHUb — home.js
   Homepage-only logic: hero slider, category grid, featured
   products. Requires common.js to be loaded first.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ---------------------------------------------------------
     HERO SLIDER
  --------------------------------------------------------- */
  const slides = document.querySelectorAll('.hero-slide');
  const dotsWrap = document.getElementById('heroDots');
  const prevBtn = document.getElementById('heroPrev');
  const nextBtn = document.getElementById('heroNext');
  let currentSlide = 0;
  let slideTimer;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.classList.add('hero-dot');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    if (i === 0) dot.classList.add('active');
    dot.addEventListener('click', () => goToSlide(i));
    dotsWrap.appendChild(dot);
  });

  const dots = dotsWrap.querySelectorAll('.hero-dot');

  function goToSlide(index) {
    slides[currentSlide].classList.remove('active');
    dots[currentSlide].classList.remove('active');
    currentSlide = (index + slides.length) % slides.length;
    slides[currentSlide].classList.add('active');
    dots[currentSlide].classList.add('active');
    resetAutoSlide();
  }

  function nextSlide() { goToSlide(currentSlide + 1); }
  function prevSlide() { goToSlide(currentSlide - 1); }

  function resetAutoSlide() {
    clearInterval(slideTimer);
    slideTimer = setInterval(nextSlide, 5000);
  }

  nextBtn.addEventListener('click', nextSlide);
  prevBtn.addEventListener('click', prevSlide);
  resetAutoSlide();

  /* ---------------------------------------------------------
     CATEGORY DATA + RENDER
  --------------------------------------------------------- */
  const categories = [
    { name: 'Men',         img: 'https://images.unsplash.com/photo-1618886614638-80e3c103d31a?q=80&w=300&auto=format&fit=crop' },
    { name: 'Women',       img: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=300&auto=format&fit=crop' },
    { name: 'Footwear',    img: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?q=80&w=300&auto=format&fit=crop' },
    { name: 'Bags',        img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?q=80&w=300&auto=format&fit=crop' },
    { name: 'Watches',     img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=300&auto=format&fit=crop' },
    { name: 'Accessories', img: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?q=80&w=300&auto=format&fit=crop' },
    { name: 'Winter Wear', img: 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?q=80&w=300&auto=format&fit=crop' },
    { name: 'Kids',        img: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?q=80&w=300&auto=format&fit=crop' }
  ];

  // Pages that exist for a category — clicking that circle opens the page.
  // Add more entries here as more category pages are built (e.g. 'Women': 'women.html').
 
  const categoryLinks = {
  'Men': 'men.html',
  'Women': 'women.html',
   'Accessories': 'accessories.html',
   'New Arrivals':'new-arrivales.html',
   'Sale':'sale.html'
};

  const categoryGrid = document.getElementById('categoryGrid');

  categoryGrid.innerHTML = categories.map(cat => {
    const link = categoryLinks[cat.name] || '#';
    return `
    <a href="${link}" class="category-item">
      <div class="category-circle">
        <img src="${cat.img}" alt="${cat.name} category" loading="lazy">
      </div>
      <p class="category-name">${cat.name}</p>
    </a>
  `;
  }).join('');

  /* ---------------------------------------------------------
     FEATURED PRODUCT DATA + RENDER
  --------------------------------------------------------- */
  const products = [
    { id: 1, name: 'Men\'s Oversized Hoodie', badge: 'New', rating: 4.8, price: 1499, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=500&auto=format&fit=crop' },
    { id: 2, name: 'Women\'s Floral Dress', badge: 'Best Seller', rating: 4.7, price: 1299, oldPrice: 1999,
      img: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?q=80&w=500&auto=format&fit=crop' },
    { id: 3, name: 'Casual Sneakers', badge: 'Sale', rating: 4.6, price: 1999, oldPrice: 3499,
      img: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?q=80&w=500&auto=format&fit=crop' },
    { id: 4, name: 'Classic Analog Watch', badge: '', rating: 4.5, price: 1799, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?q=80&w=500&auto=format&fit=crop' },
    { id: 5, name: 'Travel Backpack', badge: '', rating: 4.7, price: 1499, oldPrice: 2499,
      img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?q=80&w=500&auto=format&fit=crop' },
    { id: 6, name: 'UV Protection Sunglasses', badge: '', rating: 4.6, price: 999, oldPrice: 1499,
      img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?q=80&w=500&auto=format&fit=crop' }
  ];

  const productGrid = document.getElementById('productGrid');

  function buildStars(rating) {
    const fullStars = Math.round(rating);
    return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
  }

  function formatRupee(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  productGrid.innerHTML = products.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-media">
        ${p.badge ? `<span class="product-badge ${p.badge === 'Sale' ? 'sale' : ''}">${p.badge}</span>` : ''}
        <img src="${p.img}" alt="${p.name}" loading="lazy">
      </div>
      <div class="product-info">
        <p class="product-name">${p.name}</p>
        <p class="product-rating"><span class="stars">${buildStars(p.rating)}</span> (${p.rating})</p>
        <div class="product-footer">
          <div class="product-price">
            <span class="price-now">${formatRupee(p.price)}</span>
            <span class="price-old">${formatRupee(p.oldPrice)}</span>
          </div>
          <button class="add-cart-btn" aria-label="Add ${p.name} to cart" data-id="${p.id}">
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 4h2l2.4 12.4a2 2 0 002 1.6h8.2a2 2 0 002-1.6L21 8H6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="21" r="1.3" fill="currentColor"/><circle cx="18" cy="21" r="1.3" fill="currentColor"/></svg>
          </button>
        </div>
      </div>
    </div>
  `).join('');

  productGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const product = products.find(p => p.id === id);
    addToCart(product.name);
  });

});