import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout, { ScrollToTop } from './components/Layout.jsx';
import RequireAuth, { PageLoader } from './components/RequireAuth.jsx';
import Home from './pages/Home.jsx';
import ProductList from './pages/ProductList.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Wishlist from './pages/Wishlist.jsx';
import Checkout from './pages/Checkout.jsx';
import { OrderDetail, OrdersList } from './pages/Orders.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

// Admin code is only downloaded by admins
const named = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));
const loadAdmin = () => import('./pages/admin/Admin.jsx');
const loadProducts = () => import('./pages/admin/AdminProducts.jsx');
const AdminLayout = named(loadAdmin, 'AdminLayout');
const Dashboard = named(loadAdmin, 'Dashboard');
const Users = named(loadAdmin, 'Users');
const ProductsAdmin = named(loadProducts, 'ProductsAdmin');
const ProductForm = named(loadProducts, 'ProductForm');
const OrdersAdmin = lazy(() => import('./pages/admin/AdminOrders.jsx'));
const AdminCustomer = lazy(() => import('./pages/admin/AdminCustomer.jsx'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories.jsx'));

// Old static-site URLs keep working
const LEGACY = {
  '/index.html': '/', '/indexx.html': '/', '/men.html': '/men', '/women.html': '/women',
  '/accessories.html': '/accessories', '/new-arrivals.html': '/new-arrivals', '/new-arrivales.html': '/new-arrivals',
  '/sale.html': '/sale', '/payment.html': '/checkout',
};

function LegacySearchRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/search${search}`} replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="men" element={<ProductList key="men" page="men" />} />
            <Route path="women" element={<ProductList key="women" page="women" />} />
            <Route path="accessories" element={<ProductList key="accessories" page="accessories" />} />
            <Route path="new-arrivals" element={<ProductList key="new" page="new" />} />
            <Route path="sale" element={<ProductList key="sale" page="sale" />} />
            <Route path="shop" element={<ProductList key="shop" page="shop" />} />
            <Route path="search" element={<ProductList key="search" page="search" />} />
            <Route path="product/:slug" element={<ProductDetail />} />
            <Route path="cart" element={<Cart />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="checkout" element={<RequireAuth reason="place your order"><Checkout /></RequireAuth>} />
            <Route path="orders" element={<RequireAuth reason="see your orders"><OrdersList /></RequireAuth>} />
            <Route path="orders/:id" element={<RequireAuth reason="see this order"><OrderDetail /></RequireAuth>} />
            <Route path="profile" element={<RequireAuth reason="see your profile"><Profile /></RequireAuth>} />

            <Route path="admin" element={<RequireAuth admin reason="open the admin panel"><AdminLayout /></RequireAuth>}>
              <Route index element={<Dashboard />} />
              <Route path="products" element={<ProductsAdmin />} />
              <Route path="products/new" element={<ProductForm key="new" />} />
              <Route path="products/:id" element={<ProductForm key="edit" />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="orders" element={<OrdersAdmin />} />
              <Route path="users" element={<Users />} />
              <Route path="users/:id" element={<AdminCustomer />} />
              <Route path="profile" element={<Profile embedded />} />
            </Route>

            {Object.entries(LEGACY).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
            <Route path="/search.html" element={<LegacySearchRedirect />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
