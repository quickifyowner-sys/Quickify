import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { CATEGORIES, CategoryType } from '../types';
import { BookOpen, Code, FileText, Layers, Smartphone, LayoutGrid, Crown, ArrowRight, ShoppingBag, ShieldCheck, Store, Flame, DollarSign } from 'lucide-react';

interface CategoryFilterProps {
  selectedCategory: string; // 'All' or CategoryType
  onSelectCategory: (category: string) => void;
  categoryCounts: Record<string, number>;
  isVip?: boolean;
  onOpenVipModal?: () => void;
  onOpenVipDeliveryLinksModal?: () => void;
  onOpenSellProductModal?: () => void;
  onOpenSellerDashboard?: () => void;
  onOpenSellLibrary?: () => void;
  onOpenFreeAppsModal?: () => void;
  categoryImages?: Record<string, string>;
  embedded?: boolean;
  vipPrice?: number;
}

interface CategoryTheme {
  label: string;
  icon: React.ReactNode;
  activeBg: string;
  activeRing: string;
  badgeBg: string;
  iconBg: string;
  hoverBorder: string;
  strokeColor: string;
  activeStrokeColor: string;
  glowColor: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  All: {
    label: 'ALL ITEMS',
    icon: <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white shadow-xl shadow-indigo-950/40 border border-indigo-500/50',
    activeRing: 'ring-2 ring-indigo-400 border-indigo-300',
    badgeBg: 'bg-indigo-500/40 text-indigo-200 border border-indigo-400/40',
    iconBg: 'bg-gradient-to-br from-indigo-500/25 to-blue-500/25 text-indigo-600 border border-indigo-200/60 shadow-xs',
    hoverBorder: 'hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-500/10 hover:bg-gradient-to-br hover:from-white hover:to-indigo-50/50',
    strokeColor: '#6366f1',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(99, 102, 241, 0.8)',
  },
  Course: {
    label: 'COURSE',
    icon: <BookOpen className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white shadow-xl shadow-blue-600/40 border border-blue-400/60',
    activeRing: 'ring-2 ring-blue-400 border-blue-300',
    badgeBg: 'bg-blue-900/60 text-blue-100 border border-blue-400/40',
    iconBg: 'bg-gradient-to-br from-blue-500/25 to-sky-500/25 text-blue-600 border border-blue-200/60 shadow-xs',
    hoverBorder: 'hover:border-blue-400 hover:shadow-lg hover:shadow-blue-500/10 hover:bg-gradient-to-br hover:from-white hover:to-blue-50/50',
    strokeColor: '#2563eb',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(37, 99, 235, 0.8)',
  },
  Software: {
    label: 'SOFTWARE',
    icon: <Code className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-purple-600 via-purple-700 to-pink-700 text-white shadow-xl shadow-purple-600/40 border border-purple-400/60',
    activeRing: 'ring-2 ring-purple-400 border-purple-300',
    badgeBg: 'bg-purple-900/60 text-purple-100 border border-purple-400/40',
    iconBg: 'bg-gradient-to-br from-purple-500/25 to-pink-500/25 text-purple-600 border border-purple-200/60 shadow-xs',
    hoverBorder: 'hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/10 hover:bg-gradient-to-br hover:from-white hover:to-purple-50/50',
    strokeColor: '#9333ea',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(147, 51, 234, 0.8)',
  },
  eBook: {
    label: 'EBOOK',
    icon: <FileText className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-amber-500 via-orange-600 to-amber-700 text-white shadow-xl shadow-amber-600/40 border border-amber-400/60',
    activeRing: 'ring-2 ring-amber-400 border-amber-300',
    badgeBg: 'bg-amber-900/60 text-amber-100 border border-amber-400/40',
    iconBg: 'bg-gradient-to-br from-amber-500/25 to-orange-500/25 text-amber-600 border border-amber-200/60 shadow-xs',
    hoverBorder: 'hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10 hover:bg-gradient-to-br hover:from-white hover:to-amber-50/50',
    strokeColor: '#d97706',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(217, 119, 6, 0.8)',
  },
  Resource: {
    label: 'RESOURCE',
    icon: <Layers className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 text-white shadow-xl shadow-emerald-600/40 border border-emerald-400/60',
    activeRing: 'ring-2 ring-emerald-400 border-emerald-300',
    badgeBg: 'bg-emerald-900/60 text-emerald-100 border border-emerald-400/40',
    iconBg: 'bg-gradient-to-br from-emerald-500/25 to-teal-500/25 text-emerald-600 border border-emerald-200/60 shadow-xs',
    hoverBorder: 'hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/10 hover:bg-gradient-to-br hover:from-white hover:to-emerald-50/50',
    strokeColor: '#059669',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(5, 150, 105, 0.8)',
  },
  Gadget: {
    label: 'GADGET',
    icon: <Smartphone className="w-7 h-7 sm:w-8 sm:h-8" />,
    activeBg: 'bg-gradient-to-br from-rose-600 via-red-600 to-pink-700 text-white shadow-xl shadow-rose-600/40 border border-rose-400/60',
    activeRing: 'ring-2 ring-rose-400 border-rose-300',
    badgeBg: 'bg-rose-900/60 text-rose-100 border border-rose-400/40',
    iconBg: 'bg-gradient-to-br from-rose-500/25 to-pink-500/25 text-rose-600 border border-rose-200/60 shadow-xs',
    hoverBorder: 'hover:border-rose-400 hover:shadow-lg hover:shadow-rose-500/10 hover:bg-gradient-to-br hover:from-white hover:to-rose-500/5',
    strokeColor: '#e11d48',
    activeStrokeColor: '#ffffff',
    glowColor: 'rgba(225, 29, 72, 0.8)',
  },
};

