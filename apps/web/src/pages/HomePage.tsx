import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { ProductDTO, CategoryDTO } from '@commerceflow/shared';
import { ProductCard } from '../components/products/ProductCard';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  TrendingUp,
  AlertTriangle,
  Cpu,
  Layers,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const [failed, setFailed] = useState(false);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductDTO[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<ProductDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products?limit=24&inStock=true'),
        ]);

        if (catRes.data?.categories) setCategories(catRes.data.categories.filter((cat: CategoryDTO) => cat._count?.products !== 0));
        if (prodRes.data?.products) {
          const available: ProductDTO[] = prodRes.data.products;
          const focus = available.find(p => p.sku === 'CF-AUD-001');
          const picks = [...new Map(available.map(p => [p.category_id, p])).values()];
          setFeaturedProducts([...new Set([...(focus ? [focus] : []), ...picks, ...available])].slice(0, 8));
          // Find low stock products for urgency section
          const lowStock = prodRes.data.products.filter(
            (p: ProductDTO) => p.stock_quantity > 0 && p.stock_quantity <= 5
          );
          setLowStockProducts(lowStock);
        }
      } catch (err) {
        setFailed(true);
        console.error('Failed to load home page data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="space-y-16 py-6">
      {failed && <p role="alert" className="p-5 bg-amber-50 rounded-xl">The catalogue is temporarily unavailable. <button className="underline" onClick={() => window.location.reload()}>Try again</button></p>}
      <section className="grid md:grid-cols-2 bg-slate-950 text-white rounded-3xl overflow-hidden">
        <div className="p-8 lg:p-14 self-center space-y-6">
          <p className="text-indigo-300 uppercase text-xs tracking-[.22em] font-bold">CommerceFlow / Electronics</p>
          <h1 className="text-4xl lg:text-6xl font-bold tracking-tight">Upgrade your everyday setup.</h1>
          <p className="text-slate-300">Compare gear for work, play and the commute. Get free delivery on orders over ₹999.</p>
          <Link to="/products?inStock=true" className="inline-flex gap-3 items-center rounded-xl bg-white text-slate-950 px-6 py-3 font-semibold">Shop in stock <ArrowRight size={18}/></Link>
        </div>
        {featuredProducts.slice(0,1).map(p => <Link key={p.id} to={'/products/'+p.id} className="relative group min-h-72 overflow-hidden">
          <img alt="" src={p.images?.[0]?.image_url} className="absolute inset-0 h-full w-full object-cover motion-safe:group-hover:scale-105 transition duration-500"/>
          <div className="absolute bottom-5 inset-x-5 rounded-xl bg-white text-slate-900 p-4 flex items-center justify-between gap-4">
            <span className="font-semibold">{p.name}</span><strong>₹{p.price.toLocaleString('en-IN')}</strong>
          </div>
        </Link>)}
      </section>
      {/* Categories Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Shop by Category
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Find premium electronics and smart gadgets tailored for your setup.
            </p>
          </div>
          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?categoryId=${cat.id}`}
              className="group relative rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition flex flex-col p-4 text-center items-center"
            >
              <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-3 overflow-hidden border border-indigo-100 group-hover:scale-110 transition duration-300">
                <img
                  src={cat.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80'}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="font-bold text-xs text-slate-800 group-hover:text-indigo-600 transition">
                {cat.name}
              </h3>
              {cat._count?.products !== undefined && (
                <span className="text-[11px] text-slate-400 mt-0.5">
                  {cat._count.products} items
                </span>
              )}
            </Link>
          ))}
        </div>
      </section>

      {/* Urgency Section: Low Stock Products */}
      {lowStockProducts.length > 0 && (
        <section className="bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 border border-amber-200/80 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500 text-white rounded-xl shadow-sm">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Last few available
                </h2>
                <p className="text-xs text-slate-600">
                  Five or fewer units left per item.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
              Low stock
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {lowStockProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Trending Tech Gear
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Explore the latest additions to the store.
            </p>
          </div>
          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition"
          >
            Explore Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-80 bg-slate-100 animate-pulse rounded-2xl border border-slate-200"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
