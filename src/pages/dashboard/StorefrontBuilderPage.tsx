import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { listProducts, updateStore } from '../../services/firestoreService';
import { STUDIO_ASSETS, THEME_LIST, THEME_PRESETS } from '../../data/themesAndDemo';
import { StorefrontRenderer } from '../../components/StorefrontRenderer';
import { ImagePickerModal } from '../../components/ImagePickerModal';
import type { ButtonRadius, SectionType, Store, StoreSection, ThemeId } from '../../types/commerce';

const SECTION_LABELS: Record<SectionType, string> = {
  hero: 'Hero banner',
  featured_products: 'Featured products',
  collections: 'Collections',
  promo_banner: 'Promotional banner',
  testimonials: 'Testimonials',
  newsletter: 'Newsletter',
};

const SECTION_TYPES: SectionType[] = [
  'hero',
  'featured_products',
  'collections',
  'promo_banner',
  'testimonials',
  'newsletter',
];

export function StorefrontBuilderPage() {
  const { user, activeStore, refreshStores } = useAuth();
  const [draft, setDraft] = useState<Store | null>(null);
  const [leftTab, setLeftTab] = useState<'sections' | 'theme'>('sections');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: products = [] } = useQuery({
    queryKey: ['products', activeStore?.id],
    queryFn: () => listProducts(activeStore!.id, user!.uid),
    enabled: Boolean(activeStore?.id && user?.uid),
  });

  useEffect(() => {
    if (activeStore) {
      setDraft({
        ...activeStore,
        sections: (activeStore.sections || []).map((s) => ({ ...s })),
      });
      setSelectedId(activeStore.sections?.[0]?.id || null);
    }
  }, [activeStore]);

  if (!draft) {
    return <div className="p-10 text-sm text-[#5C6470]">Loading storefront editor...</div>;
  }

  const selectedSection = draft.sections.find((s) => s.id === selectedId) || null;

  const updateSection = (id: string, patch: Partial<StoreSection>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
          }
        : prev,
    );
  };

  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= draft.sections.length || from === to) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...prev, sections: next };
    });
  };

  const addSection = (type: SectionType) => {
    if (draft.sections.length >= 15) {
      toast.error('Maximum 15 sections per homepage');
      return;
    }
    const newSec: StoreSection = {
      id: `sec-${Date.now().toString(36)}`,
      type,
      enabled: true,
      heading: SECTION_LABELS[type],
      subheading: 'Edit this supporting copy in the right inspector.',
      ctaLabel: type === 'newsletter' ? 'Subscribe' : 'Shop now',
      ctaHref: 'products',
      imageUrl: type === 'hero' || type === 'promo_banner' ? STUDIO_ASSETS.fashionHero : '',
      alignment: 'left',
      backgroundTone: 'light',
    };
    setDraft((prev) => (prev ? { ...prev, sections: [...prev.sections, newSec] } : prev));
    setSelectedId(newSec.id);
  };

  const removeSection = (id: string) => {
    setDraft((prev) =>
      prev ? { ...prev, sections: prev.sections.filter((s) => s.id !== id) } : prev,
    );
    if (selectedId === id) setSelectedId(null);
  };

  const applyThemePreset = (themeId: ThemeId) => {
    const preset = THEME_PRESETS[themeId];
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            themeId: preset.id,
            brandColor: preset.brandColor,
            accentColor: preset.accentColor,
            fontDisplay: preset.fontDisplay,
            buttonRadius: preset.buttonRadius,
          }
        : prev,
    );
  };

  const handlePublish = async () => {
    if (!activeStore) return;
    setSaving(true);
    try {
      await updateStore(activeStore.id, {
        themeId: draft.themeId,
        brandColor: draft.brandColor,
        accentColor: draft.accentColor,
        fontDisplay: draft.fontDisplay,
        buttonRadius: draft.buttonRadius,
        announcementEnabled: draft.announcementEnabled,
        announcementText: draft.announcementText.slice(0, 200),
        footerText: draft.footerText.slice(0, 300),
        sections: draft.sections,
        isPublished: true,
      });
      await refreshStores();
      toast.success('Storefront published');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to publish changes');
    } finally {
      setSaving(false);
    }
  };

  const preset = THEME_PRESETS[draft.themeId] || THEME_PRESETS['minimal-fashion'];

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      <div className="h-12 bg-white border-b border-[#E5E7EB] px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-semibold text-[#111315] truncate">Visual storefront builder</span>
          <select
            value={draft.themeId}
            onChange={(e) => applyThemePreset(e.target.value as ThemeId)}
            aria-label="Theme preset"
            className="hidden sm:block text-xs border border-[#E5E7EB] rounded-md px-2 py-1 bg-white"
          >
            {THEME_LIST.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center p-0.5 bg-[#F3F4F6] rounded-lg">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            aria-label="Desktop preview"
            className={`p-1.5 rounded-md cursor-pointer ${
              viewport === 'desktop' ? 'bg-white text-[#111315]' : 'text-[#5C6470]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            aria-label="Mobile preview"
            className={`p-1.5 rounded-md cursor-pointer ${
              viewport === 'mobile' ? 'bg-white text-[#111315]' : 'text-[#5C6470]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={`/store/${draft.slug}`}
            className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8]"
          >
            Live store
            <ExternalLink className="w-3 h-3" />
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="px-4 py-1.5 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left panel: sections & theme */}
        <aside className="w-full lg:w-[270px] bg-white border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col shrink-0 max-h-[38vh] lg:max-h-none">
          <div className="p-2 border-b border-[#E5E7EB] grid grid-cols-2 gap-1">
            {(['sections', 'theme'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setLeftTab(t)}
                className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  leftTab === t ? 'bg-[#111315] text-white' : 'text-[#5C6470] hover:bg-[#F3F4F6]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {leftTab === 'sections' ? (
              <>
                <div className="pb-3 border-b border-[#E5E7EB] space-y-2">
                  <label className="flex items-center justify-between text-xs font-medium text-[#111315] cursor-pointer">
                    <span>Announcement bar</span>
                    <input
                      type="checkbox"
                      checked={draft.announcementEnabled}
                      onChange={(e) => setDraft({ ...draft, announcementEnabled: e.target.checked })}
                      className="accent-[#0F6B4B]"
                    />
                  </label>
                  {draft.announcementEnabled && (
                    <input
                      value={draft.announcementText}
                      onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
                      placeholder="Free shipping over $200"
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
                    />
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-[#6B7280] px-1 mb-1">
                    Homepage order (drag or use arrows)
                  </p>
                  {draft.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIdx !== null) moveSection(dragIdx, idx);
                        setDragIdx(null);
                      }}
                      onClick={() => setSelectedId(sec.id)}
                      className={`flex items-center gap-1.5 px-2 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        selectedId === sec.id
                          ? 'bg-[#ECF6F1] text-[#0F6B4B] font-medium'
                          : 'text-[#3F4650] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      <GripVertical className="w-3.5 h-3.5 opacity-45 shrink-0" />
                      <span className="flex-1 truncate">{SECTION_LABELS[sec.type]}</span>
                      <button
                        type="button"
                        aria-label="Move up"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSection(idx, idx - 1);
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move down"
                        disabled={idx === draft.sections.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSection(idx, idx + 1);
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Toggle visibility"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateSection(sec.id, { enabled: !sec.enabled });
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        {sec.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        aria-label="Remove section"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSection(sec.id);
                        }}
                        className="p-0.5 opacity-60 hover:text-[#B91C1C] hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#E5E7EB]">
                  <p className="text-[11px] font-medium text-[#6B7280] mb-2">Add section</p>
                  <div className="grid grid-cols-1 gap-1">
                    {SECTION_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => addSection(type)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-left text-[#3F4650] border border-[#E5E7EB] rounded-md hover:bg-[#F6F7F8] cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#0F6B4B]" />
                        {SECTION_LABELS[type]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Brand color</label>
                  <input
                    type="color"
                    value={draft.brandColor}
                    onChange={(e) => setDraft({ ...draft, brandColor: e.target.value })}
                    className="w-full h-9 rounded-md border border-[#E5E7EB] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Button / accent color</label>
                  <input
                    type="color"
                    value={draft.accentColor}
                    onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                    className="w-full h-9 rounded-md border border-[#E5E7EB] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Heading typography</label>
                  <select
                    value={draft.fontDisplay}
                    onChange={(e) =>
                      setDraft({ ...draft, fontDisplay: e.target.value as 'serif' | 'display' })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md bg-white"
                  >
                    <option value="serif">Editorial serif (Playfair Display)</option>
                    <option value="display">Geometric sans (Plus Jakarta Sans)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Button style</label>
                  <select
                    value={draft.buttonRadius}
                    onChange={(e) => setDraft({ ...draft, buttonRadius: e.target.value as ButtonRadius })}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md bg-white"
                  >
                    <option value="none">Sharp corners</option>
                    <option value="md">Rounded</option>
                    <option value="full">Pill</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Footer copy</label>
                  <textarea
                    rows={3}
                    value={draft.footerText}
                    onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center live preview */}
        <div className="flex-1 min-w-0 bg-[#E9ECEF] overflow-y-auto p-4 lg:p-6 flex justify-center">
          <div
            className={`bg-white border border-[#D1D5DB] rounded-xl overflow-hidden self-start transition-all duration-150 ${
              viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-[1100px]'
            }`}
          >
            {draft.announcementEnabled && draft.announcementText && (
              <div
                className="text-center text-xs py-2 px-4 text-white"
                style={{ backgroundColor: draft.brandColor }}
              >
                {draft.announcementText}
              </div>
            )}
            <div
              className="h-14 px-6 border-b flex items-center justify-between text-sm"
              style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderColor, color: preset.inkColor }}
            >
              <span className="font-semibold tracking-tight">{draft.name}</span>
              <span className="hidden sm:flex items-center gap-5 text-xs opacity-75">
                {(draft.navLinks || []).slice(0, 4).map((l) => (
                  <span key={l.label}>{l.label}</span>
                ))}
              </span>
              <span className="text-xs font-medium">Cart (0)</span>
            </div>

            <StorefrontRenderer
              store={draft}
              products={products}
              previewMode
              selectedSectionId={selectedId}
              onSelectSection={setSelectedId}
            />

            <div
              className="px-6 py-8 border-t text-xs"
              style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderColor, color: preset.mutedColor }}
            >
              <p className="font-semibold mb-1" style={{ color: preset.inkColor }}>
                {draft.name}
              </p>
              <p>{draft.footerText}</p>
            </div>
          </div>
        </div>

        {/* Right inspector */}
        <aside className="w-full lg:w-[280px] bg-white border-t lg:border-t-0 lg:border-l border-[#E5E7EB] overflow-y-auto p-4 shrink-0">
          {selectedSection ? (
            <div className="space-y-4">
              <h2 className="text-xs font-semibold text-[#111315] pb-2 border-b border-[#E5E7EB]">
                {SECTION_LABELS[selectedSection.type]} settings
              </h2>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Heading</label>
                <input
                  value={selectedSection.heading}
                  onChange={(e) => updateSection(selectedSection.id, { heading: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3F4650] mb-1">Subheading</label>
                <textarea
                  rows={3}
                  value={selectedSection.subheading}
                  onChange={(e) => updateSection(selectedSection.id, { subheading: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
                />
              </div>
              {selectedSection.type !== 'testimonials' && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Button label</label>
                  <input
                    value={selectedSection.ctaLabel}
                    onChange={(e) => updateSection(selectedSection.id, { ctaLabel: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md"
                  />
                </div>
              )}
              {(selectedSection.type === 'hero' || selectedSection.type === 'promo_banner') && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#3F4650] mb-1">Button link</label>
                    <input
                      value={selectedSection.ctaHref}
                      onChange={(e) => updateSection(selectedSection.id, { ctaHref: e.target.value })}
                      placeholder="products"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E5E7EB] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3F4650] mb-1.5">Image</label>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E5E7EB] rounded-md hover:bg-[#F6F7F8] cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      Change image
                    </button>
                  </div>
                </>
              )}
              {selectedSection.type === 'hero' && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Text alignment</label>
                  <select
                    value={selectedSection.alignment || 'left'}
                    onChange={(e) =>
                      updateSection(selectedSection.id, { alignment: e.target.value as 'left' | 'center' })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md bg-white"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>
              )}
              {selectedSection.type === 'promo_banner' && (
                <div>
                  <label className="block text-xs font-medium text-[#3F4650] mb-1">Surface tone</label>
                  <select
                    value={selectedSection.backgroundTone || 'light'}
                    onChange={(e) =>
                      updateSection(selectedSection.id, {
                        backgroundTone: e.target.value as 'light' | 'dark',
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E5E7EB] rounded-md bg-white"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#5C6470]">Select any section on the left or preview to edit it.</p>
          )}
        </aside>
      </div>

      <ImagePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url) => {
          if (selectedSection) updateSection(selectedSection.id, { imageUrl: url });
        }}
        currentUrl={selectedSection?.imageUrl}
        title="Select section image"
      />
    </div>
  );
}
