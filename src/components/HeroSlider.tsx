import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Facebook, Send, ShoppingBag, Menu } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';
import { YouTubeIcon } from './YouTubeIcon';
import { ProfileAvatarStroke } from './ProfileAnimatedStroke';
import { Banner, Product } from '../types';

interface HeroSliderProps {
  banners: Banner[];
  products?: Product[];
  onOpenProductDetails?: (product: Product) => void;
  onPurchaseProduct?: (product: Product) => void;
  onGoHome?: () => void;
  onOpenSideDrawer?: () => void;
  logoUrl?: string;
  websiteName?: string;
  websiteBio?: string;
  socialLinks?: {
    facebook?: string;
    youtube?: string;
    telegram?: string;
    whatsapp?: string;
    tiktok?: string;
  };
  children?: React.ReactNode;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({
  banners,
  products,
  onOpenProductDetails,
  onPurchaseProduct,
  onGoHome,
  onOpenSideDrawer,
  logoUrl,
  websiteName = 'Quickify',
  websiteBio = 'Instant Delivery & Trusted Digital Products Store in Bangladesh',
  socialLinks,
  children,
}) => {
  const activeBanners = banners.filter((b) => b.isActive);
  const [slideState, setSlideState] = useState({ page: 0, direction: 0, uid: 0 });
  const { page } = slideState;

  const social = {
    facebook: socialLinks?.facebook || 'https://facebook.com/QuickifyOfficial',
    youtube: socialLinks?.youtube || 'https://youtube.com/@quickifyshop',
    telegram: socialLinks?.telegram || 'https://t.me/quickifyofficial',
    tiktok: socialLinks?.tiktok || 'https://tiktok.com/@quickify_shop',
    whatsapp: socialLinks?.whatsapp || '8801875772983',
  };

  const activeCount = activeBanners.length;
  const currentIndex = activeCount > 0 ? ((page % activeCount) + activeCount) % activeCount : 0;

  // Auto slide interval
  useEffect(() => {
    if (activeCount <= 1) return;
    const timer = setInterval(() => {
      setSlideState((prev) => ({
        page: prev.page + 1,
        direction: 1,
        uid: prev.uid + 1,
      }));
    }, 5500);
    return () => clearInterval(timer);
  }, [activeCount]);

  if (activeCount === 0) {
    return null;
  }

  const paginate = (newDirection: number) => {
    setSlideState((prev) => ({
      page: prev.page + newDirection,
      direction: newDirection,
      uid: prev.uid + 1,
    }));
  };

  const currentBanner = activeBanners[currentIndex];

  // Resolve target product associated with current banner
  const getTargetProduct = (): Product | null => {
    if (!products || products.length === 0) return null;

    if (currentBanner?.link && currentBanner.link.trim()) {
      const link = currentBanner.link.trim();
      const productId = link.startsWith('#product-')
        ? link.replace('#product-', '')
        : link.startsWith('product-')
        ? link.replace('product-', '')
        : link.startsWith('#')
        ? ''
        : link;

      if (productId) {
        const found = products.find((p) => p.id === productId);
        if (found) return found;
      }

      // Check direct title or ID match
      const foundByTitleOrId = products.find(
        (p) => p.id === link || p.name.trim().toLowerCase() === link.toLowerCase()
      );
      if (foundByTitleOrId) return foundByTitleOrId;
    }

    // Default fallback: return first active product
    return products[0] || null;
  };

  const handlePurchaseNow = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }

    // Check if link points to a merchant store page or external link
    if (currentBanner?.link && currentBanner.link.trim()) {
      const link = currentBanner.link.trim();
      if (link.includes('store/')) {
        const cleanPath = '/' + link.replace(/^#?\/?/, '');
        window.history.pushState(null, '', cleanPath);
        window.dispatchEvent(new PopStateEvent('popstate'));
        return;
      }
      if (link.startsWith('http://') || link.startsWith('https://')) {
        window.open(link, '_blank');
        return;
      }
    }

    const targetProduct = getTargetProduct();

    if (targetProduct) {
      // 🌟 Open Product Quick View Modal directly as requested!
      if (onOpenProductDetails) {
        onOpenProductDetails(targetProduct);
        return;
      } else if (onPurchaseProduct) {
        onPurchaseProduct(targetProduct);
        return;
      }
    }

    // Fallback if hash anchor link
    if (currentBanner?.link && currentBanner.link.trim()) {
      const link = currentBanner.link.trim();
      if (link.startsWith('#')) {
        const el = document.querySelector(link);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
    }

    // Default fallback: scroll to products section
    const el = document.getElementById('products');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 500, behavior: 'smooth' });
    }
  };

  const handleGoHome = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onGoHome) {
      onGoHome();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenSideDrawer = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onOpenSideDrawer) {
      onOpenSideDrawer();
    } else if (onGoHome) {
      onGoHome();
    }
  };

  // Ultra-smooth Sticky Fade-in crossfade transition variants
  const fadeVariants = {
    enter: {
      zIndex: 2,
      opacity: 0,
      scale: 1.03,
      filter: 'blur(4px)',
    },
    center: {
      zIndex: 2,
      opacity: 1,
      scale: 1,
      filter: 'blur(0px)',
    },
    exit: {
      zIndex: 1,
      opacity: 0,
      scale: 0.98,
      filter: 'blur(3px)',
    },
  };

  // Swipe sensitivity threshold for mobile touch and desktop drag
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  return (
    <div className="relative max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 mt-2 sm:mt-4 mb-1.5 sm:mb-2.5">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden">
        {/* 1. Cover Banner Image Slider — Strictly locked 820x312 px ratio across Mobile, Tablet & PC */}
        <div className="relative w-full overflow-hidden aspect-[820/312] select-none touch-pan-y bg-slate-950">
          <AnimatePresence initial={false}>
            <motion.div
              key={`hero-slide-${slideState.uid}`}
              variants={fadeVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                opacity: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
                filter: { duration: 0.5 },
              }}
              drag={activeCount > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, { offset, velocity }) => {
                const swipe = swipePower(offset.x, velocity.x);
                if (swipe < -2000 || offset.x < -50) {
                  paginate(1);
                } else if (swipe > 2000 || offset.x > 50) {
                  paginate(-1);
                }
              }}
              className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
            >
              {/* Banner Image (Exact 820x312 frame with zero cropping distortion) */}
              <img
                src={currentBanner.image?.trim() ? currentBanner.image : 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1400&q=80'}
                alt={currentBanner.title}
                className="w-full h-full object-cover object-center select-none pointer-events-none"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1400&q=80';
                }}
              />
            </motion.div>
          </AnimatePresence>

          {/* Previous / Next Navigation Controls */}
          {activeCount > 1 && (
            <>
              <motion.button
                whileHover={{ scale: 1.15, backgroundColor: 'rgba(0,0,0,0.85)' }}
                whileTap={{ scale: 0.88 }}
                onClick={() => paginate(-1)}
                className="absolute left-1.5 sm:left-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 sm:p-2.5 rounded-full transition-colors opacity-80 hover:opacity-100 backdrop-blur-md shadow-2xl z-10 cursor-pointer border border-white/20"
                aria-label="Previous Slide"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.15, backgroundColor: 'rgba(0,0,0,0.85)' }}
                whileTap={{ scale: 0.88 }}
                onClick={() => paginate(1)}
                className="absolute right-1.5 sm:right-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-1.5 sm:p-2.5 rounded-full transition-colors opacity-80 hover:opacity-100 backdrop-blur-md shadow-2xl z-10 cursor-pointer border border-white/20"
                aria-label="Next Slide"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
              </motion.button>

              {/* Pagination Dots (Top-Right Frosted Pill) */}
              <div className="absolute top-2 right-2 sm:top-4 sm:right-4 z-20 flex items-center gap-1.5 bg-black/50 backdrop-blur-md px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border border-white/15 shadow-lg">
                {activeBanners.map((banner, idx) => (
                  <button
                    key={`banner-dot-${banner.id || idx}-${idx}`}
                    onClick={() =>
                      setSlideState((prev) => ({
                        page: idx,
                        direction: idx > currentIndex ? 1 : -1,
                        uid: prev.uid + 1,
                      }))
                    }
                    className="relative p-0.5 focus:outline-hidden cursor-pointer"
                    aria-label={`Slide ${idx + 1}`}
                  >
                    <span
                      className={`block h-1.5 sm:h-2 rounded-full transition-all duration-500 ease-out ${
                        idx === currentIndex
                          ? 'w-4 sm:w-6 bg-blue-500 shadow-md shadow-blue-500/60'
                          : 'w-1.5 sm:w-2 bg-white/60 hover:bg-white'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Banner Title & Purchase Now Button (Hero Banner Bottom-Right Corner) */}
          <div className="absolute bottom-2 right-2 xs:bottom-2.5 xs:right-3 sm:bottom-5 sm:right-6 md:bottom-7 md:right-8 lg:bottom-10 lg:right-12 z-40 flex flex-col items-end gap-1 xs:gap-1.5 sm:gap-2.5 md:gap-3 max-w-[72%] sm:max-w-[75%] md:max-w-[70%] lg:max-w-[65%] pointer-events-auto">
            {currentBanner.title && currentBanner.title.trim() && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={`banner-title-${slideState.uid}`}
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="text-white font-black text-[10px] xs:text-xs sm:text-sm md:text-base lg:text-lg text-right line-clamp-2 whitespace-normal max-w-full font-bangla drop-shadow-[0_2.5px_10px_rgba(0,0,0,0.98)] select-none px-1 leading-tight sm:leading-snug md:leading-normal"
                >
                  <span>{currentBanner.title}</span>
                </motion.div>
              </AnimatePresence>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePurchaseNow}
              className="relative overflow-hidden inline-flex items-center justify-center gap-1 sm:gap-2 bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-[9.5px] xs:text-[11px] sm:text-sm md:text-base px-2.5 xs:px-3.5 sm:px-6 py-1 xs:py-1.5 sm:py-2.5 rounded-lg xs:rounded-xl sm:rounded-2xl shadow-md shadow-red-600/35 hover:shadow-lg hover:shadow-red-600/50 transition-all border border-white/30 cursor-pointer font-sans whitespace-nowrap active:scale-95 touch-manipulation min-h-[26px] xs:min-h-[32px] sm:min-h-[42px] select-none shrink-0"
              aria-label="Purchase Now"
              title="প্রোডাক্ট বিস্তারিত ও কুইক ভিউ দেখতে ক্লিক করুন"
            >
              <div className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent pointer-events-none animate-btn-shine" />
              <ShoppingBag className="w-2.5 h-2.5 xs:w-3.5 xs:h-3.5 sm:w-4 sm:h-4 text-white shrink-0 drop-shadow-xs relative z-10" />
              <span className="tracking-wider uppercase relative z-10">{currentBanner.ctaText || 'PURCHASE NOW'}</span>
            </motion.button>
          </div>
        </div>

        {/* 2. Social Profile Bar & Category Page Area (Overlapping Round Logo + Brand & Verified Badge + Social Media + Category Filter) */}
        <div className="relative px-3.5 sm:px-6 md:px-8 pt-0 pb-4 sm:pb-6 bg-white border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 md:gap-6">
            
            {/* Left Section: Overlapping Circular Profile Avatar Logo + Brand Details */}
            <div className="flex items-start gap-3 sm:gap-4 md:gap-5 min-w-0 flex-1">
              
              {/* Overlapping Round Profile Logo with Golden Animated Stroke (3-Line Menu Page Button) */}
              <div className="shrink-0 relative z-20">
                <button
                  type="button"
                  onClick={handleOpenSideDrawer}
                  className="profile-logo-outer-circle relative aspect-square rounded-full flex items-center justify-center bg-white border-[3px] sm:border-4 border-white ring-2 ring-slate-200/90 shadow-[0_6px_22px_rgba(15,23,42,0.18)] transition-all duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500
                             w-[76px] h-[76px] min-w-[76px] min-h-[76px] sm:w-[96px] sm:h-[96px] sm:min-w-[96px] sm:min-h-[96px] md:w-[116px] md:h-[116px] md:min-w-[116px] md:min-h-[116px] lg:w-[132px] lg:h-[132px] lg:min-w-[132px] lg:min-h-[132px] xl:w-[140px] xl:h-[140px] xl:min-w-[140px] xl:min-h-[140px]
                             -mt-[38px] sm:-mt-[48px] md:-mt-[58px] lg:-mt-[66px] xl:-mt-[70px] p-0 group overflow-hidden"
                  title="৩-লাইন মেনু পেজ খুলুন (Open 3-Line Menu Page)"
                  aria-label="৩-লাইন মেনু পেজ খুলুন (Open 3-Line Menu Page)"
                >
                  {/* Golden Continuous Animated Circular Stroke around the outer circular edge */}
                  <ProfileAvatarStroke
                    color="#F59E0B"
                    glowColor="rgba(245, 158, 11, 0.55)"
                    strokeWidth={1.2}
                    showTrack={true}
                    className="!-inset-[3px] sm:!-inset-[4px] !w-[calc(100%+6px)] sm:!w-[calc(100%+8px)] !h-[calc(100%+6px)] sm:!h-[calc(100%+8px)]"
                  />

                  <div className="profile-logo-round w-full h-full min-w-full min-h-full aspect-square rounded-full overflow-hidden flex items-center justify-center bg-white isolate">
                    <img
                      src={logoUrl?.trim() ? logoUrl : '/quickify_logo.svg'}
                      alt={websiteName || "Quickify Logo"}
                      referrerPolicy="no-referrer"
                      className="profile-logo-round w-full h-full min-w-full min-h-full rounded-full object-cover object-center block select-none group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                      }}
                    />
                  </div>
                </button>
              </div>

              {/* Title & Details (Brand Name in red, Blue Verified Badge, Website Bio) */}
              <div className="min-w-0 flex-1 pt-0.5 sm:pt-1 md:pt-1.5 lg:pt-2 xl:pt-2.5">
                <div className="flex items-center gap-1.5 sm:gap-2 overflow-visible">
                  <button
                    type="button"
                    onClick={handleGoHome}
                    className="text-[20px] sm:text-2xl md:text-[30px] lg:text-[34px] xl:text-[36px] tracking-tight leading-[1.1] brand-quickify hover:opacity-95 active:scale-98 transition-all cursor-pointer text-left focus:outline-none py-0.5 whitespace-nowrap"
                    title="হোম পেজে যান (Home Page)"
                  >
                    {websiteName || 'Quickify'}
                  </button>
                  
                  {/* Official Blue Verified Badge */}
                  <svg
                    className="w-[18px] h-[18px] sm:w-[22px] sm:h-[22px] md:w-6 md:h-6 lg:w-[26px] lg:h-[26px] xl:w-7 xl:h-7 text-[#1D9BF0] shrink-0 fill-current drop-shadow-2xs"
                    viewBox="0 0 24 24"
                    aria-label="Verified Store"
                  >
                    <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.79-4-4-4-.495 0-.965.084-1.4.238C14.55 2.475 13.18 1.6 11.6 1.6c-1.58 0-2.95.875-3.6 2.148-.435-.154-.905-.238-1.4-.238-2.21 0-4 1.79-4 4 0 .495.084.965.238 1.4C1.575 9.55.7 10.92.7 12.5c0 1.58.875 2.95 2.148 3.6-.154.435-.238.905-.238 1.4 0 2.21 1.79 4 4 4 .495 0 .965-.084 1.4-.238.65 1.273 2.02 2.148 3.6 2.148 1.58 0 2.95-.875 3.6-2.148.435.154.905.238 1.4.238 2.21 0 4-1.79 4-4 0-.495-.084-.965-.238-1.4 1.273-.65 2.148-2.02 2.148-3.6zm-12.44 3.79l-4.14-4.14 1.41-1.41 2.73 2.72 7.02-7.02 1.41 1.41-8.43 8.44z"/>
                  </svg>
                </div>

                {/* Website Bio under Brand Name */}
                <p className="text-[11.5px] sm:text-[13px] md:text-sm lg:text-[15px] text-slate-600 font-medium font-bangla mt-0.5 sm:mt-1 whitespace-normal break-words leading-[1.45] sm:leading-relaxed max-w-[260px] xs:max-w-xs sm:max-w-md md:max-w-lg lg:max-w-xl">
                  {websiteBio || 'Instant Delivery & Trusted Digital Products Store in Bangladesh'}
                </p>
              </div>
            </div>

            {/* Right Section: Social Media Pages (Responsive layout on mobile and desktop) */}
            <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 pt-2.5 sm:pt-3 md:pt-4 border-t sm:border-t-0 border-slate-100 sm:border-transparent shrink-0">
              <span className="text-[11px] font-semibold text-slate-500 tracking-wide sm:hidden">
                Social Pages
              </span>

              <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5 shrink-0">
                {/* Facebook */}
                {social.facebook && (
                  <motion.a
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    href={social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-md shadow-blue-500/25 hover:shadow-blue-500/40 transition-all cursor-pointer"
                    title="Facebook"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white" />
                  </motion.a>
                )}

                {/* YouTube */}
                {social.youtube && (
                  <motion.a
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    href={social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-white text-[#FF0000] flex items-center justify-center shadow-md shadow-red-500/15 hover:shadow-red-500/30 border border-slate-200/80 hover:border-red-200 transition-all cursor-pointer"
                    title="YouTube"
                    aria-label="YouTube"
                  >
                    <YouTubeIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5 drop-shadow-xs" />
                  </motion.a>
                )}

                {/* Telegram */}
                {social.telegram && (
                  <motion.a
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    href={social.telegram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-[#229ED9] text-white flex items-center justify-center shadow-md shadow-sky-500/25 hover:shadow-sky-500/40 transition-all cursor-pointer"
                    title="Telegram"
                    aria-label="Telegram"
                  >
                    <Send className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-white ml-0.5" />
                  </motion.a>
                )}

                {/* TikTok */}
                {social.tiktok && (
                  <motion.a
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    href={social.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md shadow-slate-900/25 hover:shadow-pink-500/30 transition-all cursor-pointer"
                    title="TikTok"
                    aria-label="TikTok"
                  >
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current" viewBox="0 0 24 24">
                      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 003 15.65 6.34 6.34 0 009.35 22a6.34 6.34 0 006.34-6.34V9a7.94 7.94 0 004.91 1.69v-3.5a4.84 4.84 0 01-1.01-.5z" />
                    </svg>
                  </motion.a>
                )}

                {/* WhatsApp */}
                {social.whatsapp && (
                  <motion.a
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    href={`https://wa.me/${social.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8.5 h-8.5 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all cursor-pointer"
                    title="WhatsApp"
                    aria-label="WhatsApp"
                  >
                    <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </motion.a>
                )}
              </div>
            </div>

          </div>

          {/* Category Filter Buttons right on the white page below the hero banner */}
          {children && (
            <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-slate-100">
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


