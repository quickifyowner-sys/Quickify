import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  BookOpen,
  Code,
  FileText,
  Layers,
  Smartphone,
  LayoutGrid,
  Facebook,
  Send,
  ArrowUpRight,
  ShieldCheck,
  PackageCheck,
  ExternalLink,
  Star,
  Crown,
  Store,
  ShoppingBag,
  TrendingUp
} from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';
import { YouTubeIcon } from './YouTubeIcon';
import { SiteSettings, CATEGORIES } from '../types';

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
}

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  categoryCounts: Record<string, number>;
  currentUser: UserProfile | null;
  onLoginWithGoogle: () => void;
  onOpenGoogleLoginModal: () => void;
  onLogout: () => void;
  onOpenTrackOrder: () => void;
  isAdmin: boolean;
  onOpenAdminPinModal: () => void;
  onExitAdmin: () => void;
  isVip?: boolean;
  onOpenVipModal?: () => void;
  onOpenVipDeliveryLinksModal?: () => void;
  onOpenSellerDashboard?: () => void;
  onOpenSellLibrary?: () => void;
  onOpenMerchantDashboard?: () => void;
  isMerchant?: boolean;
  onOpenResellerModal?: () => void;
  isResellerApproved?: boolean;
  onOpenFreeAppsModal?: () => void;
  onOpenAppInstallModal?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  All: <LayoutGrid className="w-4 h-4 text-indigo-500 shrink-0" />,
  Course: <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />,
  Software: <Code className="w-4 h-4 text-purple-500 shrink-0" />,
  eBook: <FileText className="w-4 h-4 text-amber-500 shrink-0" />,
  Resource: <Layers className="w-4 h-4 text-emerald-500 shrink-0" />,
  Gadget: <Smartphone className="w-4 h-4 text-rose-500 shrink-0" />,
};

