import React, { useState, useEffect } from 'react';
import { X, Smartphone, Download, CheckCircle2, Bell, Sparkles, ShieldCheck, ArrowRight, Share2, PlusSquare } from 'lucide-react';
import { SiteSettings } from '../types';

interface AppInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
}

export const AppInstallModal: React.FC<AppInstallModalProps> = ({
  isOpen,
  onClose,
  settings
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setInstallSuccess(true);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.choiceResult;
      if (choiceResult.outcome === 'accepted') {
        setInstallSuccess(true);
      }
      setDeferredPrompt(null);
    } else {
      alert('আপনার ব্রাউজার মেনু (⋮ বা Share) থেকে "Add to Home Screen" বা "Install App" সিলেক্ট করে খুব সহজেই অ্যাপটি ইন্সটল বা শর্টকাট তৈরি করে নিন!');
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-bangla">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto">
        
        {/* Top Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 text-white p-5 sm:p-6 relative flex items-center justify-between border-b border-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
              <Smartphone className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                Quickify App & APK Install
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                মোবাইলে অ্যাপ ইনস্টল ও শর্টকাট তৈরি করুন (Real-Time Notification)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 bg-slate-50 text-slate-800">

          {installSuccess ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 border border-emerald-300">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-black text-emerald-950">অভিনন্দন! অ্যাপ সফলভাবে ইনস্টল হয়েছে</h4>
              <p className="text-xs text-slate-600">এখন আপনার মোবাইলের নোটিফিকেশন বারে রিয়েল-টাইম অর্ডার ও আপডেট নোটিফিকেশন চলে আসবে।</p>
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-slate-900 text-white font-bold text-xs py-3 rounded-xl cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          ) : (
            <>
              {/* Benefits Box */}
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2.5">
                <h4 className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-emerald-600 animate-bounce" />
                  <span>মোবাইল অ্যাপ বা শর্টকাট ইনস্টল করার সুবিধা:</span>
                </h4>
                <ul className="text-xs text-slate-700 space-y-1.5 font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>অ্যাডমিন ও কাস্টমার উভয়ের নোটিফিকেশন বারে রিয়েল-টাইম অ্যালার্ট</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>এক ক্লিকে সরাসরি হোমস্ক্রিন থেকে শপ ওপেন করা</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>সুপার ফাস্ট লোডিং ও অফলাইন সুবিধা</span>
                  </li>
                </ul>
              </div>

              {/* Install Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-sm py-3.5 px-4 rounded-xl shadow-md shadow-emerald-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 border border-emerald-400/50"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>Quickify App / Shortcut ইনস্টল করুন</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Android / iOS Manual Guide Box */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-2 text-slate-600">
                  <p className="font-bold text-slate-900">📱 মোবাইল ব্রাউজারে ম্যানুয়াল ইনস্টল পদ্ধতি:</p>
                  <p>• <strong className="text-slate-800">Android (Chrome):</strong> ব্রাউজারের ওপরের ডানপাশের কোণায় <span className="font-mono bg-slate-100 px-1 rounded">(⋮)</span> মেনুতে ক্লিক করে <span className="text-emerald-700 font-bold">"Install app"</span> বা <span className="text-emerald-700 font-bold">"Add to Home Screen"</span> সিলেক্ট করুন।</p>
                  <p>• <strong className="text-slate-800">iPhone (Safari):</strong> নিচের শেয়ার আইকনে <span className="font-mono bg-slate-100 px-1 rounded">(<span><Share2 className="w-3 h-3 inline" /></span>)</span> ক্লিক করে <span className="text-emerald-700 font-bold">"Add to Home Screen"</span> সিলেক্ট করুন।</p>
                </div>
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  পরে ইনস্টল করব (Close)
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};
