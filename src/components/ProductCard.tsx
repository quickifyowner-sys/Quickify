import React, { useState } from 'react';
import { Product, isProductVipEligible } from '../types';
import { buildProductShareUrl } from '../utils/routes';
import { Share2, Check, ArrowRight, Crown, ShoppingCart, Unlock, TrendingUp, DollarSign, Copy } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onOpenDetails: (product: Product) => void;
  onBuyOrOrder: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  isVip?: boolean;
  isReseller?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpenDetails,
  onBuyOrOrder,
  onAddToCart,
  isVip = false,
  isReseller = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddToCart) {
      onAddToCart(product);
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 1800);
    }
  };

  const isGadget = product.category === 'Gadget';
  const isSoftware = product.category === 'Software';
  const isCourse = product.category === 'Course';
  const isResource = product.category === 'Resource';
  const isVipEligible = isProductVipEligible(product);
  const isVipUnlocked = isVip && isVipEligible;

  // Reseller price & profit calculation
  const hasResellPrice = isReseller && typeof product.resellPrice === 'number' && product.resellPrice > 0;
  const activePrice = hasResellPrice ? product.resellPrice! : product.price;
  const originalPrice = hasResellPrice ? product.price : product.regularPrice;
  const profitAmount = hasResellPrice ? Math.max(0, product.price - product.resellPrice!) : 0;

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = buildProductShareUrl(product);
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPromoInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `🛍️ ${product.name}\n📂 Category: ${product.category}\n💰 Retail Price: ৳${product.price}\n🔥 Wholesale Reseller Price: ৳${product.resellPrice || product.price}\n✨ Reseller Profit: ৳${profitAmount}\n\nDescription:\n${product.description || 'Instant digital delivery product.'}`;
    navigator.clipboard.writeText(text);
    setCopiedPromo(true);
    setTimeout(() => setCopiedPromo(false), 2000);
  };

  return (
    <div
      id={`product-${product.id}`}
      onClick={() => onOpenDetails(product)}
      className={`bg-white rounded-xl sm:rounded-2xl border overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-full group cursor-pointer relative hover:-translate-y-1 ${
        isReseller
          ? 'border-slate-200/90 hover:border-emerald-500/60 hover:shadow-emerald-500/15'
          : isVipUnlocked
          ? 'border-amber-300 hover:border-amber-500/80 ring-1 ring-amber-200/50 hover:shadow-amber-500/15'
          : isVipEligible
          ? 'border-slate-200/90 hover:border-amber-400/60 hover:shadow-amber-500/10'
          : 'border-slate-200/90 hover:border-blue-500/40 hover:shadow-blue-500/10'
      }`}
    >
      {/* Pure Product Image (Clean Square Aspect Ratio) */}
      <div 
        onClick={(e) => {
          e.stopPropagation();
          onOpenDetails(product);
        }}
        className="relative aspect-square w-full bg-slate-900 overflow-hidden group/img cursor-pointer"
      >
        {/* Main Image with Smooth Zoom */}
        <img
          src={product.image?.trim() ? product.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
          onError={(e) => {
            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
          }}
        />

        {/* Top Left Badges */}
        {isReseller ? (
          <div
            className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white font-normal sm:font-bold text-[8px] sm:text-[10px] tracking-tight uppercase shadow-xs border border-emerald-300/80 ring-1 ring-black/10 select-none"
            title="Reseller Zone Wholesale Price"
          >
            <TrendingUp className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
            <span className="hidden xs:inline sm:inline">RESELLER ZONE</span>
            <span className="xs:hidden sm:hidden">RESELLER</span>
          </div>
        ) : isVipUnlocked ? (
          <div
            className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white font-normal sm:font-medium text-[8px] sm:text-[10px] tracking-tight uppercase shadow-xs border border-emerald-300 ring-1 ring-black/10 select-none"
            title="VIP Member: Lifetime Free Access Unlocked"
          >
            <Crown className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 fill-amber-300 text-amber-300 shrink-0" />
            <span>VIP UNLOCKED</span>
          </div>
        ) : isVipEligible ? (
          <div
            className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-normal sm:font-semibold text-[8px] sm:text-[10px] tracking-tight uppercase shadow-xs border border-amber-200/90 ring-1 ring-black/15 select-none"
            title="VIP-Eligible Product (Free for VIP Members)"
          >
            <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-slate-950 text-slate-950 shrink-0" />
            <span>VIP</span>
          </div>
        ) : null}

        {/* Top Right Category Badge */}
        <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 z-10 inline-flex items-center px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white font-normal sm:font-medium text-[8px] sm:text-[10px] tracking-tight uppercase border border-white/20 select-none">
          <span>{product.category}</span>
        </div>

        {/* Glass Light Sweep Effect on Hover */}
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none z-10" />
      </div>

      {/* Product Content */}
      <div className="p-2 sm:p-3.5 flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
        <div className="flex-1 flex flex-col">
          {/* Product Title */}
          <h4 className="font-bold text-slate-900 text-xs sm:text-base line-clamp-2 leading-tight sm:leading-snug group-hover:text-emerald-600 transition-colors mb-1 sm:mb-2">
            {product.name}
          </h4>

          {/* Pricing & Plan / Profit Details */}
          <div className="pt-0.5 mt-auto">
            <div className="flex items-center justify-between gap-1 min-h-[22px] sm:min-h-[28px] mb-1.5 sm:mb-2.5">
              <div className="flex items-baseline gap-1 sm:gap-1.5">
                {isVipUnlocked ? (
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <span className="text-[8px] sm:text-xs text-emerald-700 flex items-center gap-0.5 sm:gap-1 bg-emerald-50 px-1 sm:px-2 py-0.5 rounded-md border border-emerald-200/60 font-bangla font-normal sm:font-medium">
                      <Crown className="w-2 h-2 sm:w-3 sm:h-3 fill-amber-400 text-amber-500 shrink-0" />
                      <span className="font-normal text-[8px] sm:text-xs">VIP</span>
                    </span>
                    <span className="text-[9px] sm:text-xs text-slate-400 line-through decoration-rose-400/80 font-normal font-mono">
                      ৳ {product.price.toLocaleString()}
                    </span>
                  </div>
                ) : (
                  <>
                    <span className={`text-xs sm:text-lg font-bold tracking-normal whitespace-nowrap font-mono ${isReseller ? 'text-emerald-600' : 'text-red-600'}`}>
                      ৳ {activePrice.toLocaleString()}
                    </span>
                    {originalPrice && originalPrice > activePrice && (
                      <span className="text-[9px] sm:text-xs text-slate-400 line-through decoration-rose-400/80 decoration-1 font-normal whitespace-nowrap font-mono">
                        ৳ {originalPrice.toLocaleString()}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Plan Button / VIP Badge / Reseller Profit Badge */}
              {isReseller ? (
                <span className="inline-flex items-center gap-0.5 sm:gap-1 bg-amber-50 border border-amber-300/90 text-amber-900 font-normal sm:font-semibold text-[8px] sm:text-[10px] px-1 sm:px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                  <DollarSign className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-amber-600 shrink-0" />
                  <span>+৳{profitAmount}</span>
                </span>
              ) : isVipUnlocked ? (
                <span className="inline-flex items-center gap-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-normal sm:font-medium text-[8px] sm:text-[10px] px-1 sm:px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                  <Unlock className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-emerald-600 shrink-0" />
                  <span>Unlocked</span>
                </span>
              ) : isVipEligible ? (
                <span className="inline-flex items-center gap-0.5 bg-amber-50 border border-amber-300/80 text-amber-900 font-normal sm:font-medium text-[8px] sm:text-[10px] px-1 sm:px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                  <Crown className="w-2 h-2 sm:w-2.5 sm:h-2.5 fill-amber-500 text-amber-600 shrink-0" />
                  <span>VIP</span>
                </span>
              ) : (isSoftware || product.planType) ? (
                <span className="inline-flex items-center justify-center bg-rose-50 border border-rose-200 text-rose-700 font-normal sm:font-medium text-[8px] sm:text-[10px] px-1 sm:px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                  <span>{product.planType || 'Monthly'}</span>
                </span>
              ) : null}
            </div>

            {/* Action Buttons Toolbar - Compact on Mobile, Full size on Desktop */}
            <div className="flex items-center gap-1 sm:gap-1.5 w-full mt-auto pt-2">
              
              {/* Share / Copy Link Button */}
              <button
                type="button"
                onClick={handleCopyLink}
                title={copied ? 'Link Copied!' : 'Copy product link'}
                className="w-7 h-7 sm:w-10 sm:h-10 text-slate-400 hover:text-blue-600 bg-white hover:bg-blue-50/80 border border-slate-200/90 hover:border-blue-300 active:scale-90 transition-all cursor-pointer rounded-lg sm:rounded-xl shrink-0 flex items-center justify-center shadow-2xs group/copylink"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 animate-bounce" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover/copylink:scale-110 transition-transform" />
                )}
              </button>

              {/* Copy Promo Description / Add to Cart Button */}
              {isReseller ? (
                <button
                  type="button"
                  onClick={handleCopyPromoInfo}
                  title={copiedPromo ? 'প্রমো বিবরণ কপি হয়েছে!' : 'কপি বিবরণ (Copy Promo Info)'}
                  className={`w-7 h-7 sm:w-10 sm:h-10 transition-all active:scale-90 cursor-pointer rounded-lg sm:rounded-xl shrink-0 flex items-center justify-center border shadow-2xs group/copytext ${
                    copiedPromo
                      ? 'text-emerald-600 bg-emerald-50 border-emerald-300 ring-1 ring-emerald-200'
                      : 'text-slate-500 hover:text-emerald-600 bg-white hover:bg-emerald-50/80 border-slate-200/90 hover:border-emerald-300'
                  }`}
                >
                  {copiedPromo ? (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 animate-bounce" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover/copytext:scale-110 transition-transform" />
                  )}
                </button>
              ) : !isVipUnlocked ? (
                <button
                  type="button"
                  onClick={handleAddToCartClick}
                  title={addedToCart ? 'Selected!' : 'Select Product'}
                  className={`w-7 h-7 sm:w-10 sm:h-10 transition-all active:scale-90 cursor-pointer rounded-lg sm:rounded-xl shrink-0 flex items-center justify-center border shadow-2xs group/addcart ${
                    addedToCart
                      ? 'text-emerald-600 bg-emerald-50 border-emerald-300 ring-1 ring-emerald-200'
                      : 'text-slate-500 hover:text-amber-600 bg-white hover:bg-amber-50/80 border-slate-200/90 hover:border-amber-300'
                  }`}
                >
                  {addedToCart ? (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 animate-bounce" />
                  ) : (
                    <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover/addcart:scale-110 transition-transform" />
                  )}
                </button>
              ) : null}

              {/* Main Action CTA Button - ICON-FREE as requested */}
              {isVipUnlocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetails(product);
                  }}
                  className="flex-1 h-7 sm:h-10 min-w-0 px-1 sm:px-3 rounded-lg sm:rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-medium text-[9px] min-[360px]:text-[10px] sm:text-xs flex items-center justify-center shadow-sm hover:shadow-md cursor-pointer whitespace-nowrap active:scale-95 transition-all font-bangla"
                >
                  <span className="font-bold">Open Link</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBuyOrOrder(product);
                  }}
                  className={`flex-1 h-7 sm:h-10 min-w-0 px-1 sm:px-3 rounded-lg sm:rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center cursor-pointer relative overflow-hidden group shadow-sm hover:shadow-md whitespace-nowrap font-bangla ${
                    isCourse
                      ? 'bg-gradient-to-r from-[#C8FF01] via-[#d6ff29] to-[#b3e600] hover:brightness-105 text-slate-950 shadow-lime-400/20 border border-lime-400/80'
                      : isSoftware
                      ? 'bg-gradient-to-r from-[#D3003F] via-[#e61a53] to-[#b30033] hover:brightness-110 text-white shadow-rose-600/25 border border-rose-400/50'
                      : isResource
                      ? 'bg-gradient-to-r from-[#0E0055] via-[#1c0885] to-[#280cb0] hover:brightness-110 text-white shadow-indigo-950/30 border border-indigo-500/50'
                      : isGadget
                      ? 'bg-gradient-to-r from-[#FF0302] via-[#ff2e2d] to-[#d60000] hover:brightness-110 text-white shadow-red-600/25 border border-red-400/50'
                      : 'bg-gradient-to-r from-[#02C10D] via-[#03d60f] to-[#02a80b] hover:brightness-110 text-white shadow-emerald-600/25 border border-emerald-400/50'
                  }`}
                >
                  <span className="text-[9px] min-[360px]:text-[10px] sm:text-[12px] font-bold tracking-tight sm:tracking-wider uppercase">
                    {isCourse ? 'Join Now' : isSoftware ? 'Subscription' : isResource ? 'Download' : isGadget ? 'Order Now' : 'Buy Now'}
                  </span>
                </button>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
