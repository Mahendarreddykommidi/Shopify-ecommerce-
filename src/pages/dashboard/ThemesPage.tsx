import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { THEME_LIST } from '../../data/themesAndDemo';
import { updateStore } from '../../services/firestoreService';
import { SmartImage } from '../../components/SmartImage';
import type { ThemeId } from '../../types/commerce';

export function ThemesPage() {
  const { activeStore, refreshStores } = useAuth();
  const [applying, setApplying] = useState<ThemeId | null>(null);

  const handlePublish = async (themeId: ThemeId) => {
    if (!activeStore) return;
    const preset = THEME_LIST.find((t) => t.id === themeId);
    if (!preset) return;
    setApplying(themeId);
    try {
      await updateStore(activeStore.id, {
        themeId: preset.id,
        brandColor: preset.brandColor,
        accentColor: preset.accentColor,
        fontDisplay: preset.fontDisplay,
        buttonRadius: preset.buttonRadius,
        announcementText: preset.defaultAnnouncement,
        sections: preset.defaultSections,
      });
      await refreshStores();
      toast.success(`Published ${preset.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to apply theme');
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111315]">Themes</h1>
          <p className="text-sm text-[#5C6470] mt-0.5">
            Preview and publish a storefront preset, then fine-tune sections in the visual builder.
          </p>
        </div>
        <Link
          to="/dashboard/online-store"
          className="px-4 py-2 text-xs font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] whitespace-nowrap"
        >
          Open theme editor
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {THEME_LIST.map((preset) => {
          const isCurrent = activeStore?.themeId === preset.id;
          const demoSlug =
            preset.id === 'modern-electronics'
              ? 'krono-audio'
              : preset.id === 'premium-beauty'
                ? 'solis-botanicals'
                : 'atelier-nori';
          return (
            <div
              key={preset.id}
              className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#EFEFED] overflow-hidden">
                <SmartImage
                  src={preset.previewImage}
                  alt={preset.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#5C6470] mb-1">
                  {preset.category}
                  {isCurrent ? ' · Published' : ''}
                </p>
                <h2 className="text-base font-semibold text-[#111315] mb-2">{preset.name}</h2>
                <p className="text-xs text-[#5C6470] leading-relaxed mb-5 flex-1">
                  {preset.description}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={applying !== null}
                    onClick={() => handlePublish(preset.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#ECF6F1] text-[#0F6B4B]'
                        : 'bg-[#111315] text-white hover:bg-[#272B30]'
                    }`}
                  >
                    {isCurrent && <Check className="w-3.5 h-3.5" />}
                    {applying === preset.id ? 'Publishing...' : isCurrent ? 'Re-apply default' : 'Publish theme'}
                  </button>
                  <Link
                    to={`/store/${demoSlug}`}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8]"
                  >
                    Preview
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
