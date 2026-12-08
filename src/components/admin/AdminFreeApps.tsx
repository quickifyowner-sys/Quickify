import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FreeApp } from '../../types';
import { getFreeApps, addFreeApp, updateFreeApp, deleteFreeApp, getSettings, saveSettings, STORAGE_CHANGE_EVENT } from '../../services/storage';
import { auth } from '../../lib/firebase';
import {
  Plus,
  Edit2,
  Trash2,
  Smartphone,
  Download,
  Star,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  Eye,
  EyeOff,
  Upload,
  Image as ImageIcon,
  FileCode,
  X,
  Link as LinkIcon,
  Copy,
  Check,
  Loader2
} from 'lucide-react';

// Client-side image compression helper to keep Firestore FreeApp docs lightweight & fast
async function compressImageFile(file: File, maxWidth: number, maxHeight: number, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/webp', quality);
        URL.revokeObjectURL(objectUrl);
        resolve(compressed.startsWith('data:image/webp') ? compressed : canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objectUrl;
  });
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  try {
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
  } catch {
    // Fallback to Admin PIN header
  }
  const pin = getSettings()?.adminPin;
  if (pin) {
    headers['X-Admin-Pin'] = pin;
  }
  return headers;
}

function extractUploadedApkFilename(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/\/api\/download-apk\/([a-zA-Z0-9._-]+\.apk)(?:[?#]|$)/i);
  return match ? decodeURIComponent(match[1]) : null;
}

export const AdminFreeApps: React.FC = () => {
  const [apps, setApps] = useState<FreeApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [developer, setDeveloper] = useState('');
  const [developerPhone, setDeveloperPhone] = useState('');
  const [icon, setIcon] = useState('');
  const [category, setCategory] = useState('Tools');
  const [version, setVersion] = useState('v1.0.0');
  const [fileSize, setFileSize] = useState('15.4 MB');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [description, setDescription] = useState('');
  const [rating, setRating] = useState<number | string>(5.0);
  const [downloadsCount, setDownloadsCount] = useState('0');
  const [isActive, setIsActive] = useState(true);

  // Screenshots & APK File Upload States
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [screenshotUrlInput, setScreenshotUrlInput] = useState('');
  const [apkFileName, setApkFileName] = useState('');
  const [isUploadingApk, setIsUploadingApk] = useState(false);
  const [apkUploadProgress, setApkUploadProgress] = useState(0);
  const [apkUploadStatusText, setApkUploadStatusText] = useState('');
  const [copiedApkLink, setCopiedApkLink] = useState(false);
  const apkAbortControllerRef = useRef<AbortController | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Adsterra Ads & Tutorial Video Config State for FREE APPS Page
  const [adsterraSmartlinkUrl, setAdsterraSmartlinkUrl] = useState('');
  const [freeAppsTutorialVideoUrl, setFreeAppsTutorialVideoUrl] = useState('');
  const [adsterraSavedMsg, setAdsterraSavedMsg] = useState(false);

  const loadApps = () => {
    setApps(getFreeApps());
    const currentSettings = getSettings();
    setAdsterraSmartlinkUrl(currentSettings.adsterraSmartlinkUrl || '');
    setFreeAppsTutorialVideoUrl(currentSettings.freeAppsTutorialVideoUrl || '');
  };

  const handleSaveAdsterraConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const currentSettings = getSettings();
      const updated = {
        ...currentSettings,
        adsterraSmartlinkUrl: adsterraSmartlinkUrl.trim(),
        freeAppsTutorialVideoUrl: freeAppsTutorialVideoUrl.trim()
      };
      await saveSettings(updated);
      setAdsterraSavedMsg(true);
      setTimeout(() => setAdsterraSavedMsg(false), 3000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save settings.');
    }
  };

  useEffect(() => {
    loadApps();
    const handleStorageChange = () => loadApps();
    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
  }, []);

  const resetForm = () => {
    setIsEditing(false);
    setEditingAppId(null);
    setName('');
    setDeveloper('');
    setDeveloperPhone('');
    setIcon('');
    setCategory('Tools');
    setVersion('v1.0.0');
    setFileSize('15.4 MB');
    setDownloadUrl('');
    setDescription('');
    setRating(5.0);
    setDownloadsCount('0');
    setIsActive(true);
    setScreenshots([]);
    setScreenshotUrlInput('');
    setApkFileName('');
    setApkUploadProgress(0);
    setApkUploadStatusText('');
    setCopiedApkLink(false);
    setErrorMsg('');
  };

  const handleEdit = (app: FreeApp) => {
    setIsEditing(true);
    setEditingAppId(app.id);
    setName(app.name || '');
    setDeveloper(app.developer || '');
    setDeveloperPhone(app.developerPhone || '');
    setIcon(app.icon || '');
    setCategory(app.category || 'Tools');
    setVersion(app.version || 'v1.0.0');
    setFileSize(app.fileSize || '15 MB');
    setDownloadUrl(app.downloadUrl || '');
    setDescription(app.description || '');
    setRating(app.rating !== undefined ? app.rating : 5.0);
    setDownloadsCount(app.downloadsCount !== undefined ? String(app.downloadsCount) : '0');
    setIsActive(app.isActive !== false);
    setScreenshots(app.screenshots || []);
    setScreenshotUrlInput('');
    setApkFileName('');
    setApkUploadProgress(0);
    setApkUploadStatusText('');
    setCopiedApkLink(false);
    setErrorMsg('');

    // Smooth scroll to form element with animated focus
    setTimeout(() => {
      const el = document.getElementById('free-app-form');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  // 1. Direct App Icon File Upload Handler (Compressed to keep Firestore doc fast)
  const handleIconFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Icon file size must be within 10 MB.');
      return;
    }
    try {
      setErrorMsg('');
      const compressed = await compressImageFile(file, 256, 256, 0.82);
      setIcon(compressed);
    } catch {
      setErrorMsg('Failed to process icon image. Please try another image.');
    } finally {
      e.target.value = '';
    }
  };

  // 2. Direct Multiple Screenshots Upload Handler (Compressed to prevent 1MB Firestore limit errors)
  const handleScreenshotsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 8 - screenshots.length);
    const selectedFiles = files.slice(0, remainingSlots > 0 ? remainingSlots : 8);

    try {
      setErrorMsg('');
      const compressedList: string[] = [];
      for (const file of selectedFiles) {
        if (file.size > 10 * 1024 * 1024) continue;
        const compressed = await compressImageFile(file, 540, 960, 0.72);
        compressedList.push(compressed);
      }
      if (compressedList.length > 0) {
        setScreenshots((prev) => [...prev, ...compressedList].slice(0, 8));
      }
    } catch {
      setErrorMsg('Some screenshots could not be processed. Please try JPG/PNG images.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddScreenshotUrl = () => {
    if (!screenshotUrlInput.trim()) return;
    setScreenshots((prev) => [...prev, screenshotUrlInput.trim()].slice(0, 8));
    setScreenshotUrlInput('');
  };

  const handleRemoveScreenshot = (index: number) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCancelApkUpload = async () => {
    if (apkAbortControllerRef.current) {
      apkAbortControllerRef.current.abort();
      apkAbortControllerRef.current = null;
    }
    const pendingId = activeUploadIdRef.current;
    activeUploadIdRef.current = null;
    if (pendingId) {
      try {
        const authHeaders = await getAdminAuthHeaders();
        await fetch('/api/upload-apk/abort', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ uploadId: pendingId })
        });
      } catch {
        // Ignore cleanup failure
      }
    }
    setIsUploadingApk(false);
    setApkUploadProgress(0);
    setApkUploadStatusText('');
  };

  // 3. Direct APK File Upload Handler (tries direct multipart upload first, with seamless chunked stream fallback)
  const handleApkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');

    if (!file.name.toLowerCase().endsWith('.apk')) {
      setErrorMsg('শুধুমাত্র .apk ফাইল আপলোড করা যাবে। অনুগ্রহ করে সঠিক Android APK ফাইল সিলেক্ট করুন।');
      return;
    }

    const maxBytes = 500 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg('APK ফাইলের সাইজ সর্বোচ্চ 500 MB হতে পারবে। বড় ফাইলের জন্য Google Drive বা Mediafire লিংক ব্যবহার করুন।');
      return;
    }

    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    const formattedSize = file.size >= 1024 * 1024 ? `${sizeInMB} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setFileSize(formattedSize);
    setApkFileName(file.name);

    if (!name.trim()) {
      const cleanName = file.name.replace(/\.apk$/i, '').replace(/[-_]+/g, ' ').trim();
      setName(cleanName);
    }

    if (isUploadingApk) {
      await handleCancelApkUpload();
    }

    const controller = new AbortController();
    apkAbortControllerRef.current = controller;
    setIsUploadingApk(true);
    setApkUploadProgress(1);
    setApkUploadStatusText(`Uploading ${formattedSize}...`);

    try {
      const authHeaders = await getAdminAuthHeaders();

      // Try direct multipart upload (POST /api/upload-apk) with Multer
      const formData = new FormData();
      formData.append('apkFile', file);

      setApkUploadProgress(25);
      setApkUploadStatusText(`Uploading APK to server (${formattedSize})...`);

      const multipartResp = await fetch('/api/upload-apk', {
        method: 'POST',
        headers: {
          ...authHeaders
        },
        body: formData,
        signal: controller.signal
      }).catch(() => null);

      if (multipartResp && multipartResp.ok) {
        const multipartData = await multipartResp.json().catch(() => ({}));
        if (multipartData?.success && multipartData?.url) {
          activeUploadIdRef.current = null;
          apkAbortControllerRef.current = null;
          const fullDirectLink = `${window.location.origin}${multipartData.url}`;
          setDownloadUrl(fullDirectLink);
          setApkUploadProgress(100);
          setApkUploadStatusText('Direct APK Link Ready!');
          setSuccessMsg(`"${file.name}" সফলভাবে আপলোড হয়ে Direct Download Link তৈরি হয়েছে!`);
          setTimeout(() => setSuccessMsg(''), 5000);
          setIsUploadingApk(false);
          return;
        }
      }

      // Fallback: Chunked upload stream if multipart upload encountered proxy limits
      setApkUploadStatusText('Switching to secure chunked stream upload...');
      const initResp = await fetch('/api/upload-apk/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size
        }),
        signal: controller.signal
      });

      const initData = await initResp.json().catch(() => ({}));
      if (!initResp.ok || !initData?.success || !initData?.uploadId) {
        throw new Error(initData?.error || 'APK আপলোড শুরু করা যায়নি।');
      }

      const uploadId: string = initData.uploadId;
      const chunkSize: number = initData.chunkSize || 2 * 1024 * 1024;
      activeUploadIdRef.current = uploadId;

      const totalChunks = Math.ceil(file.size / chunkSize);
      let uploadedBytes = 0;

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunkBlob = file.slice(start, end);

        const chunkResp = await fetch('/api/upload-apk/chunk', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Upload-Id': uploadId,
            'X-Chunk-Index': String(chunkIndex),
            ...authHeaders
          },
          body: chunkBlob,
          signal: controller.signal
        });

        const chunkData = await chunkResp.json().catch(() => ({}));
        if (!chunkResp.ok || !chunkData?.success) {
          throw new Error(chunkData?.error || 'APK আপলোডের সময় সমস্যা হয়েছে। আবার চেষ্টা করুন।');
        }

        uploadedBytes = end;
        const pct = Math.min(99, Math.round((uploadedBytes / file.size) * 100));
        const uploadedMB = (uploadedBytes / (1024 * 1024)).toFixed(1);
        setApkUploadProgress(pct);
        setApkUploadStatusText(`${pct}% (${uploadedMB} MB / ${formattedSize})`);
      }

      setApkUploadStatusText('Generating Direct Download Link...');
      const completeResp = await fetch('/api/upload-apk/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({ uploadId }),
        signal: controller.signal
      });

      const completeData = await completeResp.json().catch(() => ({}));
      if (!completeResp.ok || !completeData?.success || !completeData?.url) {
        throw new Error(completeData?.error || 'APK লিংক তৈরি করতে ব্যর্থ হয়েছে।');
      }

      activeUploadIdRef.current = null;
      apkAbortControllerRef.current = null;

      const fullDirectLink = `${window.location.origin}${completeData.url}`;
      setDownloadUrl(fullDirectLink);
      setApkUploadProgress(100);
      setApkUploadStatusText('Direct APK Link Ready!');
      setSuccessMsg(`"${file.name}" সফলভাবে আপলোড হয়ে Direct Download Link তৈরি হয়েছে!`);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setErrorMsg('APK আপলোড বাতিল করা হয়েছে।');
      } else {
        setErrorMsg(err?.message || 'APK আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।');
      }
      setApkUploadProgress(0);
      setApkUploadStatusText('');
    } finally {
      setIsUploadingApk(false);
    }
  };

  const handleCopyApkLink = () => {
    if (!downloadUrl.trim()) return;
    navigator.clipboard.writeText(downloadUrl.trim()).then(() => {
      setCopiedApkLink(true);
      setTimeout(() => setCopiedApkLink(false), 2000);
    }).catch(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (isUploadingApk) {
      setErrorMsg('APK ফাইল আপলোড চলছে, অনুগ্রহ করে আপলোড শেষ হওয়া পর্যন্ত অপেক্ষা করুন।');
      return;
    }

    if (!name.trim()) {
      setErrorMsg('Please enter app name.');
      return;
    }

    const cleanDownloadUrl = downloadUrl.trim();
    const hasUploadedApk = Boolean(apkFileName.trim() || cleanDownloadUrl.includes('/api/download-apk/'));
    const hasExternalLink = Boolean(cleanDownloadUrl && !cleanDownloadUrl.includes('/api/download-apk/'));

    if (!hasUploadedApk && !hasExternalLink) {
      setErrorMsg('Please upload an APK file or provide a download link.');
      return;
    }

    if (cleanDownloadUrl.startsWith('data:')) {
      setErrorMsg('পুরনো Base64 ফাইল সাপোর্ট করে না। অনুগ্রহ করে APK ফাইলটি পুনরায় আপলোড করুন যাতে সরাসরি লিংক তৈরি হয়।');
      return;
    }

    if (cleanDownloadUrl && !cleanDownloadUrl.startsWith('http://') && !cleanDownloadUrl.startsWith('https://') && !cleanDownloadUrl.startsWith('/api/download-apk/')) {
      setErrorMsg('অনুগ্রহ করে সঠিক http://, https:// বা আপলোড করা APK ডাউনলোড লিংক দিন।');
      return;
    }

    try {
      const appData = {
        name: name.trim(),
        developer: developer.trim() || 'Quickify Store Developer',
        developerPhone: developerPhone.trim() || undefined,
        icon: icon.trim() || '/quickify_logo.png',
        category: category.trim() || 'Tools',
        version: version.trim() || 'v1.0.0',
        fileSize: fileSize.trim() || '15 MB',
        downloadUrl: cleanDownloadUrl,
        description: description.trim() || 'Quickify Verified Free App for high performance installation.',
        rating: rating !== '' && !isNaN(Number(rating)) ? Number(rating) : 5.0,
        downloadsCount: downloadsCount.trim() ? (isNaN(Number(downloadsCount)) ? downloadsCount.trim() : Number(downloadsCount)) : 0,
        screenshots: screenshots,
        isActive: isActive
      };

      if (isEditing && editingAppId) {
        await updateFreeApp(editingAppId, appData);
        setSuccessMsg('Free app updated successfully!');
      } else {
        await addFreeApp(appData);
        setSuccessMsg('New free app added to list successfully!');
      }

      resetForm();
      loadApps();

      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error saving app.');
    }
  };

  const handleDelete = async (id: string) => {
    const targetApp = apps.find((a) => a.id === id);
    if (window.confirm('Are you sure you want to delete this free app permanently?')) {
      await deleteFreeApp(id);

      // Best-effort cleanup of server-hosted APK file if applicable
      const uploadedFilename = extractUploadedApkFilename(targetApp?.downloadUrl);
      if (uploadedFilename) {
        try {
          const authHeaders = await getAdminAuthHeaders();
          await fetch(`/api/upload-apk/${encodeURIComponent(uploadedFilename)}`, {
            method: 'DELETE',
            headers: authHeaders
          });
        } catch {
          // Ignore server file cleanup error
        }
      }

      loadApps();
      setSuccessMsg('App removed from list successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    }
  };

  const handleToggleActive = async (app: FreeApp) => {
    await updateFreeApp(app.id, { isActive: !app.isActive });
    loadApps();
  };

  const filteredApps = apps.filter(app => 
    app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (app.category || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 text-white p-5 sm:p-6 rounded-3xl shadow-xl border border-emerald-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Smartphone className="w-6 h-6 text-emerald-400" />
              <span>Free Apps Upload</span>
            </h2>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[11px] font-black px-3 py-0.5 rounded-full">
              {apps.length} APPS
            </span>
          </div>
        </div>

        <button
          onClick={() => {
            if (isEditing) resetForm();
            else {
              const el = document.getElementById('free-app-form');
              el?.scrollIntoView({ behavior: 'smooth' });
            }
          }}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-4 py-3 rounded-2xl flex items-center justify-center gap-1.5 shadow-lg cursor-pointer transition-all active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>{isEditing ? 'Cancel Edit' : 'Upload New App'}</span>
        </button>
      </div>

      {/* 🎯 Adsterra Ads & Smartlink Settings Box (Only for Free Apps Page) */}
      <form onSubmit={handleSaveAdsterraConfig} className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border-2 border-amber-400/80 rounded-3xl p-5 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <span className="text-amber-600 font-bold">🎯</span>
              <span>Adsterra Ads & Smartlink Settings (Only for Free Apps Page)</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              Enter your Adsterra Smartlink URL and YouTube Tutorial Video link for the Free Apps Store.
            </p>
          </div>

          <button
            type="submit"
            className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
          >
            Save Settings
          </button>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              🎯 Adsterra Smartlink URL:
            </label>
            <input
              type="url"
              value={adsterraSmartlinkUrl}
              onChange={(e) => setAdsterraSmartlinkUrl(e.target.value)}
              placeholder="Paste Adsterra Smartlink URL (e.g. https://www.highratecpmnetwork.com/xyz...)"
              className="w-full px-4 py-2.5 bg-white border border-amber-300 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-amber-600 shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              🎬 Free Apps Store Download Tutorial Video Link (YouTube URL / Video Link):
            </label>
            <input
              type="url"
              value={freeAppsTutorialVideoUrl}
              onChange={(e) => setFreeAppsTutorialVideoUrl(e.target.value)}
              placeholder="Paste YouTube Tutorial Link (e.g. https://www.youtube.com/watch?v=XXXXXX)"
              className="w-full px-4 py-2.5 bg-white border border-amber-300 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-amber-600 shadow-2xs"
            />
          </div>
        </div>

        {adsterraSavedMsg && (
          <div className="text-xs font-bold text-emerald-700 bg-emerald-100 p-2.5 rounded-xl border border-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings saved successfully! Tutorial video button &amp; Adsterra link updated.</span>
          </div>
        )}
      </form>

      {/* Success / Error Alerts */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold p-4 rounded-2xl flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold p-4 rounded-2xl flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid: Form & Apps List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form */}
        <motion.div
          key={editingAppId || 'new-app-form'}
          initial={{ opacity: 0, y: 15, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          id="free-app-form"
          className={`lg:col-span-1 rounded-3xl border p-5 sm:p-6 space-y-4 shadow-sm h-fit transition-all ${
            isEditing
              ? 'bg-white border-blue-500 ring-2 ring-blue-500/20 shadow-lg'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
              <span>{isEditing ? 'Edit App Details' : 'Upload Free App'}</span>
            </h3>
            {isEditing && (
              <button onClick={resetForm} className="text-xs font-bold text-slate-500 hover:text-slate-800 underline">
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">App Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Snaptube Pro (Ad-Free)"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Developer Name</label>
                <input
                  type="text"
                  value={developer}
                  onChange={(e) => setDeveloper(e.target.value)}
                  placeholder="e.g. VIP Tools Lab"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
                >
                  <option value="Tools">Tools</option>
                  <option value="Productivity">Productivity</option>
                  <option value="Social">Social</option>
                  <option value="Utility">Utility</option>
                  <option value="Editing">Editing</option>
                  <option value="Gaming">Gaming</option>
                  <option value="Media">Media</option>
                </select>
              </div>
            </div>

            {/* Developer Contact Number (Optional) */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Developer Number (Optional / ঐচ্ছিক)</label>
              <input
                type="text"
                value={developerPhone}
                onChange={(e) => setDeveloperPhone(e.target.value)}
                placeholder="e.g. 01875772983"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            {/* 📸 1. App Icon Direct Upload / URL */}
            <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>App Icon (Image / Logo) *</span>
                {icon && <span className="text-[10px] text-emerald-600 font-black">✓ Icon Set</span>}
              </label>

              <div className="flex items-center gap-3">
                <label className="flex-1 bg-white hover:bg-slate-100 border border-dashed border-emerald-400 text-emerald-800 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-all">
                  <Upload className="w-4 h-4 text-emerald-600" />
                  <span>Upload Icon from Device</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIconFileUpload}
                    className="hidden"
                  />
                </label>

                {icon && (
                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-200 border border-slate-300 shrink-0 shadow-xs">
                    <img src={icon} alt="Icon Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="Or paste direct image URL..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
              />
            </div>

            {/* 📦 2. Direct APK File Upload -> Instant Direct Link */}
            <div className="space-y-2.5 bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-200/90">
              <label className="text-xs font-bold text-emerald-950 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <FileCode className="w-4 h-4 text-emerald-700" />
                  <span>APK File Download *</span>
                </span>
                {isUploadingApk ? (
                  <span className="text-[10px] text-amber-700 font-black flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Uploading {apkUploadProgress}%</span>
                  </span>
                ) : (
                  downloadUrl && !downloadUrl.startsWith('data:') && (
                    <span className="text-[10px] text-emerald-700 font-black">✓ Direct Link Ready</span>
                  )
                )}
              </label>

              <label
                className={`w-full font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md transition-all ${
                  isUploadingApk
                    ? 'bg-emerald-400 text-white cursor-not-allowed opacity-90'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95'
                }`}
              >
                {isUploadingApk ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading APK ({apkUploadProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 stroke-[2.5]" />
                    <span>Upload APK File from PC / Mobile</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  onChange={handleApkFileUpload}
                  disabled={isUploadingApk}
                  className="hidden"
                />
              </label>

              {/* Live Chunked Upload Progress Bar */}
              {isUploadingApk && (
                <div className="bg-white p-2.5 rounded-xl border border-emerald-300 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                    <span className="truncate">{apkUploadStatusText || `Uploading ${apkFileName}...`}</span>
                    <button
                      type="button"
                      onClick={handleCancelApkUpload}
                      className="text-rose-600 hover:text-rose-800 font-extrabold ml-2 cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-200"
                      style={{ width: `${Math.max(4, apkUploadProgress)}%` }}
                    />
                  </div>
                </div>
              )}

              {apkFileName && !isUploadingApk && (
                <div className="bg-white p-2.5 rounded-xl border border-emerald-200 text-xs text-emerald-900 font-bold flex items-center justify-between gap-2">
                  <span className="truncate">📦 {apkFileName}</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md shrink-0">{fileSize}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <LinkIcon className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={downloadUrl}
                    onChange={(e) => setDownloadUrl(e.target.value)}
                    placeholder="Upload APK to auto-generate link, or paste direct URL..."
                    className="w-full pl-8 pr-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs text-slate-800 outline-none focus:border-emerald-500"
                  />
                </div>
                {downloadUrl && !downloadUrl.startsWith('data:') && (
                  <button
                    type="button"
                    onClick={handleCopyApkLink}
                    className="p-2 bg-white hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl transition-colors cursor-pointer shrink-0"
                    title="Copy APK Download Link"
                  >
                    {copiedApkLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
              </div>

              {downloadUrl && downloadUrl.includes('/api/download-apk/') && (
                <div className="flex items-center justify-between text-[11px] bg-emerald-100/70 text-emerald-900 px-3 py-1.5 rounded-xl border border-emerald-200">
                  <span className="font-bold">APK সরাসরি ডাউনলোড লিংকে কনভার্ট হয়েছে</span>
                  <a
                    href={downloadUrl}
                    download
                    className="font-black text-emerald-700 hover:underline flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Test</span>
                  </a>
                </div>
              )}
            </div>

            {/* 🖼️ 3. App Screenshots & Previews Upload System (6-8 Images) */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-blue-600" />
                  <span>App Screenshots & Previews (6-8 Images)</span>
                </label>
                <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                  screenshots.length >= 6 
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300' 
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {screenshots.length}/8 Screenshots Added
                </span>
              </div>

              <p className="text-[11px] text-slate-500 font-medium">
                প্লে স্টোর ফিল পেতে ৬ থেকে ৮ টি হাই-কোয়ালিটি অ্যান্ড্রয়েড স্ক্রিনশট (৯:১৬ পোট্রেট সাইজ) সিলেক্ট করুন।
              </p>

              <label className="w-full bg-white hover:bg-blue-50 border-2 border-dashed border-blue-400/80 hover:border-blue-600 text-blue-800 text-xs font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-2xs transition-all">
                <Upload className="w-4.5 h-4.5 text-blue-600 stroke-[2.5]" />
                <span>Upload 6-8 Screenshots at once</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleScreenshotsUpload}
                  className="hidden"
                />
              </label>

              {/* URL Input */}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={screenshotUrlInput}
                  onChange={(e) => setScreenshotUrlInput(e.target.value)}
                  placeholder="Or paste screenshot image URL..."
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddScreenshotUrl}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-black text-xs px-3.5 py-2 rounded-xl cursor-pointer transition-colors shadow-2xs"
                >
                  Add
                </button>
              </div>

              {/* Uploaded Screenshots 9:16 Preview Grid with Order Badges */}
              {screenshots.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-bold">
                    <span>Uploaded Previews ({screenshots.length})</span>
                    <button
                      type="button"
                      onClick={() => setScreenshots([])}
                      className="text-rose-600 hover:text-rose-800 hover:underline font-extrabold cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-4 gap-2">
                    {screenshots.map((img, idx) => (
                      <div key={idx} className="relative aspect-[9/16] rounded-xl overflow-hidden border-2 border-slate-300 bg-slate-200 shrink-0 group shadow-xs">
                        <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                        <span className="absolute top-1 left-1 bg-slate-900/80 text-white font-black text-[9px] px-1.5 py-0.2 rounded-md backdrop-blur-2xs">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveScreenshot(idx)}
                          className="absolute top-1 right-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full p-1 shadow-md cursor-pointer transition-transform hover:scale-110"
                          title="Remove Screenshot"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Size</label>
                <input
                  type="text"
                  value={fileSize}
                  onChange={(e) => setFileSize(e.target.value)}
                  placeholder="24 MB"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Version</label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="v2.1.0"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Rating</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  placeholder="5.0"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Initial Download Count (Original)</label>
              <input
                type="text"
                value={downloadsCount}
                onChange={(e) => setDownloadsCount(e.target.value)}
                placeholder="e.g. 0 or 100 (auto-increments on user download)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">App Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Enter app features & details..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="isActive" className="text-xs font-bold text-slate-800 cursor-pointer">
                Make visible to customers (Active)
              </label>
            </div>

            <button
              type="submit"
              disabled={isUploadingApk}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer mt-2 flex items-center justify-center gap-2"
            >
              {isUploadingApk ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading APK ({apkUploadProgress}%)...</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Changes' : 'Publish App'}</span>
              )}
            </button>
          </form>
        </motion.div>

        {/* Right Column: Apps Table / List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                <span>Published Free Apps</span>
                <span className="text-xs font-normal text-slate-500">({filteredApps.length} Apps)</span>
              </h3>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search apps..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none"
                />
              </div>
            </div>

            {filteredApps.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No free apps found.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredApps.map((app, idx) => (
                  <div
                    key={`admin-free-app-${app.id || 'item'}-${idx}`}
                    className={`border rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                      app.isActive !== false ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <img
                          src={app.icon || '/quickify_logo.png'}
                          alt={app.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/quickify_logo.png';
                          }}
                        />
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-sm text-slate-900 truncate">
                            {app.name}
                          </h4>
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                            {app.category || 'Utility'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {app.developer || 'Quickify Store'} • {app.fileSize || '15MB'} • {app.version || 'v1.0'}
                          {app.screenshots && app.screenshots.length > 0 && ` • 🖼️ ${app.screenshots.length} Screenshots`}
                        </p>
                        <p className="text-[11px] text-emerald-600 truncate font-semibold">
                          🔗 {app.downloadUrl}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        onClick={() => handleToggleActive(app)}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                          app.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                        }`}
                        title={app.isActive !== false ? 'Deactivate App' : 'Activate App'}
                      >
                        {app.isActive !== false ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-500" />}
                      </button>

                      <button
                        onClick={() => handleEdit(app)}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 p-2 rounded-xl transition-colors cursor-pointer"
                        title="Edit App"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(app.id)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 p-2 rounded-xl transition-colors cursor-pointer"
                        title="Delete App"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
