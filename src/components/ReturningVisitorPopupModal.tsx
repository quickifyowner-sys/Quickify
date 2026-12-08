import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { SiteSettings } from '../types';

interface ReturningVisitorPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  isPreview?: boolean;
}

export const ReturningVisitorPopupModal: React.FC<ReturningVisitorPopupModalProps> = ({
  isOpen,
  onClose,
  settings,
  isPreview = false,
}) => {
  const popupConfig = settings.returningVisitorPopup;
  const description =
    popupConfig?.description ||
    'নতুন স্পেশাল অফার, ডিসকাউন্ট ভাউচার ও জরুরি আপডেট সবার আগে পেতে আমাদের সোশ্যাল চ্যানেলগুলোতে যুক্ত থাকুন।';

  // Extract graphemes for natural Bengali typing animation without broken glyphs
  const graphemes = React.useMemo(() => {
    const intlAny = Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: string }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    };
    if (typeof intlAny !== 'undefined' && intlAny.Segmenter) {
      try {
        const segmenter = new intlAny.Segmenter('bn', { granularity: 'grapheme' });
        return Array.from(segmenter.segment(description), (s) => s.segment);
      } catch {
        // Fallback
      }
    }
    return Array.from(description);
  }, [description]);

  const [displayedCount, setDisplayedCount] = React.useState(0);
  const [isTypingDone, setIsTypingDone] = React.useState(false);

  // Typewriter effect triggered each time popup is shown
  React.useEffect(() => {
    if (!isOpen) {
      setDisplayedCount(0);
      setIsTypingDone(false);
      return;
    }

    setDisplayedCount(0);
    setIsTypingDone(false);

    let current = 0;
    let intervalId: NodeJS.Timeout | null = null;

    // Small delay to let the modal entrance animation settle
    const startTimeout = setTimeout(() => {
      intervalId = setInterval(() => {
        current += 1;
        setDisplayedCount(current);
        if (current >= graphemes.length) {
          if (intervalId) clearInterval(intervalId);
          setIsTypingDone(true);
        }
      }, 48);
    }, 280);

    return () => {
      clearTimeout(startTimeout);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isOpen, graphemes]);

  if (!isOpen) return null;

  // If explicitly disabled in settings and NOT in admin preview mode, do not show
  if (popupConfig?.enabled === false && !isPreview) {
    return null;
  }

  // Strictly resolve links: ONLY the channels that have a link provided will be shown!
  const telegram = popupConfig?.telegramLink?.trim() || '';
  const youtube = popupConfig?.youtubeLink?.trim() || '';
  const tiktok = popupConfig?.tiktokLink?.trim() || '';
  const facebook = popupConfig?.facebookLink?.trim() || '';
  const rawWhatsapp = popupConfig?.whatsappLink?.trim() || '';

  // Format WhatsApp URL if present
  const whatsappUrl = rawWhatsapp
    ? rawWhatsapp.startsWith('http')
      ? rawWhatsapp
      : `https://wa.me/${rawWhatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Hello Quickify! I want to know more about your products & special offers.')}`
    : '';

  const title = popupConfig?.title || 'আমাদের অফিসিয়াল কমিউনিটিতে যুক্ত থাকুন!';
  const badgeText = popupConfig?.badgeText || 'OFFICIAL CHANNELS';

  // Build active channels list - ONLY include channels that actually have a URL!
  const channels = [
    {
      id: 'telegram',
      name: 'Telegram',
      bnName: 'টেলিগ্রাম চ্যানেল',
      subtitle: 'সবার আগে অফার ও জরুরি আপডেট',
      actionText: 'Join Us',
      actionBn: 'যুক্ত হোন',
      url: telegram,
      glowColor: 'group-hover:border-sky-300 group-hover:shadow-sky-500/10',
      iconGlow: 'shadow-[0_8px_22px_-3px_rgba(41,182,246,0.6)] group-hover:shadow-[0_12px_28px_-3px_rgba(41,182,246,0.85)]',
      iconBg: 'bg-gradient-to-br from-[#38bdf8] via-[#0284c7] to-[#0369a1]',
      btnStyle: 'bg-sky-50 text-sky-700 border-sky-200 group-hover:bg-[#0284c7] group-hover:text-white group-hover:border-[#0284c7]',
      icon: (
        <svg className="w-6 h-6 text-white drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      ),
    },
    {
      id: 'youtube',
      name: 'YouTube',
      bnName: 'ইউটিউব চ্যানেল',
      subtitle: 'টিউটোরিয়াল ও প্রিমিয়াম রিভিউ',
      actionText: 'Subscribe Now',
      actionBn: 'সাবস্ক্রাইব',
      url: youtube,
      glowColor: 'group-hover:border-red-300 group-hover:shadow-red-500/10',
      iconGlow: 'shadow-[0_8px_22px_-3px_rgba(239,68,68,0.6)] group-hover:shadow-[0_12px_28px_-3px_rgba(239,68,68,0.85)]',
      iconBg: 'bg-gradient-to-br from-[#ff0000] via-[#dc2626] to-[#991b1b]',
      btnStyle: 'bg-red-50 text-red-700 border-red-200 group-hover:bg-[#dc2626] group-hover:text-white group-hover:border-[#dc2626]',
      icon: (
        <svg className="w-6 h-6 text-white drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      ),
    },
    {
      id: 'facebook',
      name: 'Facebook',
      bnName: 'ফেসবুক পেজ / গ্রুপ',
      subtitle: 'অফিসিয়াল কমিউনিটি ও পোস্ট',
      actionText: 'Follow Us',
      actionBn: 'ফলো করুন',
      url: facebook,
      glowColor: 'group-hover:border-blue-300 group-hover:shadow-blue-500/10',
      iconGlow: 'shadow-[0_8px_22px_-3px_rgba(24,119,242,0.6)] group-hover:shadow-[0_12px_28px_-3px_rgba(24,119,242,0.85)]',
      iconBg: 'bg-gradient-to-br from-[#1877f2] via-[#0b63d9] to-[#044eb9]',
      btnStyle: 'bg-blue-50 text-blue-700 border-blue-200 group-hover:bg-[#1877f2] group-hover:text-white group-hover:border-[#1877f2]',
      icon: (
        <svg className="w-6 h-6 text-white drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      bnName: 'টিকটক প্রোফাইল',
      subtitle: 'শর্ট ভিডিও ও ট্রেন্ডিং টিপস',
      actionText: 'Follow Us',
      actionBn: 'ফলো করুন',
      url: tiktok,
      glowColor: 'group-hover:border-pink-300 group-hover:shadow-pink-500/10',
      iconGlow: 'shadow-[0_8px_22px_-3px_rgba(254,44,85,0.5)] group-hover:shadow-[0_12px_28px_-3px_rgba(254,44,85,0.75)]',
      iconBg: 'bg-gradient-to-br from-[#1e232a] via-[#111317] to-[#050608]',
      btnStyle: 'bg-slate-100 text-slate-800 border-slate-300 group-hover:bg-[#111317] group-hover:text-white group-hover:border-[#111317]',
      icon: (
        <div className="relative w-6 h-6 flex items-center justify-center">
          <svg className="w-5.5 h-5.5" viewBox="0 0 24 24">
            {/* Cyan 3D Chromatic Aberration Layer */}
            <path
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.65 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.34-6.34V9a7.94 7.94 0 0 0 4.91 1.69v-3.5a4.84 4.84 0 0 1-1.01-.5z"
              fill="#25F4EE"
              transform="translate(-1, -0.8)"
              opacity="0.95"
            />
            {/* Magenta/Red 3D Chromatic Aberration Layer */}
            <path
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.65 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.34-6.34V9a7.94 7.94 0 0 0 4.91 1.69v-3.5a4.84 4.84 0 0 1-1.01-.5z"
              fill="#FE2C55"
              transform="translate(1, 0.8)"
              opacity="0.95"
            />
            {/* Pure White Foreground Vector */}
            <path
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.65 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.34-6.34V9a7.94 7.94 0 0 0 4.91 1.69v-3.5a4.84 4.84 0 0 1-1.01-.5z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      ),
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      bnName: 'হোয়াটসঅ্যাপ সাপোর্ট',
      subtitle: 'সরাসরি দ্রুত হেল্প ও যোগাযোগ',
      actionText: 'Chat with Us',
      actionBn: 'মেসেজ দিন',
      url: whatsappUrl,
      glowColor: 'group-hover:border-emerald-300 group-hover:shadow-emerald-500/10',
      iconGlow: 'shadow-[0_8px_22px_-3px_rgba(37,211,102,0.6)] group-hover:shadow-[0_12px_28px_-3px_rgba(37,211,102,0.85)]',
      iconBg: 'bg-gradient-to-br from-[#25d366] via-[#1ebd5b] to-[#0f9645]',
      btnStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200 group-hover:bg-[#1ebd5b] group-hover:text-white group-hover:border-[#1ebd5b]',
      icon: (
        <svg className="w-6 h-6 text-white drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.031 0C5.397 0 .017 5.38.017 12.014c0 2.118.553 4.187 1.604 6.008L.003 24l6.166-1.618a11.975 11.975 0 0 0 5.862 1.523h.005c6.634 0 12.013-5.38 12.013-12.014C24.049 5.38 18.665 0 12.031 0zm0 21.99a9.96 9.96 0 0 1-5.078-1.39l-.364-.216-3.774.99 1.007-3.68-.238-.378a9.948 9.948 0 0 1-1.527-5.302c0-5.508 4.48-9.988 9.982-9.988 2.667 0 5.176 1.039 7.062 2.925a9.932 9.932 0 0 1 2.924 7.062c0 5.508-4.48 9.987-9.992 9.987zm5.474-7.472c-.3-.15-1.776-.876-2.051-.976-.275-.1-.475-.15-.675.15s-.775.976-.95 1.176-.35.225-.65.075c-.3-.15-1.267-.467-2.413-1.488-.893-.796-1.496-1.78-1.671-2.08-.175-.3-.019-.462.131-.611.135-.134.3-.35.45-.525.15-.175.2-.3.3-.5.1-.2.05-.375-.025-.525s-.675-1.626-.925-2.226c-.244-.585-.492-.506-.675-.515l-.575-.01c-.2 0-.525.075-.8.375s-1.05 1.026-1.05 2.501 1.075 2.899 1.225 3.1c.15.2 2.115 3.23 5.123 4.53.715.31 1.274.495 1.709.633.719.229 1.373.197 1.891.12.577-.086 1.776-.726 2.026-1.426.25-.7.25-1.3.175-1.425-.075-.125-.275-.2-.575-.35z" />
        </svg>
      ),
    },
  ].filter((ch) => Boolean(ch.url));

  // If no channels have a link and not in preview mode, don't show the popup
  if (channels.length === 0 && !isPreview) {
    return null;
  }

  return (
    <AnimatePresence>
      <div key="returning-visitor-popup" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-slate-900/65 backdrop-blur-xs">
        {/* Backdrop dismiss */}
        <div className="fixed inset-0" onClick={onClose} />

        {/* Modal Card - Pure White, Deep Luxury Soft Shadow, Black High Contrast Typography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-md bg-white border border-slate-200/90 rounded-3xl shadow-[0_25px_65px_-15px_rgba(0,0,0,0.3)] overflow-hidden z-10 my-auto text-slate-900"
        >
          {/* Top Premium Color Accent Bar */}
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 via-purple-600 to-pink-500" />

          {/* Admin Preview Notice */}
          {isPreview && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-amber-900 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                অ্যাডমিন প্রিভিউ মোড (কাস্টমাররা ওয়েবসাইট ওপেন করলে এটি দেখতে পাবে)
              </span>
              <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded font-black uppercase">
                Preview
              </span>
            </div>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-950 flex items-center justify-center transition-all cursor-pointer border border-slate-200 focus:outline-hidden"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="p-4 sm:p-5.5">
            {/* Header: Logo, "ডিজিটাল গুরু", "OFFICIAL CHANNELS", Title & Description */}
            <div className="text-center mb-4">
              {/* Logo */}
              <div className="inline-flex items-center justify-center w-13 h-13 rounded-full overflow-hidden bg-white shadow-md border-2 border-slate-200 mb-1.5">
                <img
                  src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
                  alt={settings.websiteName}
                  className="w-full h-full object-cover rounded-full"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                  }}
                />
              </div>

              {/* Brand Name: Quickify (Only English) */}
              <div className="mb-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight flex items-center justify-center gap-1.5 font-roadgeek">
                  <span className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 bg-clip-text text-transparent">
                    Quickify
                  </span>
                </h2>
              </div>

              <h3 className="text-base sm:text-lg font-bold font-hind-siliguri text-[#C00324] tracking-tight leading-snug">
                {title}
              </h3>
              <p className="text-xs sm:text-sm text-blue-600 font-normal font-hind-siliguri mt-1.5 max-w-md mx-auto leading-relaxed min-h-[38px] sm:min-h-[42px]">
                <span>{graphemes.slice(0, displayedCount).join('')}</span>
                {!isTypingDone && (
                  <span className="inline-block w-0.5 h-3.5 bg-blue-600 ml-0.5 align-middle animate-pulse" />
                )}
              </p>
            </div>

            {/* Channels List with Premium 3D Glossy Logos and Shine Effects */}
            {channels.length > 0 ? (
              <div className="space-y-2 max-h-[48vh] overflow-y-auto pr-1">
                {channels.map((channel, idx) => (
                  <a
                    key={`${channel.id}-${idx}`}
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group relative flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 hover:bg-white border border-slate-200 hover:border-slate-400 hover:shadow-lg transition-all duration-300 cursor-pointer ${channel.glowColor}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Premium 3D Glossy Icon Box with Continuous & Hover Shine Sweep */}
                      <div
                        className={`relative w-11 h-11 rounded-xl ${channel.iconBg} ${channel.iconGlow} flex items-center justify-center shrink-0 border border-white/35 overflow-hidden group-hover:scale-110 group-hover:rotate-2 transition-all duration-300 ease-out`}
                      >
                        {/* Specular Glass Sheen Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/10 to-transparent pointer-events-none rounded-xl" />

                        {/* Continuous Animated Light Ray Shine Effect */}
                        <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden rounded-xl">
                          <div className="absolute -inset-full w-[250%] h-[250%] bg-gradient-to-r from-transparent via-white/50 to-transparent animate-logo-shine pointer-events-none" />
                        </div>

                        {/* Interactive Hover Shine Sweep */}
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-400 ease-in-out bg-gradient-to-r from-transparent via-white/60 to-transparent -skew-x-12 pointer-events-none" />

                        <div className="relative z-10">{channel.icon}</div>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-slate-950 group-hover:text-blue-600 transition-colors">
                            {channel.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 font-medium truncate mt-0.5">
                          {channel.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pl-2">
                      <span
                        className={`text-[11px] font-black px-3 py-1.5 rounded-xl border ${channel.btnStyle} transition-all flex items-center gap-1 shadow-2xs`}
                      >
                        <span>{channel.actionText}</span>
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                <p className="text-xs text-slate-600 font-medium">
                  এখনো কোনো সোশ্যাল চ্যানেল লিংক যুক্ত করা হয়নি। অ্যাডমিন প্যানেল থেকে লিংক যোগ করলেই শুধু সেই চ্যানেলগুলো এখানে শো করবে।
                </p>
              </div>
            )}

            {/* Bottom Footer Actions */}
            <div className="mt-4 pt-3.5 border-t border-slate-200/90 flex items-center justify-center w-full">
              <button
                onClick={onClose}
                className="group relative overflow-hidden px-8 py-2.5 rounded-xl bg-[#C00324] hover:bg-[#a6021e] active:scale-95 text-white text-sm sm:text-base font-semibold font-hind-siliguri tracking-normal cursor-pointer text-center shadow-[0_4px_14px_rgba(192,3,36,0.35)] hover:shadow-[0_6px_20px_rgba(192,3,36,0.5)] border border-[#C00324] transition-all duration-300 mx-auto"
              >
                {/* Specular Top Sheen */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/10 pointer-events-none" />

                {/* Continuous Premium Light Shine Sweep */}
                <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                  <div className="absolute -inset-y-2 -left-full w-3/4 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-btn-shine pointer-events-none" />
                </div>

                {/* Interactive Fast Hover Shine Flash */}
                <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/60 to-transparent -skew-x-12 pointer-events-none" />

                <span className="relative z-10 flex items-center justify-center drop-shadow-xs font-semibold font-hind-siliguri">
                  এখন না
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
