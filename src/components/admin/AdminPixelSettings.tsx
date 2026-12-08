import React, { useState } from 'react';
import { SiteSettings } from '../../types';
import { saveSettings } from '../../services/storage';
import { initPixels, trackPageView, trackViewContent, trackAddToCart, trackInitiateCheckout, trackPurchase } from '../../utils/pixel';
import { Activity, CheckCircle2, Copy, Check, ExternalLink, ShieldCheck, Save, HelpCircle, Globe, Eye } from 'lucide-react';

interface AdminPixelSettingsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminPixelSettings: React.FC<AdminPixelSettingsProps> = ({ settings, onRefresh }) => {
  const currentPixel = settings.pixelSettings || {
    facebookPixelId: '',
    facebookPixelEnabled: true,
    tiktokPixelId: '',
    tiktokPixelEnabled: true,
    trackViewContent: true,
    trackAddToCart: true,
    trackInitiateCheckout: true,
    trackPurchase: true,
  };

  const [facebookPixelId, setFacebookPixelId] = useState(currentPixel.facebookPixelId || '');
  const [facebookPixelEnabled, setFacebookPixelEnabled] = useState(currentPixel.facebookPixelEnabled !== false);
  const [facebookCapiToken, setFacebookCapiToken] = useState(currentPixel.facebookCapiToken || '');
  const [facebookTestEventCode, setFacebookTestEventCode] = useState(currentPixel.facebookTestEventCode || '');
  const [facebookDomainVerification, setFacebookDomainVerification] = useState(currentPixel.facebookDomainVerification || '');

  const [tiktokPixelId, setTiktokPixelId] = useState(currentPixel.tiktokPixelId || '');
  const [tiktokPixelEnabled, setTiktokPixelEnabled] = useState(currentPixel.tiktokPixelEnabled !== false);

  const [trackViewContentToggle, setTrackViewContentToggle] = useState(currentPixel.trackViewContent !== false);
  const [trackAddToCartToggle, setTrackAddToCartToggle] = useState(currentPixel.trackAddToCart !== false);
  const [trackInitiateCheckoutToggle, setTrackInitiateCheckoutToggle] = useState(currentPixel.trackInitiateCheckout !== false);
  const [trackPurchaseToggle, setTrackPurchaseToggle] = useState(currentPixel.trackPurchase !== false);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [testEventLog, setTestEventLog] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedPixelSettings = {
      facebookPixelId: facebookPixelId.trim(),
      facebookPixelEnabled,
      facebookCapiToken: facebookCapiToken.trim(),
      facebookTestEventCode: facebookTestEventCode.trim(),
      facebookDomainVerification: facebookDomainVerification.trim(),
      tiktokPixelId: tiktokPixelId.trim(),
      tiktokPixelEnabled,
      trackViewContent: trackViewContentToggle,
      trackAddToCart: trackAddToCartToggle,
      trackInitiateCheckout: trackInitiateCheckoutToggle,
      trackPurchase: trackPurchaseToggle,
    };

    const updatedSettings: SiteSettings = {
      ...settings,
      pixelSettings: updatedPixelSettings,
    };

    saveSettings(updatedSettings);
    initPixels(updatedPixelSettings);

