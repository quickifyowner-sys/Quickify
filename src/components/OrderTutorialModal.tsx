import React from 'react';
import { X, Video, ExternalLink, CheckCircle2, Play, HelpCircle } from 'lucide-react';

interface OrderTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl?: string;
}

export const OrderTutorialModal: React.FC<OrderTutorialModalProps> = ({
  isOpen,
  onClose,
  videoUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
}) => {
  if (!isOpen) return null;

  const getEmbedVideoUrl = (url: string) => {
    if (!url) return '';
    try {
      if (url.includes('youtu.be/')) {
        const id = url.split('youtu.be/')[1]?.split('?')[0];
        return `https://www.youtube.com/embed/${id}?autoplay=1`;
      }
      if (url.includes('youtube.com/watch')) {
        const urlParams = new URLSearchParams(url.split('?')[1]);
        const id = urlParams.get('v');
        return `https://www.youtube.com/embed/${id}?autoplay=1`;
      }
      if (url.includes('youtube.com/embed/')) {
        return url;
      }
    } catch {
      return url;
    }
    return url;
  };

  const embedUrl = getEmbedVideoUrl(videoUrl);
  const isYouTube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/90 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                অর্ডার টিউটোরিয়াল ভিডিও
              </h3>
              <p className="text-xs text-slate-400">সহজে কিভাবে অর্ডার করবেন সম্পূর্ণ গাইড</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 custom-scrollbar">
          {/* Video Player Box */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800 shadow-xl group">
            {videoUrl && videoUrl.trim() !== '' ? (
              isYouTube && embedUrl && embedUrl.trim() !== '' ? (
                <iframe
                  src={embedUrl}
                  title="Order Tutorial Video"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              )
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-2">
                <Play className="w-12 h-12 text-slate-600 animate-pulse" />
                <p className="text-sm font-bold text-slate-300">ভিডিও টিউটোরিয়াল পাওয়া যায়নি</p>
              </div>
            )}
          </div>

          {/* Direct Link Button if YouTube */}
          {videoUrl && (
            <div className="flex items-center justify-between gap-3 bg-slate-950/60 border border-slate-800 p-3 rounded-xl">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ভিডিওটি প্লে না হলে সরাসরি ইউটিউবে দেখতে পারেন</span>
              </div>
              <a
                href={videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 bg-red-950/40 hover:bg-red-900/50 border border-red-800/60 px-3 py-1.5 rounded-lg transition-colors shrink-0"
              >
                <span>YouTube এ দেখুন</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Quick Step-by-Step Text Guide */}
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> কিভাবে সহজে অর্ডার সম্পন্ন করবেন:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
              <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                <span>পছন্দের পন্য বেছে নিয়ে <strong>"অর্ডার করুন"</strong> বাটনে চাপ দিন।</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                <span>আপনার নাম, WhatsApp নম্বর এবং প্রয়োজনীয় তথ্য দিন।</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                <span>বিকাশ/নগদ/রকেটে পেমেন্ট করে <strong>TrxID</strong> দিন বা COD বাছুন।</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-lg flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-600/20 text-emerald-400 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">4</span>
                <span>অর্ডার কনফার্ম করুন! ১ মিনিটের মধ্যে ডেলিভারি পাবেন।</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
