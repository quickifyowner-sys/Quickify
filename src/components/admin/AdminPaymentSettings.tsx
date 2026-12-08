import React, { useState } from 'react';
import { SiteSettings, PaymentMethod, CustomPaymentMethod } from '../../types';
import { saveSettings } from '../../services/storage';
import { PaymentLogo } from '../PaymentLogos';
import { Save, Check, Video, Zap, Upload, Trash2, Image, RotateCcw, Music, Play, Pause, BellRing, Clock, Plus, AlertCircle, QrCode } from 'lucide-react';
import { compressImage } from '../../utils/imageCompressor';
import { playOrderNotificationSound, stopOrderNotificationSound } from '../../lib/notifications';

export const AUDIO_PRESETS = [
  { name: '🔔 Mixkit Bell (Default)', url: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' },
  { name: '💰 Payment Ding', url: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3' },
  { name: '📢 Digital Alert', url: 'https://assets.mixkit.co/active_storage/sfx/2874/2874-preview.mp3' },
  { name: '✨ Success Ping', url: 'https://assets.mixkit.co/active_storage/sfx/2868/2868-preview.mp3' },
  { name: '🎵 Soft Marimba', url: 'https://assets.mixkit.co/active_storage/sfx/2871/2871-preview.mp3' },
];

interface AdminPaymentSettingsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminPaymentSettings: React.FC<AdminPaymentSettingsProps> = ({
  settings,
  onRefresh,
}) => {
  const [bkashNumber, setBkashNumber] = useState(settings.paymentMethods?.bkash?.number || '');
  const [nagadNumber, setNagadNumber] = useState(settings.paymentMethods?.nagad?.number || '');
  const [rocketNumber, setRocketNumber] = useState(settings.paymentMethods?.rocket?.number || '');
  const [upayNumber, setUpayNumber] = useState(settings.paymentMethods?.upay?.number || '');
  const [binanceNumber, setBinanceNumber] = useState(settings.paymentMethods?.binance?.number || '');

  // Dedicated Bank Transfer Payment States
  const [bankName, setBankName] = useState(settings.paymentMethods?.bank?.bankName || 'Islami Bank Bangladesh PLC');
  const [bankAccountName, setBankAccountName] = useState(settings.paymentMethods?.bank?.accountName || 'Quickify');
  const [bankNumber, setBankNumber] = useState(settings.paymentMethods?.bank?.number || '20501234567890');
  const [bankBranch, setBankBranch] = useState(settings.paymentMethods?.bank?.branchName || 'Dhanmondi Branch');
  const [bankRouting, setBankRouting] = useState(settings.paymentMethods?.bank?.routingNumber || '125271234');
  const [bankInstructions, setBankInstructions] = useState(settings.paymentMethods?.bank?.instructions || 'NPSB / BEFTN / CellFin বা আপনার ব্যাংক অ্যাপ থেকে ফান্ড ট্রান্সফার করুন');
  const [bankLogo, setBankLogo] = useState(settings.paymentMethods?.bank?.logo || '');
  const [bankActive, setBankActive] = useState(settings.paymentMethods?.bank?.active ?? true);

  // Logo state for each payment method
  const [bkashLogo, setBkashLogo] = useState(settings.paymentMethods?.bkash?.logo || '');
  const [nagadLogo, setNagadLogo] = useState(settings.paymentMethods?.nagad?.logo || '');
  const [rocketLogo, setRocketLogo] = useState(settings.paymentMethods?.rocket?.logo || '');
  const [upayLogo, setUpayLogo] = useState(settings.paymentMethods?.upay?.logo || '');
  const [binanceLogo, setBinanceLogo] = useState(settings.paymentMethods?.binance?.logo || '');



  // Dollar Rate States
  const [baseDollarRate, setBaseDollarRate] = useState<number>(settings.baseDollarRate ?? 120);
  const [binanceDollarRate, setBinanceDollarRate] = useState<number>(
    settings.binanceDollarRate ?? ((settings.baseDollarRate ?? 120) + 10)
  );



  // Extra Custom Payment Methods
  const [customMethods, setCustomMethods] = useState<CustomPaymentMethod[]>(
    settings.customPaymentMethods || []
  );

  const handleAddCustomMethod = () => {
    const newMethod: CustomPaymentMethod = {
      id: `custom_${Date.now()}`,
      name: 'CellFin',
      number: '',
      logo: '',
      instructions: '',
      active: true,
    };
    setCustomMethods([...customMethods, newMethod]);
  };

  const handleAddCustomBankAccount = () => {
    const newMethod: CustomPaymentMethod = {
      id: `custom_bank_${Date.now()}`,
      name: 'Dutch Bangla Bank',
      bankName: 'Dutch Bangla Bank PLC',
      accountName: 'Quickify Ltd',
      number: '101110000000',
      branchName: 'Dhaka Branch',
      routingNumber: '090260000',
      logo: '',
      instructions: 'NPSB / BEFTN / CellFin বা ব্যাংক অ্যাপ দিয়ে ট্রানজেকশন করুন',
      active: true,
    };
    setCustomMethods([...customMethods, newMethod]);
  };

  const handleUpdateCustomMethod = (id: string, field: keyof CustomPaymentMethod, value: any) => {
    setCustomMethods((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleRemoveCustomMethod = (id: string) => {
    setCustomMethods((prev) => prev.filter((m) => m.id !== id));
  };

  const handleCustomImageUpload = async (id: string, file: File) => {
    if (!file) return;
    try {
      const result = await compressImage(file, 400, 400, 0.8);
      handleUpdateCustomMethod(id, 'logo', result);
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) handleUpdateCustomMethod(id, 'logo', result);
      };
      reader.readAsDataURL(file);
    }
  };

  const [videoUrl, setVideoUrl] = useState(settings.paymentTutorialVideoUrl || '');
  const [binanceVideoUrl, setBinanceVideoUrl] = useState(settings.binancePaymentTutorialVideoUrl || '');
  const [banglaQrUrl, setBanglaQrUrl] = useState(settings.banglaQrUrl || '');
  const [banglaQrButtonLogoUrl, setBanglaQrButtonLogoUrl] = useState(settings.banglaQrButtonLogoUrl || '');

  const handleBanglaQrUpload = async (file: File) => {
    if (!file) return;
    try {
      const result = await compressImage(file, 600, 600, 0.85);
      setBanglaQrUrl(result);
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) setBanglaQrUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBanglaQrButtonUpload = async (file: File) => {
    if (!file) return;
    try {
      const result = await compressImage(file, 300, 300, 0.85);
      setBanglaQrButtonLogoUrl(result);
    } catch {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) setBanglaQrButtonLogoUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const [autoSmsEnabled, setAutoSmsEnabled] = useState(settings.autoSmsVerificationEnabled ?? true);
  
  // Checkout Audio Music Settings
  const [audioUrl, setAudioUrl] = useState(settings.checkoutAudioUrl || 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  const [enableAudio, setEnableAudio] = useState(settings.enableCheckoutAudio ?? true);
  const [isPlayingTestAudio, setIsPlayingTestAudio] = useState(false);
  const [testAudioObj, setTestAudioObj] = useState<HTMLAudioElement | null>(null);

  // Welcome Music Settings (Homepage 10-15s Welcome Sound)
  const [welcomeAudioUrl, setWelcomeAudioUrl] = useState(settings.welcomeAudioUrl || 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  const [enableWelcomeAudio, setEnableWelcomeAudio] = useState(settings.enableWelcomeAudio ?? true);
  const [isPlayingWelcomeTest, setIsPlayingWelcomeTest] = useState(false);
  const [welcomeTestObj, setWelcomeTestObj] = useState<HTMLAudioElement | null>(null);

  // Customer Order Confirmation Tone Settings (5-7 Seconds Sound)
  const [customerAudioUrl, setCustomerAudioUrl] = useState(settings.customerOrderAudioUrl || 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  const [enableCustomerAudio, setEnableCustomerAudio] = useState(settings.enableCustomerOrderAudio ?? true);
  const [customerAudioDuration, setCustomerAudioDuration] = useState<number>(settings.customerOrderAudioDuration ?? 6);
  const [isPlayingCustomerTest, setIsPlayingCustomerTest] = useState(false);

  // Admin Order Notification Tone Settings (5-7 Seconds Sound)
  const [adminAudioUrl, setAdminAudioUrl] = useState(settings.adminOrderAudioUrl || 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
  const [enableAdminAudio, setEnableAdminAudio] = useState(settings.enableAdminOrderAudio ?? true);
  const [adminAudioDuration, setAdminAudioDuration] = useState<number>(settings.adminOrderAudioDuration ?? 6);
  const [isPlayingAdminTest, setIsPlayingAdminTest] = useState(false);

  const [savedCard, setSavedCard] = useState<string | null>(null);

  const handleSaveCard = (updatedFields: Partial<SiteSettings>, cardId: string) => {
    const updated: SiteSettings = {
      ...settings,
      ...updatedFields,
    };
    saveSettings(updated);
    onRefresh();
    setSavedCard(cardId);
    setTimeout(() => setSavedCard(null), 3000);
  };

  // Handle direct image file upload and convert to base64 URL
  const handleImageUpload = async (method: PaymentMethod, file: File) => {
    if (!file) return;
    try {
      const result = await compressImage(file, 400, 400, 0.8);
      if (method === 'bkash') setBkashLogo(result);
      if (method === 'nagad') setNagadLogo(result);
      if (method === 'rocket') setRocketLogo(result);
      if (method === 'upay') setUpayLogo(result);
      if (method === 'binance') setBinanceLogo(result);
      if (method === 'bank') setBankLogo(result);
    } catch (err) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          if (method === 'bkash') setBkashLogo(result);
          if (method === 'nagad') setNagadLogo(result);
          if (method === 'rocket') setRocketLogo(result);
          if (method === 'upay') setUpayLogo(result);
          if (method === 'binance') setBinanceLogo(result);
          if (method === 'bank') setBankLogo(result);
        }
      };
      reader.readAsDataURL(file);
    }
  };



  const [audioFileError, setAudioFileError] = useState<string | null>(null);

  const handleSafeAudioUpload = (file: File, onDone: (dataUrl: string) => void) => {
    setAudioFileError(null);
    if (!file) return;
    const MAX_AUDIO_BYTES = 100 * 1024; // 100 KB max for notification audio
    if (file.size > MAX_AUDIO_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setAudioFileError(`অডিও ফাইলের সাইজ অনেক বড় (${sizeMb} MB)। ক্লাউড ডাটাবেজ সুরক্ষিত রাখতে সর্বোচ্চ ১০০ KB সাইজের শর্ট নোটিফিকেশন ফাইল আপলোড করতে পারবেন। বড় অডিও বা গানের জন্য সরাসরি অডিও লিংক (URL) পেস্ট করুন অথবা প্রিসেট সাউন্ড ব্যবহার করুন।`);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        onDone(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAudioFileUpload = (file: File) => {
    handleSafeAudioUpload(file, (dataUrl) => setAudioUrl(dataUrl));
  };

  const handleWelcomeAudioFileUpload = (file: File) => {
    handleSafeAudioUpload(file, (dataUrl) => setWelcomeAudioUrl(dataUrl));
  };

  const handleCustomerAudioFileUpload = (file: File) => {
    handleSafeAudioUpload(file, (dataUrl) => setCustomerAudioUrl(dataUrl));
  };

  const handleAdminAudioFileUpload = (file: File) => {
    handleSafeAudioUpload(file, (dataUrl) => setAdminAudioUrl(dataUrl));
  };

  const handleToggleTestAudio = () => {
    if (!audioUrl) return;
    if (isPlayingTestAudio && testAudioObj) {
      testAudioObj.pause();
      setIsPlayingTestAudio(false);
    } else {
      const audio = new Audio(audioUrl);
      audio.onended = () => setIsPlayingTestAudio(false);
      audio.onerror = () => setIsPlayingTestAudio(false);
      audio.play().then(() => {
        setTestAudioObj(audio);
        setIsPlayingTestAudio(true);
      }).catch((err) => {
        console.warn('Audio play failed:', err);
        setIsPlayingTestAudio(false);
      });
    }
  };

  const handleToggleWelcomeTestAudio = () => {
    if (!welcomeAudioUrl) return;
    if (isPlayingWelcomeTest && welcomeTestObj) {
      welcomeTestObj.pause();
      setIsPlayingWelcomeTest(false);
    } else {
      const audio = new Audio(welcomeAudioUrl);
      audio.volume = 0.3;
      audio.onended = () => setIsPlayingWelcomeTest(false);
      audio.onerror = () => setIsPlayingWelcomeTest(false);
      audio.play().then(() => {
        setWelcomeTestObj(audio);
        setIsPlayingWelcomeTest(true);
      }).catch((err) => {
        console.warn('Welcome audio play failed:', err);
        setIsPlayingWelcomeTest(false);
      });
    }
  };

  const handleToggleCustomerTestAudio = () => {
    if (isPlayingCustomerTest) {
      stopOrderNotificationSound();
      setIsPlayingCustomerTest(false);
    } else {
      setIsPlayingCustomerTest(true);
      playOrderNotificationSound(customerAudioUrl, customerAudioDuration, true);
      setTimeout(() => {
        setIsPlayingCustomerTest(false);
      }, (customerAudioDuration || 6) * 1000);
    }
  };

  const handleToggleAdminTestAudio = () => {
    if (isPlayingAdminTest) {
      stopOrderNotificationSound();
      setIsPlayingAdminTest(false);
    } else {
      setIsPlayingAdminTest(true);
      playOrderNotificationSound(adminAudioUrl, adminAudioDuration, true);
      setTimeout(() => {
        setIsPlayingAdminTest(false);
      }, (adminAudioDuration || 6) * 1000);
    }
  };

  const paymentItems: {
    method: PaymentMethod;
    label: string;
    number: string;
    setNumber: (val: string) => void;
    logo: string;
    setLogo: (val: string) => void;
    placeholder: string;
  }[] = [
    {
      method: 'bkash',
      label: 'bKash Personal',
      number: bkashNumber,
      setNumber: setBkashNumber,
      logo: bkashLogo,
      setLogo: setBkashLogo,
      placeholder: '01875772983',
    },
    {
      method: 'nagad',
      label: 'Nagad Personal',
      number: nagadNumber,
      setNumber: setNagadNumber,
      logo: nagadLogo,
      setLogo: setNagadLogo,
      placeholder: '01875772983',
    },
    {
      method: 'rocket',
      label: 'Rocket Personal',
      number: rocketNumber,
      setNumber: setRocketNumber,
      logo: rocketLogo,
      setLogo: setRocketLogo,
      placeholder: '01875772983',
    },
    {
      method: 'upay',
      label: 'Upay Personal',
      number: upayNumber,
      setNumber: setUpayNumber,
      logo: upayLogo,
      setLogo: setUpayLogo,
      placeholder: '01875772983',
    },
    {
      method: 'binance',
      label: 'Binance Pay / Pay ID',
      number: binanceNumber,
      setNumber: setBinanceNumber,
      logo: binanceLogo,
      setLogo: setBinanceLogo,
      placeholder: '123456789 (Binance Pay ID / USDT Address)',
    },
  ];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <h2 className="text-xl font-black text-slate-900">Payment Methods & SMS Forwarder Settings</h2>
      </div>

      {/* Main Settings Cards */}
      <div className="space-y-6">
        
        {/* Card 1: Add Your Payment Number & Official Logo Uploads */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Image className="w-4 h-4 text-blue-600" />
              Add Your Payment Number & Official Logo Image Uploads:
            </h3>
            <span className="text-[11px] font-medium text-blue-600">PNG / JPG / SVG / WebP</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {paymentItems.map((item, idx) => (
              <div key={`payment-method-${item.method || idx}-${idx}`} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5 shadow-2xs">
                
                {/* Method Title & Current Live Preview */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <PaymentLogo method={item.method} logoUrl={item.logo} className="h-7" />
                    <span className="text-xs font-bold text-slate-800">{item.label}</span>
                  </div>
                  {item.logo ? (
                    <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-600" /> Custom Logo Uploaded
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                      Default Official Logo
                    </span>
                  )}
                </div>

                {/* Number Input */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Add Your {item.label} Payment Number:
                  </label>
                  <input
                    type="text"
                    value={item.number}
                    onChange={(e) => item.setNumber(e.target.value)}
                    placeholder={item.placeholder}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                {/* Direct Official Logo Image Upload Box */}
                <div className="bg-white p-3 border border-slate-200 rounded-xl space-y-2">
                  <label className="block text-[11px] font-extrabold text-slate-700 flex items-center justify-between">
                    <span>Official Logo Image Upload:</span>
                    <span className="text-[10px] font-normal text-slate-400">Direct File / Base64</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <label className="flex-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 hover:text-blue-800 font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      <span>Upload Logo Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(item.method, file);
                        }}
                      />
                    </label>

                    {item.logo && (
                      <button
                        type="button"
                        onClick={() => item.setLogo('')}
                        className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 p-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        title="Reset to Default Official Logo"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                  </div>

                  {/* Optional Image URL Input */}
                  <input
                    type="text"
                    value={item.logo}
                    onChange={(e) => item.setLogo(e.target.value)}
                    placeholder="Or paste official logo image URL (https://...)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 focus:outline-hidden focus:bg-white focus:ring-1 focus:ring-blue-500"
                  />
                </div>

              </div>
            ))}

            {/* Bangla QR Code Settings Card placed right beside Binance Pay in Card 1 grid */}
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 border-b border-emerald-200 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-emerald-950">Bangla QR Code Settings</span>
                </div>
                {banglaQrUrl ? (
                  <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Check className="w-3 h-3 text-emerald-600" /> QR Active
                  </span>
                ) : (
                  <span className="text-[10px] font-medium bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                    Optional QR
                  </span>
                )}
              </div>

              {/* 1. Upload QR Code Image */}
              <div>
                <label className="block text-[11px] font-extrabold text-emerald-900 mb-1">
                  1. Upload Bangla QR Code Image:
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 text-emerald-900 font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Upload QR Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBanglaQrUpload(file);
                      }}
                    />
                  </label>

                  {banglaQrUrl && (
                    <button
                      type="button"
                      onClick={() => setBanglaQrUrl('')}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 p-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Remove Bangla QR"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={banglaQrUrl}
                  onChange={(e) => setBanglaQrUrl(e.target.value)}
                  placeholder="Or paste QR image URL (https://...)"
                  className="w-full mt-1.5 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-emerald-600 font-mono"
                />
              </div>

              {/* 2. Upload Button Image */}
              <div>
                <label className="block text-[11px] font-extrabold text-emerald-900 mb-1">
                  2. Upload Bangla QR Button Image (বাটনের লোগো):
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 bg-blue-100 hover:bg-blue-200 border border-blue-300 text-blue-900 font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-blue-700" />
                    <span>Upload Button Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBanglaQrButtonUpload(file);
                      }}
                    />
                  </label>

                  {banglaQrButtonLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setBanglaQrButtonLogoUrl('')}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 p-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                      title="Remove Button Logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={banglaQrButtonLogoUrl}
                  onChange={(e) => setBanglaQrButtonLogoUrl(e.target.value)}
                  placeholder="Or paste Button Image URL (https://...)"
                  className="w-full mt-1.5 bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-600 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Dedicated Bank Transfer Payment Settings Card */}
          <div className="p-5 bg-emerald-50/70 border border-emerald-200/90 rounded-2xl space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-emerald-200 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <PaymentLogo method="bank" logoUrl={bankLogo} name={bankName} className="h-8" />
                <div>
                  <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1">
                    <span>🏛️ ব্যাংক পেমেন্ট মেথড (Bank Transfer Gateway)</span>
                  </h4>
                  <p className="text-[11px] text-emerald-800 font-medium">
                    কাস্টমাররা সরাসরি ব্যাংক অ্যাকাউন্ট ডিপোজিট, BEFTN, NPSB বা যেকোনো ব্যাংক অ্যাপের মাধ্যমে টাকা পাঠাতে পারবে।
                  </p>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-emerald-300 shadow-2xs">
                <input
                  type="checkbox"
                  checked={bankActive}
                  onChange={(e) => setBankActive(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                />
                <span className="text-xs font-bold text-slate-800">
                  {bankActive ? 'চালু আছে' : 'বন্ধ'}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  ব্যাংকের নাম (Bank Name):
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Islami Bank Bangladesh PLC"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  অ্যাকাউন্ট হোল্ডার নাম (A/C Name):
                </label>
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  placeholder="e.g. Quickify Ltd"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  অ্যাকাউন্ট নম্বর (A/C Number):
                </label>
                <input
                  type="text"
                  value={bankNumber}
                  onChange={(e) => setBankNumber(e.target.value)}
                  placeholder="e.g. 20501234567890"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  শাখার নাম (Branch Name):
                </label>
                <input
                  type="text"
                  value={bankBranch}
                  onChange={(e) => setBankBranch(e.target.value)}
                  placeholder="e.g. Dhanmondi Branch, Dhaka"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  রাউটিং নম্বর (Routing Number):
                </label>
                <input
                  type="text"
                  value={bankRouting}
                  onChange={(e) => setBankRouting(e.target.value)}
                  placeholder="e.g. 125271234"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                  নির্দেশাবলী / নোট (Instructions):
                </label>
                <input
                  type="text"
                  value={bankInstructions}
                  onChange={(e) => setBankInstructions(e.target.value)}
                  placeholder="e.g. NPSB / BEFTN / CellFin দিয়ে ডিপোজিট করুন"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Bank Logo Upload */}
            <div className="bg-white p-3 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>ব্যাংক লোগো ইমেজ (Bank Logo Upload):</span>
                <label className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-colors flex items-center gap-1.5 border border-emerald-200">
                  <Upload className="w-3.5 h-3.5 text-emerald-700" /> Upload Bank Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload('bank', file);
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={bankLogo}
                onChange={(e) => setBankLogo(e.target.value)}
                placeholder="বা ব্যাংকের লোগো ইমেজ URL দিন (https://...)"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 focus:bg-white"
              />
            </div>
          </div>

          {/* Extra Custom Payment Methods Section */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <span>➕ অতিরিক্ত পেমেন্ট মেথড (Extra Payment Methods)</span>
                </h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  Dutch Bangla Bank, CellFin, BRAC Bank, Tap ইত্যাদির মত অন্যান্য কাস্টম পেমেন্ট মেথড যোগ করতে পারেন।
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddCustomBankAccount}
                  className="bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-extrabold text-xs px-3 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>🏛️ ব্যাংক অ্যাকাউন্ট যোগ করুন</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddCustomMethod}
                  className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-extrabold text-xs px-3 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>মোবাইল মেথড</span>
                </button>
              </div>
            </div>

            {customMethods.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-center text-xs text-slate-500 font-medium">
                কোন অতিরিক্ত পেমেন্ট মেথড যোগ করা হয়নি। প্রয়োজনে উপরে <strong>"+ ব্যাংক অ্যাকাউন্ট যোগ করুন"</strong> বা <strong>"+ মোবাইল মেথড"</strong> বাটনে চাপ দিন।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {customMethods.map((cm, idx) => (
                  <div key={`cm-${cm.id || idx}-${idx}`} className="p-4 bg-indigo-50/50 border border-indigo-200/80 rounded-2xl space-y-3 relative shadow-2xs">
                    <div className="flex items-center justify-between gap-2 border-b border-indigo-200/60 pb-2">
                      <div className="flex items-center gap-2">
                        <PaymentLogo method={cm.id} logoUrl={cm.logo} name={cm.name} className="h-6" />
                        <span className="text-xs font-black text-indigo-950">
                          {cm.name || `Custom Method #${idx + 1}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomMethod(cm.id)}
                        className="p-1.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        title="Delete Method"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          মেথড নাম (Method Name):
                        </label>
                        <input
                          type="text"
                          value={cm.name}
                          onChange={(e) => handleUpdateCustomMethod(cm.id, 'name', e.target.value)}
                          placeholder="e.g. Dutch Bangla Bank, CellFin"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          নম্বর/একাউন্ট (Number/A/C):
                        </label>
                        <input
                          type="text"
                          value={cm.number}
                          onChange={(e) => handleUpdateCustomMethod(cm.id, 'number', e.target.value)}
                          placeholder="01700000000 or A/C Number"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600"
                        />
                      </div>
                    </div>

                    {(cm.bankName !== undefined || cm.accountName !== undefined || cm.id.includes('bank')) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            অ্যাকাউন্ট হোল্ডার নাম (A/C Name):
                          </label>
                          <input
                            type="text"
                            value={cm.accountName || ''}
                            onChange={(e) => handleUpdateCustomMethod(cm.id, 'accountName', e.target.value)}
                            placeholder="e.g. Quickify Ltd"
                            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            শাখা ও রাউটিং (Branch & Routing):
                          </label>
                          <input
                            type="text"
                            value={cm.branchName || ''}
                            onChange={(e) => handleUpdateCustomMethod(cm.id, 'branchName', e.target.value)}
                            placeholder="e.g. Dhanmondi Branch, Routing: 125271234"
                            className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:ring-2 focus:ring-indigo-600"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        নির্দেশিকা/ইন্সট্রাকশন (ঐচ্ছিক):
                      </label>
                      <input
                        type="text"
                        value={cm.instructions || ''}
                        onChange={(e) => handleUpdateCustomMethod(cm.id, 'instructions', e.target.value)}
                        placeholder="e.g. BEFTN/NPSB/CellFin দিয়ে ডিপোজিট করুন"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>

                    <div className="bg-white p-2.5 border border-indigo-200/80 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>লোগো ইমেজ (Logo Upload):</span>
                        <label className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition-colors flex items-center gap-1">
                          <Upload className="w-3 h-3 text-indigo-600" /> Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleCustomImageUpload(cm.id, file);
                            }}
                          />
                        </label>
                      </div>
                      <input
                        type="text"
                        value={cm.logo || ''}
                        onChange={(e) => handleUpdateCustomMethod(cm.id, 'logo', e.target.value)}
                        placeholder="Or paste image URL (https://...)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700 focus:bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card Save Button */}
          <div className="pt-3 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                const updatedPaymentMethods = {
                  bkash: { ...settings.paymentMethods?.bkash, number: bkashNumber, logo: bkashLogo },
                  nagad: { ...settings.paymentMethods?.nagad, number: nagadNumber, logo: nagadLogo },
                  rocket: { ...settings.paymentMethods?.rocket, number: rocketNumber, logo: rocketLogo },
                  upay: { ...settings.paymentMethods?.upay, number: upayNumber, logo: upayLogo },
                  binance: { ...settings.paymentMethods?.binance, number: binanceNumber, logo: binanceLogo, active: true },
                  bank: {
                    ...settings.paymentMethods?.bank,
                    number: bankNumber,
                    bankName,
                    accountName: bankAccountName,
                    branchName: bankBranch,
                    routingNumber: bankRouting,
                    instructions: bankInstructions,
                    logo: bankLogo,
                    active: bankActive,
                    type: 'Bank Transfer'
                  },
                };
                customMethods.forEach((cm) => {
                  if (cm.id) {
                    updatedPaymentMethods[cm.id] = { number: cm.number, logo: cm.logo || '' };
                  }
                });
                handleSaveCard({
                  paymentMethods: updatedPaymentMethods,
                  customPaymentMethods: customMethods,
                  banglaQrUrl,
                  banglaQrButtonLogoUrl,
                }, 'paymentMethods');
              }}
              className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'paymentMethods' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>পেমেন্ট মেথড সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>পেমেন্ট মেথড সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'paymentMethods' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> পেমেন্ট মেথড সেটিংস সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Card 1.5: Binance USD Exchange Rate Settings */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              Binance USD Exchange Rate Settings (ডলার এক্সচেঞ্জ রেট সেটিংস):
            </h3>
            <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Binance Rate = Base Rate + 10 ৳
            </span>
          </div>

          <p className="text-xs text-slate-600 font-medium">
            গ্রাহক Binance পেমেন্ট মেথড সিলেক্ট করলে প্রোডাক্টের BDT মূল্য স্বয়ংক্রিয়ভাবে USD (USDT) এ কনভার্ট হয়ে দেখাবে।
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1">
                Standard Dollar Rate (৳ / $1):
              </label>
              <input
                type="number"
                value={baseDollarRate}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  setBaseDollarRate(val);
                  setBinanceDollarRate(val + 10);
                }}
                placeholder="120"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[10px] text-slate-500 mt-1">বাংলাদেশ টাকার স্ট্যান্ডার্ড ডলার রেট (যেমন: ১২০ টাকা)</p>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-amber-900 mb-1">
                Binance Dollar Rate (৳ / $1) [সবসময় ১০+ টাকা বেশি]:
              </label>
              <input
                type="number"
                value={binanceDollarRate}
                onChange={(e) => setBinanceDollarRate(parseFloat(e.target.value) || 0)}
                placeholder="130"
                className="w-full bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2 text-sm font-black text-amber-950 focus:bg-white focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[10px] text-amber-700 mt-1">Binance Pay ID / USDT পেমেন্টের জন্য কার্যকরী রেট (যেমন: ১৩০ টাকা)</p>
            </div>
          </div>

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({
                baseDollarRate,
                binanceDollarRate,
              }, 'dollarRates')}
              className="bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'dollarRates' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>ডলার রেট সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>ডলার রেট সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'dollarRates' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Video Tutorial Link */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
              <Video className="w-4 h-4 text-red-600 shrink-0" />
              General Order & Payment Tutorial Video Link (বিকাশ, নগদ, রকেট ইত্যাদির জন্য):
            </label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-600 shadow-2xs font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-black text-amber-900 flex items-center gap-1.5 uppercase tracking-wider">
              <Video className="w-4 h-4 text-amber-600 shrink-0" />
              Binance Payment Tutorial Video Link (বাইন্যান্স পেমেন্ট টিউটোরিয়াল ভিডিও লিংক):
            </label>
            <input
              type="url"
              value={binanceVideoUrl}
              onChange={(e) => setBinanceVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... (Binance Pay Tutorial)"
              className="w-full bg-amber-50/50 border border-amber-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500 shadow-2xs font-mono"
            />
            <p className="text-[11px] text-slate-500 font-medium">
              গ্রাহক Binance পেমেন্ট মেথড সিলেক্ট করলে এই ভিডিও টিউটোরিয়াল দেখতে পাবে। (ফাঁকা থাকলে জেনারেল টিউটোরিয়াল ভিডিও দেখতে পাবে)
            </p>
          </div>

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({ 
                paymentTutorialVideoUrl: videoUrl,
                binancePaymentTutorialVideoUrl: binanceVideoUrl
              }, 'videoTutorial')}
              className="bg-red-600 hover:bg-red-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'videoTutorial' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>ভিডিও লিংক সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>ভিডিও লিংক সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'videoTutorial' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> ভিডিও লিংক সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {audioFileError && (
          <div className="bg-rose-50 border border-rose-300 text-rose-800 p-4 rounded-2xl flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <p className="font-extrabold text-rose-950 mb-0.5">অডিও সাইজ সীমা সতর্কতা</p>
              <p>{audioFileError}</p>
            </div>
            <button
              type="button"
              onClick={() => setAudioFileError(null)}
              className="text-rose-500 hover:text-rose-700 text-xs font-black cursor-pointer px-1"
            >
              ✕
            </button>
          </div>
        )}

        {/* Card 3: Checkout Automatic Payment Music / Sound Notification Settings */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-purple-200/80 pb-3">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-purple-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-purple-950 uppercase tracking-wide flex items-center gap-1.5">
                  Checkout Automatic Payment Sound / Music (অটোমেটিক মিউজিক)
                </h4>
                <p className="text-[11px] text-purple-700 mt-0.5">
                  কাস্টমার পেমেন্ট করতে আসলে এই অডিও বা মিউজিক অটোমেটিক প্লে হবে।
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={enableAudio}
                onChange={(e) => setEnableAudio(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
          </div>

          {enableAudio && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Audio File Upload */}
                <div>
                  <label className="block text-[11px] font-extrabold text-purple-900 mb-1">
                    Upload MP3 / Audio File:
                  </label>
                  <label className="w-full bg-white hover:bg-purple-100/50 border border-purple-300 text-purple-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs">
                    <Upload className="w-4 h-4 text-purple-600" />
                    <span>Select Audio File from Device</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAudioFileUpload(file);
                      }}
                    />
                  </label>
                </div>

                {/* Test Audio Button */}
                <div>
                  <label className="block text-[11px] font-extrabold text-purple-900 mb-1">
                    Test Audio Playback:
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleTestAudio}
                    disabled={!audioUrl}
                    className={`w-full text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      isPlayingTestAudio
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 animate-pulse'
                        : 'bg-purple-600 hover:bg-purple-700 text-white border-purple-700 shadow-2xs'
                    }`}
                  >
                    {isPlayingTestAudio ? (
                      <>
                        <Pause className="w-4 h-4" /> Stop Audio Preview
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Listen Audio Preview
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Audio URL Input */}
              <div>
                <label className="block text-[11px] font-bold text-purple-900 mb-1">
                  Audio Sound Link / Base64 URL:
                </label>
                <input
                  type="text"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="Paste audio link (https://... or base64)"
                  className="w-full bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-mono text-purple-950 focus:outline-hidden focus:ring-2 focus:ring-purple-600"
                />
              </div>

              {/* Presets */}
              <div>
                <span className="block text-[11px] font-extrabold text-purple-900 mb-1.5 flex items-center gap-1">
                  কুইক প্রিসেট সাউন্ড নির্বাচন করুন:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AUDIO_PRESETS.map((preset, idx) => (
                    <button
                      key={`chk-${preset.name || idx}-${idx}`}
                      type="button"
                      onClick={() => setAudioUrl(preset.url)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                        audioUrl === preset.url
                          ? 'bg-purple-600 text-white border-purple-700 shadow-2xs'
                          : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({
                checkoutAudioUrl: audioUrl,
                enableCheckoutAudio: enableAudio,
              }, 'checkoutAudio')}
              className="bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'checkoutAudio' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>চেকআউট মিউজিক সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>চেকআউট মিউজিক সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'checkoutAudio' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সফলভাবে সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Card 4: Homepage Welcome Music / Sound Settings (১০-১৫ সেকেন্ড স্বাগতম মিউজিক) */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-indigo-200/80 pb-3">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wide flex items-center gap-1.5">
                  Homepage Visit Welcome Music (হোমপেজ স্বাগতম মিউজিক)
                </h4>
                <p className="text-[11px] text-indigo-700 mt-0.5">
                  কাস্টমার হোমপেজে ঢোকার সাথে সাথে স্বাগতম মিউজিক/টিউন অটোমেটিক প্লে হবে এবং লুপে নিরবিচ্ছিন্নভাবে বাজতে থাকবে।
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={enableWelcomeAudio}
                onChange={(e) => setEnableWelcomeAudio(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {enableWelcomeAudio && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Welcome Audio File Upload */}
                <div>
                  <label className="block text-[11px] font-extrabold text-indigo-900 mb-1">
                    Upload MP3 / Audio File:
                  </label>
                  <label className="w-full bg-white hover:bg-indigo-100/50 border border-indigo-300 text-indigo-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span>Select Audio File from Device</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleWelcomeAudioFileUpload(file);
                      }}
                    />
                  </label>
                </div>

                {/* Test Welcome Audio Button */}
                <div>
                  <label className="block text-[11px] font-extrabold text-indigo-900 mb-1">
                    Test Welcome Music Playback:
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleWelcomeTestAudio}
                    disabled={!welcomeAudioUrl}
                    className={`w-full text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      isPlayingWelcomeTest
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 animate-pulse'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                    }`}
                  >
                    {isPlayingWelcomeTest ? (
                      <>
                        <Pause className="w-4 h-4" /> Stop Welcome Music Preview
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Listen Welcome Music Preview
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Welcome Audio URL Input */}
              <div>
                <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                  Welcome Music Link / Base64 URL:
                </label>
                <input
                  type="text"
                  value={welcomeAudioUrl}
                  onChange={(e) => setWelcomeAudioUrl(e.target.value)}
                  placeholder="Paste audio link (https://... or base64)"
                  className="w-full bg-white border border-indigo-200 rounded-xl px-3 py-2 text-xs font-mono text-indigo-950 focus:outline-hidden focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              {/* Presets */}
              <div>
                <span className="block text-[11px] font-extrabold text-indigo-900 mb-1.5 flex items-center gap-1">
                  কুইক প্রিসেট মিউজিক নির্বাচন করুন:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AUDIO_PRESETS.map((preset, idx) => (
                    <button
                      key={`wlc-${preset.name || idx}-${idx}`}
                      type="button"
                      onClick={() => setWelcomeAudioUrl(preset.url)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                        welcomeAudioUrl === preset.url
                          ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                          : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border-indigo-200'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({
                welcomeAudioUrl: welcomeAudioUrl,
                enableWelcomeAudio: enableWelcomeAudio,
              }, 'welcomeAudio')}
              className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'welcomeAudio' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>স্বাগতম মিউজিক সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>স্বাগতম মিউজিক সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'welcomeAudio' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সফলভাবে সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Card 5: Customer Order Confirmation Sound Tone Settings (কাস্টমার অর্ডার কনফার্মেশন টোন ৫-৭ সেকেন্ড) */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-teal-200/80 pb-3">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-teal-950 uppercase tracking-wide flex items-center gap-1.5">
                  Customer Order Confirmation Tone System (কাস্টমার অর্ডার কনফার্মেশন টোন ৫/৭ সেকেন্ড)
                </h4>
                <p className="text-[11px] text-teal-700 mt-0.5">
                  কাস্টমার সফলভাবে অর্ডার সম্পন্ন করলে কাস্টমারের ডিভাইসে নির্ধারিত সময়ে (৫-৭ সেকেন্ড) অর্ডার কনফার্মেশন টোন বাজবে।
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={enableCustomerAudio}
                onChange={(e) => setEnableCustomerAudio(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          {enableCustomerAudio && (
            <div className="space-y-3 pt-1">
              {/* Duration Selector (5, 6, 7 Seconds) */}
              <div>
                <label className="block text-[11px] font-extrabold text-teal-900 mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-600" />
                  <span>Customer Tone Play Duration (কাস্টমার টোন সময়কাল):</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {[5, 6, 7].map((sec, idx) => (
                    <button
                      key={`cust-dur-${sec}-${idx}`}
                      type="button"
                      onClick={() => setCustomerAudioDuration(sec)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        customerAudioDuration === sec
                          ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {sec} Seconds ({sec} সেকেন্ড)
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Notification Audio Upload */}
                <div>
                  <label className="block text-[11px] font-extrabold text-teal-900 mb-1">
                    Upload Customer Custom Tone MP3 File:
                  </label>
                  <label className="w-full bg-white hover:bg-teal-100/50 border border-teal-300 text-teal-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs">
                    <Upload className="w-4 h-4 text-teal-600" />
                    <span>Select Audio File from Device</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCustomerAudioFileUpload(file);
                      }}
                    />
                  </label>
                </div>

                {/* Test Customer Notification Sound */}
                <div>
                  <label className="block text-[11px] font-extrabold text-teal-900 mb-1">
                    Test {customerAudioDuration} Sec Customer Tone:
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleCustomerTestAudio}
                    className={`w-full text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      isPlayingCustomerTest
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 animate-pulse'
                        : 'bg-teal-600 hover:bg-teal-700 text-white border-teal-700 shadow-2xs'
                    }`}
                  >
                    {isPlayingCustomerTest ? (
                      <>
                        <Pause className="w-4 h-4" /> Playing Tone ({customerAudioDuration}s)...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Test {customerAudioDuration}s Customer Sound
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Tone URL Input */}
              <div>
                <label className="block text-[11px] font-bold text-teal-900 mb-1">
                  Customer Audio Tone URL / Base64 Link:
                </label>
                <input
                  type="text"
                  value={customerAudioUrl}
                  onChange={(e) => setCustomerAudioUrl(e.target.value)}
                  placeholder="Paste audio link (https://... or base64)"
                  className="w-full bg-white border border-teal-200 rounded-xl px-3 py-2 text-xs font-mono text-teal-950 focus:outline-hidden focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {/* Presets */}
              <div>
                <span className="block text-[11px] font-extrabold text-teal-900 mb-1.5 flex items-center gap-1">
                  কুইক প্রিসেট টোন নির্বাচন করুন:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AUDIO_PRESETS.map((preset, idx) => (
                    <button
                      key={`cust-${preset.name || idx}-${idx}`}
                      type="button"
                      onClick={() => setCustomerAudioUrl(preset.url)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                        customerAudioUrl === preset.url
                          ? 'bg-teal-600 text-white border-teal-700 shadow-2xs'
                          : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-200'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({
                customerOrderAudioUrl: customerAudioUrl,
                enableCustomerOrderAudio: enableCustomerAudio,
                customerOrderAudioDuration: customerAudioDuration,
              }, 'customerAudio')}
              className="bg-teal-600 hover:bg-teal-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'customerAudio' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>কাস্টমার টোন সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>কাস্টমার টোন সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'customerAudio' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সফলভাবে সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Card 6: Admin Order Notification Sound Tone Settings (অর্ডার নোটিফিকেশন টোন ৫-৭ সেকেন্ড) */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-emerald-200/80 pb-3">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wide flex items-center gap-1.5">
                  Admin Order Notification Tone System (অ্যাডমিন অর্ডার নোটিফিকেশন টোন ৫/৭ সেকেন্ড)
                </h4>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  নতুন অর্ডার আসার সাথে সাথে শুধুমাত্র Admin (<span className="font-bold underline">quickifyowner@gmail.com</span>) এর ডিভাইসে অটোমেটিক অ্যালার্ট টোন বাজবে (৫-৭ সেকেন্ড)। সাধারণ কাস্টমারদের কাছে এটি বাজবে না।
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={enableAdminAudio}
                onChange={(e) => setEnableAdminAudio(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {enableAdminAudio && (
            <div className="space-y-3 pt-1">
              {/* Duration Selector (5, 6, 7 Seconds) */}
              <div>
                <label className="block text-[11px] font-extrabold text-emerald-900 mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Notification Tone Play Duration (নোটিফিকেশন সময়কাল):</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {[5, 6, 7].map((sec, idx) => (
                    <button
                      key={`adm-sec-${sec}-${idx}`}
                      type="button"
                      onClick={() => setAdminAudioDuration(sec)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        adminAudioDuration === sec
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {sec} Seconds ({sec} সেকেন্ড)
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Notification Audio Upload */}
                <div>
                  <label className="block text-[11px] font-extrabold text-emerald-900 mb-1">
                    Upload Custom Tone MP3 File:
                  </label>
                  <label className="w-full bg-white hover:bg-emerald-100/50 border border-emerald-300 text-emerald-800 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span>Select Audio File from Device</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAdminAudioFileUpload(file);
                      }}
                    />
                  </label>
                </div>

                {/* Test Admin Notification Sound */}
                <div>
                  <label className="block text-[11px] font-extrabold text-emerald-900 mb-1">
                    Test {adminAudioDuration} Sec Order Tone:
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleAdminTestAudio}
                    className={`w-full text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                      isPlayingAdminTest
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 animate-pulse'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                    }`}
                  >
                    {isPlayingAdminTest ? (
                      <>
                        <Pause className="w-4 h-4" /> Playing Tone ({adminAudioDuration}s)...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Test {adminAudioDuration}s Sound Tone
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Tone URL Input */}
              <div>
                <label className="block text-[11px] font-bold text-emerald-900 mb-1">
                  Audio Tone Sound URL / Base64 Link:
                </label>
                <input
                  type="text"
                  value={adminAudioUrl}
                  onChange={(e) => setAdminAudioUrl(e.target.value)}
                  placeholder="Paste audio link (https://... or base64)"
                  className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs font-mono text-emerald-950 focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {/* Presets */}
              <div>
                <span className="block text-[11px] font-extrabold text-emerald-900 mb-1.5 flex items-center gap-1">
                  কুইক প্রিসেট টোন নির্বাচন করুন:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AUDIO_PRESETS.map((preset, idx) => (
                    <button
                      key={`adm-${preset.name || idx}-${idx}`}
                      type="button"
                      onClick={() => setAdminAudioUrl(preset.url)}
                      className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                        adminAudioUrl === preset.url
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSaveCard({
                adminOrderAudioUrl: adminAudioUrl,
                enableAdminOrderAudio: enableAdminAudio,
                adminOrderAudioDuration: adminAudioDuration,
              }, 'adminAudio')}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {savedCard === 'adminAudio' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>অ্যাডমিন টোন সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>অ্যাডমিন টোন সেভ করুন</span>
                </>
              )}
            </button>
            {savedCard === 'adminAudio' && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সফলভাবে সেভ হয়েছে
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