    onRefresh();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleTestTrigger = (eventName: 'PageView' | 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase') => {
    const sampleProduct = {
      id: 'test-product-99',
      name: 'ডিজিটাল প্রোডাক্ট পিক্সেল টেস্ট আইটেম',
      category: 'Course' as const,
      price: 499,
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=80',
      description: 'Test pixel tracking',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const activeSettings = {
      facebookPixelId: facebookPixelId.trim(),
      facebookPixelEnabled,
      facebookCapiToken: facebookCapiToken.trim(),
      facebookTestEventCode: facebookTestEventCode.trim(),
      facebookDomainVerification: facebookDomainVerification.trim(),
      tiktokPixelId: tiktokPixelId.trim(),
      tiktokPixelEnabled,
      trackViewContent: trackViewContentToggle,
      trackAddToCart: trackAddToCartToggle,
      trackInitiateCheckout: trackInitiateCheckoutToggle,
      trackPurchase: trackPurchaseToggle,
    };

    if (eventName === 'PageView') {
      trackPageView('Live Test Store Page', activeSettings);
    } else if (eventName === 'ViewContent') {
      trackViewContent(sampleProduct, activeSettings);
    } else if (eventName === 'AddToCart') {
      trackAddToCart(sampleProduct, activeSettings);
    } else if (eventName === 'InitiateCheckout') {
      trackInitiateCheckout(sampleProduct, activeSettings);
    } else if (eventName === 'Purchase') {
      trackPurchase(
        {
          id: 'TEST-ORD-12345',
          orderType: 'BUY_NOW',
          productName: sampleProduct.name,
          productId: sampleProduct.id,
          productCategory: sampleProduct.category,
          price: sampleProduct.price,
          name: 'Pixel Tester',
          whatsapp: '01800000000',
          paymentMethod: 'bkash',
          senderPhone: '01800000000',
          transactionId: 'TESTTRX999',
          status: 'Verified',
          createdAt: new Date().toISOString(),
        },
        activeSettings
      );
    }

    setTestEventLog(`[${new Date().toLocaleTimeString()}] Live '${eventName}' event fired! Check Meta Pixel Helper browser extension or console.`);
    setTimeout(() => setTestEventLog(null), 6000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">Facebook & TikTok Pixel Tracking Setup</h2>
            <p className="text-xs text-slate-500">
              অটোমেটিক ফেসবুক মেটা পিক্সেল এবং টিকটক পিক্সেল ট্র্যাকিং সেটআপ করুন
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black px-3.5 py-2 rounded-xl animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Pixel Settings Saved Successfully!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Meta (Facebook) Full Tracking & Verification Suite Card */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
                f
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">Meta (Facebook) Pixel, CAPI & Domain Verification</h3>
                <p className="text-[11px] text-slate-500">মেটা পিক্সেল আইডি, কনভার্সন এপিআই (CAPI), টেস্ট ইভেন্ট কোড এবং ডোমেইন ভেরিফিকেশন সেটআপ</p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={facebookPixelEnabled}
                onChange={(e) => setFacebookPixelEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              <span className="ml-2 text-xs font-bold text-slate-700">
                {facebookPixelEnabled ? 'Active' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Meta Pixel ID */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                Meta Pixel ID (Dataset ID)
              </label>
              <input
                type="text"
                value={facebookPixelId}
                onChange={(e) => setFacebookPixelId(e.target.value)}
                placeholder="e.g. 123456789012345"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Events Manager &gt; Settings থেকে ১৫-১৬ ডিজিটের পিক্সেল আইডি কপি করুন
              </p>
            </div>

            {/* 2. Test Event Code */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                Test Event Code (Optional)
              </label>
              <input
                type="text"
                value={facebookTestEventCode}
                onChange={(e) => setFacebookTestEventCode(e.target.value)}
                placeholder="e.g. TEST12345"
                className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Meta Test Events ট্যাবে সার্ভার টেস্ট করার জন্য এই কোডটি দিন (যেমন: TEST88231)
              </p>
            </div>
          </div>

          {/* 3. Conversion API (CAPI) Token */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 space-y-2">
            <label className="block text-xs font-bold text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-indigo-900">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Conversion API Access Token (CAPI)
              </span>
              <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-mono font-bold">
                Server-Side Tracking
              </span>
            </label>
            <textarea
              rows={2}
              value={facebookCapiToken}
              onChange={(e) => setFacebookCapiToken(e.target.value)}
              placeholder="e.g. EAAGm0PX4ZK4BO... (Meta Graph API Long-lived access token)"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-none"
            />
            <p className="text-[10px] text-slate-500">
              অ্যাডব্লকার এড়াতে ও ১০০% পারচেজ ডাটা ফেসবুক সার্ভারে পাঠাতে Meta Events Manager &gt; Settings &gt; Generate access token থেকে Access Token দিয়ে সেভ করুন।
            </p>
          </div>

          {/* 4. Domain Verification Code */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 space-y-2">
            <label className="block text-xs font-bold text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-emerald-900">
                <Globe className="w-4 h-4 text-emerald-600" />
                Verify Your Domain (Meta Domain Verification)
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold">
                Meta Business Verification
              </span>
            </label>
            <input
              type="text"
              value={facebookDomainVerification}
              onChange={(e) => setFacebookDomainVerification(e.target.value)}
              placeholder="e.g. 1a2b3c4d5e6f7g8h9i0j or full meta tag content"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
            <p className="text-[10px] text-slate-500">
              Meta Business Settings &gt; Brand Safety &gt; Domains &gt; HTML Tag Verification থেকে পাওয়া কোডটি দিন। ওয়েবসাইট হেডারে অটোমেটিক <code>&lt;meta name="facebook-domain-verification" content="..." /&gt;</code> যুক্ত হয়ে যাবে।
            </p>
          </div>
        </div>

        {/* TikTok Pixel Card */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-black text-sm">
                🎵
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">TikTok Pixel Code / ID</h3>
                <p className="text-[11px] text-slate-500">TikTok Ads Manager Assets &gt; Events থেকে আপনার পিক্সেল আইডি দিন</p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={tiktokPixelEnabled}
                onChange={(e) => setTiktokPixelEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black"></div>
              <span className="ml-2 text-xs font-bold text-slate-700">
                {tiktokPixelEnabled ? 'Active' : 'Disabled'}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              TikTok Pixel ID (Alpha-Numeric Code)
            </label>
            <input
              type="text"
              value={tiktokPixelId}
              onChange={(e) => setTiktokPixelId(e.target.value)}
              placeholder="e.g. C1234567890ABCDEF"
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:ring-2 focus:ring-black focus:outline-none"
            />
          </div>
        </div>

        {/* Event Tracking Toggles */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 flex items-center gap-2">
            Automatic E-Commerce Event Triggers
          </h3>
          <p className="text-xs text-slate-500">
            ওয়েবসাইটে কাস্টমারের প্রতিটি অ্যাকশনের ওপর অটোমেটিক পিক্সেল ইভেন্ট সেন্ড হবে:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            
            <div className="flex items-center justify-between p-3 bg-white border border-emerald-200 rounded-xl">
              <div>
                <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  1. PageView
                </span>
                <span className="text-[10px] text-slate-500 font-normal block">সাইট ভিজিট ও ক্যাটাগরি ব্রাউজ করলে</span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">
                Auto Live
              </span>
            </div>

            <label className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-slate-800">
                  2. ViewContent
                </span>
                <span className="text-[10px] text-slate-400 font-normal block">প্রোডাক্ট দেখলে বা অ্যাড লিংকে ঢুকলে</span>
              </div>
              <input
                type="checkbox"
                checked={trackViewContentToggle}
                onChange={(e) => setTrackViewContentToggle(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-slate-800">
                  3. AddToCart
                </span>
                <span className="text-[10px] text-slate-400 font-normal block">অর্ডার / কার্ট বাটন চাপলে</span>
              </div>
              <input
                type="checkbox"
                checked={trackAddToCartToggle}
                onChange={(e) => setTrackAddToCartToggle(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-slate-800">
                  4. InitiateCheckout
                </span>
                <span className="text-[10px] text-slate-400 font-normal block">চেকআউট ফর্ম ওপেন করলে</span>
              </div>
              <input
                type="checkbox"
                checked={trackInitiateCheckoutToggle}
                onChange={(e) => setTrackInitiateCheckoutToggle(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300"
              />
            </label>

            <label className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-slate-800">
                  5. Purchase
                </span>
                <span className="text-[10px] text-slate-400 font-normal block">অর্ডার কনফার্ম সাবমিট করলে</span>
              </div>
              <input
                type="checkbox"
                checked={trackPurchaseToggle}
                onChange={(e) => setTrackPurchaseToggle(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300"
              />
            </label>

          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Pixel Configuration
          </button>
        </div>

      </form>

      {/* Test Pixel Trigger Helper */}
      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 space-y-3 mt-6">
        <h4 className="font-extrabold text-xs sm:text-sm text-purple-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-600" />
          Live Pixel Tester (পিক্সেল ফায়ার পরীক্ষা করুন)
        </h4>
        <p className="text-xs text-purple-800">
          বাটনগুলোতে ক্লিক করে আপনার মেটা Meta Pixel Helper বা TikTok Pixel Helper ব্রাউজার এক্সটেনশনে ইভেন্ট ফায়ার চেক করুন:
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleTestTrigger('PageView')}
            className="bg-white hover:bg-blue-50 border border-blue-300 text-blue-900 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-2xs flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5 text-blue-600" /> Test PageView
          </button>
          <button
            type="button"
            onClick={() => handleTestTrigger('ViewContent')}
            className="bg-white hover:bg-purple-100 border border-purple-300 text-purple-900 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-2xs"
          >
            Test ViewContent
          </button>
          <button
            type="button"
            onClick={() => handleTestTrigger('AddToCart')}
            className="bg-white hover:bg-purple-100 border border-purple-300 text-purple-900 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-2xs"
          >
            Test AddToCart
          </button>
          <button
            type="button"
            onClick={() => handleTestTrigger('InitiateCheckout')}
            className="bg-white hover:bg-purple-100 border border-purple-300 text-purple-900 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-2xs"
          >
            Test InitiateCheckout
          </button>
          <button
            type="button"
            onClick={() => handleTestTrigger('Purchase')}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-2xs"
          >
            Test Purchase Event
          </button>
        </div>

        {testEventLog && (
          <div className="bg-slate-900 text-emerald-400 font-mono text-[11px] p-3 rounded-xl border border-slate-800 animate-fade-in">
            {testEventLog}
          </div>
        )}
      </div>

      {/* Instructions Guide */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs text-slate-600">
        <h4 className="font-black text-slate-900 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-blue-600" /> কীভাবে পিক্সেল আইডি পাবেন?
        </h4>
        <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
          <li>
            <strong>Facebook Pixel ID:</strong> Meta Business Suite / Events Manager এ গিয়ে Data Sources &gt; Pixels সেকশন থেকে ১৫ ডিজিটের আইডিটি কপি করে উপরে পেস্ট করুন।
          </li>
          <li>
            <strong>TikTok Pixel ID:</strong> TikTok Ads Manager এ গিয়ে Tools &gt; Events &gt; Web Events থেকে Pixel Code / ID কপি করে দিন।
          </li>
          <li>
            সেটিং সেভ করার পর সকল প্রোডাক্ট দেখা, কার্টে যোগ করা ও পারচেজ সম্পূর্ণ করার ডাটা আপনার অ্যাড অ্যাকাউন্টে রিয়েল-টাইমে জমা হবে।
          </li>
        </ol>
      </div>

    </div>
  );
};