export const SideDrawer: React.FC<SideDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  currentUser,
  onLoginWithGoogle,
  onOpenGoogleLoginModal,
  onLogout,
  onOpenTrackOrder,
  isAdmin,
  onOpenAdminPinModal,
  onExitAdmin,
  isVip = false,
  onOpenVipModal,
  onOpenVipDeliveryLinksModal,
  onOpenSellProductModal,
  onOpenSellerDashboard,
  onOpenSellLibrary,
  onOpenMerchantDashboard,
  onOpenResellerModal,
  isResellerApproved = false,
  onOpenFreeAppsModal,
  onOpenAppInstallModal,
}) => {
  const social = settings.socialLinks;
  const allCategoriesList = ['All', ...CATEGORIES];

  const handleGoogleLoginClick = () => {
    onClose();
    onOpenGoogleLoginModal();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div key="side-drawer-overlay" className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop Blur Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
          />

          {/* Side Drawer Panel */}
          <div className="fixed inset-y-0 left-0 max-w-full flex">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-80 max-w-[85vw] sm:w-80 bg-white shadow-2xl flex flex-col justify-between border-r border-slate-200 z-50 overflow-hidden"
            >
              {/* Drawer Top Header */}
              <div className="p-4 sm:p-5 bg-gradient-to-br from-white via-[#FBFDFF] to-[#F1F5FA] text-slate-900 border-b border-slate-200/85 shadow-[0_2px_12px_-6px_rgba(15,23,42,0.1)] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="profile-logo-outer-circle w-10 h-10 sm:w-11 sm:h-11 rounded-full p-0.5 bg-white ring-1 ring-slate-200/90 shadow-sm shrink-0 flex items-center justify-center">
                    <img
                      src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
                      alt="Logo"
                      className="profile-logo-round w-full h-full rounded-full object-cover bg-white shrink-0"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-quickify-profile text-base sm:text-lg leading-tight tracking-tight truncate">
                      {settings.websiteName}
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                      Digital Products & Services
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 text-slate-500 hover:text-slate-900 bg-white/90 hover:bg-slate-100 border border-slate-200/80 rounded-xl shadow-2xs transition-all cursor-pointer touch-manipulation active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/40 shrink-0"
                  title="Close Menu"
                  aria-label="Close Menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 divide-y divide-slate-100">
                
                {/* 1. Quick Navigation Section */}
                <div className="space-y-2.5">
                  <div className="px-1 text-[11px] font-bold text-slate-400 tracking-wide">
                    Quick Navigation
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTrackOrder();
                      }}
                      className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#F0F7FF] to-[#DBEAFE] hover:from-[#F8FBFF] hover:to-[#CFE4FF] text-[#0F2557] border border-[#BFD7FE]/90 hover:border-[#93BFFC] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                    >
                      <span className="relative z-10 whitespace-nowrap truncate">Track Your Order</span>
                    </button>

                    {(onOpenSellLibrary || onOpenSellProductModal) && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onOpenSellLibrary) onOpenSellLibrary();
                          else if (onOpenSellProductModal) onOpenSellProductModal();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#F5F3FF] to-[#E5DEFF] hover:from-[#FAF9FF] hover:to-[#D9CEFF] text-[#26165A] border border-[#CFC3FC]/90 hover:border-[#B5A1FA] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">Quickify Sell Library</span>
                      </button>
                    )}

                    {onOpenSellerDashboard && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSellerDashboard();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#F8FAFC] to-[#E6ECF4] hover:from-[#FFFFFF] hover:to-[#DCE4EF] text-[#0F172A] border border-[#CBD5E1]/95 hover:border-[#94A3B8] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/35"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">Seller Dashboard</span>
                      </button>
                    )}

                    {/* Reseller Account / Reseller Zone Button */}
                    {currentUser && onOpenResellerModal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenResellerModal();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#ECFDF5] to-[#D1FAE5] hover:from-[#F4FFF9] hover:to-[#B8F5D6] text-[#064E3B] border border-[#A7F3D0]/95 hover:border-[#6EE7B7] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation font-bangla focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">{isResellerApproved ? 'Reseller Zone' : 'Reseller Account'}</span>
                      </button>
                    )}

                    {/* Free Apps Play Store Button */}
                    {onOpenFreeAppsModal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFreeAppsModal();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#F0FDFA] to-[#CCFBF1] hover:from-[#F5FFFD] hover:to-[#B5F6E9] text-[#114242] border border-[#99F6E4]/95 hover:border-[#5EEAD4] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation font-bangla focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">Free Apps</span>
                      </button>
                    )}

                    {onOpenAppInstallModal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAppInstallModal();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#FAF5FF] to-[#F3E8FF] hover:from-[#FFFFFF] hover:to-[#E9D5FF] text-[#581C87] border border-[#E9D5FF] hover:border-[#D8B4FE] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation font-bangla focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">Quickify Apk Install</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        const el = document.getElementById('customer-reviews-section');
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#FFFBEB] to-[#FEF0C7] hover:from-[#FFFDF5] hover:to-[#FDE4A1] text-[#5C3409] border border-[#FCD98A]/95 hover:border-[#F5BC4D] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
                    >
                      <span className="relative z-10 whitespace-nowrap truncate">Customer Reviews & Proofs</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onExitAdmin();
                        }}
                        className="quick-nav-premium-btn w-full min-h-[44px] bg-gradient-to-br from-white via-[#FFF1F2] to-[#FFE0E5] hover:from-[#FFF7F8] hover:to-[#FFCCD4] text-[#6B1024] border border-[#FECDD3]/95 hover:border-[#FDA4AF] text-[13px] font-bold tracking-[0.015em] px-4 py-3 rounded-xl flex items-center justify-start text-left cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
                      >
                        <span className="relative z-10 whitespace-nowrap truncate">Exit Admin</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Category List Section */}
                <div className="pt-4 space-y-2">
                  <div className="px-1 text-[11px] font-semibold uppercase text-slate-400 tracking-wider">
                    <span>Product Categories</span>
                  </div>

                  <div className="space-y-1.5">
                    {allCategoriesList.map((cat, idx) => {
                      const isSelected = selectedCategory === cat;

                      return (
                        <button
                          key={`drawer-cat-${cat}-${idx}`}
                          type="button"
                          onClick={() => {
                            onSelectCategory(cat);
                            onClose();
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className={`w-full flex items-center justify-start gap-2.5 text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer touch-manipulation active:scale-98 ${
                            isSelected
                              ? 'bg-blue-600 text-white font-medium shadow-md ring-2 ring-blue-600/20'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 font-normal'
                          }`}
                        >
                          {settings.categoryImages?.[cat]?.trim() ? (
                            <img
                              src={settings.categoryImages[cat]}
                              alt={cat}
                              className="w-5 h-5 rounded-md object-cover shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className={isSelected ? 'text-white [&>svg]:text-white' : ''}>
                              {CATEGORY_ICONS[cat]}
                            </span>
                          )}
                          <span className="font-category-display font-semibold uppercase tracking-wider text-xs sm:text-sm whitespace-nowrap">
                            {cat === 'All' ? 'ALL ITEMS' : cat.toUpperCase()}
                          </span>
                        </button>
                      );
                    })}

                    {/* SELL ZONE category button */}
                    {(onOpenSellLibrary || onOpenSellProductModal) && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onOpenSellLibrary) onOpenSellLibrary();
                          else if (onOpenSellProductModal) onOpenSellProductModal();
                        }}
                        className="w-full flex items-center justify-start gap-2 text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer touch-manipulation active:scale-98 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white shadow-sm hover:shadow-md border border-blue-500/80 group"
                      >
                        <Store className="w-4.5 h-4.5 text-amber-300 shrink-0 drop-shadow-[0_1px_5px_rgba(251,191,36,0.7)] group-hover:scale-110 transition-transform" />
                        <span className="font-category-display font-bold uppercase tracking-wider text-xs sm:text-sm whitespace-nowrap text-white">
                          SELL ZONE
                        </span>
                      </button>
                    )}

                    {/* VIP Membership button */}
                    {onOpenVipModal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenVipModal();
                        }}
                        className={`w-full flex items-center justify-start gap-2 text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer touch-manipulation active:scale-98 shadow-md border group ${
                          isVip
                            ? 'bg-gradient-to-r from-[#990000] via-[#B20000] to-[#7f0000] text-white border-amber-400/50 ring-1 ring-amber-400/30'
                            : 'bg-gradient-to-r from-[#B20000] via-[#c91414] to-[#990000] text-white border-amber-400/40 ring-1 ring-amber-400/20'
                        }`}
                      >
                        <Crown className="w-4.5 h-4.5 text-amber-300 fill-amber-400 shrink-0 drop-shadow-[0_1px_6px_rgba(251,191,36,0.8)] group-hover:scale-110 transition-transform" />
                        <span className="font-extrabold uppercase tracking-wide text-xs sm:text-sm text-amber-200">
                          VIP MEMBER
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 4. Premium Social Media Section */}
                <div className="pt-4 space-y-2.5">
                  <div className="px-1 text-[11px] font-black uppercase text-slate-400 tracking-wider flex items-center justify-between">
                    <span>Social Media Pages</span>
                    <span className="text-[10px] text-slate-400 font-medium">Official Links</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {/* Facebook */}
                    {social.facebook && (
                      <a
                        href={social.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="group relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-700 text-white p-2.5 rounded-xl flex items-center gap-2.5 shadow-sm shadow-blue-500/20 hover:shadow-md hover:shadow-blue-500/30 transition-all duration-200 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <Facebook className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-extrabold text-xs truncate">Facebook</span>
                        <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    )}

                    {/* YouTube */}
                    {social.youtube && (
                      <a
                        href={social.youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="group relative overflow-hidden bg-gradient-to-r from-red-600 via-red-600 to-rose-700 text-white p-2.5 rounded-xl flex items-center gap-2.5 shadow-sm shadow-red-500/20 hover:shadow-md hover:shadow-red-500/30 transition-all duration-200 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                          <YouTubeIcon className="w-4 h-4" />
                        </div>
                        <span className="font-extrabold text-xs truncate">YouTube</span>
                        <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    )}

                    {/* Telegram */}
                    {social.telegram && (
                      <a
                        href={social.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="group relative overflow-hidden bg-gradient-to-r from-sky-500 via-sky-500 to-blue-600 text-white p-2.5 rounded-xl flex items-center gap-2.5 shadow-sm shadow-sky-500/20 hover:shadow-md hover:shadow-sky-500/30 transition-all duration-200 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <Send className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-extrabold text-xs truncate">Telegram</span>
                        <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    )}

                    {/* WhatsApp */}
                    {social.whatsapp && (
                      <a
                        href={`https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="group relative overflow-hidden bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-700 text-white p-2.5 rounded-xl flex items-center gap-2.5 shadow-sm shadow-emerald-500/20 hover:shadow-md hover:shadow-emerald-500/30 transition-all duration-200 cursor-pointer touch-manipulation active:scale-95"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <WhatsAppIcon className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-extrabold text-xs truncate">WhatsApp</span>
                        <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    )}

                    {/* TikTok */}
                    {social.tiktok && (
                      <a
                        href={social.tiktok}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="group relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900 to-zinc-950 text-white p-2.5 rounded-xl flex items-center gap-2.5 shadow-sm shadow-slate-900/30 hover:shadow-md transition-all duration-200 cursor-pointer touch-manipulation active:scale-95 border border-slate-800"
                      >
                        <div className="w-7 h-7 rounded-lg bg-white/10 backdrop-blur-xs flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <span className="text-xs">🎵</span>
                        </div>
                        <span className="font-extrabold text-xs truncate">TikTok</span>
                        <ArrowUpRight className="w-3.5 h-3.5 ml-auto opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </a>
                    )}
                  </div>
                </div>

              </div>

              {/* Drawer Bottom Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 text-center shrink-0">
                <div className="flex items-center justify-center gap-1 text-[11px] text-slate-500 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified 100% Secure Digital Store</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  © {new Date().getFullYear()} {settings.websiteName}. All rights reserved.
                </p>

                {/* Hidden Admin Login Link for Admin / Owner at Very Bottom */}
                {(isAdmin || currentUser?.email?.trim().toLowerCase() === 'quickifyowner@gmail.com') && (
                  <div className="mt-3 pt-2 border-t border-slate-200/60">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onExitAdmin();
                        }}
                        className="text-[10px] text-emerald-600 hover:text-emerald-700 font-extrabold flex items-center justify-center mx-auto cursor-pointer touch-manipulation"
                      >
                        <span>Exit Admin View</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdminPinModal();
                        }}
                        className="text-[10px] text-slate-500 hover:text-slate-700 font-bold flex items-center justify-center mx-auto cursor-pointer touch-manipulation transition-colors"
                        title="Admin Panel"
                      >
                        <span>Admin Panel</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
