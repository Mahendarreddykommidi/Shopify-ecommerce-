import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { listProducts, saveProduct } from '../../services/firestoreService';
import { slugify } from '../../data/themesAndDemo';
import { ImagePickerModal } from '../../components/ImagePickerModal';
import { SmartImage } from '../../components/SmartImage';

const productSchema = z.object({
  title: z.string().min(2, 'Product title is required').max(160),
  slug: z.string().max(160).optional(),
  description: z.string().max(5000).optional(),
  price: z.number().min(0, 'Price cannot be negative'),
  compareAtPrice: z.string().optional(),
  sku: z.string().max(80).optional(),
  barcode: z.string().max(80).optional(),
  inventory: z.number().int().min(0, 'Inventory cannot be negative'),
  category: z.string().min(1, 'Category is required').max(80),
  collection: z.string().max(80).optional(),
  tagsText: z.string().optional(),
  sizesText: z.string().optional(),
  colorsText: z.string().optional(),
  status: z.enum(['active', 'draft']),
  featured: z.boolean(),
});

type ProductFormValues = z.infer<typeof productSchema>;

export function ProductEditorPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user, activeStore } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [images, setImages] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: '',
      price: 0,
      compareAtPrice: '',
      sku: '',
      barcode: '',
      inventory: 10,
      category: activeStore?.category || 'General',
      collection: '',
      tagsText: '',
      sizesText: 'S, M, L, XL',
      colorsText: 'Black, Stone',
      status: 'active',
      featured: false,
    },
  });

  useEffect(() => {
    if (!isEdit || !activeStore || !user) return;
    void listProducts(activeStore.id, user.uid).then((list) => {
      const found = list.find((p) => p.id === id);
      if (!found) {
        toast.error('Product not found');
        navigate('/dashboard/products');
        return;
      }
      reset({
        title: found.title,
        slug: found.slug,
        description: found.description || '',
        price: found.price,
        compareAtPrice: found.compareAtPrice ? String(found.compareAtPrice) : '',
        sku: found.sku || '',
        barcode: found.barcode || '',
        inventory: found.inventory,
        category: found.category || 'General',
        collection: found.collection || '',
        tagsText: (found.tags || []).join(', '),
        sizesText: (found.sizes || []).join(', '),
        colorsText: (found.colors || []).join(', '),
        status: found.status,
        featured: Boolean(found.featured),
      });
      setImages(found.images || []);
    });
  }, [isEdit, id, activeStore, user, reset, navigate]);

  const splitCsv = (raw?: string) =>
    (raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

  const onSubmit = async (values: ProductFormValues) => {
    if (!activeStore || !user) return;
    setSaving(true);
    try {
      const compareNum = values.compareAtPrice ? Number(values.compareAtPrice) : null;
      await saveProduct(
        activeStore.id,
        user.uid,
        {
          title: values.title,
          slug: slugify(values.slug || values.title),
          description: values.description || '',
          price: values.price,
          compareAtPrice: compareNum && compareNum > 0 ? compareNum : null,
          sku: values.sku || '',
          barcode: values.barcode || '',
          inventory: values.inventory,
          category: values.category,
          collection: values.collection || values.category,
          tags: splitCsv(values.tagsText),
          sizes: splitCsv(values.sizesText),
          colors: splitCsv(values.colorsText),
          images,
          status: values.status,
          featured: values.featured,
        },
        id,
      );
      await queryClient.invalidateQueries({ queryKey: ['products', activeStore.id] });
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/dashboard/products');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save product');
    } finally {
      setSaving(false);
    }
  };

  const titleWatch = watch('title');

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-7">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/products"
            className="p-2 border border-[#E5E7EB] bg-white rounded-lg text-[#5C6470] hover:text-[#111315]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-xl font-bold text-[#111315]">
            {isEdit ? 'Edit product' : 'Add product'}
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSubmit(onSubmit)}
          className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save product'}
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Title</label>
              <input
                type="text"
                {...register('title')}
                placeholder="Tailored Wool Overcoat"
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
              />
              {errors.title && <p className="text-xs text-[#B91C1C] mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">URL handle</label>
              <input
                type="text"
                {...register('slug')}
                placeholder={slugify(titleWatch || 'product-handle')}
                className="w-full px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Description</label>
              <textarea
                rows={4}
                {...register('description')}
                placeholder="Describe materials, sizing, dimensions, and care instructions..."
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#111315]">Media</h2>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                disabled={images.length >= 8}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] disabled:opacity-40 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Add image
              </button>
            </div>
            {images.length === 0 ? (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="w-full py-10 border border-dashed border-[#D1D5DB] rounded-xl text-xs text-[#5C6470] hover:bg-[#F8F9FA] cursor-pointer"
              >
                Upload JPEG, PNG, or WebP images or select from the studio library (up to 8)
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E7EB] bg-[#F3F4F6] group"
                  >
                    <SmartImage src={url} alt={`Product media ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-medium bg-black/70 text-white rounded">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111315]">Pricing & inventory</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">
                  Price ({activeStore?.currency || 'USD'})
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...register('price', { valueAsNumber: true })}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                />
                {errors.price && <p className="text-xs text-[#B91C1C] mt-1">{errors.price.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Compare-at price</label>
                <input
                  type="number"
                  step="0.01"
                  {...register('compareAtPrice')}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">SKU</label>
                <input
                  type="text"
                  {...register('sku')}
                  placeholder="SKU-001"
                  className="w-full px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Barcode</label>
                <input
                  type="text"
                  {...register('barcode')}
                  placeholder="Optional EAN/UPC"
                  className="w-full px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Inventory quantity</label>
                <input
                  type="number"
                  {...register('inventory', { valueAsNumber: true })}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-[#E5E7EB] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111315]">Variants</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">
                  Sizes (comma-separated)
                </label>
                <input
                  type="text"
                  {...register('sizesText')}
                  placeholder="XS, S, M, L, XL"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1.5">
                  Colors (comma-separated)
                </label>
                <input
                  type="text"
                  {...register('colorsText')}
                  placeholder="Charcoal, Oatmeal"
                  className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111315]">Status</h2>
            <select
              {...register('status')}
              className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
            >
              <option value="active">Active (visible on storefront)</option>
              <option value="draft">Draft (hidden)</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-[#3F4650] cursor-pointer">
              <input type="checkbox" {...register('featured')} className="accent-[#0F6B4B]" />
              Feature on storefront homepage
            </label>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#111315]">Organization</h2>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Category</label>
              <input
                type="text"
                {...register('category')}
                placeholder="Outerwear"
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Collection slug</label>
              <input
                type="text"
                {...register('collection')}
                placeholder="winter-2026"
                className="w-full px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3F4650] mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                {...register('tagsText')}
                placeholder="Wool, Limited"
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>
        </div>
      </form>

      <ImagePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url) => setImages((prev) => (prev.length < 8 ? [...prev, url] : prev))}
        title="Add product image"
      />
    </div>
  );
}
