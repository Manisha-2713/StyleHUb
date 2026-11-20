import { Link } from 'react-router-dom';
import { usePageTitle } from '../components/Layout.jsx';

export default function NotFound({ message = "The page you're looking for doesn't exist or has moved." }) {
  usePageTitle('Page not found');
  return (
    <div className="empty-state">
      <p className="empty-code">404</p>
      <h1 className="empty-title">Page not found</h1>
      <p className="empty-sub">{message}</p>
      <Link to="/" className="btn btn-dark">Continue Shopping <span className="arrow">&#8594;</span></Link>
    </div>
  );
}
