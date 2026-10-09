




/* =========================================================
   styleHUb — common.js
   Shared on EVERY page: toast, mobile nav, search redirect,
   Cart drawer, Wishlist drawer, Login / Sign Up (user icon).
   ========================================================= */

/* ---------------------------------------------------------
   TOAST
--------------------------------------------------------- */
const toast = document.createElement('div');
toast.className = 'toast';
document.addEventListener('DOMContentLoaded', () => document.body.appendChild(toast));
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

/* ---------------------------------------------------------
   SMALL HELPERS
--------------------------------------------------------- */
function esc(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function rupee(num) {
  return '₹' + Number(num).toLocaleString('en-IN');
}

function readList(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch (e) { return []; }
}

function writeList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

/* ---------------------------------------------------------
   CART + WISHLIST DATA (saved in this browser)
   Items are matched by product NAME so the same product on
   different pages is treated as one item.
--------------------------------------------------------- */
const CART_KEY = 'stylehub_cart';
const WISH_KEY = 'stylehub_wishlist';

const getCart = () => readList(CART_KEY);
const getWishlist = () => readList(WISH_KEY);

function addToCartItem(product) {
  const cart = getCart();
  const found = cart.find(i => i.name === product.name);
  if (found) found.qty += 1;
  else cart.push({ ...product, qty: 1 });
  writeList(CART_KEY, cart);
  refreshBadges();
  showToast(`${product.name} added to cart`);
}

function toggleWishlistItem(product) {
  let list = getWishlist();
  const exists = list.some(i => i.name === product.name);
  if (exists) {
    list = list.filter(i => i.name !== product.name);
    showToast('Removed from wishlist');
  } else {
    list.push(product);
    showToast('Added to wishlist');
  }
  writeList(WISH_KEY, list);
  refreshBadges();
}

// Kept so older page scripts that still call addToCart() don't break
function addToCart(productName) {
  showToast(`${productName} added to cart`);
}

/* ---------------------------------------------------------
   Read product details from a product card in the page
--------------------------------------------------------- */
function readCard(card) {
  const toNumber = (el) => el ? Number(el.textContent.replace(/[^\d]/g, '')) : 0;
  const price = toNumber(card.querySelector('.price-now'));
  const oldPrice = toNumber(card.querySelector('.price-old')) || price;
  return {
    name: card.querySelector('.product-name').textContent.trim(),
    price,
    oldPrice,
    img: card.querySelector('img') ? card.querySelector('img').getAttribute('src') : ''
  };
}

/* ---------------------------------------------------------
   Header badges + heart highlight + card hearts
   NOTE: DOM is touched ONLY when a value really changes.
   (This prevents the MutationObserver infinite loop.)
--------------------------------------------------------- */
let wishBadgeEl = null;

function setText(el, value) {
  const text = String(value);
  if (el.textContent !== text) el.textContent = text;
}

function refreshBadges() {
  const cart = getCart();
  const wish = getWishlist();

  const cartCountEl = document.getElementById('cartCount');
  if (cartCountEl) setText(cartCountEl, cart.reduce((n, i) => n + i.qty, 0));

  const wishlistBtn = document.getElementById('wishlistBtn');
  if (wishlistBtn) {
    wishlistBtn.classList.toggle('wishlisted', wish.length > 0);
    if (!wishBadgeEl) {
      wishBadgeEl = document.createElement('span');
      wishBadgeEl.className = 'cart-count';
      wishlistBtn.appendChild(wishBadgeEl);
    }
    setText(wishBadgeEl, wish.length);
    const display = wish.length ? 'flex' : 'none';
    if (wishBadgeEl.style.display !== display) wishBadgeEl.style.display = display;
  }

  // Colour the little hearts on product cards
  const names = new Set(wish.map(i => i.name));
  document.querySelectorAll('.product-card').forEach(card => {
    const btn = card.querySelector('.wish-btn');
    const nameEl = card.querySelector('.product-name');
    if (btn && nameEl) btn.classList.toggle('active', names.has(nameEl.textContent.trim()));
  });
}

// Adds a heart button on every product card (also on cards added later by JS)
function decorateCards() {
  document.querySelectorAll('.product-card').forEach(card => {
    if (card.querySelector('.wish-btn')) return;
    const media = card.querySelector('.product-media');
    if (!media) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wish-btn';
    btn.setAttribute('aria-label', 'Add to wishlist');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 20s-7.5-4.6-10-9.3C.4 7.3 2 3.8 5.6 3.2 8 2.8 10 4 12 6c2-2 4-3.2 6.4-2.8 3.6.6 5.2 4.1 3.6 7.5C19.5 15.4 12 20 12 20z" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    media.appendChild(btn);
  });
  refreshBadges();
}

/* ---------------------------------------------------------
   AUTH HELPERS (demo only — data stays in this browser)
--------------------------------------------------------- */
function getUsers() {
  try { return JSON.parse(localStorage.getItem('stylehub_users')) || []; }
  catch (e) { return []; }
}

function saveUsers(users) {
  localStorage.setItem('stylehub_users', JSON.stringify(users));
}

function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem('stylehub_current_user')); }
  catch (e) { return null; }
}

