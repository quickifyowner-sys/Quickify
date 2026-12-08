import React, { useState } from 'react';
import { SiteSettings, CATEGORIES } from '../types';
import { UserProfile } from './SideDrawer';
import { ShoppingBag, Facebook, Send, ArrowUpRight, ShieldCheck, Video, FileText, Headphones } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';
import { YouTubeIcon } from './YouTubeIcon';
import { WelcomeMusicPlayer, stopWelcomeMusic } from './WelcomeMusicPlayer';
import { OrderTutorialModal } from './OrderTutorialModal';
import { TermsModal } from './TermsModal';

interface FooterProps {
  settings: SiteSettings;
  onSelectCategory: (cat: string) => void;
  onOpenAdminPinModal?: () => void;
  currentUser?: UserProfile | null;
  isHomePage?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ settings, onSelectCategory, onOpenAdminPinModal, currentUser, isHomePage = true }) => {
  const social = settings.socialLinks;
  const isOwnerAdmin = currentUser?.email?.trim().toLowerCase() === 'quickifyowner@gmail.com';
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [tutorialVideoUrl, setTutorialVideoUrl] = useState<string | undefined>(undefined);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  const isFooterHomePage = isHomePage && !isTutorialOpen && !isTermsModalOpen;

  return (
    <footer className="bg-gradient-to-b from-amber-50/25 via-white to-blue-50/40 text-slate-700 mt-16 border-t-2 border-amber-200/60 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 space-y-2.5 sm:space-y-3">


        {/* Full-Width Section 1: Terms & Policies (প্রস্থ ভাবে সাজানো একটার পর একটা) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-500" />
              <span>Terms & Policies</span>
              <span className="text-[11px] font-medium text-slate-400 normal-case hidden sm:inline">
                (শর্তাবলী ও নীতিমালা)
              </span>
            </h4>
          </div>

          {/* Responsive horizontal grid: 1 col on mobile, 2 on tablet/desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Terms & Conditions Button Card */}
            <button
              type="button"
              onClick={() => {
                stopWelcomeMusic();
                setIsTermsModalOpen(true);
              }}
              className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-sky-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-blue-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-sky-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/20 group-hover:scale-110 transition-transform duration-300 border border-blue-400/30">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-blue-600 transition-colors truncate">
                  Terms & Conditions
                </span>
                <span className="text-[9px] font-medium text-slate-500 truncate">
                  শর্তাবলী ও নিয়মাবলী
                </span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </button>

            {/* Privacy & Safe Checkout Button Card */}
            <button
              type="button"
              onClick={() => {
                stopWelcomeMusic();
                setIsTermsModalOpen(true);
              }}
              className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-indigo-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-indigo-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-700 via-purple-600 to-pink-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20 group-hover:scale-110 transition-transform duration-300 border border-indigo-400/30">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-pink-600 transition-colors truncate">
                  Privacy & Refund Policy
                </span>
                <span className="text-[9px] font-medium text-slate-500 truncate">
                  রিফান্ড ও নিরাপত্তা নীতি
                </span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </button>
          </div>
        </div>

        {/* Full-Width Section 2: Customer Support (প্রস্থ ভাবে সাজানো একটার পর একটা) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Headphones className="w-4 h-4 text-emerald-500" />
              <span>Customer Support</span>
              <span className="text-[11px] font-medium text-slate-400 normal-case hidden sm:inline">
                (কাস্টমার সহায়তা ও ভিডিও গাইড)
              </span>
            </h4>
          </div>

          {/* Responsive horizontal grid: 1 col on mobile, 2 on tablet, 3 on desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {/* WhatsApp Support Card */}
            {social.whatsapp && (
              <a
                href={`https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-emerald-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-emerald-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 via-[#25D366] to-teal-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/30 group-hover:scale-110 transition-transform duration-300 border border-emerald-400/30">
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-emerald-600 transition-colors truncate">
                    WhatsApp Support
                  </span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">
                    সরাসরি চ্যাট ও তাৎক্ষণিক সহায়তা
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

            {/* Order Tutorial Button (অর্ডার টিউটোরিয়াল) */}
            <button
              type="button"
              onClick={() => {
                stopWelcomeMusic();
                setTutorialVideoUrl(settings.paymentTutorialVideoUrl);
                setIsTutorialOpen(true);
              }}
              className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-red-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-red-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-red-700 via-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-red-600/30 group-hover:scale-110 transition-transform duration-300 border border-red-400/30">
                <Video className="w-4 h-4 text-white" />
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-red-600 transition-colors truncate">
                  Order Tutorial Video
                </span>
                <span className="text-[9px] font-medium text-slate-500 truncate">
                  অর্ডার করার সহজ ভিডিও গাইড
                </span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
            </button>

            {/* Binance Tutorial Video or Telegram Group */}
            {settings.binancePaymentTutorialVideoUrl && settings.binancePaymentTutorialVideoUrl.trim() ? (
              <button
                type="button"
                onClick={() => {
                  stopWelcomeMusic();
                  setTutorialVideoUrl(settings.binancePaymentTutorialVideoUrl);
                  setIsTutorialOpen(true);
                }}
                className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-amber-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-amber-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 via-yellow-500 to-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md shadow-amber-600/30 group-hover:scale-110 transition-transform duration-300 border border-amber-300/40">
                  <Video className="w-4 h-4 text-slate-950" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-amber-600 transition-colors truncate">
                    Binance Tutorial
                  </span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">
                    বাইন্যান্স পেমেন্ট গাইড
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </button>
            ) : social.telegram ? (
              <a
                href={social.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-sky-300 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-sky-100/40 group hover:-translate-y-0.5 cursor-pointer text-left select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 via-sky-500 to-blue-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/30 group-hover:scale-110 transition-transform duration-300 border border-sky-300/30">
                  <Send className="w-4 h-4 text-white ml-0.5" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-sky-600 transition-colors truncate">
                    Telegram Community
                  </span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">
                    ইনস্ট্যান্ট সাপোর্ট ও আপডেট
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            ) : null}
          </div>
        </div>

        {/* Full-Width Section 3: Social Media Pages (প্রস্থ ভাবে সাজানো একটার পর একটা) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <span>Social Media Pages</span>
              <span className="text-[11px] font-medium text-slate-400 normal-case hidden sm:inline">
                (অফিশিয়াল পেজ ও চ্যানেল)
              </span>
            </h4>
          </div>

          {/* Social Media Buttons arranged horizontally in order: Facebook, YouTube, Telegram, TikTok, WhatsApp */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            
            {/* 1. Facebook */}
            {social.facebook && (
              <a
                href={social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-sky-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-blue-100/40 group hover:-translate-y-0.5 cursor-pointer select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/30 group-hover:scale-110 transition-transform duration-300 border border-blue-400/30">
                  <Facebook className="w-4 h-4 text-white fill-white/20" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-sky-600 transition-colors truncate">Facebook</span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">Official Page</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

            {/* 2. YouTube */}
            {social.youtube && (
              <a
                href={social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-red-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-red-100/40 group hover:-translate-y-0.5 cursor-pointer select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-md shadow-red-600/30 group-hover:scale-110 transition-transform duration-300 border border-red-200">
                  <YouTubeIcon className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-red-600 transition-colors truncate">YouTube</span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">Subscribe</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

            {/* 3. Telegram */}
            {social.telegram && (
              <a
                href={social.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-sky-300 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-sky-100/40 group hover:-translate-y-0.5 cursor-pointer select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 via-sky-500 to-blue-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-sky-500/30 group-hover:scale-110 transition-transform duration-300 border border-sky-300/30">
                  <Send className="w-4 h-4 text-white ml-0.5" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-sky-600 transition-colors truncate">Telegram</span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">Join Group</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

            {/* 4. TikTok */}
            {social.tiktok && (
              <a
                href={social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-pink-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-pink-100/40 group hover:-translate-y-0.5 cursor-pointer select-none"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-slate-950 via-rose-600 to-cyan-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-pink-500/30 group-hover:scale-110 transition-transform duration-300 border border-pink-400/30">
                  <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 003 15.65 6.34 6.34 0 009.35 22a6.34 6.34 0 006.34-6.34V9a7.94 7.94 0 004.91 1.69v-3.5a4.84 4.84 0 01-1.01-.5z"/>
                  </svg>
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-pink-600 transition-colors truncate">TikTok</span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">Follow Us</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

            {/* 5. WhatsApp */}
            {social.whatsapp && (
              <a
                href={`https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[54px] bg-white hover:bg-blue-50/50 border border-slate-200/80 hover:border-emerald-400 p-2.5 rounded-2xl flex items-center gap-2.5 text-slate-800 transition-all duration-300 shadow-xs hover:shadow-emerald-100/40 group hover:-translate-y-0.5 cursor-pointer select-none col-span-2 sm:col-span-1"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 via-[#25D366] to-teal-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/30 group-hover:scale-110 transition-transform duration-300 border border-emerald-400/30">
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="font-extrabold text-[12px] text-slate-800 group-hover:text-emerald-600 transition-colors truncate">WhatsApp</span>
                  <span className="text-[9px] font-medium text-slate-500 truncate">Chat Support</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 ml-auto text-slate-400 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </a>
            )}

          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200/80 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} {settings.websiteName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIsTermsModalOpen(true)}
              className="text-slate-600 hover:text-blue-600 underline font-semibold transition-colors cursor-pointer"
            >
              Terms & Conditions (শর্তাবলী)
            </button>
            <span className="text-slate-300">•</span>
            <p className="text-slate-500 font-medium">
              Live Server & cPanel Public HTML Ready Digital eCommerce Platform.
            </p>
            {isOwnerAdmin && onOpenAdminPinModal && (
              <button
                type="button"
                onClick={onOpenAdminPinModal}
                className="text-slate-400 hover:text-slate-600 p-1 transition-colors cursor-pointer"
                title="Owner Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Order Tutorial Modal */}
      <OrderTutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        videoUrl={tutorialVideoUrl || settings.paymentTutorialVideoUrl}
      />

      {/* Terms & Conditions Modal */}
      <TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
      />
    </footer>
  );
};
