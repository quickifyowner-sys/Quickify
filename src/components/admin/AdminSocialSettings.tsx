import React, { useState, useEffect } from 'react';
import { SiteSettings } from '../../types';
import { saveSettings } from '../../services/storage';
import { compressImage } from '../../utils/imageCompressor';
import { Save, Check, Facebook, Youtube, Send, Lock, Globe, Bell, Upload, RotateCcw, Image, Search, Tag, Loader2, AlertCircle, Crop, Eye, RefreshCw, Share2 } from 'lucide-react';
import { ImageCropperModal } from '../ImageCropperModal';
import { ReturningVisitorPopupModal } from '../ReturningVisitorPopupModal';

interface AdminSocialSettingsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminSocialSettings: React.FC<AdminSocialSettingsProps> = ({
  settings,
  onRefresh,
}) => {
  const [websiteName, setWebsiteName] = useState(settings.websiteName || 'Quickify');
  const [websiteBio, setWebsiteBio] = useState(settings.websiteBio || 'Instant Delivery & Trusted Digital Products Store in Bangladesh');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '/quickify_logo.svg');
  const [metaTitle, setMetaTitle] = useState(settings.metaTitle || 'Quickify - Buy Digital Products, E-books, Courses & Software');
  const [metaDescription, setMetaDescription] = useState(settings.metaDescription || 'Quickify - Your trusted platform for instant digital products, e-books, courses, software, and premium gadgets in Bangladesh.');
  const [metaKeywords, setMetaKeywords] = useState(settings.metaKeywords || 'digital products, e-books, online courses, software licenses, gadgets, quickify, buy online, bangladesh');
  const [adminPin, setAdminPin] = useState(settings.adminPin || '1234');
  const [adminPassword, setAdminPassword] = useState(settings.adminPassword || '');

  const [facebook, setFacebook] = useState(settings.socialLinks?.facebook || '');
  const [youtube, setYoutube] = useState(settings.socialLinks?.youtube || '');
  const [telegram, setTelegram] = useState(settings.socialLinks?.telegram || '');
  const [tiktok, setTiktok] = useState(settings.socialLinks?.tiktok || '');
  const [whatsapp, setWhatsapp] = useState(settings.socialLinks?.whatsapp || '');

  const [noticeText, setNoticeText] = useState(settings.noticeText || '');
  const [showNotice, setShowNotice] = useState(settings.showNotice ?? true);

  // Social Pop-up States
  const [popupEnabled, setPopupEnabled] = useState(settings.returningVisitorPopup?.enabled ?? true);
  const [popupTitle, setPopupTitle] = useState(settings.returningVisitorPopup?.title || 'আমাদের অফিসিয়াল কমিউনিটিতে যুক্ত থাকুন!');
  const [popupDescription, setPopupDescription] = useState(settings.returningVisitorPopup?.description || 'নতুন স্পেশাল অফার, ডিসকাউন্ট ভাউচার ও জরুরি আপডেট সবার আগে পেতে আমাদের সোশ্যাল চ্যানেলগুলোতে যুক্ত থাকুন।');
  const [popupTelegram, setPopupTelegram] = useState(settings.returningVisitorPopup?.telegramLink ?? '');
  const [popupYoutube, setPopupYoutube] = useState(settings.returningVisitorPopup?.youtubeLink ?? '');
  const [popupTiktok, setPopupTiktok] = useState(settings.returningVisitorPopup?.tiktokLink ?? '');
  const [popupFacebook, setPopupFacebook] = useState(settings.returningVisitorPopup?.facebookLink ?? '');
  const [popupWhatsapp, setPopupWhatsapp] = useState(settings.returningVisitorPopup?.whatsappLink ?? '');
  const [popupShowTiming, setPopupShowTiming] = useState<'always' | 'second_visit'>(settings.returningVisitorPopup?.showTiming || 'always');
  const [popupFrequency, setPopupFrequency] = useState<'per_session' | 'once_a_day' | 'every_time'>(settings.returningVisitorPopup?.frequency || 'every_time');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [resetCounterSuccess, setResetCounterSuccess] = useState(false);

  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Logo Cropper States
  const [showLogoCropper, setShowLogoCropper] = useState(false);
  const [pendingLogoSrc, setPendingLogoSrc] = useState('');

  // Handle file select for logo cropping
  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingLogoSrc(reader.result);
          setShowLogoCropper(true);
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const handleLogoCropComplete = (croppedBase64: string) => {
    setLogoUrl(croppedBase64);
    setUploadSuccess(true);
    setTimeout(() => setUploadSuccess(false), 3000);
  };

  // Sync inputs with live settings if they update in background or from Firestore
  useEffect(() => {
    if (settings) {
      setWebsiteName(settings.websiteName || 'Quickify');
      setWebsiteBio(settings.websiteBio || 'Instant Delivery & Trusted Digital Products Store in Bangladesh');
      setLogoUrl(settings.logoUrl || '/quickify_logo.svg');
      setMetaTitle(settings.metaTitle || 'Quickify - Buy Digital Products, E-books, Courses & Software');
      setMetaDescription(settings.metaDescription || 'Quickify - Your trusted platform for instant digital products, e-books, courses, software, and premium gadgets in Bangladesh.');
      setMetaKeywords(settings.metaKeywords || 'digital products, e-books, online courses, software licenses, gadgets, quickify, buy online, bangladesh');
      setAdminPin(settings.adminPin || '1234');
      setAdminPassword(settings.adminPassword || '');
      setFacebook(settings.socialLinks?.facebook || '');
      setYoutube(settings.socialLinks?.youtube || '');
      setTelegram(settings.socialLinks?.telegram || '');
      setTiktok(settings.socialLinks?.tiktok || '');
      setWhatsapp(settings.socialLinks?.whatsapp || '');
      setNoticeText(settings.noticeText || '');
      setShowNotice(settings.showNotice ?? true);
      setPopupEnabled(settings.returningVisitorPopup?.enabled ?? true);
      setPopupTitle(settings.returningVisitorPopup?.title || 'আমাদের অফিসিয়াল কমিউনিটিতে যুক্ত থাকুন!');
      setPopupDescription(settings.returningVisitorPopup?.description || 'নতুন স্পেশাল অফার, ডিসকাউন্ট ভাউচার ও জরুরি আপডেট সবার আগে পেতে আমাদের সোশ্যাল চ্যানেলগুলোতে যুক্ত থাকুন।');
      setPopupTelegram(settings.returningVisitorPopup?.telegramLink ?? '');
      setPopupYoutube(settings.returningVisitorPopup?.youtubeLink ?? '');
      setPopupTiktok(settings.returningVisitorPopup?.tiktokLink ?? '');
      setPopupFacebook(settings.returningVisitorPopup?.facebookLink ?? '');
      setPopupWhatsapp(settings.returningVisitorPopup?.whatsappLink ?? '');
      setPopupShowTiming(settings.returningVisitorPopup?.showTiming || 'always');
      setPopupFrequency(settings.returningVisitorPopup?.frequency || 'every_time');
    }
  }, [settings]);

  const handleResetCounter = () => {
    try {
      localStorage.removeItem('dg_customer_visits');
      sessionStorage.removeItem('dg_session_active');
      sessionStorage.removeItem('dg_visitor_popup_dismissed');
      setResetCounterSuccess(true);
      setTimeout(() => setResetCounterSuccess(false), 4000);
    } catch (e) {
      console.error('Reset counter error:', e);
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!file) return;
    setErrorMessage(null);
    setUploadingLogo(true);
    setUploadSuccess(false);
    try {
      // Compress logo with max dimension 500x500 at 0.85 quality.
      // Transparent PNGs/WebP retain alpha channel while keeping file size tiny (15-35KB).
      const compressed = await compressImage(file, 500, 500, 0.85);
      setLogoUrl(compressed);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err: any) {
      console.error('Logo compression failed:', err);
      setErrorMessage('লোগো প্রসেস করতে ব্যর্থ হয়েছে: ' + (err?.message || 'অনুগ্রহ করে ছোট ইমেজ আপলোড করুন'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const updated: SiteSettings = {
        ...settings,
        websiteName: websiteName.trim() || 'Quickify',
        websiteBio: websiteBio.trim() || 'Instant Delivery & Trusted Digital Products Store in Bangladesh',
        logoUrl: logoUrl.trim() || '/quickify_logo.svg',
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        metaKeywords: metaKeywords.trim(),
        adminPin: adminPin.trim() || '1234',
        adminPassword: adminPassword.trim(),
        noticeText: noticeText.trim(),
        showNotice,
        socialLinks: {
          facebook: facebook.trim(),
          youtube: youtube.trim(),
          telegram: telegram.trim(),
          tiktok: tiktok.trim(),
          whatsapp: whatsapp.trim(),
        },
        returningVisitorPopup: {
          enabled: popupEnabled,
          title: popupTitle.trim(),
          description: popupDescription.trim(),
          telegramLink: popupTelegram.trim(),
          youtubeLink: popupYoutube.trim(),
          tiktokLink: popupTiktok.trim(),
          facebookLink: popupFacebook.trim(),
          whatsappLink: popupWhatsapp.trim(),
          badgeText: 'OFFICIAL CHANNELS',
          showTiming: popupShowTiming,
          frequency: popupFrequency,
        },
      };

      await saveSettings(updated);
      onRefresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (err: any) {
      console.error('Error saving settings:', err);
      setErrorMessage(err?.message || 'সেটিংস সেভ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <h2 className="text-xl font-black text-slate-900">SEO Meta Tags, Social Media & Website Settings</h2>
        <p className="text-xs text-slate-500">Configure Google Search Engine Meta Title, Description, Keywords, Marquee Notice, and Social links</p>
      </div>

      {saved && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs p-3.5 rounded-xl flex items-center gap-2 font-bold">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>সোশ্যাল, এসইও ও লোগো সেটিংস সফলভাবে ক্লাউড ডাটাবেজে সেভ হয়েছে! পেজ রিফ্রেশ করলেও এটি সংরক্ষিত থাকবে।</span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 border border-red-300 text-red-800 text-xs p-3.5 rounded-xl flex items-center gap-2 font-bold">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        
        {/* General Info & Logo */}
        <div className="space-y-4 border-b pb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-blue-600" /> Website Name
              </label>
              <input
                type="text"
                required
                value={websiteName}
                onChange={(e) => setWebsiteName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-red-600" /> Admin Panel PIN
              </label>
              <input
                type="text"
                required
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-blue-600" /> Sign In Password (লগইন পাসওয়ার্ড)
              </label>
              <input
                type="text"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="নতুন সাইন-ইন পাসওয়ার্ড দিন"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Website Bio (Displayed under Quickify Brand Name on Hero Page) */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                Website Bio (হিরু ব্যানারে Quickify নামের নিচে প্রদর্শিত হবে)
              </label>
              <input
                type="text"
                value={websiteBio}
                onChange={(e) => setWebsiteBio(e.target.value)}
                placeholder="যেমন: Instant Delivery & Trusted Digital Products Store in Bangladesh"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                এই বায়ো টেক্সটটি ওয়েবসাইটের হিরু ব্যানারে Quickify ব্র্যান্ড নামের ঠিক নিচে সুন্দরভাবে প্রদর্শিত হবে।
              </p>
            </div>
          </div>

          {/* Official Shop Logo Section */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <label className="block text-xs font-extrabold text-slate-900 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Image className="w-4 h-4 text-blue-600" /> Official Store Logo (Used in Header, Website & PDF Invoices):
              </span>
              <span className="text-[10px] text-slate-500 font-bold">SVG / PNG / JPG</span>
            </label>

            {/* Dual Previews: Circular Profile Frame (Hero Banner) & Standard Box (Invoices/Header) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
              {/* Circular Hero Profile Frame Preview */}
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <div className="profile-logo-outer-circle w-14 h-14 rounded-full bg-white ring-3 ring-blue-500/20 shadow-md flex items-center justify-center overflow-hidden border-2 border-white">
                    <img
                      src={logoUrl?.trim() ? logoUrl : '/quickify_logo.svg'}
                      alt="Hero Profile Frame Preview"
                      className="profile-logo-round w-full h-full rounded-full object-cover object-center block"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                      }}
                    />
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-800">হিরু প্রোফাইল ফ্রেম (Hero Banner)</span>
                  <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <Check className="w-3 h-3" /> গোল প্রোফাইল ফ্রেম (Circular)
                  </span>
                </div>
              </div>

              {/* Standard Header / Invoices Preview */}
              <div className="flex items-center gap-3 sm:border-l border-slate-200 sm:pl-3">
                <div className="profile-logo-round w-12 h-12 bg-slate-50 rounded-full border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                  <img
                    src={logoUrl?.trim() ? logoUrl : '/quickify_logo.svg'}
                    alt="Store Logo Preview"
                    className="profile-logo-round w-full h-full rounded-full object-cover object-center block"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                    }}
                  />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-800">হেডার ও ইনভয়েস লোগো</span>
                  <span className="text-[10px] text-slate-500 font-medium">গোল শেপ ফিট</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3 rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload & Crop Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoFileSelect}
                />
              </label>

              {logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingLogoSrc(logoUrl);
                    setShowLogoCropper(true);
                  }}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs py-2 px-3 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="লোগোটি ক্রপ করে ফ্রেমের ঠিক মাঝামাঝি এডজাস্ট করুন"
                >
                  <Crop className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ক্রপ ও মাঝামাঝি এডজাস্ট করুন</span>
                </button>
              )}

              {logoUrl !== '/quickify_logo.svg' && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoUrl('/quickify_logo.svg');
                    setUploadSuccess(false);
                  }}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs py-2 px-3 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </button>
              )}

              {uploadSuccess && (
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg flex items-center gap-1">
                  <Check className="w-3 h-3" /> লোগো অপ্টিমাইজ সম্পন্ন
                </span>
              )}
            </div>

            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="অথবা লোগোর ইমেজ URL পেস্ট করুন (https://...)"
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
            />
            <p className="text-[10px] text-slate-500">
              * আপলোড করা লোগো স্বয়ংক্রিয়ভাবে কম্প্রেস ও ব্যাকগ্রাউন্ড স্বচ্ছ (Transparent) রেখে ক্লাউড ডাটাবেজে স্টোর হয়।
            </p>
          </div>
        </div>

        {/* SEO & Search Engine Meta Tags Section */}
        <div className="bg-gradient-to-br from-blue-50/50 to-indigo-50/50 p-4 sm:p-5 rounded-2xl border border-blue-200/80 space-y-4">
          <div className="flex items-center justify-between border-b border-blue-200/60 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black shadow-xs">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Search Engine Meta Tags (SEO)</h3>
                <p className="text-[11px] text-slate-500">গুগল ও সোশ্যাল মিডিয়ার জন্য টাইটেল, ডেসক্রিপশন এবং কিওয়ার্ড সেট করুন</p>
              </div>
            </div>
            <span className="text-[11px] font-bold bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full border border-blue-200 flex items-center gap-1">
              Dynamic Meta Updater
            </span>
          </div>

          <div className="space-y-3">
            {/* Meta Title */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-800 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-blue-600" /> Site Meta Title (&lt;title&gt;)
                </label>
                <span className={`text-[10px] font-mono font-bold ${metaTitle.length > 60 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {metaTitle.length} / 60 Chars
                </span>
              </div>
              <input
                type="text"
                required
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="e.g. Quickify - Buy Digital Products, E-books, Courses & Software"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 shadow-2xs"
              />
            </div>

            {/* Meta Description */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold text-slate-800 flex items-center gap-1">
                  <Search className="w-3.5 h-3.5 text-emerald-600" /> Meta Description (&lt;meta name="description"&gt;)
                </label>
                <span className={`text-[10px] font-mono font-bold ${metaDescription.length > 160 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {metaDescription.length} / 160 Chars
                </span>
              </div>
              <textarea
                rows={2}
                required
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="e.g. Quickify - Your trusted platform for instant digital products, e-books, courses, software..."
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 shadow-2xs"
              />
            </div>

            {/* Meta Keywords */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-purple-600" /> Meta Keywords (&lt;meta name="keywords"&gt;)
              </label>
              <input
                type="text"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                placeholder="e.g. digital products, e-books, courses, software, gadgets, buy online, bangladesh"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 shadow-2xs"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                কমা (,) দিয়ে আলাদা করে কিওয়ার্ডগুলো টাইপ করুন।
              </p>
            </div>

            {/* Google Search Result Preview Box */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5 shadow-2xs">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <span>Google Search Snippet Preview</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className="w-4 h-4 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-700 overflow-hidden">
                  <img src={logoUrl?.trim() ? logoUrl : '/quickify_logo.png'} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-slate-800 leading-tight">{websiteName || 'Quickify'}</span>
                  <span className="text-[10px] text-slate-400 leading-tight">https://{window.location.hostname}</span>
                </div>
              </div>
              <h4 className="text-sm font-bold text-blue-700 hover:underline cursor-pointer leading-snug line-clamp-1">
                {metaTitle || 'Quickify - Buy Digital Products'}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {metaDescription || 'Quickify - Your trusted platform for instant digital products...'}
              </p>
            </div>

          </div>
        </div>

        {/* Top Notice Marquee Settings */}
        <div className="space-y-3 border-b pb-4">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-blue-600" /> Website Top Notice Bar (Marquee):
            </label>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={showNotice}
                onChange={(e) => setShowNotice(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <textarea
            rows={2}
            value={noticeText}
            onChange={(e) => setNoticeText(e.target.value)}
            placeholder="Enter marquee notice text..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Social Media Links */}
        <div className="space-y-3">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
            Footer Social Media Links:
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Facebook */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Facebook className="w-3.5 h-3.5 text-blue-600" /> Facebook Page Link
              </label>
              <input
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* YouTube */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Youtube className="w-3.5 h-3.5 text-red-600" /> YouTube Channel Link
              </label>
              <input
                type="url"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://youtube.com/..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Telegram */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Send className="w-3.5 h-3.5 text-sky-500" /> Telegram Channel Link
              </label>
              <input
                type="url"
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                placeholder="https://t.me/..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* TikTok */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <span className="font-bold text-pink-500">🎵</span> TikTok Profile Link
              </label>
              <input
                type="url"
                value={tiktok}
                onChange={(e) => setTiktok(e.target.value)}
                placeholder="https://tiktok.com/@..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Floating WhatsApp Support Number */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <span className="text-emerald-600 font-bold">💬</span> WhatsApp Support Number (880...)
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="8801800000000"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Clicking the floating WhatsApp button on the bottom right corner will open a chat with this number.
              </p>
            </div>

          </div>
        </div>

        {/* Social Pop-up Settings */}
        <div className="bg-gradient-to-br from-indigo-50/80 via-blue-50/50 to-slate-50 border-2 border-indigo-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <Share2 className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-black text-slate-900 tracking-tight">
                  কাস্টমার সোশ্যাল পপ-আপ পেজ সেটিংস (Customer Social Pop-up Modal)
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                যেকোনো কাস্টমার ওয়েবসাইট ওপেন করলে তাদের সামনে একটি Pop Up পেজ শো করবে। এখানে টেলিগ্রাম, ইউটিউব, টিকটক, ফেসবুক লিংক এড করে দিলে কাষ্টমারের সামনে তা শো করবে।
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700">
                {popupEnabled ? 'পপ-আপ সক্রিয় (Active)' : 'পপ-আপ বন্ধ (Disabled)'}
              </span>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={popupEnabled}
                  onChange={(e) => setPopupEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
          </div>

          {/* Timing & Frequency Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/70 p-3.5 rounded-xl border border-indigo-100">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                পপ-আপ কখন শো করবে? (When to show)
              </label>
              <select
                value={popupShowTiming}
                onChange={(e) => setPopupShowTiming(e.target.value as 'always' | 'second_visit')}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
              >
                <option value="always">ওয়েবসাইট ওপেন করলেই শো করবে (ডিফল্ট - সকল ভিজিটর)</option>
                <option value="second_visit">শুধুমাত্র ২য় বার বা পরবর্তী ভিজিটে শো করবে</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                প্রদর্শনের ফ্রিকোয়েন্সি (Frequency)
              </label>
              <select
                value={popupFrequency}
                onChange={(e) => setPopupFrequency(e.target.value as 'per_session' | 'once_a_day' | 'every_time')}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
              >
                <option value="every_time">যতবার ওয়েবসাইটে প্রবেশ করবে ততবারই শো করবে (ডিফল্ট)</option>
                <option value="per_session">প্রতি ব্রাউজিং সেশনে ১ বার শো করবে</option>
                <option value="once_a_day">প্রতি ২৪ ঘণ্টায় সর্বোচ্চ একবার শো করবে</option>
              </select>
            </div>
          </div>

          {/* Title & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                পপ-আপ হেডিং / টাইটেল (Popup Title)
              </label>
              <input
                type="text"
                value={popupTitle}
                onChange={(e) => setPopupTitle(e.target.value)}
                placeholder="আমাদের অফিসিয়াল কমিউনিটিতে যুক্ত থাকুন!"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold font-hind-siliguri text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                পপ-আপ সাব-টাইটেল / মেসেজ (Popup Description)
              </label>
              <input
                type="text"
                value={popupDescription}
                onChange={(e) => setPopupDescription(e.target.value)}
                placeholder="নতুন অফার ও জরুরি আপডেট পেতে আমাদের সোশ্যাল চ্যানেলগুলোতে যুক্ত থাকুন।"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-normal font-hind-siliguri text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          {/* Social Links for Popup */}
          <div className="space-y-3 pt-2">
            <span className="text-[11px] font-black text-indigo-950 uppercase tracking-wider block">
              সোশ্যাল চ্যানেল লিংকসমূহ (যেগুলো লিংক দেবেন শুধুমাত্র সেগুলোই পপ-আপে শো করবে):
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Telegram Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-sky-500 text-white flex items-center justify-center text-[10px]">
                      <Send className="w-3 h-3 ml-0.5" />
                    </span>
                    Telegram Channel Link
                  </label>
                  {popupTelegram.trim() ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                      ✅ পেজে শো করবে
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      খালি (শো করবে না)
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={popupTelegram}
                  onChange={(e) => setPopupTelegram(e.target.value)}
                  placeholder="https://t.me/YourChannel"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* YouTube Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-red-600 text-white flex items-center justify-center text-[10px]">
                      <Youtube className="w-3 h-3" />
                    </span>
                    YouTube Channel Link
                  </label>
                  {popupYoutube.trim() ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                      ✅ পেজে শো করবে
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      খালি (শো করবে না)
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={popupYoutube}
                  onChange={(e) => setPopupYoutube(e.target.value)}
                  placeholder="https://youtube.com/@YourChannel"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Facebook Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center text-[10px]">
                      <Facebook className="w-3 h-3" />
                    </span>
                    Facebook Page / Group Link
                  </label>
                  {popupFacebook.trim() ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                      ✅ পেজে শো করবে
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      খালি (শো করবে না)
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={popupFacebook}
                  onChange={(e) => setPopupFacebook(e.target.value)}
                  placeholder="https://facebook.com/YourPage"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* TikTok Link */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">
                      🎵
                    </span>
                    TikTok Profile Link
                  </label>
                  {popupTiktok.trim() ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                      ✅ পেজে শো করবে
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      খালি (শো করবে না)
                    </span>
                  )}
                </div>
                <input
                  type="url"
                  value={popupTiktok}
                  onChange={(e) => setPopupTiktok(e.target.value)}
                  placeholder="https://tiktok.com/@YourProfile"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-pink-500"
                />
              </div>

              {/* WhatsApp Support */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                      💬
                    </span>
                    WhatsApp Link or Number (ঐচ্ছিক)
                  </label>
                  {popupWhatsapp.trim() ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md border border-emerald-300">
                      ✅ পেজে শো করবে
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      খালি (শো করবে না)
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={popupWhatsapp}
                  onChange={(e) => setPopupWhatsapp(e.target.value)}
                  placeholder="8801800000000 or https://wa.me/..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Preview & Testing Actions */}
          <div className="pt-3 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex items-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>পপ-আপ প্রিভিউ দেখুন (Preview)</span>
              </button>

              <button
                type="button"
                onClick={handleResetCounter}
                className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer"
                title="ব্রাউজার ভিজিট কাউন্টার রিসেট করুন যাতে নতুন করে টেস্ট করা যায়"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>ভিজিট কাউন্টার রিসেট (টেস্টিং)</span>
              </button>
            </div>

            {resetCounterSuccess && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-pulse">
                <Check className="w-3.5 h-3.5" /> ব্রাউজার হিস্ট্রি রিসেট হয়েছে! পেজ রিলোড বা ওয়েবসাইট ওপেন করলে সাথে সাথে পপ-আপ দেখতে পাবেন।
              </span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isSaving || uploadingLogo}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-xs px-6 py-3 rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>ক্লাউড ডাটাবেজে সেভ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>

          {saved && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-pulse">
              <Check className="w-4 h-4" /> সেটিংস সফলভাবে ক্লাউড ডাটাবেজে স্থায়ীভাবে সংরক্ষিত হয়েছে!
            </span>
          )}
        </div>

      </form>

      {/* Image Cropper Modal for Logo */}
      <ImageCropperModal
        isOpen={showLogoCropper}
        imageSrc={pendingLogoSrc}
        onClose={() => setShowLogoCropper(false)}
        onCropComplete={handleLogoCropComplete}
        title="স্টোর লোগো ক্রপ ও এডজাস্ট করুন (Crop Store Logo)"
        initialAspectRatio="1:1"
        maxOutputWidth={500}
        maxOutputHeight={500}
        circularPreview={true}
      />

      {/* Social Pop-up Live Preview Modal */}
      <ReturningVisitorPopupModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        settings={{
          ...settings,
          returningVisitorPopup: {
            enabled: popupEnabled,
            title: popupTitle,
            description: popupDescription,
            telegramLink: popupTelegram,
            youtubeLink: popupYoutube,
            tiktokLink: popupTiktok,
            facebookLink: popupFacebook,
            whatsappLink: popupWhatsapp,
            badgeText: 'OFFICIAL CHANNELS',
            showTiming: popupShowTiming,
            frequency: popupFrequency,
          },
        }}
        isPreview={true}
      />
    </div>
  );
};
