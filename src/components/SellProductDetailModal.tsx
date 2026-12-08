import React, { useState, useEffect, useRef } from 'react';
import { SellProductBuyingRate, SiteSettings } from '../types';
import { buildSellItemShareUrl } from '../utils/routes';
import {
  X,
  Share2,
  Check,
  Tag,
  ShoppingBag,
  ArrowLeft,
  ArrowDown,
  Maximize2,
  Copy,
  ArrowRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface SellProductDetailModalProps {
  product: SellProductBuyingRate | null;
  allRates?: SellProductBuyingRate[];
  settings: SiteSettings;
  onClose: () => void;
  onOpenSellModal: (product: SellProductBuyingRate) => void;
}

export const SellProductDetailModal: React.FC<SellProductDetailModalProps> = ({
  product: initialProduct,
  allRates = [],
  settings,
  onClose,
  onOpenSellModal,
}) => {
  const [activeProduct, setActiveProduct] = useState<SellProductBuyingRate | null>(initialProduct);
  const [copied, setCopied] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  const topContainerRef = useRef<HTMLDivElement>(null);
  const actionSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveProduct(initialProduct);
  }, [initialProduct]);

  useEffect(() => {
    if (activeProduct) {
      if (topContainerRef.current) {
        topContainerRef.current.scrollTop = 0;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeProduct]);

  if (!activeProduct) return null;

  const product = activeProduct;
  const fallbackImg =
    'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80';
  const cardImg = product.image?.trim() ? product.image : fallbackImg;

  // Other items from sell library
  const otherRates = allRates.filter((r) => r.id !== product.id && r.isActive !== false);

  const handleCopyLink = () => {
    const url = buildSellItemShareUrl(product);
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      ref={topContainerRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-white flex flex-col min-h-screen animate-fade-in font-sans"
    >
      {/* Top Navigation Header Bar */}
      <header className="sticky top-0 z-40 bg-white text-slate-800 border-b border-slate-200 shadow-xs px-3 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Back Button */}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer shadow-xs active:scale-95 border border-slate-200"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600" />
            <span>Back</span>
          </button>

          {/* Page Title / Brand */}
          <div className="flex items-center gap-2 truncate">
            <img
              src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
              alt={`${settings.websiteName || 'Store'} Logo`}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover bg-white border border-slate-200/80 shrink-0"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/quickify_logo.svg';
              }}
            />
            <span className="font-semibold text-base sm:text-lg text-slate-800 truncate tracking-tight font-bangla">
              {settings.websiteName || 'Quickify'} Sell Library
            </span>
          </div>

          {/* Action Tools */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
              title="Share Link"
            >
              {copied ? <Check className="w-4 h-4 text-blue-600" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
              title="Close View"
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
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold px-3 py-1 rounded-xl shadow-md border border-white/20 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-200" />
                  <span>OFFICIAL BUYING ITEM</span>
                </div>

                <div className="bg-slate-900/90 backdrop-blur-md text-white text-xs font-medium px-3 py-1 rounded-xl border border-slate-700 shadow-md flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-blue-400" />
                  <span>{product.category || 'Account Sell'}</span>
                </div>
              </div>

              {/* Center Main Product Image (1:1 Square Ratio) */}
              <div
                className="relative z-10 py-2 sm:py-3 flex items-center justify-center my-auto cursor-zoom-in w-full"
                onClick={() => setShowLightbox(true)}
              >
                <div className="w-full max-w-[360px] sm:max-w-[440px] aspect-square relative rounded-2xl overflow-hidden shadow-2xl border border-slate-200/90 bg-white flex items-center justify-center group/img">
                  <img
                    src={cardImg}
                    alt={product.accountType}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = fallbackImg;
                    }}
                  />
                </div>
              </div>

              {/* CTA Action Button directly under Product Image */}
              <div className="relative z-10 pt-1 pb-2 flex justify-center w-full">
                <button
                  type="button"
                  onClick={() => {
                    actionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="w-full max-w-[360px] sm:max-w-[420px] h-11 sm:h-12 font-bold text-xs sm:text-sm px-5 rounded-xl transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 shadow-blue-600/20 tracking-wider uppercase font-bangla"
                >
                  <span>Sell Zone</span>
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

          {/* 2. Account Type Title & Rate Display */}
          <div className="p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-600 font-medium font-bangla">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>100% Verified Buying Rate & Instant Review</span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 leading-snug font-bangla">
              {product.accountType}
            </h1>

            {/* Price & Unit Badge */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl md:text-4xl font-bold text-blue-600 tracking-normal font-sans">
                  {product.ratePerAccount > 0 ? `৳ ${product.ratePerAccount.toLocaleString()}` : 'আলোচনা সাপেক্ষে'}
                </span>
              </div>

              <div className="inline-flex items-center justify-center bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-xs sm:text-sm px-3.5 py-1.5 rounded-full font-bangla">
                <span>{product.unitName || 'প্রতি পিস'}</span>
              </div>
            </div>
          </div>

          {/* 3. Instructions & Requirements Section */}
          {(product.instructions || product.description || (product.requirements && product.requirements.length > 0)) && (
            <div className="p-4 sm:p-6 space-y-3 bg-slate-50/50">
              <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wider font-bangla">
                <span>বিক্রয়ের শর্তাবলী</span>
              </h4>

              {product.instructions && (
                <div className="p-3 bg-blue-50/90 border border-blue-200 rounded-xl text-xs sm:text-sm text-blue-900 font-medium leading-relaxed font-bangla">
                  {product.instructions}
                </div>
              )}

              {product.description && (
                <div className="text-slate-700 font-normal text-sm leading-relaxed whitespace-pre-line font-bangla">
                  {product.description}
                </div>
              )}

              {product.requirements && product.requirements.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs font-bold text-slate-800 block">আবশ্যক শর্তাবলী:</span>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 font-bangla">
                    {product.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* 4. Action Buttons Bar */}
          <div ref={actionSectionRef} className="p-4 sm:p-5 space-y-3 bg-white">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSellModal(product);
              }}
              className="w-full h-12 sm:h-14 font-bold text-sm sm:text-base px-6 rounded-xl sm:rounded-2xl transition-all duration-200 active:scale-98 flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:brightness-110 text-white shadow-red-600/25 border border-red-500 uppercase tracking-wider font-bangla"
            >
              <ShoppingBag className="w-5 h-5 shrink-0" />
              <span>Payment Request</span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>

            {/* Copy Product Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full h-11 sm:h-12 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-medium px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap font-bangla"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-blue-600" /> Link Copied!
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-slate-600" /> Copy Item Link
                </>
              )}
            </button>
          </div>

        </div>
      </main>

      {/* Other Sell Items Section at Bottom */}
      {otherRates.length > 0 && (
        <section className="w-full bg-white py-8 px-3 sm:px-6 lg:px-10 mt-auto border-t border-slate-100">
          <div className="max-w-[1500px] mx-auto space-y-6">
            <div className="border-b border-slate-200/60 pb-4">
              <div className="space-y-1">
                <h3 className="text-lg sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <span>অন্যান্য সেল প্রোডাক্ট সমূহ (Other Sell Items)</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  যেকোনো আইটেমে ক্লিক করে রেইট বিবরণী দেখুন অথবা সরাসরি জমা দিন
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {otherRates.map((rateItem, idx) => {
                const itemImg = rateItem.image?.trim() ? rateItem.image : fallbackImg;
                return (
                  <div
                    key={`${rateItem.id}-${idx}`}
                    onClick={() => setActiveProduct(rateItem)}
                    className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group cursor-pointer relative hover:-translate-y-1 hover:border-blue-500/50"
                  >
                    <div className="relative aspect-square w-full bg-slate-900 overflow-hidden">
                      <img
                        src={itemImg}
                        alt={rateItem.accountType}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = fallbackImg;
                        }}
                      />
                      {rateItem.category && (
                        <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-semibold text-[10px] sm:text-[11px] uppercase shadow-sm">
                          <Tag className="w-3 h-3 shrink-0" />
                          <span>{rateItem.category}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug mb-1">
                          {rateItem.accountType}
                        </h3>

                        <div className="pt-0.5">
                          <div className="flex items-center justify-between gap-1.5 min-h-[28px] mb-2.5">
                            <span className="text-sm sm:text-base font-bold text-blue-600 font-mono">
                              {rateItem.ratePerAccount > 0 ? `৳ ${rateItem.ratePerAccount.toLocaleString()}` : 'আলোচনা সাপেক্ষে'}
                            </span>
                            <span className="bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-[10px] px-2 py-0.5 rounded-md">
                              {rateItem.unitName || 'প্রতি পিস'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveProduct(rateItem);
                            }}
                            className="w-full h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm uppercase tracking-wider font-bangla"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                            <span>Quick View</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Full-Screen Lightbox Image Overlay */}
      {showLightbox && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
          onClick={() => setShowLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setShowLightbox(false)}
            className="absolute top-4 right-4 bg-slate-800/80 hover:bg-slate-700 text-white p-2 rounded-full border border-slate-600 transition-colors z-70 cursor-pointer"
            title="Close Lightbox"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="relative max-w-4xl max-h-[90vh] flex items-center justify-center p-2" onClick={(e) => e.stopPropagation()}>
            <img
              src={cardImg}
              alt={product.accountType}
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full object-contain rounded-xl shadow-2xl border border-slate-800"
              onError={(e) => {
                (e.target as HTMLImageElement).src = fallbackImg;
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
