import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';
import { useUI } from './UIContext.jsx';
import { cartTotals } from '../utils/format.js';

/*
 * Cart + wishlist.
 * Logged out → kept in this browser (localStorage).
 * Logged in  → stored on the server; the browser copy is merged in on login.
 */
const ShopContext = createContext(null);

const GUEST_CART = 'stylehub_guest_cart';
const GUEST_WISH = 'stylehub_guest_wishlist';
const MAX_QTY = 10;

const read = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
};
const write = (key, value) => {
  try {
    if (value.length) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch { /* storage blocked */ }
};

const toGuestLine = (p, size, qty) => {
  const s = p.sizes.find((x) => x.label === size);
  return {
    id: `${p.id}:${size}`, productId: p.id, slug: p.slug, name: p.name, image: p.images[0],
    size, sizes: p.sizes, qty, price: p.price, oldPrice: p.oldPrice, stock: s ? s.stock : 0, inStock: s ? s.stock >= qty : false,
  };
};

const wishSnapshot = (p) => ({
  id: p.id, slug: p.slug, name: p.name, images: p.images, price: p.price, oldPrice: p.oldPrice,
  discountPercent: p.discountPercent, rating: p.rating, badge: p.badge, sizes: p.sizes,
});

export function ShopProvider({ children }) {
  const { user, ready } = useAuth();
  const { toast } = useUI();
  const [cartItems, setCartItems] = useState(() => read(GUEST_CART));
  const [serverTotals, setServerTotals] = useState(null);
  const [wishlist, setWishlist] = useState(() => read(GUEST_WISH));
  const [syncing, setSyncing] = useState(false);
  const loggedIn = Boolean(user);
  // Depend on the id, not the user object: re-fetching /auth/me (or a profile update) creates a
  // new object for the same user, which used to cancel the sync and drop the loaded wishlist.
  const userId = user?.id ?? null;
  const lastUserId = useRef(undefined);

  const applyCart = useCallback((data) => {
    setCartItems(data.items);
    setServerTotals(data.totals);
  }, []);

  // React to login / logout
  useEffect(() => {
    if (!ready) return;
    const uid = userId;
    if (lastUserId.current === uid) return;
    const wasLoggedIn = Boolean(lastUserId.current);
    lastUserId.current = uid;

    if (!uid) {
      if (wasLoggedIn) {
        // just logged out: start with an empty guest cart
        setCartItems([]);
        setWishlist([]);
      } else {
        setCartItems(read(GUEST_CART));
        setWishlist(read(GUEST_WISH));
      }
      setServerTotals(null);
      return;
    }

    let cancelled = false;
    (async () => {
      setSyncing(true);
      try {
        const guestCart = read(GUEST_CART);
        const guestWish = read(GUEST_WISH);
        const [cart, wish] = await Promise.all([
          guestCart.length
            ? api('/cart/merge', { method: 'POST', body: { items: guestCart.map(({ productId, size, qty }) => ({ productId, size, qty })) } })
            : api('/cart'),
          guestWish.length
            ? api('/wishlist/merge', { method: 'POST', body: { productIds: guestWish.map((p) => p.id) } })
            : api('/wishlist'),
        ]);
        write(GUEST_CART, []);
        write(GUEST_WISH, []);
        if (!cancelled) {
          applyCart(cart);
          setWishlist(wish.products);
        }
      } catch (err) {
        if (!cancelled) toast(err.message);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();
    return () => { cancelled = true; };
  }, [userId, ready, applyCart, toast]);

  const saveGuestCart = (items) => {
    setCartItems(items);
    write(GUEST_CART, items);
  };

  const addToCart = useCallback(async (product, size, qty = 1) => {
    const s = product.sizes.find((x) => x.label === size);
    if (!s) throw new Error('Please select a size');
    if (loggedIn) {
      const data = await api('/cart', { method: 'POST', body: { productId: product.id, size, qty } });
      applyCart(data);
    } else {
      const items = read(GUEST_CART);
      const existing = items.find((i) => i.productId === product.id && i.size === size);
      const newQty = (existing ? existing.qty : 0) + qty;
      if (newQty > MAX_QTY) throw new Error(`You can add at most ${MAX_QTY} of an item`);
      if (newQty > s.stock) throw new Error(s.stock === 0 ? 'This size is out of stock' : `Only ${s.stock} left in this size`);
      const line = toGuestLine(product, size, newQty);
      saveGuestCart(existing ? items.map((i) => (i.id === existing.id ? line : i)) : [...items, line]);
    }
    toast(`${product.name}${size !== 'Free Size' ? ` (${size})` : ''} added to cart`);
  }, [loggedIn, applyCart, toast]);

  const updateCartItem = useCallback(async (lineId, { qty, size }) => {
    try {
      if (loggedIn) {
        applyCart(await api(`/cart/${lineId}`, { method: 'PATCH', body: { qty, size } }));
        return;
      }
      const items = read(GUEST_CART);
      const line = items.find((i) => i.id === lineId);
      if (!line) return;
      const newSize = size ?? line.size;
      const newQty = qty ?? line.qty;
      const s = line.sizes.find((x) => x.label === newSize);
      if (!s) return;
      if (newQty > s.stock) throw new Error(s.stock === 0 ? 'This size is out of stock' : `Only ${s.stock} left in this size`);
      if (newQty > MAX_QTY || newQty < 1) return;
      const product = { id: line.productId, slug: line.slug, name: line.name, images: [line.image], sizes: line.sizes, price: line.price, oldPrice: line.oldPrice };
      const twin = newSize !== line.size && items.find((i) => i.productId === line.productId && i.size === newSize);
      let next;
      if (twin) {
        const merged = toGuestLine(product, newSize, Math.min(twin.qty + newQty, MAX_QTY, s.stock));
        next = items.filter((i) => i.id !== lineId).map((i) => (i.id === twin.id ? merged : i));
      } else {
        next = items.map((i) => (i.id === lineId ? toGuestLine(product, newSize, newQty) : i));
      }
      saveGuestCart(next);
    } catch (err) {
      toast(err.message);
    }
  }, [loggedIn, applyCart, toast]);

  const removeCartItem = useCallback(async (lineId) => {
    try {
      if (loggedIn) applyCart(await api(`/cart/${lineId}`, { method: 'DELETE' }));
      else saveGuestCart(read(GUEST_CART).filter((i) => i.id !== lineId));
    } catch (err) {
      toast(err.message);
    }
  }, [loggedIn, applyCart, toast]);

  const refreshCart = useCallback(async () => {
    if (loggedIn) applyCart(await api('/cart'));
  }, [loggedIn, applyCart]);

  const clearLocalCart = useCallback(() => {
    setCartItems([]);
    setServerTotals(null);
  }, []);

  const isWishlisted = useCallback((productId) => wishlist.some((p) => p.id === productId), [wishlist]);

  const toggleWishlist = useCallback(async (product) => {
    const exists = wishlist.some((p) => p.id === product.id);
    try {
      if (loggedIn) {
        const d = exists
          ? await api(`/wishlist/${product.id}`, { method: 'DELETE' })
          : await api('/wishlist', { method: 'POST', body: { productId: product.id } });
        setWishlist(d.products);
      } else {
        const next = exists ? wishlist.filter((p) => p.id !== product.id) : [wishSnapshot(product), ...wishlist];
        setWishlist(next);
        write(GUEST_WISH, next);
      }
      toast(exists ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (err) {
      toast(err.message);
    }
  }, [wishlist, loggedIn, toast]);

  const totals = useMemo(() => (loggedIn && serverTotals ? serverTotals : cartTotals(cartItems)), [loggedIn, serverTotals, cartItems]);

  const value = useMemo(() => ({
    cartItems, totals, syncing, addToCart, updateCartItem, removeCartItem, refreshCart, clearLocalCart,
    wishlist, isWishlisted, toggleWishlist,
  }), [cartItems, totals, syncing, addToCart, updateCartItem, removeCartItem, refreshCart, clearLocalCart, wishlist, isWishlisted, toggleWishlist]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export const useShop = () => useContext(ShopContext);