/**
 * Single thin sequential animated border stroke component for category buttons
 */
const CategoryAnimatedStroke: React.FC<{
  strokeColor: string;
  glowColor: string;
  activeStrokeColor?: string;
  isSelected: boolean;
  isActive: boolean;
}> = ({
  strokeColor,
  glowColor,
  activeStrokeColor = '#ffffff',
  isSelected,
  isActive,
}) => {
  if (!isActive) return null;

  return (
    <svg
      className="absolute inset-[1px] w-[calc(100%-2px)] h-[calc(100%-2px)] pointer-events-none rounded-2xl z-20 overflow-visible"
      aria-hidden="true"
    >
      <rect
        key={isActive ? 'active-stroke' : 'idle-stroke'}
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx="15"
        pathLength={100}
        fill="none"
        stroke={isSelected ? activeStrokeColor : strokeColor}
        strokeWidth={1.2}
        strokeLinecap="round"
        style={{
          strokeDasharray: '100 100',
          animation: 'categorySingleStrokeSequence 2s cubic-bezier(0.4, 0, 0.2, 1) forwards',
          filter: isSelected
            ? 'drop-shadow(0 0 2px rgba(255,255,255,0.85))'
            : `drop-shadow(0 0 1.5px ${glowColor})`,
        }}
      />
    </svg>
  );
};


