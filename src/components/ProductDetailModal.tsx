import React, { useState, useEffect, useRef } from 'react';
import { Product, ProductReview, isProductVipEligible, MerchantProfile } from '../types';
import { buildProductShareUrl } from '../utils/routes';
import {
  getReviewsForProduct,
  addReview,
  getProductRatingSummary,
  getSettings,
  getProducts,
  getMerchantProfiles,
  STORAGE_CHANGE_EVENT
} from '../services/storage';
import { ProductCard } from './ProductCard';
import { GreenVerifyBadge } from './GreenVerifyBadge';
import { OfficialFacebookLogo } from './OfficialFacebookLogo';
import {
  X,
  Share2,
  Check,
  Tag,
  Star,
  MessageSquarePlus,
  UserCheck,
  ThumbsUp,
  ArrowRight,
  ArrowDown,
  Maximize2,
  Crown,
  Download,
  Upload,
  Image as ImageIcon,
  Trash2,
  ShoppingCart,
  Video,
  Play,
  Send,
  ExternalLink,
  Facebook,
  MessageCircle,
  ArrowLeft,
  ChevronLeft,
  Home,
  Unlock,
  Copy,
  Store,
  CheckCircle2
} from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onBuyOrOrder: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  isVip?: boolean;
  onOpenVipModal?: () => void;
  onOpenVipDeliveryLinksModal?: () => void;
  onOpenMerchantStore?: (merchant: MerchantProfile) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product: initialProduct,
  onClose,
  onBuyOrOrder,
  onAddToCart,
  isVip = false,
  onOpenVipModal,
  onOpenVipDeliveryLinksModal,
  onOpenMerchantStore,
}) => {
  const [activeProduct, setActiveProduct] = useState<Product | null>(initialProduct);
  const [copied, setCopied] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [showVipDeliveryDrawer, setShowVipDeliveryDrawer] = useState(false);

  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const actionSectionRef = useRef<HTMLDivElement>(null);
  const topContainerRef = useRef<HTMLDivElement>(null);

  const settings = getSettings();
  const whatsappNum = settings.socialLinks?.whatsapp?.replace(/[^0-9]/g, '') || '8801875772983';

  // Update active product when initial product prop changes
  useEffect(() => {
    setActiveProduct(initialProduct);
  }, [initialProduct]);

  // Scroll to top when active product changes
  useEffect(() => {
    if (activeProduct) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (topContainerRef.current) {
        topContainerRef.current.scrollTop = 0;
      }
    }
  }, [activeProduct]);

  // Parse video URL
  const parseVideoEmbed = (url?: string) => {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;

    const originalUrl = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;

    const ytMatch = originalUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/i);
    if (ytMatch && ytMatch[1]) {
      return {
        type: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
        originalUrl
      };
    }

    const gdMatch = originalUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (gdMatch && gdMatch[1]) {
      return {
        type: 'gdrive',
        embedUrl: `https://drive.google.com/file/d/${gdMatch[1]}/preview`,
        originalUrl
      };
    }

    if (originalUrl.match(/(?:facebook\.com|fb\.watch|fb\.com)\//i)) {
      return {
        type: 'facebook',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(originalUrl)}&show_text=false&autoplay=0`,
        originalUrl
      };
    }

    if (originalUrl.match(/(?:t\.me|telegram\.me|telegram\.dog)\//i)) {
      let embedUrl = originalUrl;
      if (!embedUrl.includes('embed=1')) {
        embedUrl = embedUrl.includes('?') ? `${embedUrl}&embed=1` : `${embedUrl}?embed=1`;
      }
      return {
        type: 'telegram',
        embedUrl,
        originalUrl
      };
    }

    const vimeoMatch = originalUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
    if (vimeoMatch && vimeoMatch[1]) {
      return {
        type: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
        originalUrl
      };
    }

    if (originalUrl.match(/\.(mp4|webm|ogg|mov|m4v)($|\?)/i)) {
      return {
        type: 'direct',
        embedUrl: originalUrl,
        originalUrl
      };
    }

    return {
      type: 'iframe',
      embedUrl: originalUrl,
      originalUrl
    };
  };

  const videoEmbed = parseVideoEmbed(activeProduct?.videoUrl);
  
  // Review states
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [ratingSummary, setRatingSummary] = useState({ average: 5.0, count: 0 });
  const [showForm, setShowForm] = useState(false);
  
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (!activeProduct) return;
    const loadReviews = () => {
      const pReviews = getReviewsForProduct(activeProduct.id);
      setReviews(pReviews);
      setRatingSummary(getProductRatingSummary(activeProduct.id));
    };

    loadReviews();

    const handleStorageChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (!customEvent.detail || customEvent.detail.key?.includes('reviews')) {
        loadReviews();
      }
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
  }, [activeProduct]);

  if (!activeProduct) return null;

  const product = activeProduct;
  const allMerchantProfiles = getMerchantProfiles();
  const productMerchant = product?.merchantId
    ? allMerchantProfiles.find((m) => m.id === product.merchantId || m.userEmail === product.merchantId)
    : null;

  const allProducts = getProducts().filter((p) => p.isActive !== false);
  const otherProducts = allProducts.filter((p) => p.id !== product.id);
  const relatedProducts = [...otherProducts].sort((a, b) => {
    if (a.category === product.category && b.category !== product.category) return -1;
    if (a.category !== product.category && b.category === product.category) return 1;
    return 0;
  });

  const isGadget = product.category === 'Gadget';
  const isSoftware = product.category === 'Software';
  const isCourse = product.category === 'Course';
  const isResource = product.category === 'Resource';
  const isVipEligible = isProductVipEligible(product);
  const isVipUnlocked = isVip && isVipEligible;
  const [copiedDriveLink, setCopiedDriveLink] = useState(false);

  const handleCopyDriveLink = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopiedDriveLink(true);
    setTimeout(() => setCopiedDriveLink(false), 2000);
  };
  const discountPercent = product.regularPrice && product.regularPrice > product.price
    ? Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)
    : null;

  const handleCopyLink = () => {
    const url = buildProductShareUrl(product);
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReviewImageUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const maxAllowed = 4 - reviewImages.length;
    if (maxAllowed <= 0) return;

    const filesToProcess = Array.from(files).slice(0, maxAllowed);

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxDim = 1280;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
              setReviewImages((prev) => [...prev, compressedDataUrl]);
            } else {
              setReviewImages((prev) => [...prev, result]);
            }
          };
          img.src = result;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveReviewImage = (index: number) => {
    setReviewImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !comment.trim()) return;

    addReview({
      productId: product.id,
      userName: reviewerName.trim(),
      rating,
      comment: comment.trim(),
      images: reviewImages.length > 0 ? reviewImages : undefined,
      verifiedPurchase: true,
    });

    setReviewerName('');
    setComment('');
    setRating(5);
    setReviewImages([]);
    setShowForm(false);
    setSubmittedSuccess(true);
    setTimeout(() => setSubmittedSuccess(false), 3500);
  };

  const whatsappInquiryUrl = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hi, I am interested in ${activeProduct.name} (Price: ৳${activeProduct.price})`)}`;

  return (
    <div ref={topContainerRef} className="fixed inset-0 z-50 overflow-y-auto bg-white flex flex-col min-h-screen animate-fade-in font-sans">
      
      {/* Top Navigation Header for Standalone Product Page */}
      <header className="sticky top-0 z-40 bg-white text-slate-800 border-b border-slate-200 shadow-xs px-3 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          
          {/* Back Button */}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer shadow-xs active:scale-95 border border-slate-200"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600" />
            <span className="font-bangla">হোম পেজ</span>
          </button>

          {/* Page Title / Brand */}
          <div className="flex items-center gap-2 truncate">
            <img
              src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.png'}
              alt={`${settings.websiteName || 'Store'} Logo`}
              className="profile-logo-round w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover bg-white border border-slate-200/80 shrink-0"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/quickify_logo.png';
              }}
            />
            <span className="font-semibold text-base sm:text-lg text-slate-800 truncate tracking-tight font-bangla">
              {settings.websiteName || 'Quickify'}
            </span>
          </div>

          {/* Action Tools */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
              title="Share Product"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
              title="Close Page"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 max-w-2xl sm:max-w-3xl w-full mx-auto px-3 sm:px-6 py-4 space-y-4 pb-10">
        
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden divide-y divide-slate-100">
          
          {/* 1. Main Poster Frame (Solid White Background) */}
          <div className="relative group bg-white">
            <div className="relative bg-white border-b border-slate-100 p-3 sm:p-4 min-h-[300px] sm:min-h-[380px] flex flex-col justify-between overflow-hidden">
              
              {/* Top Overlay Badges Bar */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                {/* Left Badge: Discount / Special Offer */}
                {discountPercent ? (
                  <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white text-xs font-medium px-3 py-1 rounded-xl shadow-md border border-white/20 flex items-center gap-1 animate-pulse">
                    <span>{discountPercent}% OFF</span>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-amber-500 to-red-500 text-white text-xs font-medium px-3 py-1 rounded-xl shadow-md border border-white/20 flex items-center gap-1">
                    <span>SPECIAL OFFER</span>
                  </div>
                )}

                {/* Right Badges: VIP & Category */}
                <div className="flex items-center gap-1.5">
                  {isVipEligible && (
                    <div className="bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 text-xs font-semibold px-2.5 py-1 rounded-xl border border-amber-300 shadow-md flex items-center gap-1 tracking-wider uppercase">
                      <Crown className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                      <span>{isVipUnlocked ? 'VIP UNLOCKED' : 'VIP'}</span>
                    </div>
                  )}
                  <div className="bg-slate-900/90 backdrop-blur-md text-white text-xs font-medium px-3 py-1 rounded-xl border border-slate-700 shadow-md flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-cyan-300" />
                    <span>{product.category}</span>
                  </div>
                </div>
              </div>

              {/* Center Main Product Image (1:1 Square Ratio - 1280x1280 Format) */}
              <div
                className="relative z-10 py-2 sm:py-3 flex items-center justify-center my-auto cursor-zoom-in w-full"
                onClick={() => setShowLightbox(true)}
              >
                <div className="w-full max-w-[360px] sm:max-w-[440px] aspect-square relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/90 bg-white flex items-center justify-center group/img">
                  <img
                    src={product.image?.trim() ? product.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
                    }}
                  />
                </div>
              </div>

              {/* Category-based Action Button directly under Product Image */}
              <div className="relative z-10 pt-1 pb-2 flex justify-center w-full">
                <button
                  type="button"
                  onClick={() => {
                    actionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`w-full max-w-[360px] sm:max-w-[420px] h-11 sm:h-12 font-normal sm:font-medium text-xs sm:text-sm px-5 rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg whitespace-nowrap font-bangla ${
                    isCourse
                      ? 'bg-gradient-to-r from-[#C8FF01] via-[#d6ff29] to-[#b3e600] hover:brightness-105 text-slate-950 border border-lime-300'
                      : isSoftware
                      ? 'bg-gradient-to-r from-[#D3003F] via-[#e61a53] to-[#b30033] hover:brightness-110 text-white border border-rose-400/50 shadow-rose-600/20'
                      : isResource
                      ? 'bg-gradient-to-r from-[#0E0055] via-[#1c0885] to-[#280cb0] hover:brightness-110 text-white border border-indigo-400/40 shadow-indigo-900/30'
                      : isGadget
                      ? 'bg-gradient-to-r from-[#FF0302] via-[#ff2e2d] to-[#d60000] hover:brightness-110 text-white border border-red-400/50 shadow-red-600/25'
                      : 'bg-gradient-to-r from-[#02C10D] via-[#03d60f] to-[#02a80b] hover:brightness-110 text-white border border-emerald-400/50 shadow-emerald-600/20'
                  }`}
                >
                  <span className="tracking-wider uppercase truncate font-bold">
                    {isSoftware ? 'Subscription' : isCourse ? 'Join Now' : isResource ? 'Download' : isGadget ? 'Quick Order' : 'BUY NOW'}
                  </span>
                  <ArrowDown className="w-4 h-4 animate-bounce shrink-0" />
                </button>
              </div>

              {/* Zoom Overlay Button */}
              <button
                type="button"
                onClick={() => setShowLightbox(true)}
                className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 bg-slate-900/80 hover:bg-slate-900 text-white p-2 rounded-xl backdrop-blur-md transition-opacity cursor-pointer shadow-md"
                title="View full image"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

            </div>
          </div>

          {/* 2. Product Details Video (Solid White Background) */}
          {videoEmbed && videoEmbed.embedUrl && videoEmbed.embedUrl.trim() !== '' && (
            <div className="p-3.5 sm:p-4 space-y-3 bg-white border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 font-bangla">
                  <Video className="w-4 h-4 text-red-600 animate-pulse shrink-0" />
                  <span>Product Details Video</span>
                </div>

                {videoEmbed.type === 'telegram' && (
                  <a
                    href={videoEmbed.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-medium px-3 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-xs"
                  >
                    <Send className="w-3 h-3" />
                    <span>Telegram</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {videoEmbed.type === 'facebook' && (
                  <a
                    href={videoEmbed.originalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium px-3 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-xs"
                  >
                    <Facebook className="w-3 h-3" />
                    <span>Facebook</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Video Player */}
              <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-950 shadow-lg">
                {videoEmbed.type === 'direct' ? (
                  <video src={videoEmbed.embedUrl} controls className="w-full h-full object-contain" />
                ) : (
                  <iframe
                    src={videoEmbed.embedUrl}
                    title={`${product.name} Video Demo`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
            </div>
          )}

          {/* Merchant Info Card (Displayed right ABOVE Description for Merchant products) */}
          {productMerchant && (
            <div className="mx-4 sm:mx-6 my-4 p-3.5 sm:p-4 bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50/60 border border-purple-200/90 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
              <div
                onClick={() => {
                  if (onOpenMerchantStore) {
                    onClose();
                    onOpenMerchantStore(productMerchant);
                    setTimeout(() => {
                      const el = document.getElementById('merchant-store-section');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }, 100);
                  }
                }}
                className={`flex items-center gap-3 min-w-0 ${onOpenMerchantStore ? 'cursor-pointer group/mcard' : ''}`}
                title="এজেন্ট স্টোর পেজে যান"
              >
                {/* Merchant Logo */}
                <div className="profile-logo-round w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs group-hover/mcard:scale-105 transition-transform">
                  {productMerchant.logoUrl?.trim() ? (
                    <img
                      src={productMerchant.logoUrl}
                      alt={productMerchant.pageName}
                      className="profile-logo-round w-full h-full object-cover rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Store className="w-6 h-6 text-purple-600" />
                  )}
                </div>

                {/* Merchant Page Name & Verified Badge */}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-black font-merchant-title-premium truncate group-hover/mcard:brightness-125 transition-all">
                      {productMerchant.pageName}
                    </span>

                    {productMerchant.isGreenVerified && (
                      <GreenVerifyBadge size="sm" />
                    )}
                  </div>
                  <p className="text-[11px] text-purple-700 font-bold mt-0.5 font-bangla flex items-center gap-1">
                    <span>Open Profile</span>
                    <ArrowRight className="w-3 h-3" />
                  </p>
                </div>
              </div>

              {/* Clickable Official Premium Facebook Page Logo/Button beside Merchant Name */}
              <a
                href={
                  productMerchant.facebookPageUrl?.trim()
                    ? (productMerchant.facebookPageUrl.startsWith('http') ? productMerchant.facebookPageUrl : `https://${productMerchant.facebookPageUrl}`)
                    : `https://www.facebook.com/search/top?q=${encodeURIComponent(productMerchant.pageName)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95 shrink-0 cursor-pointer border border-blue-100 hover:shadow-blue-500/20"
                title={`${productMerchant.pageName} - ফেসবুক পেজে প্রবেশ করুন`}
              >
                <OfficialFacebookLogo className="w-9 h-9 shrink-0" />
              </a>
            </div>
          )}

          {/* 3. Description (Directly Below Video) */}
          {product.description && (
            <div className="p-4 sm:p-6 space-y-2">
              <h4 className="text-xs font-semibold text-blue-600 uppercase tracking-wider font-bangla">
                DESCRIPTION
              </h4>
              <div className="text-slate-700 font-normal text-sm sm:text-[14.5px] leading-relaxed whitespace-pre-line font-bangla">
                {product.description}
              </div>
            </div>
          )}

          {/* 4. Product Title & Price Header */}
          <div className="p-4 sm:p-6 space-y-3">
            {/* 100% Verified Product Badge above name */}
            <div className="flex items-center text-xs sm:text-sm text-blue-600 font-medium font-bangla">
              <span>100% Verified Product</span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-slate-900 leading-snug font-bangla">
              {product.name}
            </h1>

            {/* Price & Plan Type Badge */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100">
              <div className="flex items-baseline gap-3">
                {isVipUnlocked ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm text-emerald-700 flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bangla">
                      <Crown className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
                      <span className="font-normal text-xs sm:text-sm">VIP Membership</span>
                    </span>
                    <span className="text-sm sm:text-base text-slate-400 line-through decoration-rose-400/80 font-normal">
                      ৳ {product.price.toLocaleString()}
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="text-2xl sm:text-3xl md:text-4xl font-bold text-red-600 tracking-normal font-sans">
                      ৳ {product.price.toLocaleString()}
                    </span>
                    {product.regularPrice && product.regularPrice > product.price && (
                      <span className="text-base sm:text-lg text-slate-400 line-through decoration-rose-400/80 font-normal">
                        ৳ {product.regularPrice.toLocaleString()}
                      </span>
                    )}
                  </>
                )}
              </div>

              <div className="inline-flex items-center justify-center bg-rose-50 border border-rose-200 text-rose-700 font-medium text-xs sm:text-sm px-3.5 py-1.5 rounded-full font-bangla">
                <span>{isVipUnlocked ? '👑 Lifetime VIP Unlocked' : (product.planType || (isSoftware ? 'Life Time' : 'Instant Access'))}</span>
              </div>
            </div>
          </div>

          {/* VIP Unlocked Access Showcase Card (for active VIP) */}
          {isVipUnlocked && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50/50 border-y-2 border-emerald-400 space-y-3.5">
              <div className="flex items-center gap-2.5 text-emerald-950">
                <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Crown className="w-5 h-5 fill-amber-300 text-amber-300" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-semibold text-emerald-950 font-bangla">
                    👑 আপনি একজন সক্রিয় VIP মেম্বার!
                  </h4>
                  <p className="text-xs text-emerald-800 font-normal font-bangla">
                    এই {product.category} প্রোডাক্টটি আপনার VIP মেম্বারশিপে সম্পূর্ণ ফ্রি ও লাইফটাইম আনলকড।
                  </p>
                </div>
              </div>

              {product.driveLink ? (
                <div className="space-y-2">
                  <a
                    href={product.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition-all font-bangla"
                  >
                    <Download className="w-4 h-4" />
                    <span>📥 Open Link (গুগল ড্রাইভ)</span>
                    <ExternalLink className="w-4 h-4 opacity-80" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyDriveLink(product.driveLink!)}
                    className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-normal sm:font-medium text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer font-bangla"
                  >
                    {copiedDriveLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ড্রাইভ লিংক কপি করা হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>গুগল ড্রাইভ লিংক কপি করুন</span>
                      </>
                    )}
                  </button>

                  {onOpenVipDeliveryLinksModal && (
                    <button
                      type="button"
                      onClick={onOpenVipDeliveryLinksModal}
                      className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-medium text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer font-bangla"
                    >
                      <Crown className="w-4 h-4 fill-slate-950" />
                      <span>📂 সকল VIP প্রোডাক্ট ও ড্রাইভ লিংক দেখুন</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="p-3 bg-white/80 rounded-xl border border-emerald-200 text-xs text-emerald-900 leading-relaxed font-normal font-bangla">
                    {product.deliveryDetails || 'এই প্রোডাক্টটির আনলিমিটেড অ্যাক্সেস আপনার জন্য অনুমোদিত। ডাউনলোডের জন্য সরাসরি সাপোর্ট বা এডমিনের সাথে যোগাযোগ করুন।'}
                  </div>

                  {onOpenVipDeliveryLinksModal && (
                    <button
                      type="button"
                      onClick={onOpenVipDeliveryLinksModal}
                      className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-medium text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer font-bangla"
                    >
                      <Crown className="w-4 h-4 fill-slate-950" />
                      <span>📂 সকল VIP প্রোডাক্ট ও ড্রাইভ লিংক দেখুন</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* VIP Upgrade Banner (for non-VIP viewing Course/Resource) */}
          {!isVip && isVipEligible && onOpenVipModal && (
            <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-y-2 border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-amber-900 font-semibold text-xs sm:text-sm font-bangla">
                  <Crown className="w-4 h-4 fill-amber-500 text-amber-600 shrink-0" />
                  <span>VIP মেম্বারশিপ নিলে এই প্রোডাক্ট আজীবন ফ্রি!</span>
                </div>
                <p className="text-[11px] text-amber-800 font-normal font-bangla">
                  Course ও Resource এর সমস্ত প্রোডাক্ট আজীবনের জন্য আনলক করতে VIP হন।
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenVipModal}
                className="bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition-all shrink-0 cursor-pointer active:scale-95 font-bangla"
              >
                <Crown className="w-3.5 h-3.5 fill-slate-950" />
                <span>VIP মেম্বারশিপ দেখুন</span>
              </button>
            </div>
          )}

          {/* 5. Action Buttons Bar (Cart, Subscription/Order, Copy Link) */}
          <div ref={actionSectionRef} className="p-4 sm:p-5 space-y-3 bg-white">
            <div className="flex items-center gap-3">
              {/* Square Orange Cart Button (Hidden if already unlocked for VIP) */}
              {!isVipUnlocked && (
                <button
                  type="button"
                  title={addedToCart ? 'Selected Products এ যোগ হয়েছে!' : 'Select Product (পছন্দ করুন)'}
                  onClick={() => {
                    if (onAddToCart) {
                      onAddToCart(product);
                      setAddedToCart(true);
                      setTimeout(() => setAddedToCart(false), 2000);
                    }
                  }}
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl border transition-all active:scale-95 flex items-center justify-center cursor-pointer shrink-0 shadow-md ${
                    addedToCart
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600'
                  }`}
                >
                  {addedToCart ? (
                    <Check className="w-5 h-5 sm:w-6 sm:h-6 text-white animate-bounce" />
                  ) : (
                    <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-white transition-transform hover:scale-110" />
                  )}
                </button>
              )}

              {/* Primary Action Button */}
              {isVipUnlocked ? (
                <div className="flex-1 flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenVipDeliveryLinksModal) {
                        onOpenVipDeliveryLinksModal();
                      } else if (product.driveLink) {
                        window.open(product.driveLink, '_blank');
                      } else {
                        setShowVipDeliveryDrawer(true);
                      }
                    }}
                    className="flex-1 h-12 sm:h-14 min-w-0 font-medium text-xs sm:text-base px-3 sm:px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 font-bangla"
                  >
                    <Unlock className="w-5 h-5 text-amber-300 shrink-0" />
                    <span className="tracking-wide uppercase truncate">
                      Open Link
                    </span>
                    <ExternalLink className="w-4 h-4 opacity-90 shrink-0" />
                  </button>

                  {product.driveLink && (
                    <a
                      href={product.driveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="গুগল ড্রাইভ লিংক সরাসরি খুলুন"
                      className="h-12 sm:h-14 px-3 sm:px-4 rounded-xl sm:rounded-2xl bg-slate-900 hover:bg-black text-amber-300 border border-slate-800 flex items-center justify-center gap-1.5 shrink-0 shadow-md cursor-pointer font-medium text-xs sm:text-sm transition-all font-bangla"
                    >
                      <Download className="w-4 h-4 text-emerald-400" />
                      <span className="hidden sm:inline">ড্রাইভ লিংক</span>
                    </a>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBuyOrOrder(product);
                  }}
                  className={`flex-1 h-12 sm:h-14 min-w-0 font-normal sm:font-medium text-sm sm:text-base md:text-[17px] px-4 sm:px-6 rounded-xl sm:rounded-2xl transition-all duration-200 active:scale-98 flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-xl whitespace-nowrap font-bangla ${
                    isCourse
                      ? 'bg-gradient-to-r from-[#C8FF01] via-[#d6ff29] to-[#b3e600] hover:brightness-105 text-slate-950 shadow-lime-400/20 border border-lime-300'
                      : isSoftware
                      ? 'bg-gradient-to-r from-[#D3003F] via-[#e61a53] to-[#b30033] hover:brightness-110 text-white shadow-rose-600/25 border border-rose-400/50'
                      : isResource
                      ? 'bg-gradient-to-r from-[#0E0055] via-[#1c0885] to-[#280cb0] hover:brightness-110 text-white shadow-indigo-900/30 border border-indigo-400/40'
                      : isGadget
                      ? 'bg-gradient-to-r from-[#FF0302] via-[#ff2e2d] to-[#d60000] hover:brightness-110 text-white shadow-red-600/25 border border-red-400/50'
                      : 'bg-gradient-to-r from-[#02C10D] via-[#03d60f] to-[#02a80b] hover:brightness-110 text-white shadow-emerald-600/25 border border-emerald-400/50'
                  }`}
                >
                  <span className="tracking-wider uppercase truncate font-bold">
                    {isGadget ? 'Order Now' : 'Pay Now'}
                  </span>
                </button>
              )}
            </div>

            {/* Copy Product Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full h-11 sm:h-12 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-medium px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap font-bangla"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" /> Link Copied!
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-slate-600" /> Copy Product Link
                </>
              )}
            </button>
          </div>

        </div>

      </main>

      {/* Related / Other Products Section - Full Screen Width at Bottom */}
      {relatedProducts.length > 0 && (
        <section className="w-full bg-white py-8 px-3 sm:px-6 lg:px-10 mt-auto border-t border-slate-100">
          <div className="max-w-[1500px] mx-auto space-y-6">
            <div className="border-b border-slate-200/60 pb-4">
              <div className="space-y-1">
                <h3 className="text-lg sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <span>জনপ্রিয় প্রোডাক্ট সমূহ</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  যেকোনো প্রোডাক্টে ক্লিক করে বিস্তারিত দেখুন অথবা সরাসরি অর্ডার করুন
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-2.5 sm:gap-6">
              {relatedProducts.map((p, idx) => (
                <ProductCard
                  key={`related-prod-${p.id}-${idx}`}
                  product={p}
                  onOpenDetails={(selectedProduct) => setActiveProduct(selectedProduct)}
                  onBuyOrOrder={(selectedProduct) => {
                    onClose();
                    onBuyOrOrder(selectedProduct);
                  }}
                  onAddToCart={onAddToCart}
                  isVip={isVip}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VIP Delivery Details Sheet / Drawer */}
      {showVipDeliveryDrawer && (
        <div
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowVipDeliveryDrawer(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-amber-300 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="text-base font-bold text-slate-900">
                  👑 VIP আনলকড ডেলিভারি অ্যাক্সেস
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVipDeliveryDrawer(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700">
                প্রোডাক্ট: <span className="text-slate-900 font-bold">{product.name}</span> ({product.category})
              </p>

              {product.driveLink ? (
                <div className="space-y-2">
                  <a
                    href={product.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>📥 Open Link (গুগল ড্রাইভ)</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyDriveLink(product.driveLink!)}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2 px-4 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>গুগল ড্রাইভ লিংক কপি করুন</span>
                  </button>
                </div>
              ) : null}

              {product.deliveryDetails && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-800">ডেলিভারি নির্দেশিকা / তথ্য:</p>
                  <p className="whitespace-pre-wrap">{product.deliveryDetails}</p>
                </div>
              )}

              {onOpenVipDeliveryLinksModal && (
                <button
                  type="button"
                  onClick={() => {
                    setShowVipDeliveryDrawer(false);
                    onOpenVipDeliveryLinksModal();
                  }}
                  className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Crown className="w-4 h-4 fill-slate-950" />
                  <span>📂 সকল VIP প্রোডাক্ট ও ড্রাইভ লিংক দেখুন</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Lightbox */}
      {(showLightbox || lightboxImage) && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
          onClick={() => {
            setShowLightbox(false);
            setLightboxImage(null);
          }}
        >
          <button
            type="button"
            onClick={() => {
              setShowLightbox(false);
              setLightboxImage(null);
            }}
            className="absolute top-4 right-4 bg-slate-800/80 hover:bg-slate-700 text-white p-2 rounded-full border border-slate-600 transition-colors z-70 cursor-pointer"
            title="Close Lightbox"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="relative max-w-4xl max-h-[90vh] flex items-center justify-center p-2" onClick={(e) => e.stopPropagation()}>
            <img
              src={(lightboxImage?.trim() || product.image?.trim()) ? (lightboxImage?.trim() || product.image) : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full object-contain rounded-xl shadow-2xl border border-slate-800"
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
};
