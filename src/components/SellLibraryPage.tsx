import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ShoppingBag,
  Search,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
  Clock,
  DollarSign,
  AlertCircle,
  Tag
} from 'lucide-react';
import { SiteSettings, SellProductBuyingRate } from '../types';
import { SellProductDetailModal } from './SellProductDetailModal';
import {
  buildSellItemPath,
  extractIdFromSlug,
  parseCurrentRoute,
  updateBrowserPath,
} from '../utils/routes';

interface SellLibraryPageProps {
  settings: SiteSettings;
  onOpenSellModalWithProduct?: (product: SellProductBuyingRate) => void;
  onOpenGenericSellModal: () => void;
  onOpenSellerDashboard: () => void;
  onBackToShop: () => void;
}

export const SellLibraryPage: React.FC<SellLibraryPageProps> = ({
  settings,
  onOpenSellModalWithProduct,
  onOpenGenericSellModal,
  onOpenSellerDashboard,
  onBackToShop,
}) => {
  const sellSettings = settings.sellProductSettings || {
    enabled: true,
    notice: '',
    buyingRates: []
  };

  const allRates = useMemo(() => {
    return (sellSettings.buyingRates || []).filter((r) => r.isActive !== false);
  }, [sellSettings.buyingRates]);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<SellProductBuyingRate | null>(null);

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    allRates.forEach((r) => {
      if (r.category && r.category.trim()) {
        set.add(r.category.trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [allRates]);

  // Filtered rates
  const filteredRates = useMemo(() => {
    return allRates.filter((r) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        (r.category && r.category.trim().toLowerCase() === selectedCategory.toLowerCase());
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        r.accountType.toLowerCase().includes(query) ||
        (r.instructions && r.instructions.toLowerCase().includes(query)) ||
        (r.category && r.category.toLowerCase().includes(query)) ||
        (r.description && r.description.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [allRates, selectedCategory, searchQuery]);

  // Auto-open specific Sell Item when visited via /sell-zone/<slug--id> or legacy ?sellItem=id
  useEffect(() => {
    if (allRates.length === 0) return;
    const parsed = parseCurrentRoute();
    const targetKey = parsed.type === 'sell-zone' ? parsed.itemKey : undefined;
    if (targetKey) {
      const extractedId = extractIdFromSlug(targetKey);
      const found = allRates.find((r) => r.id === extractedId || r.id === targetKey);
      if (found) {
        setSelectedDetailProduct(found);
      }
    }
  }, [allRates]);

  const handleProductClick = (product: SellProductBuyingRate) => {
    setSelectedDetailProduct(product);
    updateBrowserPath(buildSellItemPath(product), false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20 selection:bg-blue-500 selection:text-white font-sans">
      {/* Top Banner Header - Light Theme Hero */}
      <div className="relative overflow-hidden bg-gradient-to-b from-slate-100 via-white to-blue-50/50 border-b border-slate-200/80 pt-6 pb-10 px-4 sm:px-6 lg:px-8">
        {/* Glow Effects Background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-80 bg-gradient-to-r from-blue-400/10 via-indigo-400/15 to-blue-400/10 blur-3xl pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto relative z-10 space-y-5">
          {/* Top Bar Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={onBackToShop}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 font-bold text-xs border border-slate-200 shadow-2xs transition-all cursor-pointer active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-blue-600" />
              <span>Back to Shop</span>
            </button>

            <button
              onClick={onOpenSellerDashboard}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white border border-red-500 font-bold text-xs transition-all cursor-pointer shadow-md shadow-red-600/20 active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>Seller Dashboard</span>
            </button>
          </div>

          {/* Hero Main Header Card */}
          <div className="text-center max-w-3xl mx-auto space-y-2.5 pt-2">
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Quickify Sell Library
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed max-w-2xl mx-auto">
              যে যে অ্যাকাউন্ট বা ডিজিটাল সার্ভিস আমরা কিনি, তা কার্ড আকারে নিচে দেওয়া রয়েছে। পছন্দমতো কার্ডের{' '}
              <span className="text-emerald-700 font-bold">"Sell Zone"</span> বাটনে ক্লিক করে সরাসরি আমাদের কাছে বিক্রি করে টাকা নিন।
            </p>
          </div>



          {/* Quick Stats Rectangular White Shapes */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold text-slate-800">
            <span className="bg-white/95 border border-slate-200/90 px-4 py-2 rounded-lg flex items-center gap-2 shadow-2xs hover:shadow-xs transition-all">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>ইনস্ট্যান্ট রিভিউ (১-২ ঘণ্টা)</span>
            </span>
            <span className="bg-white/95 border border-slate-200/90 px-4 py-2 rounded-lg flex items-center gap-2 shadow-2xs hover:shadow-xs transition-all">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>১০০% সিকিউর্ড পেমেন্ট</span>
            </span>
            <span className="bg-white/95 border border-slate-200/90 px-4 py-2 rounded-lg flex items-center gap-2 shadow-2xs hover:shadow-xs transition-all">
              <DollarSign className="w-4 h-4 text-blue-600 shrink-0" />
              <span>সেরা ক্রয় মূল্য (Market Best Rates)</span>
            </span>
          </div>

        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {/* Sell Library Product Cards Grid (Matching Home Library ProductCard.tsx design exactly) */}
        <div>
          {filteredRates.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredRates.map((product, idx) => {
                const fallbackImg =
                  'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=600&q=80';
                const cardImg = product.image?.trim() ? product.image : fallbackImg;

                return (
                  <motion.div
                    key={`${product.id}-${idx}`}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => handleProductClick(product)}
                    className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group cursor-pointer relative hover:-translate-y-1 hover:border-blue-500/50"
                  >
                    {/* Square Product Image Container (Identical to Home Library ProductCard) */}
                    <div className="relative aspect-square w-full bg-slate-900 overflow-hidden group/img">
                      <img
                        src={cardImg}
                        alt={product.accountType}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = fallbackImg;
                        }}
                      />

                      {/* Category Badge Top Left */}
                      {product.category && (
                        <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-semibold text-[10px] sm:text-[11px] tracking-wider uppercase shadow-sm">
                          <Tag className="w-3 h-3 shrink-0" />
                          <span>{product.category}</span>
                        </div>
                      )}

                      {/* Glass Light Sweep Effect on Hover */}
                      <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none z-10" />
                    </div>

                    {/* Product Content Body (Clean & Compact matching Home Library) */}
                    <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
                      <div>
                        {/* Title */}
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug mb-1">
                          {product.accountType}
                        </h3>

                        {/* Buying Rate Display */}
                        <div className="pt-0.5">
                          <div className="flex items-center justify-between gap-1.5 min-h-[28px] mb-2.5">
                            <div className="flex items-baseline gap-1">
                              <span className="text-sm sm:text-base font-bold text-blue-600 tracking-normal whitespace-nowrap font-mono">
                                {product.ratePerAccount > 0 ? `৳ ${product.ratePerAccount.toLocaleString()}` : 'আলোচনা সাপেক্ষে'}
                              </span>
                            </div>

                            <span className="inline-flex items-center justify-center bg-blue-50 border border-blue-200 text-blue-800 font-semibold text-[10px] px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                              <span>{product.unitName || 'প্রতি পিস'}</span>
                            </span>
                          </div>

                          {/* CTA Button: Sell Product */}
                          <div className="w-full">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleProductClick(product);
                              }}
                              className="w-full h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-emerald-600/25 border border-emerald-500 transition-all duration-200 active:scale-95 cursor-pointer shadow-sm hover:shadow-md uppercase tracking-wider font-bangla"
                            >
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Sell Zone</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1 shrink-0 opacity-80" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            /* Empty State */
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-md mx-auto space-y-3 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">কোনো আইটেম পাওয়া যায়নি</h3>
                <p className="text-xs text-slate-500 mt-1">
                  আপনার অনুসন্ধানের সাথে মিল রেখে কোনো সেল প্রোডাক্ট পাওয়া যায়নি।
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded-xl cursor-pointer shadow-xs transition-all"
              >
                ফিল্টার রিসেট করুন
              </button>
            </div>
          )}
        </div>



      </div>
      {/* Quick View Detail Modal for Sell Library Items */}
      {selectedDetailProduct && (
        <SellProductDetailModal
          product={selectedDetailProduct}
          allRates={allRates}
          settings={settings}
          onClose={() => {
            setSelectedDetailProduct(null);
            updateBrowserPath('/sell-zone', false);
          }}
          onOpenSellModal={(prod) => {
            setSelectedDetailProduct(null);
            updateBrowserPath('/sell-zone', false);
            if (onOpenSellModalWithProduct) {
              onOpenSellModalWithProduct(prod);
            } else {
              onOpenGenericSellModal();
            }
          }}
        />
      )}
    </div>
  );
};