export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  isVip = false,
  onOpenVipModal,
  onOpenVipDeliveryLinksModal,
  onOpenSellProductModal,
  onOpenSellerDashboard,
  onOpenSellLibrary,
  onOpenFreeAppsModal,
  categoryImages = {},
  embedded = false,
  vipPrice,
}) => {
  const allCategoriesList = ['All', ...CATEGORIES];
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Sequential Stroke Animation
  const hasVipButton = Boolean(onOpenVipModal || onOpenVipDeliveryLinksModal);
  const hasSellButton = Boolean(onOpenSellLibrary || onOpenSellProductModal);
  const totalButtons = allCategoriesList.length + (hasVipButton ? 1 : 0) + (hasSellButton ? 1 : 0);
  const [activeStrokeIndex, setActiveStrokeIndex] = useState<number>(0);

  useEffect(() => {
    if (totalButtons <= 1) return;
    const interval = setInterval(() => {
      setActiveStrokeIndex((prev) => (prev + 1) % totalButtons);
    }, 2000);

    return () => clearInterval(interval);
  }, [totalButtons]);

  return (
    <div className={embedded ? 'w-full' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-5'}>
      {/* Grid: Mobile/Tablet preserved as requested, Desktop (lg:) uses 4-corner rounded shape cards (rounded-2xl) like previous desktop view */}
      <div className="grid grid-cols-4 lg:grid-cols-9 gap-2.5 sm:gap-3">
        {allCategoriesList.map((category, idx) => {
          const theme = CATEGORY_THEMES[category] || CATEGORY_THEMES['All'];
          const count = categoryCounts[category] || 0;
          const isSelected = selectedCategory === category;
          const customImg = categoryImages?.[category];
          const hasValidCustomImg = Boolean(customImg && customImg.trim() && !imageErrors[category]);

          return (
            <motion.button
              key={`cat-btn-${category}-${idx}`}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              onClick={() => {
                setActiveStrokeIndex(idx);
                onSelectCategory(category);
              }}
              className={`relative col-span-1 lg:col-span-1 rounded-2xl p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5 lg:gap-2 transition-all cursor-pointer select-none overflow-hidden text-center shrink-0 ${
                isSelected
                  ? `${theme.activeBg}`
                  : embedded
                  ? `bg-gradient-to-br from-white via-slate-50 to-slate-100 hover:from-white hover:to-indigo-50/60 text-slate-900 shadow-md hover:shadow-lg border border-slate-200/90 hover:border-indigo-300`
                  : `bg-gradient-to-br from-white via-slate-50 to-slate-100/90 hover:from-white hover:to-indigo-50/60 text-slate-900 shadow-sm hover:shadow-md border border-slate-200/90 hover:border-indigo-300`
              }`}
            >
              {/* 🌟 Sequential Single Thin Animated Stroke */}
              <CategoryAnimatedStroke
                strokeColor={theme.strokeColor}
                glowColor={theme.glowColor}
                activeStrokeColor={theme.activeStrokeColor}
                isSelected={isSelected}
                isActive={activeStrokeIndex === idx}
              />

              {/* Icon */}
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 shadow-sm shrink-0 overflow-hidden ${
                  isSelected
                    ? 'bg-white/25 text-white shadow-inner backdrop-blur-xs'
                    : `${theme.iconBg}`
                }`}
              >
                {hasValidCustomImg ? (
                  <img
                    src={customImg}
                    alt={theme.label}
                    className="w-full h-full object-cover rounded-2xl"
                    referrerPolicy="no-referrer"
                    onError={() => setImageErrors((prev) => ({ ...prev, [category]: true }))}
                  />
                ) : (
                  React.cloneElement(theme.icon as React.ReactElement, {
                    className: 'w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 drop-shadow-xs'
                  })
                )}
              </div>

              {/* Title */}
              <div className="min-w-0 w-full">
                <span className={`block font-category-display font-black text-[9px] sm:text-[11px] lg:text-xs uppercase tracking-tight leading-tight truncate ${isSelected ? 'text-white drop-shadow-sm' : 'text-slate-900 font-extrabold'}`}>
                  {theme.label || (category === 'All' ? 'ALL ITEMS' : category.toUpperCase())}
                </span>
              </div>
            </motion.button>
          );
        })}

        {/* 📲 FREE APPS Button */}
        {onOpenFreeAppsModal && (
          <motion.button
            key="FREE_APPS_CARD"
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={() => {
              if (onOpenFreeAppsModal) onOpenFreeAppsModal();
            }}
            className="relative col-span-1 lg:col-span-1 rounded-2xl p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5 lg:gap-2 transition-all cursor-pointer select-none overflow-hidden text-center shrink-0 bg-gradient-to-br from-white via-slate-50 to-teal-50/50 hover:from-white hover:to-teal-100/60 text-slate-900 shadow-sm hover:shadow-md border border-slate-200/90 hover:border-teal-400"
            title="Install Free Apps"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 shadow-sm shrink-0 overflow-hidden bg-gradient-to-br from-teal-500/20 to-emerald-500/20 text-teal-700 border border-teal-200/80">
              <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 drop-shadow-xs" />
            </div>
            <div className="min-w-0 w-full">
              <span className="block font-category-display font-black text-[9px] sm:text-[11px] lg:text-xs uppercase tracking-tight leading-tight truncate text-slate-900">
                FREE APPS
              </span>
            </div>
          </motion.button>
        )}

        {/* 🛍️ SELL ZONE Button */}
        {(onOpenSellLibrary || onOpenSellProductModal) && (
          <motion.button
            key="SELL_PRODUCT_CARD"
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={() => {
              if (onOpenSellLibrary) {
                onOpenSellLibrary();
              } else if (onOpenSellProductModal) {
                onOpenSellProductModal();
              }
            }}
            className="relative col-span-1 lg:col-span-1 rounded-2xl p-2 sm:p-3 flex flex-col items-center justify-center gap-1.5 lg:gap-2 transition-all cursor-pointer select-none overflow-hidden text-center shrink-0 bg-gradient-to-br from-white via-slate-50 to-blue-50/50 hover:from-white hover:to-blue-100/60 text-slate-900 shadow-sm hover:shadow-md border border-slate-200/90 hover:border-blue-400"
            title="আপনার জিমেইল বা সোশ্যাল অ্যাকাউন্ট বিক্রি করুন"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 shadow-sm shrink-0 overflow-hidden bg-gradient-to-br from-blue-500/20 to-indigo-500/20 text-blue-700 border border-blue-200/80">
              <Store className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 drop-shadow-xs" />
            </div>
            <div className="min-w-0 w-full">
              <span className="block font-category-display font-black text-[9px] sm:text-[11px] lg:text-xs uppercase tracking-tight leading-tight truncate text-slate-900">
                SELL ZONE
              </span>
            </div>
          </motion.button>
        )}



        {/* 👑 VIP MEMBER Button */}
        {onOpenVipModal && (
          <motion.button
            key="VIP_MEMBERSHIP_CARD"
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            onClick={() => {
              if (isVip && onOpenVipDeliveryLinksModal) {
                onOpenVipDeliveryLinksModal();
              } else if (onOpenVipModal) {
                onOpenVipModal();
              }
            }}
            className="relative hidden lg:flex col-span-4 lg:col-span-1 rounded-2xl p-2 sm:p-3 flex-col items-center justify-center gap-1.5 lg:gap-2 transition-all cursor-pointer select-none overflow-hidden text-center shrink-0 bg-gradient-to-br from-white via-slate-50 to-amber-50/60 hover:from-white hover:to-amber-100/70 text-slate-900 shadow-sm hover:shadow-md border border-slate-200/90 hover:border-amber-400"
            title={isVip ? 'VIP ডেলিভারি লিংক ও মেম্বারশিপ' : 'VIP মেম্বারশিপ নিন'}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 shadow-sm shrink-0 overflow-hidden bg-gradient-to-br from-amber-500/25 to-yellow-500/25 text-amber-700 border border-amber-300/80">
              <Crown className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-amber-600 fill-amber-500 drop-shadow-xs" />
            </div>
            <div className="min-w-0 w-full">
              <span className="block font-category-display font-black text-[9px] sm:text-[11px] lg:text-xs uppercase tracking-tight leading-tight truncate text-slate-900">
                VIP MEMBER
              </span>
            </div>
          </motion.button>
        )}
      </div>
    </div>
  );
};
