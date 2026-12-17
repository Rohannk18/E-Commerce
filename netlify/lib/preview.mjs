import catalogue from './catalogue.json' with { type: 'json' };
const { products, categories } = catalogue;

export function preview(path, params) {
  const send = data => Response.json({ success: true, preview: true, ...data }, {
    headers: { 'Cache-Control': 'no-store' },
  });
  if (path === '/api/categories') return send({ categories });
  if (/^\/api\/products\/\d+$/.test(path)) {
    const product = products.find(p => p.id === Number(path.split('/').pop()));
    return product ? send({ product }) : null;
  }
  if (path !== '/api/products' || params.has('status')) return null;
  const q = (params.get('q') || '').trim().toLowerCase();
  const match = products.filter(p =>
    (!params.get('categoryId') || p.category_id === Number(params.get('categoryId'))) &&
    (!params.get('minPrice') || p.price >= Number(params.get('minPrice'))) &&
    (!params.get('maxPrice') || p.price <= Number(params.get('maxPrice'))) &&
    (params.get('inStock') !== 'true' || p.stock_quantity > 0) &&
    [p.name, p.sku, p.description].some(field => field.toLowerCase().includes(q)));
  switch (params.get('sort')) {
    case 'price_asc': match.sort((a,b) => a.price - b.price); break;
    case 'price_desc': match.sort((a,b) => b.price - a.price); break;
    case 'name_asc': match.sort((a,b) => a.name.localeCompare(b.name)); break;
    case 'oldest': match.reverse(); break;
  }
  const limit = Math.min(100, Math.max(1, parseInt(params.get('limit'),10) || 12));
  const page = Math.max(1, parseInt(params.get('page'),10) || 1);
  const totalPages = Math.ceil(match.length / limit);
  return send({ products: match.slice((page-1)*limit,page*limit),
    pagination: { total: match.length, page, limit, totalPages, hasMore: page < totalPages } });
}
