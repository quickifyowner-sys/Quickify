import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Search, ShieldCheck, X, ExternalLink, PackageCheck, Menu, BookOpen, Code, FileText, Layers, Smartphone, LayoutGrid, LogOut, User, Bell, ShoppingCart, ArrowRight, Flame, Check, Store, Users, Image } from 'lucide-react';
import { SiteSettings, CATEGORIES, Product } from '../types';
import { UserProfile } from './SideDrawer';
import { GreenVerifyBadge } from './GreenVerifyBadge';

interface HeaderProps {
  settings: SiteSettings;
  products?: Product[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isAdmin: boolean;
  onOpenAdminPinModal: () => void;
  onExitAdmin: () => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  categoryCounts: Record<string, number>;
  onOpenTrackOrder: () => void;
  onOpenSideDrawer: () => void;
  currentUser: UserProfile | null;
  isVip?: boolean;
  onOpenGoogleLoginModal: () => void;
  onLogout: () => void;
  onUpdateUserAvatar?: (newAvatarUrl: string) => void;
  unreadNotificationCount?: number;
  onOpenNotificationModal?: () => void;
  cartItemCount?: number;
  onOpenCart?: () => void;
  onOpenSellProductModal?: () => void;
  onOpenSellerDashboard?: () => void;
  onOpenSellLibrary?: () => void;
  onOpenMerchantDashboard?: () => void;
  isMerchant?: boolean;
  onOpenResellerModal?: () => void;
  isResellerApproved?: boolean;
  onOpenAppInstallModal?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  All: <LayoutGrid className="w-4 h-4 text-indigo-500" />,
  Course: <BookOpen className="w-4 h-4 text-blue-500" />,
  Software: <Code className="w-4 h-4 text-purple-500" />,
  eBook: <FileText className="w-4 h-4 text-amber-500" />,
  Resource: <Layers className="w-4 h-4 text-emerald-500" />,
  Gadget: <Smartphone className="w-4 h-4 text-rose-500" />,
};

export const Header: React.FC<HeaderProps> = ({
  settings,
  products = [],
  searchQuery,
  setSearchQuery,
  isAdmin,
  onOpenAdminPinModal,
  onExitAdmin,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  onOpenTrackOrder,
  onOpenSideDrawer,
  currentUser,
  isVip = false,
  onOpenGoogleLoginModal,
  onLogout,
  unreadNotificationCount = 0,
  onOpenNotificationModal,
  cartItemCount = 0,
  onOpenCart,
  onOpenSellProductModal,
  onOpenSellerDashboard,
  onOpenSellLibrary,
  onOpenMerchantDashboard,
  isMerchant = false,
  onOpenResellerModal,
  isResellerApproved = false,
  onOpenAppInstallModal,
  onUpdateUserAvatar,
}) => {
  const [showNoticeBar, setShowNoticeBar] = useState(true);
  const [placeholderTick, setPlaceholderTick] = useState(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [newAvatarInput, setNewAvatarInput] = useState('');
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Active products list
  const activeProducts = useMemo(() => {
    return products.filter((p) => p.isActive !== false);
  }, [products]);

  // Extract real active product names or fallback to popular defaults
  const productNames = useMemo(() => {
    if (activeProducts.length > 0) {
      const activeNames = activeProducts
        .map((p) => p.name)
        .filter(Boolean);
      if (activeNames.length > 0) return activeNames;
    }
    return [
      'সার্চ করুন ক্যানভা, ফটোশপ, উইন্ডোজ ও আপনার পছন্দের ডিজিটাল প্রোডাক্ট...',
      'সার্চ করুন কোর্স, সফটওয়্যার, ইবুক ও রিসোর্স...'
    ];
  }, [activeProducts]);

  const currentProductIndex = productNames.length > 0 ? placeholderTick % productNames.length : 0;

  // Smooth slide timer for product names
  useEffect(() => {
    if (productNames.length <= 1) return;
    const interval = setInterval(() => {
      setPlaceholderTick((prev) => prev + 1);
    }, 2600);
    return () => clearInterval(interval);
  }, [productNames.length]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Quick matching products for search suggestions dropdown
  const matchedSuggestions = useMemo(() => {
    if (!searchQuery.trim()) {
      return activeProducts.slice(0, 6);
    }
    const q = searchQuery.toLowerCase().trim();
    return activeProducts
      .filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 6);
  }, [activeProducts, searchQuery]);

  const handleSelectProductName = (name: string) => {
    setSearchQuery(name);
    setIsDropdownOpen(false);
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim() && productNames[currentProductIndex]) {
      setSearchQuery(productNames[currentProductIndex]);
    }
    setIsDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Announcement Notice Marquee */}
      {settings.showNotice && settings.noticeText && showNoticeBar && (
        <div className="bg-white text-slate-900 border-b border-red-200/80 text-xs sm:text-sm py-2 px-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2.5 overflow-hidden w-full max-w-7xl mx-auto">
            <span className="bg-white text-red-600 border border-red-500 font-bold px-2.5 py-0.5 rounded-lg text-xs shrink-0 shadow-2xs tracking-wide">
              Notice
            </span>
            <marquee className="text-red-600 font-medium whitespace-nowrap text-xs sm:text-sm">
              {settings.noticeText}
            </marquee>
          </div>
          <button
            onClick={() => setShowNoticeBar(false)}
            className="text-slate-400 hover:text-red-600 ml-2 p-1 focus:outline-hidden transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          
          {/* 3-Line Menu Toggle Button (Top Left on Mobile & Desktop) */}
          <button
            type="button"
            onClick={onOpenSideDrawer}
            className="p-2.5 sm:p-3 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 rounded-xl flex items-center justify-center shadow-2xs hover:shadow-xs transition-all active:scale-95 cursor-pointer touch-manipulation shrink-0"
            title="Open Navigation Menu"
          >
            <Menu className="w-5 h-5 text-slate-900 shrink-0" />
          </button>

          {/* Search Input Bar right beside 3-line Menu button on top */}
          <div ref={searchContainerRef} className="flex-1 min-w-0 max-w-2xl relative">
            <form onSubmit={handleSearchSubmit} className="relative group">
              {/* Premium Gradient Aura Ring on Focus/Hover */}
              <div className="relative rounded-2xl p-[1.5px] bg-gradient-to-r from-slate-200 via-slate-200 to-slate-200 group-hover:from-blue-300 group-hover:via-indigo-200 group-hover:to-blue-300 group-focus-within:from-blue-600 group-focus-within:via-indigo-600 group-focus-within:to-blue-600 shadow-2xs hover:shadow-xs group-focus-within:shadow-xl group-focus-within:shadow-blue-500/15 transition-all duration-300">
                <div className="relative flex items-center bg-white rounded-[14.5px] overflow-hidden">
                  
                  {/* Main Search Input Field */}
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setIsDropdownOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (!isDropdownOpen) setIsDropdownOpen(true);
                    }}
                    placeholder=""
                    className="w-full bg-transparent py-2.5 pl-3.5 pr-20 sm:pr-32 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-hidden z-10 placeholder-transparent"
                  />

                  {/* Sliding Clickable Product Names Animated Placeholder */}
                  {!searchQuery && (
                    <div className="absolute left-3.5 right-20 sm:right-32 top-0 bottom-0 flex items-center z-15 overflow-hidden pointer-events-none">
                      <div className="relative h-6 w-full flex items-center overflow-hidden">
                        <AnimatePresence mode="wait">
                          <motion.button
                            key={`header-placeholder-${placeholderTick}`}
                            type="button"
                            onClick={() => handleSelectProductName(productNames[currentProductIndex])}
                            initial={{ y: 16, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: -16, opacity: 0 }}
                            transition={{ duration: 0.35, ease: 'easeOut' }}
                            className="pointer-events-auto w-full text-left flex items-center text-xs sm:text-sm text-slate-400 hover:text-blue-600 cursor-pointer select-none group transition-colors truncate"
                            title={`Click to search ${productNames[currentProductIndex]}`}
                          >
                            <span className="truncate font-medium text-slate-400 group-hover:text-blue-600">
                              {productNames[currentProductIndex]}
                            </span>
                          </motion.button>
                        </AnimatePresence>
                      </div>
                    </div>
                  )}

                  {/* Right Controls: Clear Button & Search Button */}
                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1 z-20">
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          if (searchInputRef.current) searchInputRef.current.focus();
                        }}
                        className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 p-1.5 rounded-full cursor-pointer touch-manipulation transition-all duration-150 flex items-center justify-center active:scale-90"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="submit"
                      className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-xl hover:bg-slate-100 text-slate-900 active:scale-95 transition-all cursor-pointer tracking-tight"
                      title="Search Product"
                    >
                      <Search className="w-4 h-4 text-slate-900 shrink-0" />
                      <span className="hidden sm:inline text-xs sm:text-sm font-bold text-slate-900 select-none">Search</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* Quick Interactive Search Suggestions Dropdown */}
            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  key="header-search-dropdown"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute left-0 right-0 top-full mt-2 backdrop-blur-xl bg-white/98 rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden divide-y divide-slate-100"
                >
                  {/* Dropdown Header Bar */}
                  <div className="p-3 bg-gradient-to-r from-slate-50 to-blue-50/50 flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-2">
                      {searchQuery.trim() ? (
                        <>
                          <Search className="w-3.5 h-3.5 text-blue-600" />
                          <span>Matching Products ({matchedSuggestions.length})</span>
                        </>
                      ) : (
                        <>
                          <Flame className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                          <span>Trending & Popular Products</span>
                        </>
                      )}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 shadow-2xs">
                      Press ↵ to search
                    </span>
                  </div>

                  {/* List of matched or popular products */}
                  <div className="max-h-72 overflow-y-auto p-1.5 space-y-1">
                    {matchedSuggestions.length > 0 ? (
                      matchedSuggestions.map((prod, idx) => (
                        <button
                          key={`${prod.id}-${idx}`}
                          type="button"
                          onClick={() => handleSelectProductName(prod.name)}
                          className="w-full p-2 hover:bg-gradient-to-r hover:from-blue-50/90 hover:to-indigo-50/60 rounded-xl flex items-center justify-between gap-3 text-left transition-all duration-150 cursor-pointer group border border-transparent hover:border-blue-200/60"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {(prod.image?.trim() || prod.imageUrl?.trim()) ? (
                              <img
                                src={prod.image?.trim() ? prod.image : (prod.imageUrl?.trim() ? prod.imageUrl : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80')}
                                alt={prod.name}
                                className="w-9 h-9 rounded-xl object-cover border border-slate-200/80 group-hover:scale-105 transition-transform shrink-0 shadow-2xs"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                                <ShoppingBag className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate transition-colors">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded-md">
                                  {prod.category}
                                </span>
                                <span className="text-xs font-black text-emerald-600 font-mono">
                                  ৳{prod.price}
                                </span>
                                {prod.originalPrice && prod.originalPrice > prod.price && (
                                  <span className="text-[10px] text-slate-400 line-through font-mono">
                                    ৳{prod.originalPrice}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 flex items-center gap-1 text-[11px] font-black text-blue-600 bg-white group-hover:bg-blue-600 group-hover:text-white px-2.5 py-1 rounded-lg border border-slate-200 group-hover:border-blue-600 shadow-2xs transition-all opacity-80 group-hover:opacity-100">
                            <span>Search</span>
                            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="p-5 text-center text-xs text-slate-500">
                        <p className="font-semibold text-slate-700">No matching products found for &ldquo;{searchQuery}&rdquo;</p>
                        <p className="text-[11px] text-slate-400 mt-1">Try searching with a broader keyword or browse categories</p>
                      </div>
                    )}
                  </div>

                  {/* Popular Quick-Search Tags */}
                  {!searchQuery.trim() && productNames.length > 0 && (
                    <div className="p-3 bg-slate-50/90 border-t border-slate-100">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
                        Quick Keyword Searches
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {productNames.slice(0, 6).map((name, i) => (
                          <button
                            key={`quick-tag-${name}-${i}`}
                            type="button"
                            onClick={() => handleSelectProductName(name)}
                            className="text-[11px] font-bold bg-white hover:bg-blue-600 hover:text-white text-slate-700 border border-slate-200 hover:border-blue-600 px-2.5 py-1 rounded-xl transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 truncate max-w-[200px]"
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Desktop Right Action Buttons (Hidden on mobile bottom bar) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {onOpenNotificationModal && (
              <button
                type="button"
                onClick={onOpenNotificationModal}
                className="relative p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl flex items-center justify-center transition-all shadow-2xs hover:shadow-xs cursor-pointer touch-manipulation active:scale-95 shrink-0"
                title={`Notifications (${unreadNotificationCount})`}
              >
                <Bell className="w-5 h-5 text-blue-600" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
            )}

            {/* Cart Button */}
            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                className="relative p-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-all shadow-md shadow-amber-500/20 cursor-pointer touch-manipulation active:scale-95 border border-amber-600 shrink-0"
                title={`Selected Products (${cartItemCount})`}
              >
                <ShoppingCart className="w-5 h-5 text-white" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                    {cartItemCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-semibold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-2xs hover:shadow-xs cursor-pointer touch-manipulation active:scale-95"
            >
              <PackageCheck className="w-4 h-4 text-blue-600" />
              Track Order
            </button>




            {/* Google Sign In / Logged-in Avatar Button */}
            {!currentUser ? (
              <button
                type="button"
                onClick={onOpenGoogleLoginModal}
                className="profile-logo-outer-circle relative w-10 h-10 bg-white hover:bg-slate-50 text-slate-900 border border-slate-200/80 shadow-2xs hover:shadow-xs rounded-full flex items-center justify-center cursor-pointer touch-manipulation active:scale-95 shrink-0 transition-all overflow-hidden p-1.5"
                title="Login with Google"
              >
                <svg className="w-full h-full shrink-0 relative z-10" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex items-center gap-2 bg-gradient-to-r from-slate-50 via-white to-blue-50/50 border border-slate-200/90 py-1 pl-1 pr-2.5 rounded-full text-xs font-bold text-slate-800 shadow-2xs hover:shadow-xs transition-all overflow-hidden">
                  <div className="profile-logo-round relative w-8 h-8 rounded-full overflow-hidden shrink-0 ring-1 ring-blue-500/25">
                    <img
                      src={currentUser.avatar?.trim() ? currentUser.avatar : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120&h=120'}
                      alt={currentUser.name}
                      className="profile-logo-round w-full h-full rounded-full object-cover relative z-10"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex items-center gap-1 max-w-[130px] min-w-0">
                    <span className="font-quickify-profile text-xs font-black truncate tracking-tight">
                      {currentUser.name || currentUser.email.split('@')[0]}
                    </span>
                    <GreenVerifyBadge className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                  </div>
                  <button
                    onClick={onLogout}
                    className="text-slate-400 hover:text-red-600 p-0.5 ml-0.5 cursor-pointer transition-colors relative z-10"
                    title="Logout"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Show Reseller Account / Reseller Zone Button whenever logged in */}
                {currentUser && onOpenResellerModal && (
                  <button
                    type="button"
                    onClick={onOpenResellerModal}
                    className="relative group overflow-hidden bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white text-xs font-black px-3.5 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/25 border border-emerald-400/90 cursor-pointer touch-manipulation active:scale-95 font-bangla transition-all"
                    title={isResellerApproved ? 'Reseller Zone' : 'Reseller Account'}
                  >
                    <span className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    <div className="w-5 h-5 rounded-lg bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/30 shadow-2xs">
                      <Users className="w-3.5 h-3.5 text-amber-300 animate-pulse shrink-0" />
                    </div>
                    <span className="relative z-10 tracking-tight">{isResellerApproved ? 'Reseller Zone' : 'Reseller Account'}</span>
                  </button>
                )}

                {/* Show Merchant Dashboard/Account Button whenever user is logged in */}
                {currentUser && onOpenMerchantDashboard && (
                  <button
                    type="button"
                    onClick={onOpenMerchantDashboard}
                    className="bg-gradient-to-r from-purple-700 via-indigo-800 to-purple-900 hover:brightness-110 text-white text-xs font-extrabold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md border border-purple-500/30 cursor-pointer touch-manipulation active:scale-95"
                    title={isMerchant ? 'Open Agent Dashboard' : 'Open Agent Account'}
                  >
                    <Store className="w-4 h-4 text-purple-200" />
                    <span>{isMerchant ? 'Agent Dashboard' : 'Agent Account'}</span>
                  </button>
                )}

                {/* Show Admin Panel Button ONLY if user is Owner Admin or isAdmin is true */}
                {(isAdmin || currentUser.email.trim().toLowerCase() === 'quickifyowner@gmail.com') && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isAdmin) {
                        onExitAdmin();
                      } else {
                        onOpenAdminPinModal();
                      }
                    }}
                    className="bg-gradient-to-r from-blue-700 to-slate-900 hover:from-blue-600 hover:to-slate-800 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md border border-blue-500/30 cursor-pointer touch-manipulation active:scale-95"
                    title="Open Admin Control Panel"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>{isAdmin ? 'Exit Admin' : 'Admin Panel'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* 📱 Mobile Fixed Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/50 backdrop-blur-md border-t border-white/40 shadow-lg px-2 py-1 flex items-center justify-around select-none">
        
        {/* 1. Notifications / Alerts Button */}
        {onOpenNotificationModal && (
          <button
            type="button"
            onClick={onOpenNotificationModal}
            className="relative flex flex-col items-center justify-center gap-0.5 text-slate-700 hover:text-purple-700 active:scale-90 transition-all cursor-pointer min-w-[56px] py-0.5"
          >
            <div className="relative">
              <Bell className="w-5 h-5 text-purple-600" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                  {unreadNotificationCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold tracking-tight">Alerts</span>
          </button>
        )}

        {/* 2. Track Order Button */}
        <button
          type="button"
          onClick={onOpenTrackOrder}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-700 hover:text-blue-700 active:scale-90 transition-all cursor-pointer min-w-[56px] py-0.5"
        >
          <PackageCheck className="w-5 h-5 text-blue-600" />
          <span className="text-[10px] font-bold tracking-tight">Track</span>
        </button>

        {/* 3. Shop Home Button (Round / Circular with Gradient Color) */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('All');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center w-11 h-11 rounded-full bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 text-white shadow-md shadow-red-600/30 hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <LayoutGrid className="w-4.5 h-4.5 text-white" />
          <span className="text-[9px] font-black tracking-tight text-white uppercase leading-none">Shop</span>
        </button>

        {/* 4. Cart Button */}
        {onOpenCart && (
          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex flex-col items-center justify-center gap-0.5 text-slate-700 hover:text-amber-700 active:scale-90 transition-all cursor-pointer min-w-[56px] py-1"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5 text-amber-600" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                  {cartItemCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold tracking-tight">Cart</span>
          </button>
        )}

        {/* 5. Account / Login Button */}
        <button
          type="button"
          onClick={() => setShowAccountModal(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-700 hover:text-purple-700 active:scale-90 transition-all cursor-pointer min-w-[56px] py-1"
        >
          <div className="profile-logo-round relative w-6 h-6 rounded-full overflow-hidden border border-purple-400 flex items-center justify-center bg-purple-50 shrink-0">
            {currentUser?.avatar?.trim() ? (
              <img
                src={currentUser.avatar}
                alt="User Avatar"
                className="profile-logo-round w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <User className="w-3.5 h-3.5 text-purple-700" />
            )}
          </div>
          <span className="text-[10px] font-extrabold tracking-tight text-purple-900 font-bangla">Account</span>
        </button>
      </div>

      {/* 📱 Mobile Account & Login Functions Modal */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showAccountModal && (
            <div
              key="account-modal-backdrop"
              onClick={() => setShowAccountModal(false)}
              className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
            >
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full h-full sm:h-auto sm:max-h-[85vh] max-w-md bg-white rounded-none sm:rounded-2xl shadow-2xl overflow-hidden border-0 sm:border border-slate-200 divide-y divide-slate-100 flex flex-col relative z-[100000]"
              >
                {/* Modal Top Header */}
                <div className="p-4 sm:p-4 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="profile-logo-round w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 overflow-hidden">
                      {currentUser?.avatar?.trim() ? (
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name || 'User'}
                          className="profile-logo-round w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <User className="w-5 h-5 text-amber-300" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-white font-sans">
                        {currentUser ? currentUser.name || 'User Account' : 'Account & Login Options'}
                      </h3>
                      <p className="text-[11px] text-purple-200 font-medium truncate font-sans">
                        {currentUser ? currentUser.email : 'Access services & dashboards'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAccountModal(false)}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Body / Functions List */}
                <div className="p-4 space-y-3 overflow-y-auto flex-1">
                  {/* User Logged In Profile Card */}
                  {currentUser && (
                    <div className="bg-purple-50/70 border border-purple-200/80 rounded-2xl p-3.5 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={currentUser.avatar?.trim() ? currentUser.avatar : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120&h=120'}
                            alt={currentUser.name}
                            className="profile-logo-round w-11 h-11 rounded-full object-cover border border-purple-300 shrink-0 shadow-xs"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="font-extrabold text-sm text-slate-900 truncate">
                                {currentUser.name}
                              </span>
                              <GreenVerifyBadge size="sm" />
                            </div>
                            <p className="text-xs text-slate-600 truncate">{currentUser.email}</p>
                          </div>
                        </div>
                      </div>

                      {/* Change Avatar / Profile Logo Section */}
                      <div className="pt-2 border-t border-purple-200/60 space-y-2">
                        {!isEditingAvatar ? (
                          <button
                            type="button"
                            onClick={() => {
                              setNewAvatarInput(currentUser.avatar || '');
                              setIsEditingAvatar(true);
                            }}
                            className="w-full bg-white hover:bg-purple-100/60 text-purple-800 border border-purple-300/80 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                          >
                            <Image className="w-3.5 h-3.5 text-purple-600" />
                            <span>প্রোফাইল লোগো পরিবর্তন করুন (Change Logo)</span>
                          </button>
                        ) : (
                          <div className="space-y-2 bg-white p-2.5 rounded-xl border border-purple-200 shadow-inner">
                            <label className="block text-[11px] font-bold text-slate-700">
                              নতুন লোগো / অবতার ইমেজ লিংক (Avatar Image URL):
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={newAvatarInput}
                                onChange={(e) => setNewAvatarInput(e.target.value)}
                                placeholder="https://example.com/avatar.jpg"
                                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newAvatarInput.trim() && onUpdateUserAvatar) {
                                    onUpdateUserAvatar(newAvatarInput.trim());
                                    setIsEditingAvatar(false);
                                  }
                                }}
                                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm cursor-pointer whitespace-nowrap"
                              >
                                সেভ
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsEditingAvatar(false)}
                                className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-2 py-1.5 rounded-lg cursor-pointer"
                              >
                                বাতিল
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Function 1: Google Login / Switch Account */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountModal(false);
                      onOpenGoogleLoginModal();
                    }}
                    className="w-full p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer group active:scale-98"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 p-2 shadow-2xs">
                        <svg className="w-full h-full" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                      </div>
                      <span className="block text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                        {currentUser ? 'Switch Google Account' : 'Sign in with Google'}
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                  </button>

                  {/* Function 2: Merchant Account / Dashboard (ONLY WHEN LOGGED IN WITH GMAIL) */}
                  {currentUser && onOpenMerchantDashboard && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountModal(false);
                        onOpenMerchantDashboard();
                      }}
                      className="w-full p-3.5 bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50 border border-purple-200/90 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer group active:scale-98"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Store className="w-4.5 h-4.5" />
                        </div>
                        <span className="block text-xs sm:text-sm font-extrabold text-purple-950 group-hover:text-purple-700 transition-colors font-sans truncate">
                          {isMerchant ? 'Agent Dashboard' : 'Open Agent Account'}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform shrink-0" />
                    </button>
                  )}

                  {/* Function 3: Reseller Account / Reseller Zone (ONLY WHEN LOGGED IN WITH GMAIL) */}
                  {currentUser && onOpenResellerModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountModal(false);
                        onOpenResellerModal();
                      }}
                      className="w-full p-3.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/60 border border-emerald-200/90 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer group active:scale-98"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Flame className="w-4.5 h-4.5 text-amber-300" />
                        </div>
                        <span className="block text-xs sm:text-sm font-extrabold text-emerald-950 group-hover:text-emerald-700 transition-colors font-sans truncate">
                          {isResellerApproved ? 'Reseller Zone' : 'Reseller Account'}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-1 transition-transform shrink-0" />
                    </button>
                  )}

                  {/* Function 4: Admin Panel (For Owner / Admin) */}
                  {currentUser && (isAdmin || currentUser?.email.trim().toLowerCase() === 'quickifyowner@gmail.com') && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountModal(false);
                        if (isAdmin) {
                          onExitAdmin();
                        } else {
                          onOpenAdminPinModal();
                        }
                      }}
                      className="w-full p-3.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white border border-slate-700 rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer group active:scale-98"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <ShieldCheck className="w-4.5 h-4.5 text-yellow-300" />
                        </div>
                        <span className="block text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition-colors truncate">
                          {isAdmin ? 'Exit Admin Mode' : 'Admin Control Panel'}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-amber-300 group-hover:translate-x-1 transition-transform shrink-0" />
                    </button>
                  )}

                  {/* Logout Button if logged in */}
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountModal(false);
                        onLogout();
                      }}
                      className="w-full p-3.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-2xl flex items-center justify-center gap-2 text-xs font-black transition-all cursor-pointer active:scale-98"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>Log Out</span>
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </header>
  );
};


