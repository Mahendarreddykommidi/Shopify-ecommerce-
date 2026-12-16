import React, { useState } from 'react';
import { Upload, X, Link2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { STUDIO_GALLERY, safeUrl } from '../data/themesAndDemo';
import { uploadImageFile } from '../services/firestoreService';
import { SmartImage } from './SmartImage';

interface ImagePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentUrl?: string;
  title?: string;
}

export function ImagePickerModal({
  open,
  onClose,
  onSelect,
  currentUrl = '',
  title = 'Choose image',
}: ImagePickerModalProps) {
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [uploading, setUploading] = useState(false);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploadedUrl = await uploadImageFile(file);
      toast.success('Image uploaded');
      onSelect(uploadedUrl);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = safeUrl(urlInput);
    if (!valid) {
      toast.error('Enter a valid http(s) or relative image URL.');
      return;
    }
    onSelect(valid);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
          <h2 className="text-base font-semibold text-[#111315]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#5C6470] hover:text-[#111315] rounded-lg hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#0F6B4B] text-white rounded-lg hover:bg-[#0B563C] transition-colors cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload file'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={handleFile}
                className="hidden"
              />
            </label>

            <form onSubmit={handleApplyUrl} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste image URL (https://...)"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#0F6B4B]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium border border-[#E5E7EB] rounded-lg hover:bg-[#F6F7F8] whitespace-nowrap cursor-pointer"
              >
                Use URL
              </button>
            </form>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5C6470] mb-3">Studio library</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {STUDIO_GALLERY.map((item) => {
                const selected = currentUrl === item.url;
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => {
                      onSelect(item.url);
                      onClose();
                    }}
                    className={`group text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                      selected ? 'border-[#0F6B4B] ring-1 ring-[#0F6B4B]' : 'border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#F3F4F6] overflow-hidden">
                      <SmartImage
                        src={item.url}
                        alt={item.label}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      {selected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0F6B4B] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <p className="px-2.5 py-2 text-xs text-[#111315] truncate">{item.label}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
