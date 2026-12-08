import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { MerchantProfile, Product, SiteSettings, CategoryType, CATEGORIES } from '../types';
import { getMerchantSettings } from '../services/storage';
import { ProductCard } from './ProductCard';
import { CategoryFilter } from './CategoryFilter';
import { GreenVerifyBadge } from './GreenVerifyBadge';
import { OfficialFacebookLogo } from './OfficialFacebookLogo';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  ArrowLeft,
  Search,
  Store,
  CheckCircle2,
  Phone,
  Facebook,
  ShoppingBag,
  Package,
  Calendar,
  ShieldCheck,
  AlertCircle,
  QrCode,
  Download,
  X
} from 'lucide-react';

interface MerchantStorePageProps {
  merchant: MerchantProfile;
  products: Product[];
  settings: SiteSettings;
  onBackToShop: () => void;
  onOpenProductDetails: (product: Product) => void;
  onBuyOrOrder: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  isVip?: boolean;
  isOwnerAdmin?: boolean;
}

export const MerchantStorePage: React.FC<MerchantStorePageProps> = ({
  merchant,
  products,
  settings,
  onBackToShop,
  onOpenProductDetails,
  onBuyOrOrder,
  onAddToCart,
  isVip = false,
  isOwnerAdmin = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showQrModal, setShowQrModal] = useState(false);
  const merchantSettings = useMemo(() => getMerchantSettings(), []);

  const activeQrCode = merchant.paymentQrCodeUrl || merchant.paymentSettings?.qrCodeUrl || '';

  // Filter products owned by this merchant
  const merchantProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.isActive === false) return false;
      return p.merchantId === merchant.id || p.merchantId === merchant.userEmail;
    });
  }, [products, merchant]);

  // Total sales count for this merchant
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: merchantProducts.length };
    merchantProducts.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [merchantProducts]);

  // Filtered products list for shop
  const filteredProducts = useMemo(() => {
    return merchantProducts
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
      })
      .sort((a, b) => {
        const isAActive = Boolean(a.isBoosted && (!a.boostExpiresAt || new Date(a.boostExpiresAt) > new Date()));
        const isBActive = Boolean(b.isBoosted && (!b.boostExpiresAt || new Date(b.boostExpiresAt) > new Date()));
        if (isAActive && !isBActive) return -1;
        if (!isAActive && isBActive) return 1;
        return 0;
      });
  }, [merchantProducts, searchQuery]);

  const websiteWhatsapp = (settings.socialLinks?.whatsapp || merchant.whatsapp || '8801875772983').replace(/[^0-9]/g, '');
  const formattedJoinedDate = merchant.createdAt
    ? new Date(merchant.createdAt).toLocaleDateString('bn-BD', {
        year: 'numeric',
        month: 'long'
      })
    : 'সম্প্রতি';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16">
      {/* Top Header Bar */}
      <div className="sticky top-0 z-40 bg-white/95 text-slate-800 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <button
            onClick={onBackToShop}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-200/80 shrink-0 font-sans"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
            <span>Back To Shop</span>
          </button>
        </div>
      </div>

      {/* Merchant Hero Banner & Profile Header */}
      <div className="relative text-slate-900 bg-gradient-to-br from-white via-slate-50/90 to-purple-50/40 border-b border-slate-200/80 overflow-hidden transition-colors duration-300 shadow-2xs">
        {/* Background decorative elements */}
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#a855f7_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />
        <div className="absolute -top-12 -right-12 w-96 h-96 bg-purple-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-80 h-80 bg-blue-200/30 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 relative z-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-center justify-between gap-3 text-left">
            {/* Merchant Identity Card: Logo on left, Name & Bio on right */}
            <div className="flex flex-row items-center sm:items-center gap-3.5 sm:gap-5 min-w-0 w-full sm:w-auto flex-1">
              {/* Merchant Store Logo with Glowing Ring */}
              <div className="relative group shrink-0">
                <div className="profile-logo-outer-circle w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full bg-white border-[3px] border-white shadow-md flex items-center justify-center shrink-0 overflow-hidden group-hover:scale-105 transition-transform duration-300 ring-4 ring-purple-100">
                  {merchant.logoUrl?.trim() ? (
                    <img
                      src={merchant.logoUrl}
                      alt={merchant.pageName}
                      className="profile-logo-round w-full h-full object-cover rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Store className="w-7 h-7 sm:w-9 sm:h-9 text-purple-600" />
                  )}
                </div>
              </div>

              {/* Merchant Details: Name on right of logo, Bio below name */}
              <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-xl md:text-2xl font-black font-merchant-title-premium tracking-tight drop-shadow-xs">
                    {merchant.pageName}
                  </h1>

                  {/* Icon Only Green Verified Badge */}
                  {merchant.isGreenVerified && (
                    <GreenVerifyBadge size="lg" />
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-600 font-medium font-bangla max-w-xl line-clamp-2">
                  {(merchantSettings.merchantStoreTagline || 'Quickify প্ল্যাটফর্মের অফিসিয়াল সার্ভিস পার্টনার ও এজেন্ট স্টোর')
                    .replace(/মার্চেন্ট/g, 'এজেন্ট')
                    .replace(/\bMerchant\b/g, 'Agent')}
                </p>

                {/* Stats Bar (Visible only to Owner Admin) */}
                {isOwnerAdmin && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <div className="bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-200/80 text-[11px] font-bold text-slate-700 shadow-2xs flex items-center gap-1">
                      <Package className="w-3 h-3 text-purple-600" />
                      <span>{merchantProducts.length} টি প্রোডাক্ট</span>
                    </div>

                    <div className="bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-200/80 text-[11px] font-bold text-slate-700 shadow-2xs flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-500" />
                      <span>যোগদান: {formattedJoinedDate}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Merchant Direct Contact Actions - WhatsApp & Facebook Side-by-Side (One Line, Centered) */}
            <div className="flex flex-row items-center justify-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto flex-nowrap -mt-0.5 sm:mt-0">
              {/* Website Official WhatsApp Button */}
              <a
                href={`https://wa.me/${websiteWhatsapp}?text=${encodeURIComponent(`হ্যালো Quickify! আমি ${merchant.pageName} এজেন্ট স্টোর ব্রাউজ করছি।`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:brightness-110 text-white font-extrabold text-xs px-3.5 sm:px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-emerald-600/25 hover:shadow-emerald-600/40 hover:scale-102 transition-all active:scale-95 cursor-pointer border border-emerald-400/60 whitespace-nowrap"
                title="Quickify - অফিশিয়াল হোয়াটসঅ্যাপে সাপোর্ট মেসেজ দিন"
              >
                <WhatsAppIcon className="w-4 h-4 text-white shrink-0" />
                <span>Quickify Support</span>
              </a>

              {/* Merchant Facebook Page Button */}
              <a
                href={
                  merchant.facebookPageUrl?.trim()
                    ? (merchant.facebookPageUrl.startsWith('http') ? merchant.facebookPageUrl : `https://${merchant.facebookPageUrl}`)
                    : `https://www.facebook.com/search/top?q=${encodeURIComponent(merchant.pageName)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:brightness-110 text-white font-extrabold text-xs px-3.5 sm:px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 hover:scale-102 transition-all active:scale-95 cursor-pointer border border-blue-400/60 whitespace-nowrap"
                title={`${merchant.pageName} - ফেসবুক পেজে প্রবেশ করুন`}
              >
                <OfficialFacebookLogo className="w-4 h-4 shrink-0" />
                <span>{merchant.pageName} Page</span>
              </a>

              {/* Merchant Payment QR Code Scan Button */}
              {activeQrCode && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="bg-slate-900 hover:bg-purple-950 text-white font-extrabold text-xs px-3 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer border border-purple-500/50 whitespace-nowrap"
                  title={`${merchant.pageName} - পেমেন্ট করার QR কোড স্ক্যান করুন`}
                >
                  <QrCode className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="hidden sm:inline">QR Code</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area - Digital Guru Product Library Style */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        


        {/* Section Heading & Search Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2 font-bangla">
            <ShoppingBag className="w-5 h-5 text-purple-600" />
            <span>Products</span>
          </h2>

          {/* Search Box */}
          <div className="relative max-w-sm w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="প্রোডাক্ট ফিল্টার করুন..."
              className="w-full bg-white text-slate-900 text-xs sm:text-sm placeholder:text-slate-400 pl-9 pr-8 py-2 rounded-xl border border-slate-300 focus:outline-none focus:border-purple-600 shadow-2xs font-bangla"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Digital Guru Product Library Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
            {filteredProducts.map((product, idx) => (
              <ProductCard
                key={`mstore-prod-${product.id}-${idx}`}
                product={product}
                onOpenDetails={onOpenProductDetails}
                onBuyOrOrder={onBuyOrOrder}
                onAddToCart={onAddToCart}
                isVip={isVip}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center my-8 shadow-xs max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base font-bangla">কোনো এজেন্ট প্রোডাক্ট পাওয়া যায়নি!</h3>
            <p className="text-xs text-slate-500 font-bangla">
              অন্য কোনো ক্যাটাগরি বা সার্চ কিওয়ার্ড ব্যবহার করে চেষ্টা করুন।
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="bg-purple-600 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-purple-700 transition-colors cursor-pointer"
            >
              সকল প্রোডাক্ট দেখুন
            </button>
          </div>
        )}
      </main>

      {/* 📱 Merchant Payment QR Code Scan Modal */}
      {showQrModal && activeQrCode && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-purple-200 relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 pt-1">
              <div className="inline-flex p-3 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 mb-1">
                <QrCode className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-900 font-bangla">
                {merchant.pageName} — Scan & Pay
              </h3>
              <p className="text-xs text-slate-500 font-bangla">
                বিকাশ, নগদ বা ব্যাংক অ্যাপ দিয়ে QR কোড স্ক্যান করে পেমেন্ট করুন
              </p>
            </div>

            {/* High Resolution QR Code Image Display */}
            <div className="bg-white p-4 rounded-2xl border-2 border-purple-300 shadow-md inline-block max-w-[240px] mx-auto relative group">
              <img
                src={activeQrCode}
                alt={`${merchant.pageName} Payment QR Code`}
                className="w-full h-auto object-contain rounded-lg"
              />
            </div>

            {/* Payment Numbers if available */}
            {merchant.paymentSettings && (
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs space-y-1.5 text-left font-mono">
                {merchant.paymentSettings.bkash && (
                  <div className="flex justify-between font-bold text-slate-800">
                    <span className="text-pink-600">bKash:</span>
                    <span>{merchant.paymentSettings.bkash}</span>
                  </div>
                )}
                {merchant.paymentSettings.nagad && (
                  <div className="flex justify-between font-bold text-slate-800">
                    <span className="text-orange-600">Nagad:</span>
                    <span>{merchant.paymentSettings.nagad}</span>
                  </div>
                )}
                {merchant.paymentSettings.rocket && (
                  <div className="flex justify-between font-bold text-slate-800">
                    <span className="text-purple-600">Rocket:</span>
                    <span>{merchant.paymentSettings.rocket}</span>
                  </div>
                )}
                {merchant.paymentSettings.upay && (
                  <div className="flex justify-between font-bold text-slate-800">
                    <span className="text-amber-600">Upay:</span>
                    <span>{merchant.paymentSettings.upay}</span>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer uppercase tracking-wider"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