function setCurrentUser(user) {
  if (user) localStorage.setItem('stylehub_current_user', JSON.stringify(user));
  else localStorage.removeItem('stylehub_current_user');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

document.addEventListener('DOMContentLoaded', () => {

  /* -------------------------------------------------------
     MOBILE HAMBURGER MENU
  ------------------------------------------------------- */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mainNav = document.getElementById('mainNav');

  function closeMobileMenu() {
    if (!mainNav || !hamburgerBtn) return;
    mainNav.classList.remove('open');
    hamburgerBtn.classList.remove('open');
    hamburgerBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (hamburgerBtn && mainNav) {
    hamburgerBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      hamburgerBtn.classList.toggle('open', isOpen);
      hamburgerBtn.setAttribute('aria-expanded', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mainNav.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 860) closeMobileMenu();
      });
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 860 && mainNav.classList.contains('open')) closeMobileMenu();
    });
  }

  /* -------------------------------------------------------
     SEARCH BOX (redirects to search.html)
  ------------------------------------------------------- */
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');

  function runSearch() {
    const query = searchInput.value.trim();
    if (query) window.location.href = `search.html?q=${encodeURIComponent(query)}`;
  }

  if (searchBtn && searchInput) {
    searchBtn.addEventListener('click', runSearch);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSearch();
    });
  }

  /* =======================================================
     CART / WISHLIST DRAWER
  ======================================================= */
  const drawerOverlay = document.createElement('div');
  drawerOverlay.className = 'drawer-overlay';

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML = `
    <div class="drawer-head">
      <h2 class="drawer-title" id="drawerTitle"></h2>
      <button class="drawer-close" id="drawerClose" aria-label="Close">&times;</button>
    </div>
    <div class="drawer-body" id="drawerBody"></div>
    <div class="drawer-foot" id="drawerFoot"></div>
  `;
  document.body.appendChild(drawerOverlay);
  document.body.appendChild(drawer);

  const drawerTitle = document.getElementById('drawerTitle');
  const drawerBody = document.getElementById('drawerBody');
  const drawerFoot = document.getElementById('drawerFoot');
  let drawerMode = null; // 'cart' | 'wishlist'

  function openDrawer(mode) {
    drawerMode = mode;
    closeMobileMenu();
    renderDrawer();
    drawer.classList.add('open');
    drawerOverlay.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    drawerMode = null;
    drawer.classList.remove('open');
    drawerOverlay.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function renderDrawer() {
    if (drawerMode === 'cart') renderCart();
    else if (drawerMode === 'wishlist') renderWishlist();
  }

  function renderCart() {
    const cart = getCart();
    const itemCount = cart.reduce((n, i) => n + i.qty, 0);
    drawerTitle.textContent = `My Cart (${itemCount})`;

    if (cart.length === 0) {
      drawerBody.innerHTML = `
        <div class="drawer-empty">
          <p class="drawer-empty-title">Your cart is empty</p>
          <p class="drawer-empty-sub">Add some products and they will show up here.</p>
        </div>`;
      drawerFoot.innerHTML = '';
      return;
    }

    drawerBody.innerHTML = cart.map((item, index) => `
      <div class="drawer-item">
        <img src="${esc(item.img)}" alt="${esc(item.name)}">
        <div class="drawer-item-info">
          <p class="drawer-item-name">${esc(item.name)}</p>
          <p class="drawer-item-price">
            ${rupee(item.price)}
            ${item.oldPrice > item.price ? `<span class="drawer-item-old">${rupee(item.oldPrice)}</span>` : ''}
          </p>
          <div class="qty">
            <button data-action="dec" data-index="${index}" aria-label="Decrease quantity">&minus;</button>
            <span>${item.qty}</span>
            <button data-action="inc" data-index="${index}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="drawer-item-side">
          <p class="drawer-item-total">${rupee(item.price * item.qty)}</p>
          <button class="drawer-remove" data-action="remove" data-index="${index}">Remove</button>
        </div>
      </div>
    `).join('');

    const subtotal = cart.reduce((n, i) => n + i.price * i.qty, 0);
    const mrp = cart.reduce((n, i) => n + i.oldPrice * i.qty, 0);
    const discount = mrp - subtotal;
    const shipping = subtotal >= 999 ? 0 : 99;
    const total = subtotal + shipping;

    drawerFoot.innerHTML = `
      <div class="bill-row"><span>Price (${itemCount} item${itemCount !== 1 ? 's' : ''})</span><span>${rupee(mrp)}</span></div>
      <div class="bill-row bill-discount"><span>Discount</span><span>− ${rupee(discount)}</span></div>
      <div class="bill-row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : rupee(shipping)}</span></div>
      <div class="bill-row bill-total"><span>Total Amount</span><span>${rupee(total)}</span></div>
      ${discount > 0 ? `<p class="bill-save">You save ${rupee(discount)} on this order</p>` : ''}
      ${shipping > 0 ? `<p class="bill-note">Add items worth ${rupee(999 - subtotal)} more for free shipping</p>` : ''}
      <button class="btn btn-dark drawer-btn" data-action="checkout">Place Order</button>
    `;
  }

  function renderWishlist() {
    const wish = getWishlist();
    drawerTitle.textContent = `My Wishlist (${wish.length})`;
    drawerFoot.innerHTML = '';

    if (wish.length === 0) {
      drawerBody.innerHTML = `\
        <div class="drawer-empty">
          <p class="drawer-empty-title">Your wishlist is empty</p>
          <p class="drawer-empty-sub">Tap the heart on any product to save it here.</p>
        </div>`;
      return;
    }

    drawerBody.innerHTML = wish.map((item, index) => `
      <div class="drawer-item">
        <img src="${esc(item.img)}" alt="${esc(item.name)}">
        <div class="drawer-item-info">
          <p class="drawer-item-name">${esc(item.name)}</p>
          <p class="drawer-item-price">
            ${rupee(item.price)}
            ${item.oldPrice > item.price ? `<span class="drawer-item-old">${rupee(item.oldPrice)}</span>` : ''}
          </p>
          <button class="drawer-move" data-action="tocart" data-index="${index}">Move to Cart</button>
        </div>
        <div class="drawer-item-side">
          <button class="drawer-remove" data-action="wremove" data-index="${index}">Remove</button>
        </div>
      </div>
    `).join('');
  }

  // Clicks inside the drawer (+, -, remove, move to cart, place order)
  drawer.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const index = Number(btn.dataset.index);

    // if (action === 'checkout') {
    //   writeList(CART_KEY, []);
    //   refreshBadges();
    //   closeDrawer();
    //   showToast('Order placed successfully! Thank you 🎉');
    //   return;
    // }

    if (action === 'checkout') {
  closeDrawer();
  window.location.href = 'payment.html';
  return;
}
    if (['inc', 'dec', 'remove'].includes(action)) {
      const cart = getCart();
      if (!cart[index]) return;
      if (action === 'inc') cart[index].qty += 1;
      if (action === 'dec') cart[index].qty -= 1;
      if (action === 'remove' || cart[index].qty <= 0) cart.splice(index, 1);
      writeList(CART_KEY, cart);
    }

    if (action === 'wremove') {
      const wish = getWishlist();
      wish.splice(index, 1);
      writeList(WISH_KEY, wish);
    }

    if (action === 'tocart') {
      const wish = getWishlist();
      const item = wish[index];
      if (!item) return;
      wish.splice(index, 1);
      writeList(WISH_KEY, wish);
      addToCartItem({ name: item.name, price: item.price, oldPrice: item.oldPrice, img: item.img });
    }

    refreshBadges();
    renderDrawer();
  });

  document.getElementById('drawerClose').addEventListener('click', closeDrawer);
  drawerOverlay.addEventListener('click', closeDrawer);

  // Header icons OPEN the drawers
  const cartBtn = document.getElementById('cartBtn');
  if (cartBtn) {
    cartBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openDrawer('cart');
    });
  }

  const wishlistBtn = document.getElementById('wishlistBtn');
  if (wishlistBtn) {
    wishlistBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openDrawer('wishlist');
    });
  }

  /* -------------------------------------------------------
     PRODUCT CARD CLICKS (works on every page automatically)
     Runs in the "capture" phase so it handles the click
     first and the old per-page handlers don't double-add.
  ------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.add-cart-btn');
    if (addBtn) {
      const card = addBtn.closest('.product-card');
      if (card) {
        e.stopPropagation();
        addToCartItem(readCard(card));
        if (drawerMode === 'cart') renderDrawer();
      }
      return;
    }

    const wishBtn = e.target.closest('.wish-btn');
    if (wishBtn) {
      const card = wishBtn.closest('.product-card');
      if (card) {
        e.stopPropagation();
        toggleWishlistItem(readCard(card));
        if (drawerMode === 'wishlist') renderDrawer();
      }
    }
  }, true);

  /* -------------------------------------------------------
     Add hearts to cards now, and to any card rendered later.
     The observer reacts ONLY when a new .product-card is
     added, so our own badge/heart updates can never trigger
     it again (no infinite loop).
  ------------------------------------------------------- */
  decorateCards();

  let decorateQueued = false;
  new MutationObserver((mutations) => {
    if (decorateQueued) return;

    const hasNewCard = mutations.some(m =>
      Array.from(m.addedNodes).some(n =>
        n.nodeType === 1 &&
        ((n.matches && n.matches('.product-card')) ||
         (n.querySelector && n.querySelector('.product-card')))
      )
    );
    if (!hasNewCard) return;

    decorateQueued = true;
    requestAnimationFrame(() => {
      decorateQueued = false;
      decorateCards();
    });
  }).observe(document.body, { childList: true, subtree: true });

  /* =======================================================
     USER ICON — LOGIN / SIGN UP / PROFILE POPUP
  ======================================================= */
  const userBtn = document.querySelector('.icon-btn[aria-label="Account"]');

  // Escape key should close the drawer even on pages without an Account button
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
  });

  if (!userBtn) return;

  const originalUserIcon = userBtn.innerHTML;

  const overlay = document.createElement('div');
  overlay.className = 'auth-overlay';
  overlay.innerHTML = `
    <div class="auth-modal" role="dialog" aria-modal="true">
      <button class="auth-close" id="authClose" aria-label="Close">&times;</button>

      <div class="auth-view" id="viewLogin">
        <h2 class="auth-title">Welcome back</h2>
        <p class="auth-sub">Login to your styleHUb account</p>
        <form id="loginForm" novalidate>
          <div class="auth-field">
            <label for="loginEmail">Email</label>
            <input type="email" id="loginEmail" placeholder="you@example.com" autocomplete="email">
          </div>
          <div class="auth-field">
            <label for="loginPassword">Password</label>
            <input type="password" id="loginPassword" placeholder="Your password" autocomplete="current-password">
          </div>
          <p class="auth-error" id="loginError"></p>
          <button type="submit" class="btn btn-dark auth-submit">Login</button>
        </form>
        <p class="auth-switch">New here? <a href="#" id="goSignup">Create account</a></p>
      </div>

      <div class="auth-view" id="viewSignup" hidden>
        <h2 class="auth-title">Create account</h2>
        <p class="auth-sub">Join styleHUb in a few seconds</p>
        <form id="signupForm" novalidate>
          <div class="auth-field">
            <label for="signupName">Full name</label>
            <input type="text" id="signupName" placeholder="Your name" autocomplete="name">
          </div>
          <div class="auth-field">
            <label for="signupEmail">Email</label>
            <input type="email" id="signupEmail" placeholder="you@example.com" autocomplete="email">
          </div>
          <div class="auth-field">
            <label for="signupPassword">Password</label>
            <input type="password" id="signupPassword" placeholder="At least 6 characters" autocomplete="new-password">
          </div>
          <div class="auth-field">
            <label for="signupConfirm">Confirm password</label>
            <input type="password" id="signupConfirm" placeholder="Repeat password" autocomplete="new-password">
          </div>
          <p class="auth-error" id="signupError"></p>
          <button type="submit" class="btn btn-dark auth-submit">Sign Up</button>
        </form>
        <p class="auth-switch">Already have an account? <a href="#" id="goLogin">Login</a></p>
      </div>

      <div class="auth-view" id="viewProfile" hidden>
        <div class="auth-avatar" id="profileAvatar"></div>
        <h2 class="auth-title" id="profileName"></h2>
        <p class="auth-sub" id="profileEmail"></p>
        <button type="button" class="btn btn-dark auth-submit" id="logoutBtn">Logout</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const viewLogin = document.getElementById('viewLogin');
  const viewSignup = document.getElementById('viewSignup');
  const viewProfile = document.getElementById('viewProfile');
  const loginError = document.getElementById('loginError');
  const signupError = document.getElementById('signupError');

  function showView(name) {
    viewLogin.hidden = name !== 'login';
    viewSignup.hidden = name !== 'signup';
    viewProfile.hidden = name !== 'profile';
    loginError.textContent = '';
    signupError.textContent = '';
  }

  function openAuth() {
    const user = getCurrentUser();
    if (user) {
      document.getElementById('profileName').textContent = user.name;
      document.getElementById('profileEmail').textContent = user.email;
      document.getElementById('profileAvatar').textContent = user.name.charAt(0).toUpperCase();
      showView('profile');
    } else {
      showView('login');
    }
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAuth() {
    overlay.classList.remove('open');
    if (!(mainNav && mainNav.classList.contains('open'))) document.body.style.overflow = '';
  }

  function updateUserIcon() {
    const user = getCurrentUser();
    if (user) {
      userBtn.innerHTML = `<span class="user-initial">${esc(user.name.charAt(0).toUpperCase())}</span>`;
      userBtn.classList.add('logged-in');
      userBtn.setAttribute('title', user.name);
    } else {
      userBtn.innerHTML = originalUserIcon;
      userBtn.classList.remove('logged-in');
      userBtn.removeAttribute('title');
    }
  }

  userBtn.addEventListener('click', (e) => {
    e.preventDefault();
    openAuth();
  });

  document.getElementById('authClose').addEventListener('click', closeAuth);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeAuth();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeAuth();
  });

  document.getElementById('goSignup').addEventListener('click', (e) => {
    e.preventDefault();
    showView('signup');
  });

  document.getElementById('goLogin').addEventListener('click', (e) => {
    e.preventDefault();
    showView('login');
  });

  document.getElementById('signupForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim().toLowerCase();
    const password = document.getElementById('signupPassword').value;
    const confirm = document.getElementById('signupConfirm').value;

    if (!name) { signupError.textContent = 'Please enter your name.'; return; }
    if (!isValidEmail(email)) { signupError.textContent = 'Please enter a valid email.'; return; }
    if (password.length < 6) { signupError.textContent = 'Password must be at least 6 characters.'; return; }
    if (password !== confirm) { signupError.textContent = 'Passwords do not match.'; return; }

    const users = getUsers();
    if (users.some(u => u.email === email)) {
      signupError.textContent = 'An account with this email already exists.';
      return;
    }

    users.push({ name, email, password });
    saveUsers(users);
    setCurrentUser({ name, email });
    updateUserIcon();
    e.target.reset();
    closeAuth();
    showToast(`Welcome to styleHUb, ${name}!`);
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;

    if (!isValidEmail(email)) { loginError.textContent = 'Please enter a valid email.'; return; }
    if (!password) { loginError.textContent = 'Please enter your password.'; return; }

    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) {
      loginError.textContent = 'Wrong email or password.';
      return;
    }

    setCurrentUser({ name: user.name, email: user.email });
    updateUserIcon();
    e.target.reset();
    closeAuth();
    showToast(`Welcome back, ${user.name}!`);
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    setCurrentUser(null);
    updateUserIcon();
    closeAuth();
    showToast('You have been logged out');
  });

  updateUserIcon();

});