import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Search,
  Download,
  Star,
  ShieldCheck,
  CheckCircle2,
  Smartphone,
  ArrowLeft,
  Info,
  Check,
  Share2,
  Copy,
  ExternalLink,
  Layers,
  Flame,
  Award,
  Phone,
  Play
} from 'lucide-react';
import { FreeApp } from '../types';
import { getFreeApps, getSettings, incrementFreeAppDownload, rateFreeApp, formatDownloadCount, STORAGE_CHANGE_EVENT } from '../services/storage';
import {
  buildFreeAppPath,
  buildFreeAppShareUrl,
  extractIdFromSlug,
  parseCurrentRoute,
  updateBrowserPath,
} from '../utils/routes';

interface FreeAppsModalProps {
  isOpen: boolean;
  onClose: () => void;
  embedded?: boolean; // If true, renders inline inside main page underneath Hero Banner & Header
  onBackToShop?: () => void;
}

export const FreeAppsModal: React.FC<FreeAppsModalProps> = ({
  isOpen,
  onClose,
  embedded = false,
  onBackToShop
}) => {
  const [apps, setApps] = useState<FreeApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedApp, setSelectedApp] = useState<FreeApp | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [adsterraRedirectedApps, setAdsterraRedirectedApps] = useState<Record<string, boolean>>({});
  const [showTutorialVideoModal, setShowTutorialVideoModal] = useState(false);

  const [settings, setSettings] = useState(() => getSettings());

  const getYouTubeEmbedUrl = (url?: string) => {
    if (!url || !url.trim()) return null;
    const trimmed = url.trim();
    const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
    if (shortMatch && shortMatch[1]) {
      return `https://www.youtube.com/embed/${shortMatch[1]}?autoplay=1`;
    }
    const stdMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]+)/);
    if (stdMatch && stdMatch[1]) {
      return `https://www.youtube.com/embed/${stdMatch[1]}?autoplay=1`;
    }
    if (trimmed.includes('youtube.com/embed/')) {
      return trimmed.includes('?') ? `${trimmed}&autoplay=1` : `${trimmed}?autoplay=1`;
    }
    return null;
  };

  // Load apps and settings from storage and subscribe to real-time updates
  useEffect(() => {
    if (!isOpen && !embedded) return;
    const loaded = getFreeApps().filter(a => a.isActive !== false);
    setApps(loaded);
    setSettings(getSettings());

    const handleStorageChange = () => {
      setApps(getFreeApps().filter(a => a.isActive !== false));
      setSettings(getSettings());
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    };
  }, [isOpen, embedded]);

  // Auto open specific app if /free-apps/<slug--id> or legacy ?app=id is present in URL
  useEffect(() => {
    if (apps.length === 0) return;
    const parsed = parseCurrentRoute();
    const targetKey = parsed.type === 'free-apps' ? parsed.appKey : undefined;
    if (targetKey) {
      const extractedId = extractIdFromSlug(targetKey);
      const foundApp = apps.find((a) => a.id === extractedId || a.id === targetKey);
      if (foundApp) {
        setSelectedApp(foundApp);
      }
    }
  }, [apps]);

  // Sync selected Free App cleanly to domain-root path (/free-apps/<slug--id>)
  useEffect(() => {
    if (!isOpen && !embedded) return;
    if (selectedApp) {
      updateBrowserPath(buildFreeAppPath(selectedApp), false);
    } else if (embedded && window.location.pathname.startsWith('/free-apps/')) {
      updateBrowserPath('/free-apps', false);
    }
  }, [selectedApp, isOpen, embedded]);

  const copyAppShareUrl = (url: string, appName: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setDownloadSuccessToast(`"${appName}" শেয়ার লিংক কপি হয়েছে: ${url}`);
      setTimeout(() => setDownloadSuccessToast(null), 4000);
    }).catch(() => {
      setDownloadSuccessToast(`শেয়ার লিংক: ${url}`);
      setTimeout(() => setDownloadSuccessToast(null), 4000);
    });
  };

  const handleShareApp = (app: FreeApp, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const shareUrl = buildFreeAppShareUrl(app);
    
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: app.name,
        text: `Quickify Store - ${app.name} ফ্রী ডাউনলোড করুন!`,
        url: shareUrl,
      }).catch(() => {
        copyAppShareUrl(shareUrl, app.name);
      });
    } else {
      copyAppShareUrl(shareUrl, app.name);
    }
  };

  if (!isOpen && !embedded) return null;

  // Filter apps by category & search query
  const categoriesList: string[] = ['All', ...Array.from<string>(new Set(apps.map(a => a.category || 'Utility')))];
  
  const filteredApps = apps.filter(app => {
    const matchesCategory = selectedCategory === 'All' || (app.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = searchQuery.trim() === '' || 
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (app.developer || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const resolveSafeDownloadUrl = (
    rawUrl: string,
    appName: string
  ): { url: string; fileName: string; isDirectServerApk: boolean } | null => {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return null;

    // Reject unsafe or legacy base64/script protocols
    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('data:') ||
      lower.startsWith('javascript:') ||
      lower.startsWith('vbscript:')
    ) {
      return null;
    }

    const baseCleanName =
      (appName || 'Quickify_App')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64) || 'Quickify_App';
    const fileName = baseCleanName.toLowerCase().endsWith('.apk')
      ? baseCleanName
      : `${baseCleanName}.apk`;

    // Detect server-hosted direct APK download path (relative or absolute)
    const serverApkMatch = trimmed.match(/\/api\/download-apk\/([a-zA-Z0-9._-]+\.apk)(?:[?#].*)?$/i);
    if (serverApkMatch) {
      const serverFilename = serverApkMatch[1];
      const directUrl = `${window.location.origin}/api/download-apk/${encodeURIComponent(serverFilename)}?name=${encodeURIComponent(fileName)}`;
      return {
        url: directUrl,
        fileName,
        isDirectServerApk: true
      };
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return {
        url: parsed.toString(),
        fileName,
        isDirectServerApk: false
      };
    } catch {
      return null;
    }
  };

  const handleInstallApp = (app: FreeApp, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // Check if Adsterra Smartlink URL is configured by Admin & user hasn't clicked 1st time yet
    const adsterraUrl = settings.adsterraSmartlinkUrl?.trim();
    const hasRedirected = Boolean(adsterraRedirectedApps[app.id]);

    if (adsterraUrl && !hasRedirected && /^https?:\/\//i.test(adsterraUrl)) {
      // Record 1st click redirect for this app
      setAdsterraRedirectedApps((prev) => ({ ...prev, [app.id]: true }));

      setDownloadSuccessToast(
        `প্রথমে অন্য পেজে নিয়ে যাওয়া হচ্ছে। ঐ পেজ বন্ধ করে আবার "Install Now" বাটনে ক্লিক করুন!`
      );
      setTimeout(() => setDownloadSuccessToast(null), 6000);

      // Open Adsterra Smartlink URL in new tab
      window.open(adsterraUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    // Validate download URL before starting download
    const resolved = resolveSafeDownloadUrl(app.downloadUrl || '', app.name);
    if (!resolved) {
      setDownloadSuccessToast(`"${app.name}" এর ডাউনলোড লিংক পাওয়া যায়নি বা লিংকটি সঠিক নয়।`);
      setTimeout(() => setDownloadSuccessToast(null), 4000);
      return;
    }

    // 2nd Click (or if no Adsterra URL configured): Trigger direct download immediately inside user gesture!
    setDownloadingId(app.id);
    setDownloadSuccessToast(`"${app.name}" APK ডাউনলোড শুরু হয়েছে!`);

    // Real-time increment download count (non-blocking)
    incrementFreeAppDownload(app.id).catch(() => {});

    // Live update selectedApp state if detail view is open
    if (selectedApp && selectedApp.id === app.id) {
      let currentNum = 0;
      if (typeof selectedApp.downloadsCount === 'number') {
        currentNum = selectedApp.downloadsCount;
      } else if (typeof selectedApp.downloadsCount === 'string') {
        const parsed = parseInt(String(selectedApp.downloadsCount).replace(/[^0-9]/g, ''), 10);
        currentNum = isNaN(parsed) ? 0 : parsed;
      }
      setSelectedApp({
        ...selectedApp,
        downloadsCount: currentNum + 1
      });
    }

    // Synchronously trigger download inside click gesture so browsers never block or crash
    const link = document.createElement('a');
    link.href = resolved.url;
    link.style.display = 'none';
    if (resolved.isDirectServerApk) {
      // Server responds with Content-Disposition: attachment — downloads directly without opening a blank tab
      link.download = resolved.fileName;
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = resolved.fileName;
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      setDownloadingId((curr) => (curr === app.id ? null : curr));
    }, 1200);

    setTimeout(() => {
      setDownloadSuccessToast(null);
    }, 4000);
  };

  const handleCloseOrBack = () => {
    if (onBackToShop) {
      onBackToShop();
    } else {
      onClose();
    }
  };

  // Main Store Body Content
  const storeBodyJSX = (
    <div className="space-y-5 font-bangla text-slate-800">
      {/* 🌟 Section Header & Back Button Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 relative overflow-hidden">
        <div className="flex items-center gap-3.5 z-10">
          <button
            onClick={handleCloseOrBack}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-2xl transition-all cursor-pointer shadow-2xs border border-slate-200 shrink-0 active:scale-95"
            title="Back to Store"
          >
            <ArrowLeft className="w-4 h-4 text-slate-700" />
            <span>Back to Store</span>
          </button>

          <div className="h-7 w-px bg-slate-200 hidden xs:block" />

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 p-0.5 shadow-md shadow-emerald-600/20 shrink-0 flex items-center justify-center">
              <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
                <Smartphone className="w-5.5 h-5.5 text-emerald-600" />
              </div>
            </div>

            <div>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2 leading-none">
                <span>Free Apps Store</span>
              </h2>
            </div>
          </div>
        </div>

        {/* 🎬 Download Tutorial Video Button (Only show if tutorial video link is configured) */}
        {Boolean(settings.freeAppsTutorialVideoUrl?.trim()) && (
          <button
            type="button"
            onClick={() => setShowTutorialVideoModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:brightness-110 text-white font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-2xl transition-all cursor-pointer shadow-md shadow-red-600/20 active:scale-95 border border-red-500/60 z-10 shrink-0"
          >
            <Play className="w-4 h-4 fill-white text-white shrink-0" />
            <span>ডাউনলোড করার টিউটোরিয়াল ভিডিও</span>
          </button>
        )}
      </div>

      {/* Search Input Bar */}
      <div className="relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="অ্যাপসের নাম, ক্যাটাগরি বা বিষয় দিয়ে খুঁজুন (যেমন: Snaptube, CapCut, Tools)..."
          className="w-full pl-12 pr-10 py-3.5 bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white rounded-2xl text-sm text-slate-900 placeholder-slate-400 outline-none transition-all shadow-inner font-semibold"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 bg-slate-200 rounded-full p-1 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Download Success Toast Banner */}
      {downloadSuccessToast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-bold p-4 rounded-2xl flex items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5.5 h-5.5 text-emerald-600 shrink-0" />
            <span>{downloadSuccessToast}</span>
          </div>
          <button onClick={() => setDownloadSuccessToast(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-5 h-5" />
          </button>
        </motion.div>
      )}

      {/* 📱 ULTRA LUXURY APPS CARDS GRID */}
      {filteredApps.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-3">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shadow-xs">
            <Smartphone className="w-10 h-10" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">কোনো অ্যাপস পাওয়া যায়নি</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            আপনি যে সার্চ বা ক্যাটাগরিটি বেছে নিয়েছেন তাতে কোনো অ্যাপস নেই। এডমিন থেকে যুক্ত হলে সাথে সাথে এখানে দেখাবে।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5 items-stretch">
          {filteredApps.map((app, idx) => (
            <motion.div
              key={`free-app-${app.id || 'item'}-${idx}`}
              whileHover={{ y: -2 }}
              onClick={() => setSelectedApp(app)}
              className="bg-white hover:bg-slate-50/90 border border-slate-200/90 hover:border-emerald-500/80 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer group relative overflow-hidden h-[76px] sm:h-[84px]"
            >
              {/* Icon & App Details in Flat Slim Row */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 h-full">
                {/* App Icon */}
                <div className="relative w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-50 border border-slate-200 shrink-0 shadow-2xs group-hover:scale-105 transition-transform duration-200">
                  <img
                    src={app.icon}
                    alt={app.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/quickify_logo.png';
                    }}
                  />
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-center">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="font-black text-xs sm:text-sm text-slate-900 truncate leading-tight group-hover:text-emerald-700 transition-colors">
                      {app.name}
                    </h3>
                  </div>

                  {app.developerPhone && (
                    <p className="text-[9px] sm:text-[10px] font-semibold text-slate-600 truncate flex items-center gap-1 mt-0.5">
                      <Phone className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                      <span className="truncate">{app.developerPhone}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 mt-0.5 text-[9px] sm:text-[11px] text-slate-500 font-medium truncate">
                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded border border-slate-200 font-semibold text-[9px] shrink-0">
                      {app.fileSize || 'APK'}
                    </span>
                    <span className="text-emerald-700 font-bold flex items-center gap-0.5 truncate">
                      <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{formatDownloadCount(app.downloadsCount)}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons on the Right */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleShareApp(app, e)}
                  className="p-2 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-xl transition-all cursor-pointer border border-slate-200 shrink-0 active:scale-95"
                  title="Share App Link"
                >
                  <Share2 className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedApp(app);
                  }}
                  className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white font-black text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 shadow-md shadow-blue-600/20 transition-all active:scale-95 cursor-pointer shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Open</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 🌟 FULL SCREEN APP DETAIL & INSTALLATION VIEW (Mobile & PC/Desktop) */}
      {selectedApp && (
        <AnimatePresence>
          <motion.div
            key={`free-app-detail-${selectedApp.id || 'selected'}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-0 z-[100000] w-screen h-screen min-h-screen bg-[#F8FAFC] overflow-y-auto flex flex-col font-bangla text-slate-800"
          >
            {/* Top Sticky Header */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedApp(null)}
                  className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition-all cursor-pointer shadow-2xs border border-slate-200"
                  title="Back"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-700" />
                  <span>Back</span>
                </button>

                <div className="h-6 w-px bg-slate-200 hidden sm:block" />

                <div className="flex items-center gap-2">
                  <span className="font-black text-slate-900 text-sm sm:text-base truncate max-w-[200px] sm:max-w-xs">
                    {selectedApp.name}
                  </span>
                  <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-200 hidden xs:inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                    <span>Verified</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleShareApp(selectedApp, e)}
                  className="bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 font-bold text-xs px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Share App"
                >
                  <Share2 className="w-4 h-4 text-blue-600" />
                  <span className="hidden xs:inline">Share</span>
                </button>

                <button
                  onClick={() => setSelectedApp(null)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer border border-slate-200"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Main Content Area - Full Responsive Grid on PC & Mobile */}
            <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
              {/* App Main Showcase Card - 100% Match with Uploaded Design Image */}
              <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-slate-200/90 shadow-xl shadow-slate-200/50 space-y-5">
                {/* 1. Top Header: Logo (Left) + Title & Developer Name (Right) */}
                <div className="flex items-center gap-4">
                  {/* App Icon */}
                  <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-[24px] overflow-hidden bg-slate-50 border border-slate-200/90 shrink-0 shadow-md">
                    <img
                      src={selectedApp.icon}
                      alt={selectedApp.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/quickify_logo.png';
                      }}
                    />
                  </div>

                  {/* App Title & Developer */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight truncate">
                      {selectedApp.name}
                    </h1>
                    <p className="text-xs sm:text-sm font-bold text-blue-500 flex items-center gap-1 truncate">
                      <span>{selectedApp.developer || 'Quickify Official'}</span>
                      <Check className="w-4 h-4 text-blue-500 stroke-[3] shrink-0" />
                    </p>
                    {selectedApp.developerPhone && (
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 flex items-center gap-1.5 pt-0.5 truncate">
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>{selectedApp.developerPhone}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* 2. Full Width Vibrant Install Now Button & Share Action Bar */}
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleInstallApp(selectedApp)}
                    disabled={downloadingId === selectedApp.id}
                    className="flex-1 bg-gradient-to-r from-[#1B56FD] via-[#3B6BFF] to-[#5C3BFF] hover:from-[#1546CC] hover:to-[#4A2DE0] text-white font-black text-base sm:text-lg py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2.5 shadow-lg shadow-blue-500/30 cursor-pointer active:scale-98 transition-all disabled:opacity-50"
                  >
                    {downloadingId === selectedApp.id ? (
                      <>
                        <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Downloading...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-5.5 h-5.5 stroke-[2.5]" />
                        <span>Install Now</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleShareApp(selectedApp, e)}
                    className="bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 font-bold text-sm py-3.5 px-4 rounded-2xl border border-slate-200 flex items-center gap-2 transition-all active:scale-95 cursor-pointer shrink-0"
                    title="Share App Direct Link"
                  >
                    <Share2 className="w-5 h-5 text-blue-600 stroke-[2.5]" />
                    <span className="hidden xs:inline font-black">Share</span>
                  </button>
                </div>

                {/* 📌 Clear User Guidance Instruction Note (Under Install Now Button) */}
                <div className="bg-amber-50/90 border border-amber-300/90 text-amber-950 p-3 sm:p-3.5 rounded-2xl flex items-center gap-2.5 shadow-2xs text-xs font-bold leading-relaxed">
                  <Info className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>
                    Install Now বাটনে ক্লিক করলে প্রথমে অন্য পেজে নিয়ে যাবে, ঐ পেজ থেকে ক্লোজ করে আবার এসে ক্লিক করুন Install Now বাটনে।
                  </span>
                </div>

                {/* 🎬 Download Tutorial Video Banner Box (Only show if tutorial video link is configured) */}
                {Boolean(settings.freeAppsTutorialVideoUrl?.trim()) && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-gradient-to-r from-red-50 via-rose-50 to-red-100/60 border border-red-200/90 text-red-950 p-3.5 sm:p-4 rounded-2xl shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                        <Play className="w-5 h-5 fill-white" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900">ডাউনলোড করতে সমস্যা হচ্ছে?</p>
                        <p className="text-[11px] text-slate-600 font-medium">সহজে ডাউনলোড করার নিয়ম জানতে টিউটোরিয়াল ভিডিওটি দেখুন</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTutorialVideoModal(true)}
                      className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer shrink-0"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>ডাউনলোড করার টিউটোরিয়াল ভিডিও</span>
                    </button>
                  </div>
                )}

                {/* 📸 App Screenshots & Previews Gallery (Placed Directly Under Install Now Button) */}
                {selectedApp.screenshots && selectedApp.screenshots.length > 0 && (
                  <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider">
                        <span>App Preview Screenshot</span>
                      </h3>
                      <span className="text-[11px] text-slate-400 font-bold hidden sm:inline-block">
                        ট্যাপ করে ফুল-স্ক্রিনে বড় করে দেখুন
                      </span>
                    </div>

                    <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar scroll-smooth">
                      {selectedApp.screenshots.map((img, idx) => (
                        <div
                          key={idx}
                          onClick={() => setLightboxImage(img)}
                          className="w-32 sm:w-40 aspect-[9/16] rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0 shadow-2xs hover:shadow-md hover:border-blue-500 cursor-pointer transition-all duration-200 group relative"
                        >
                          <img src={img} alt={`App Preview ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Stats Row: Rating Pill, File Size Pill, Download Count */}
                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap pt-1">
                  {/* Rating Pill */}
                  <span className="bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-extrabold text-xs sm:text-sm px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-2xs">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>
                      {typeof selectedApp.rating === 'number' && selectedApp.rating > 0 
                        ? `${selectedApp.rating.toFixed(1)} / 5.0` 
                        : '4.9 / 5.0'}
                    </span>
                  </span>

                  {/* File Size Pill */}
                  <span className="bg-slate-100 text-slate-700 font-extrabold text-xs sm:text-sm px-3.5 py-1.5 rounded-full border border-slate-200/80">
                    {selectedApp.fileSize || '14.2 MB'}
                  </span>

                  {/* Download Count */}
                  <span className="text-slate-600 font-bold text-xs sm:text-sm flex items-center gap-1.5">
                    <ShieldCheck className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                    <span>{formatDownloadCount(selectedApp.downloadsCount)}</span>
                  </span>
                </div>

                {/* 4. Rate This App (Real Rating) Interactive Inner Box */}
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-[24px] p-5 text-center space-y-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900">Rate this app (Real Rating)</h4>
                    <p className="text-[11px] sm:text-xs font-medium text-slate-500 mt-0.5">Tap stars to submit your authentic review</p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 px-6 py-2.5 inline-flex items-center gap-2 shadow-2xs">
                    {[1, 2, 3, 4, 5].map((starNum) => (
                      <button
                        key={`user-star-${starNum}`}
                        type="button"
                        onClick={async () => {
                          if (!selectedApp) return;
                          await rateFreeApp(selectedApp.id, starNum);
                          setDownloadSuccessToast(`ধন্যবাদ! আপনি ${starNum} স্টার রেটিং দিয়েছেন।`);
                          setTimeout(() => setDownloadSuccessToast(null), 3000);
                        }}
                        className="p-1 hover:scale-125 transition-transform cursor-pointer group"
                        title={`Rate ${starNum} Stars`}
                      >
                        <Star className="w-5 h-5 text-amber-400 hover:fill-amber-400 transition-colors" />
                      </button>
                    ))}
                  </div>
                </div>
                {/* 5. Full Description & Features Section (Inside Same Unified Page Container) */}
                <div className="border-t border-slate-100 pt-5 space-y-3">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Info className="w-5 h-5 text-blue-600" />
                    <span>App Description</span>
                  </h3>
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/90 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                    {selectedApp.description}
                  </div>
                </div>

                {/* 6. Technical Specifications Grid (Inside Same Unified Page Container) */}
                <div className="border-t border-slate-100 pt-5 space-y-3">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">অ্যাপস ডিটেইলস ও স্পেসিফিকেশন</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-xs sm:text-sm">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90">
                      <span className="text-slate-500 block text-xs font-semibold">ক্যাটাগরি</span>
                      <span className="font-extrabold text-slate-900 mt-1 block">{selectedApp.category || 'Utility'}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90">
                      <span className="text-slate-500 block text-xs font-semibold">ভার্সন</span>
                      <span className="font-extrabold text-slate-900 mt-1 block">{selectedApp.version || 'v1.0.0'}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90">
                      <span className="text-slate-500 block text-xs font-semibold">ফাইল সাইজ</span>
                      <span className="font-extrabold text-slate-900 mt-1 block">{selectedApp.fileSize || '15 MB'}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90">
                      <span className="text-slate-500 block text-xs font-semibold">সিকিউরিটি</span>
                      <span className="font-extrabold text-emerald-700 mt-1 block">১০০% ভেরিফাইড</span>
                    </div>
                  </div>
                </div>
              </div>
            </main>

            {/* Bottom Footer Security Info */}
            <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2 mt-auto">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
              <span>Quickify Store Security • সমস্ত অ্যাপস প্লে স্টোর স্ট্যান্ডার্ড অনুযায়ী ১০০% সুরক্ষিত।</span>
            </footer>
          </motion.div>
        </AnimatePresence>
      )}

      {/* 🔍 Screenshot Fullscreen Lightbox Zoom Modal */}
      {lightboxImage && (
        <AnimatePresence>
          <motion.div
            key={`free-app-lightbox-${lightboxImage}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[200000] bg-slate-950/90 backdrop-blur-md p-4 sm:p-8 flex items-center justify-center cursor-zoom-out"
          >
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 bg-white/20 hover:bg-white/40 text-white rounded-full p-2.5 backdrop-blur-md transition-colors cursor-pointer border border-white/30"
              title="Close Preview"
            >
              <X className="w-6 h-6" />
            </button>

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-sm sm:max-w-md w-full aspect-[9/16] max-h-[85vh] rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-slate-900"
            >
              <img src={lightboxImage} alt="Fullscreen Screenshot Preview" className="w-full h-full object-contain" />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* 🎬 Free Apps Download Tutorial Video Modal */}
      {showTutorialVideoModal && (
        <AnimatePresence>
          <div
            key="free-app-tutorial-modal"
            onClick={() => setShowTutorialVideoModal(false)}
            className="fixed inset-0 z-[250000] bg-slate-950/85 backdrop-blur-md p-4 sm:p-6 flex items-center justify-center cursor-pointer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 text-white flex flex-col cursor-default font-bangla"
            >
              {/* Video Modal Header */}
              <div className="p-4 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Play className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">ডাউনলোড করার টিউটোরিয়াল ভিডিও</h3>
                    <p className="text-[11px] text-slate-400">Free Apps Store - সহজে ডাউনলোডের নিয়ম</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTutorialVideoModal(false)}
                  className="p-2 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Video Player Box */}
              <div className="relative aspect-video w-full bg-black flex items-center justify-center">
                {settings.freeAppsTutorialVideoUrl ? (
                  getYouTubeEmbedUrl(settings.freeAppsTutorialVideoUrl) ? (
                    <iframe
                      src={getYouTubeEmbedUrl(settings.freeAppsTutorialVideoUrl)!}
                      title="Free Apps Store Download Tutorial Video"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="p-6 text-center space-y-3">
                      <p className="text-xs text-slate-300">ভিডিও টিউটোরিয়াল প্লে করতে নিচে ক্লিক করুন:</p>
                      <a
                        href={settings.freeAppsTutorialVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Watch Video in New Tab</span>
                      </a>
                    </div>
                  )
                ) : (
                  <div className="p-8 text-center space-y-3 max-w-md mx-auto">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/20 text-red-500 flex items-center justify-center">
                      <Play className="w-7 h-7 fill-red-500" />
                    </div>
                    <h4 className="text-sm font-bold text-white">টিউটোরিয়াল ভিডিও লিঙ্ক সেট করা হয়নি</h4>
                    <p className="text-xs text-slate-400">
                      এডমিন প্যানেল থেকে (App Upload &gt; Settings) টিউটোরিয়াল ভিডিও লিংক বসানো হলে সরাসরি এখানে প্লে হবে।
                    </p>
                  </div>
                )}
              </div>

              {/* Video Footer */}
              <div className="p-3.5 bg-slate-800/80 border-t border-slate-700 text-center text-xs text-slate-400">
                <span>Free Apps Store • সহজ ও নিরাপদ ডাউনলোড করার গাইড</span>
              </div>
            </motion.div>
          </div>
        </AnimatePresence>
      )}
    </div>
  );

  // Render inline embedded if embedded prop is true, otherwise render full screen overlay modal
  if (embedded) {
    return (
      <div id="free-apps-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {storeBodyJSX}
      </div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        key="free-apps-overlay-modal"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 15 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed inset-0 z-[99999] w-screen h-screen min-h-screen bg-[#F8FAFC] overflow-y-auto font-bangla text-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {storeBodyJSX}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
