import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { updateStore } from '../../services/firestoreService';
import { slugify } from '../../data/themesAndDemo';
import type { StoreNavLink, StorePage } from '../../types/commerce';

export function PagesManagerPage() {
  const { activeStore, refreshStores } = useAuth();
  const [pages, setPages] = useState<StorePage[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPages(activeStore?.pages || []);
  }, [activeStore]);

  const addPage = () => {
    if (pages.length >= 10) return;
    setPages((prev) => [
      ...prev,
      { slug: `page-${prev.length + 1}`, title: 'New page', content: '', published: true },
    ]);
  };

  const handleSave = async () => {
    if (!activeStore) return;
    setSaving(true);
    try {
      const cleaned = pages.map((p) => ({
        title: p.title.trim().slice(0, 100) || 'Untitled',
        slug: slugify(p.slug || p.title) || 'page',
        content: p.content.slice(0, 4000),
        published: Boolean(p.published),
      }));
      await updateStore(activeStore.id, { pages: cleaned });
      await refreshStores();
      toast.success('Pages saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save pages');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Pages</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Create informational pages such as About, Shipping, or Contact for your storefront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addPage}
            disabled={pages.length >= 10}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E5E7EB] bg-white rounded-lg hover:bg-[#F6F7F8] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add page
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {pages.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center text-sm text-[#5C6470]">
            No storefront pages yet.
          </div>
        ) : (
          pages.map((page, idx) => (
            <div key={idx} className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={page.title}
                    onChange={(e) =>
                      setPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p)),
                      )
                    }
                    placeholder="Page title"
                    className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
                  />
                  <input
                    value={page.slug}
                    onChange={(e) =>
                      setPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, slug: slugify(e.target.value) } : p)),
                      )
                    }
                    placeholder="about"
                    className="px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#3F4650]">
                  <input
                    type="checkbox"
                    checked={page.published}
                    onChange={(e) =>
                      setPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, published: e.target.checked } : p)),
                      )
                    }
                    className="accent-[#0F6B4B]"
                  />
                  Published
                </label>
                <button
                  type="button"
                  onClick={() => setPages((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={page.content}
                onChange={(e) =>
                  setPages((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, content: e.target.value } : p)),
                  )
                }
                placeholder="Write page copy..."
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function NavigationManagerPage() {
  const { activeStore, refreshStores } = useAuth();
  const [navLinks, setNavLinks] = useState<StoreNavLink[]>([]);
  const [footerLinks, setFooterLinks] = useState<StoreNavLink[]>([]);
  const [footerText, setFooterText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNavLinks(activeStore?.navLinks || []);
    setFooterLinks(activeStore?.footerLinks || []);
    setFooterText(activeStore?.footerText || '');
  }, [activeStore]);

  const handleSave = async () => {
    if (!activeStore) return;
    setSaving(true);
    try {
      await updateStore(activeStore.id, {
        navLinks: navLinks.filter((l) => l.label.trim()).slice(0, 6),
        footerLinks: footerLinks.filter((l) => l.label.trim()).slice(0, 8),
        footerText: footerText.slice(0, 300),
      });
      await refreshStores();
      toast.success('Navigation updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save navigation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Navigation</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Configure storefront header menus, footer links, and footer description.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save menus'}
        </button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111315]">Header links (max 6)</h2>
          <button
            type="button"
            disabled={navLinks.length >= 6}
            onClick={() => setNavLinks((p) => [...p, { label: '', href: 'products' }])}
            className="text-xs font-medium text-[#0F6B4B] hover:underline cursor-pointer"
          >
            + Add link
          </button>
        </div>
        {navLinks.map((link, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              value={link.label}
              onChange={(e) =>
                setNavLinks((p) => p.map((l, i) => (i === idx ? { ...l, label: e.target.value } : l)))
              }
              placeholder="Label (e.g. Shop All)"
              className="flex-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <input
              value={link.href}
              onChange={(e) =>
                setNavLinks((p) => p.map((l, i) => (i === idx ? { ...l, href: e.target.value } : l)))
              }
              placeholder="products or collections/outerwear"
              className="flex-1 px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
            />
            <button
              type="button"
              onClick={() => setNavLinks((p) => p.filter((_, i) => i !== idx))}
              className="p-2 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111315]">Footer links</h2>
          <button
            type="button"
            disabled={footerLinks.length >= 8}
            onClick={() => setFooterLinks((p) => [...p, { label: '', href: 'products' }])}
            className="text-xs font-medium text-[#0F6B4B] hover:underline cursor-pointer"
          >
            + Add link
          </button>
        </div>
        {footerLinks.map((link, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              value={link.label}
              onChange={(e) =>
                setFooterLinks((p) => p.map((l, i) => (i === idx ? { ...l, label: e.target.value } : l)))
              }
              placeholder="Label"
              className="flex-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
            />
            <input
              value={link.href}
              onChange={(e) =>
                setFooterLinks((p) => p.map((l, i) => (i === idx ? { ...l, href: e.target.value } : l)))
              }
              placeholder="cart or pages/about"
              className="flex-1 px-3 py-2 text-xs font-mono border border-[#E5E7EB] rounded-lg"
            />
            <button
              type="button"
              onClick={() => setFooterLinks((p) => p.filter((_, i) => i !== idx))}
              className="p-2 text-[#5C6470] hover:text-[#B91C1C] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <div className="pt-3 border-t border-[#E5E7EB]">
          <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Footer summary</label>
          <input
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}
