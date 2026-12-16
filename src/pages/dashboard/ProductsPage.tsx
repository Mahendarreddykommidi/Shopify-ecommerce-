import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { deleteProduct, listProducts, saveProduct } from '../../services/firestoreService';
import { formatMoney, slugify } from '../../data/themesAndDemo';
import { SmartImage } from '../../components/SmartImage';
import { StatusText } from '../../components/StatusText';
import type { Product } from '../../types/commerce';

export function ProductsPage() {
  const { user, activeStore } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const storeId = activeStore?.id || '';
  const uid = user?.uid || '';
  const currency = activeStore?.currency || 'USD';

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', storeId],
    queryFn: () => listProducts(storeId, uid),
    enabled: Boolean(storeId && uid),
  });

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort(),
    [products],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, categoryFilter]);

  const handleDuplicate = async (product: Product) => {
    if (!storeId || !uid) return;
    try {
      const nextTitle = `${product.title} (Copy)`;
      await saveProduct(storeId, uid, {
        ...product,
        title: nextTitle,
        slug: slugify(`${product.slug}-copy-${Date.now().toString().slice(-3)}`),
        sku: product.sku ? `${product.sku}-COPY` : '',
        status: 'draft',
      });
      await queryClient.invalidateQueries({ queryKey: ['products', storeId] });
      toast.success('Product duplicated as draft');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to duplicate product');
    }
  };

  const handleDelete = async (product: Product) => {
    if (!storeId) return;
    try {
      await deleteProduct(storeId, product.id);
      await queryClient.invalidateQueries({ queryKey: ['products', storeId] });
      toast.success(`Deleted ${product.title}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete product');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Products</h1>
          <p className="text-sm text-[#5C6470] mt-0.5 tabular-nums">
            {products.length} {products.length === 1 ? 'item' : 'items'} in catalog
          </p>
        </div>
        <Link
          to="/dashboard/products/new"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add product
        </Link>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-[#F3F4F6] rounded-lg self-start">
            {(['all', 'active', 'draft'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  statusFilter === tab ? 'bg-white text-[#111315]' : 'text-[#5C6470] hover:text-[#111315]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, SKU..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg w-52 focus:border-[#0F6B4B]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-lg bg-white text-[#111315]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-[#F3F4F6] rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#111315] mb-1">No matching products</p>
            <p className="text-xs text-[#5C6470] mb-5">
              Adjust your search filters or add a new product to publish to your storefront.
            </p>
            <Link
              to="/dashboard/products/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add product
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F9FA] text-xs text-[#5C6470] border-b border-[#E5E7EB]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Product</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium">Inventory</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium text-right">Price</th>
                  <th className="py-2.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-[#F9FAFB]">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E5E7EB] shrink-0">
                          <SmartImage
                            src={product.images?.[0]}
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/dashboard/products/${product.id}`}
                            className="text-xs font-semibold text-[#111315] hover:text-[#0F6B4B] truncate block"
                          >
                            {product.title}
                          </Link>
                          <p className="text-[11px] font-mono text-[#6B7280] truncate">
                            {product.sku || 'No SKU'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={product.status} />
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">
                      <span className={product.inventory <= 5 ? 'text-[#B91C1C] font-medium' : 'text-[#3F4650]'}>
                        {product.inventory} in stock
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6470]">{product.category}</td>
                    <td className="py-3 px-4 text-right text-xs font-medium tabular-nums text-[#111315]">
                      {formatMoney(product.price, currency)}
                      {product.compareAtPrice ? (
                        <span className="block text-[11px] text-[#6B7280] line-through">
                          {formatMoney(product.compareAtPrice, currency)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title="Edit product"
                          onClick={() => navigate(`/dashboard/products/${product.id}`)}
                          className="p-1.5 text-[#5C6470] hover:text-[#111315] hover:bg-[#F3F4F6] rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Duplicate product"
                          onClick={() => handleDuplicate(product)}
                          className="p-1.5 text-[#5C6470] hover:text-[#111315] hover:bg-[#F3F4F6] rounded-md cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete product"
                          onClick={() => handleDelete(product)}
                          className="p-1.5 text-[#5C6470] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
