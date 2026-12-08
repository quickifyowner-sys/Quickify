import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  X,
  ExternalLink,
  Copy,
  Check,
  Download,
  Search,
  BookOpen,
  Laptop,
  Layers,
  FileText,
  ShieldCheck,
  FolderOpen,
  ArrowRight,
  Info,
  CheckCircle2
} from 'lucide-react';
import { Product, CategoryType, isProductVipEligible } from '../types';
import { getSettings } from '../services/storage';

interface VipDeliveryLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  isVip?: boolean;
  onOpenProductDetails?: (product: Product) => void;
  onOpenVipModal?: () => void;
}

export const VipDeliveryLinksModal: React.FC<VipDeliveryLinksModalProps> = ({
  isOpen,
  onClose,
  products,
  isVip = false,
  onOpenProductDetails,
  onOpenVipModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  // Filter only VIP eligible categories: Course, Resource, eBook (Software and Gadget are not included)
  const vipEligibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      return isProductVipEligible(p);
    });
  }, [products]);

  const filteredProducts = useMemo(() => {
    return vipEligibleProducts.filter((p) => {
      const matchesSearch =
        !searchTerm.trim() ||
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCat =
        selectedCategory === 'ALL' ||
        p.category.toUpperCase() === selectedCategory.toUpperCase();

      return matchesSearch && matchesCat;
    });
  }, [vipEligibleProducts, searchTerm, selectedCategory]);

  const handleCopyLink = (link: string, id: string) => {
    navigator.clipboard.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyAllLinks = () => {
    const lines = filteredProducts.map((p, idx) => {
      const link = p.driveLink || p.deliveryItems?.[0] || 'ড্রাইভ লিংক প্রস্তুত হচ্ছে...';
      return `${idx + 1}. [${p.category}] ${p.name}\n   🔗 লিংক: ${link}`;
    });
    const content = `👑 QUICKIFY VIP UNLOCKED DELIVERY LINKS (${filteredProducts.length} Products)\n\n` + lines.join('\n\n');
    navigator.clipboard.writeText(content);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl relative border border-amber-300/80 flex flex-col max-h-[90vh]">
        
        {/* Top Header */}
        <div className="relative bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 text-slate-950 p-5 sm:p-6 shrink-0 overflow-hidden shadow-md">
          {/* Decorative Crown */}
          <div className="absolute -right-6 -bottom-6 text-black/10 pointer-events-none">
            <Crown className="w-40 h-40" />
          </div>

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-black/15 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-black/10 text-slate-950 mb-1.5 font-sans">
                <span>VIP Member Products</span>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-950 tracking-tight font-sans">
                Vip Member Products
              </h2>
              <p className="text-xs sm:text-sm font-normal text-slate-900/90 mt-1 max-w-2xl font-bangla">
                VIP বার্ষিক বা লাইফটাইম মেম্বারদের জন্য অন্তর্ভুক্ত Course, Resource, eBook ও অনুমোদিত Software এর গুগল ড্রাইভ এবং ডাউনলোড অ্যাক্সেস লিংক।
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-black/15 hover:bg-black/30 text-slate-950 hover:text-black transition-colors cursor-pointer shrink-0"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active VIP Status Pill */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-emerald-950/80 text-emerald-300 text-xs font-black px-3 py-1 rounded-lg border border-emerald-400/40 shadow-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isVip ? 'VIP সদস্য সক্রিয় • আজীবন আনলকড' : 'VIP ডেলিভারি প্রিভিউ'}</span>
            </span>
            <span className="text-[11px] font-bold text-slate-950 bg-white/40 backdrop-blur-xs px-2.5 py-1 rounded-lg">
              মোট আনলকড প্রোডাক্ট: {filteredProducts.length} টি
            </span>
          </div>
        </div>

        {/* Toolbar: Search & Category Filter */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 shrink-0 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            {/* Copy All Links Button */}
            {filteredProducts.length > 0 && (
              <button
                type="button"
                onClick={handleCopyAllLinks}
                className="bg-slate-900 hover:bg-black text-amber-300 font-bold text-xs px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Copy All Success!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy All Links ({filteredProducts.length})</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {[
              { id: 'ALL', label: 'All Products', count: vipEligibleProducts.length },
              { id: 'Course', label: 'Course', count: vipEligibleProducts.filter(p => p.category === 'Course').length },
              ...(vipEligibleProducts.some(p => p.category === 'Software') ? [
                { id: 'Software', label: 'Software', count: vipEligibleProducts.filter(p => p.category === 'Software').length }
              ] : []),
              { id: 'Resource', label: 'Resource', count: vipEligibleProducts.filter(p => p.category === 'Resource').length },
              { id: 'eBook', label: 'eBook', count: vipEligibleProducts.filter(p => p.category === 'eBook').length }
            ].map((tab, idx) => (
              <button
                key={`${tab.id}-${idx}`}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center gap-1 ${
                  selectedCategory.toUpperCase() === tab.id.toUpperCase()
                    ? 'bg-amber-500 text-slate-950 shadow-sm border border-amber-400'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] opacity-75">({tab.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Products List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <FolderOpen className="w-12 h-12 mx-auto text-slate-300" />
              <p className="font-bold text-sm text-slate-700">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
              <p className="text-xs text-slate-400">সার্চ কিওয়ার্ড পরিবর্তন করে আবার চেষ্টা করুন।</p>
            </div>
          ) : (
            filteredProducts.map((product, idx) => {
              const deliveryLink = product.driveLink || product.deliveryItems?.[0];
              const isCopied = copiedId === product.id;

              return (
                <div
                  key={`${product.id}-${idx}`}
                  className="bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-3.5 sm:p-4 shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5"
                >
                  {/* Left: Thumbnail & Info */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <img
                      src={product.image?.trim() || (getSettings()?.logoUrl?.trim() ? getSettings().logoUrl : '/quickify_logo.svg')}
                      alt={product.name}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-200"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getSettings()?.logoUrl?.trim() ? getSettings().logoUrl : '/quickify_logo.svg';
                      }}
                    />

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Category Badge */}
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                            product.category === 'Course'
                              ? 'bg-blue-100 text-blue-800'
                              : product.category === 'Software'
                              ? 'bg-rose-100 text-rose-800'
                              : product.category === 'Resource'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {product.category}
                        </span>

                        <span className="text-[10px] font-normal bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2 py-0.5 rounded-md flex items-center gap-0.5">
                          <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                          <span>VIP Membership</span>
                        </span>
                      </div>

                      <h4
                        onClick={() => onOpenProductDetails && onOpenProductDetails(product)}
                        className="font-bold text-xs sm:text-sm text-slate-900 line-clamp-1 hover:text-blue-600 cursor-pointer"
                        title={product.name}
                      >
                        {product.name}
                      </h4>

                      {/* Delivery Link / Instructions preview */}
                      {deliveryLink ? (
                        <p className="text-[11px] font-mono text-emerald-700 truncate max-w-md bg-emerald-50/70 border border-emerald-200/60 px-2 py-0.5 rounded">
                          🔗 {deliveryLink}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 italic">
                          {product.deliveryDetails || 'অটোমেটিক VIP অ্যাক্সেস ড্রাইভ ফোল্ডার'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Action Buttons */}
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    {deliveryLink ? (
                      <>
                        <a
                          href={deliveryLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Open Link</span>
                          <ExternalLink className="w-3 h-3 opacity-80" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleCopyLink(deliveryLink, product.id)}
                          title="লিংক কপি করুন"
                          className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs px-3 py-2.5 rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">কপি হয়েছে</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-500" />
                              <span>কপি</span>
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenProductDetails) {
                            onOpenProductDetails(product);
                          }
                        }}
                        className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>Open Link</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 text-emerald-700 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>সকল ড্রাইভ লিংক স্বয়ংক্রিয়ভাবে ক্লাউড থেকে আপডেট হয়।</span>
          </div>

          <div className="flex items-center gap-2">
            {!isVip && onOpenVipModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVipModal();
                }}
                className="text-amber-600 hover:text-amber-700 font-black cursor-pointer underline"
              >
                VIP মেম্বারশিপ নিন
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-4 py-1.5 rounded-xl cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
