import React, { useState, useMemo } from 'react';
import {
  Crown,
  Search,
  BookOpen,
  Layers,
  FileText,
  Laptop,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';
import { Product, SiteSettings, VipMember, isProductVipEligible } from '../types';
import { UserProfile } from './SideDrawer';
import { isUserVip, getVipMembers } from '../services/storage';
import { ProductCard } from './ProductCard';

interface VipLibraryPageProps {
  products: Product[];
  settings: SiteSettings;
  currentUser: UserProfile | null;
  vipMembers?: VipMember[];
  onBackToShop: () => void;
  onOpenProductDetails: (product: Product) => void;
  onOpenCheckout: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
  onOpenVipModal: () => void;
  isVip?: boolean;
}

export const VipLibraryPage: React.FC<VipLibraryPageProps> = ({
  products,
  settings,
  currentUser,
  vipMembers,
  onBackToShop,
  onOpenProductDetails,
  onOpenCheckout,
  onAddToCart,
  onOpenVipModal,
  isVip: propIsVip,
}) => {
  const [selectedVipCategory, setSelectedVipCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeVipMembers = Array.isArray(vipMembers) ? vipMembers : (getVipMembers() || []);
  const isVipUser = propIsVip ?? isUserVip(currentUser?.email, activeVipMembers);

  // Filter VIP Eligible products
  const vipEligibleProducts = useMemo(() => {
    return products.filter((p) => p.isActive !== false && isProductVipEligible(p));
  }, [products]);

  // Filter products by selected category and search query
  const filteredVipProducts = useMemo(() => {
    return vipEligibleProducts.filter((p) => {
      const matchesCat =
        selectedVipCategory === 'All' || p.category === selectedVipCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q));

      return matchesCat && matchesSearch;
    });
  }, [vipEligibleProducts, selectedVipCategory, searchQuery]);

  return (
    <div id="vip-library-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 font-sans animate-fade-in">
      
      {/* Top Breadcrumb & Return to Main Shop Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200/90 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition-all cursor-pointer active:scale-95 font-bangla shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-amber-600" />
          <span>মেইন প্রোডাক্ট শপে ফিরুন</span>
        </button>

        <div className="inline-flex items-center gap-1.5 bg-amber-100/80 border border-amber-300 text-amber-900 text-xs font-bold px-3 py-1 rounded-full font-bangla">
          <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
          <span>Vip Member Products</span>
        </div>
      </div>

      {/* 👑 VIP HERO showcase BANNER */}
      <div className="bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 rounded-3xl p-5 sm:p-8 text-slate-950 shadow-md border border-amber-300 relative overflow-hidden">
        {/* Golden Watermark */}
        <div className="absolute -right-6 -bottom-6 text-black/10 pointer-events-none">
          <Crown className="w-48 h-48 sm:w-56 sm:h-56" />
        </div>

        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-black/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black text-slate-950 uppercase tracking-wider border border-black/10">
            <Crown className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
            <span>VIP MEMBER PRODUCTS</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-950 tracking-tight leading-tight font-sans">
                Vip Member Products
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-slate-900/90 mt-1.5 max-w-2xl leading-relaxed font-bangla">
                {isVipUser ? (
                  <>
                    স্বাগতম {currentUser?.name || currentUser?.email || 'VIP Member'}! Course, Resource ও eBook ক্যাটাগরির সমস্ত প্রোডাক্ট আপনার জন্য আজীবনের জন্য ১০০% ফ্রি আনলকড। যেকোনো প্রোডাক্টে ক্লিক করে ১-ক্লিকে ড্রাইভ অ্যাক্সেস উপভোগ করুন।
                  </>
                ) : (
                  <>
                    Course, Resource ও eBook ক্যাটাগরির সমস্ত ডিজিটাল প্রোডাক্ট VIP সদস্যদের জন্য ১০০% ফ্রি আনলকড। এখনই VIP মেম্বারশিপ নিয়ে আনলিমিটেড ড্রাইভ এক্সেস উপভোগ করুন!
                  </>
                )}
              </p>
            </div>

            {!isVipUser && (
              <button
                type="button"
                onClick={onOpenVipModal}
                className="bg-slate-950 hover:bg-black text-amber-300 font-extrabold text-xs sm:text-sm px-5 py-3 rounded-2xl shadow-lg transition-all flex items-center gap-2 shrink-0 cursor-pointer active:scale-95 font-bangla border border-amber-400/40"
              >
                <Crown className="w-4 h-4 fill-amber-300 shrink-0" />
                <span>VIP মেম্বারশিপ নিন (৳{settings.vipPlan?.price || 999})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Tabs + Search Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar w-full sm:w-auto shrink-0">
            {[
              { label: 'All Products', value: 'All', icon: Crown },
              { label: 'Course', value: 'Course', icon: BookOpen },
              { label: 'Resource', value: 'Resource', icon: Layers },
              { label: 'eBook', value: 'eBook', icon: FileText },
              { label: 'Software', value: 'Software', icon: Laptop }
            ].map((tab, tabIdx) => {
              const Icon = tab.icon;
              const isSelected = selectedVipCategory === tab.value;
              return (
                <button
                  key={`vip-cat-${tab.value}-${tabIdx}`}
                  type="button"
                  onClick={() => setSelectedVipCategory(tab.value)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0 font-bangla ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-sm border border-amber-400'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isSelected ? 'fill-slate-950' : ''}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="VIP ড্রাইভ লিংক বা কোর্স সার্চ..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-bangla"
            />
          </div>

        </div>
      </div>

      {/* 📦 VIP PRODUCTS LIBRARY GRID (100% IDENTICAL TO QUICKIFY PRODUCTS LIBRARY) */}
      {filteredVipProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
          {filteredVipProducts.map((product, idx) => (
            <ProductCard
              key={`vip-library-prod-${product.id}-${idx}`}
              product={product}
              onOpenDetails={onOpenProductDetails}
              onBuyOrOrder={(p) => {
                if (isVipUser) {
                  onOpenProductDetails(p);
                } else {
                  onOpenCheckout(p);
                }
              }}
              onAddToCart={onAddToCart}
              isVip={isVipUser}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs max-w-md mx-auto space-y-3 font-bangla">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">কোনো VIP ড্রাইভ লিংক পাওয়া যায়নি!</h3>
          <p className="text-xs text-slate-500">
            অন্য ক্যাটাগরি বা সার্চ কিওয়ার্ড ব্যবহার করে চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedVipCategory('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-xs cursor-pointer hover:bg-amber-600"
          >
            ফিল্টার রিসেট করুন
          </button>
        </div>
      )}

    </div>
  );
};
