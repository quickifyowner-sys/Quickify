import React, { useState } from 'react';
import { SiteSettings, CATEGORIES } from '../../types';
import { saveSettings } from '../../services/storage';
import { compressImage } from '../../utils/imageCompressor';
import {
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  Check,
  Save,
  Info,
  BookOpen,
  Code,
  FileText,
  Layers,
  Smartphone,
  LayoutGrid,
  Crown,
  CheckCircle2,
  AlertCircle,
  Crop
} from 'lucide-react';
import { ImageCropperModal } from '../ImageCropperModal';

interface AdminCategoriesProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

interface CategoryMeta {
  key: string;
  name: string;
  nameBangla: string;
  defaultIcon: React.ReactNode;
  activeColor: string;
  samplePreset: string;
}

const CATEGORY_DEFINITIONS: CategoryMeta[] = [
  {
    key: 'All',
    name: 'ALL ITEMS',
    nameBangla: 'All Products Button',
    defaultIcon: <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-400" />,
    activeColor: 'from-slate-900 via-indigo-950 to-slate-900 border-indigo-400',
    samplePreset: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'Course',
    name: 'COURSE',
    nameBangla: 'Online Course Button',
    defaultIcon: <BookOpen className="w-7 h-7 sm:w-8 sm:h-8 text-blue-600" />,
    activeColor: 'from-blue-600 via-blue-700 to-indigo-700 border-blue-300',
    samplePreset: 'https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'Software',
    name: 'SOFTWARE',
    nameBangla: 'Software & Tools Button',
    defaultIcon: <Code className="w-7 h-7 sm:w-8 sm:h-8 text-purple-600" />,
    activeColor: 'from-purple-600 via-purple-700 to-pink-600 border-purple-300',
    samplePreset: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'eBook',
    name: 'EBOOK',
    nameBangla: 'Digital eBook Button',
    defaultIcon: <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-amber-600" />,
    activeColor: 'from-amber-500 via-orange-600 to-amber-600 border-amber-300',
    samplePreset: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'Resource',
    name: 'RESOURCE',
    nameBangla: 'Digital Resource Button',
    defaultIcon: <Layers className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-600" />,
    activeColor: 'from-emerald-600 via-teal-700 to-emerald-800 border-emerald-300',
    samplePreset: 'https://images.unsplash.com/photo-1629654297299-c8506221ca97?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'Gadget',
    name: 'GADGET',
    nameBangla: 'Physical Gadget Button',
    defaultIcon: <Smartphone className="w-7 h-7 sm:w-8 sm:h-8 text-rose-600" />,
    activeColor: 'from-rose-600 via-red-600 to-pink-600 border-rose-300',
    samplePreset: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=200&h=200&q=80',
  },
  {
    key: 'VIP',
    name: 'VIP MEMBERSHIP',
    nameBangla: 'VIP Membership Button',
    defaultIcon: <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500 fill-amber-400" />,
    activeColor: 'from-amber-400 via-yellow-400 to-amber-500 border-amber-300',
    samplePreset: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=200&h=200&q=80',
  },
];

