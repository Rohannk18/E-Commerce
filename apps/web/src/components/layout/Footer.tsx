import { Link } from 'react-router-dom';

export const Footer = () => (
  <footer className="bg-slate-950 text-slate-300 mt-20">
    <div className="max-w-7xl mx-auto px-6 py-12 flex flex-wrap gap-8 justify-between text-sm">
      <div><strong className="text-white text-xl">CommerceFlow</strong>
        <p className="mt-2">Free delivery over ₹999 · Cash on delivery</p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
        <Link to="/products">Shop all</Link><Link to="/cart">Your cart</Link><Link to="/orders">Track orders</Link>
      </nav>
    </div>
  </footer>
);