export const AdminCategories: React.FC<AdminCategoriesProps> = ({ settings, onRefresh }) => {
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({
    ...(settings.categoryImages || {}),
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadingCategory, setUploadingCategory] = useState<string | null>(null);

  // Category Image Cropper States
  const [cropTargetCategory, setCropTargetCategory] = useState<string | null>(null);
  const [pendingCropImage, setPendingCropImage] = useState('');

  const handleImageUrlChange = (categoryKey: string, url: string) => {
    setCategoryImages((prev) => ({
      ...prev,
      [categoryKey]: url.trim(),
    }));
    setSaveSuccess(false);
  };

  const handleImageFileUpload = (categoryKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingCropImage(reader.result);
        setCropTargetCategory(categoryKey);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCropCurrentImage = (categoryKey: string) => {
    const existing = categoryImages[categoryKey];
    if (existing) {
      setPendingCropImage(existing);
      setCropTargetCategory(categoryKey);
    }
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    if (cropTargetCategory) {
      setCategoryImages((prev) => ({
        ...prev,
        [cropTargetCategory]: croppedDataUrl,
      }));
      setSaveSuccess(false);
      setCropTargetCategory(null);
    }
  };

  const handleRemoveImage = (categoryKey: string) => {
    setCategoryImages((prev) => {
      const updated = { ...prev };
      delete updated[categoryKey];
      return updated;
    });
    setSaveSuccess(false);
  };

  const handleApplyPreset = (categoryKey: string, presetUrl: string) => {
    setCategoryImages((prev) => ({
      ...prev,
      [categoryKey]: presetUrl,
    }));
    setSaveSuccess(false);
  };

  const handleResetAll = () => {
    if (window.confirm('Are you sure you want to remove custom images from all categories and reset to default icons?')) {
      setCategoryImages({});
      setSaveSuccess(false);
    }
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const cleanedImages: Record<string, string> = {};
      Object.entries(categoryImages).forEach(([key, val]) => {
        if (val && typeof val === 'string' && val.trim() !== '') {
          cleanedImages[key] = val.trim();
        }
      });

      const updatedSettings: SiteSettings = {
        ...settings,
        categoryImages: cleanedImages,
      };

      await saveSettings(updatedSettings);
      setSaveSuccess(true);
      onRefresh();
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to save category images:', err);
      alert('Failed to save category images. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-3 bg-red-50 text-red-600 rounded-2xl shrink-0 border border-red-100">
            <ImageIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-black text-slate-900">
                Category Button Images
              </h2>
              <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
                Live Frontend Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Customize category buttons on the homepage with custom icons or images. Upload files from your device or paste image URLs.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          <button
            type="button"
            onClick={handleResetAll}
            className="px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:text-red-600 bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            title="Remove custom images from all categories and reset to default icons"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className={`px-5 py-2.5 text-xs font-black rounded-xl text-white shadow-md flex items-center gap-2 transition-all cursor-pointer ${
              saveSuccess
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-red-600 hover:bg-red-700 active:scale-95'
            } disabled:opacity-50`}
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved Successfully!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success Notification Bar */}
      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">
              Category button images saved and published successfully! Updates are live on the homepage.
            </span>
          </div>
        </div>
      )}

      {/* Grid of Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {CATEGORY_DEFINITIONS.map((cat, idx) => {
          const currentImg = categoryImages[cat.key] || '';
          const hasImage = Boolean(currentImg && currentImg.trim());
          const isUploading = uploadingCategory === cat.key;

          return (
            <div
              key={`${cat.key}-${idx}`}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all hover:border-slate-300 hover:shadow-md"
            >
              {/* Card Header & Status */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span>{cat.name}</span>
                  </h3>
                </div>
                <span
                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    hasImage
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {hasImage ? 'Custom Image' : 'Default Icon'}
                </span>
              </div>

              {/* Preview Box & Live Category Button Visual */}
              <div className="flex items-center gap-4 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/60">
                <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-2xl aspect-square flex items-center justify-center overflow-hidden bg-white border border-slate-200 shadow-xs shrink-0 group">
                  {hasImage ? (
                    <img
                      src={currentImg}
                      alt={cat.name}
                      className="w-full h-full object-cover rounded-xl"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="p-2 flex items-center justify-center">
                      {cat.defaultIcon}
                    </div>
                  )}

                  {hasImage && (
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(cat.key)}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold cursor-pointer"
                      title="Remove image and reset to default icon"
                    >
                      <RotateCcw className="w-4 h-4 mb-0.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800">Live Preview</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {hasImage ? 'Custom image active' : 'Default system icon showing'}
                  </p>
                  {hasImage && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        type="button"
                        onClick={() => handleCropCurrentImage(cat.key)}
                        className="text-[11px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                        title="Crop or resize category image"
                      >
                        <Crop className="w-3 h-3 text-emerald-600" />
                        <span>Crop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(cat.key)}
                        className="text-[11px] text-red-600 hover:text-red-700 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Action 1: Upload from device */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Upload image from device:
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFileUpload(cat.key, e)}
                    disabled={isUploading}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                    id={`file-upload-${cat.key}`}
                  />
                  <div className="w-full py-2 px-3 border-2 border-dashed border-slate-300 hover:border-red-400 bg-white hover:bg-red-50/30 rounded-xl text-center flex items-center justify-center gap-2 text-xs font-bold text-slate-700 transition-colors">
                    {isUploading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5 text-red-600" />
                        <span>Select Image (PC or Mobile)</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action 2: Image URL input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <LinkIcon className="w-3 h-3 text-slate-500" />
                    <span>Or enter direct Image URL:</span>
                  </span>
                  {hasImage && (
                    <span className="text-[10px] text-slate-400 font-normal">
                      {currentImg.startsWith('data:') ? 'Base64 Upload' : 'External URL'}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={currentImg}
                  onChange={(e) => handleImageUrlChange(cat.key, e.target.value)}
                  placeholder="https://example.com/icon.png"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-red-500/30 focus:border-red-500 transition-all"
                />
              </div>

              {/* Sample Preset Button */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Sample Image:</span>
                <button
                  type="button"
                  onClick={() => handleApplyPreset(cat.key, cat.samplePreset)}
                  className="text-blue-600 hover:text-blue-700 font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>Use Sample Image</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Sticky Save Bar for ease of use */}
      <div className="sticky bottom-4 z-30 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-slate-700 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Info className="w-4 h-4 text-amber-400 shrink-0" />
          <p className="text-xs text-slate-200">
            After uploading or changing image links, click the <strong>"Save Changes"</strong> button.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving}
          className={`px-6 py-2.5 text-xs sm:text-sm font-black rounded-xl text-white shadow-lg flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
            saveSuccess
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-red-600 hover:bg-red-700 active:scale-95'
          } disabled:opacity-50`}
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Saving...</span>
            </>
          ) : saveSuccess ? (
            <>
              <Check className="w-4 h-4" />
              <span>Saved!</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>

      {/* Image Cropper Modal for Category Image */}
      <ImageCropperModal
        isOpen={Boolean(cropTargetCategory)}
        imageSrc={pendingCropImage}
        onClose={() => setCropTargetCategory(null)}
        onCropComplete={handleCropComplete}
        title="Crop & Resize Category Button Image"
        initialAspectRatio="1:1"
        maxOutputWidth={400}
        maxOutputHeight={400}
      />
    </div>
  );
};
