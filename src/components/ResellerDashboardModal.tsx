import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Copy,
  Check,
  Upload,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Tag,
  DollarSign,
  Share2,
  Package,
  Eye,
  CreditCard,
  User,
  Phone,
  FileText,
  Settings,
  Search
} from 'lucide-react';
import {
  ResellerProfile,
  ResellerSettings,
  SiteSettings,
  Product,
  Order,
  CategoryType,
  CATEGORIES
} from '../types';
import {
  getResellerProfileByUser,
  getResellerSettings,
  getSettings,
  saveResellerProfile,
  getOrders,
  STORAGE_CHANGE_EVENT
} from '../services/storage';

interface ResellerDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail: string | null;
  currentUserId: string | null;
  currentUserName: string | null;
  products: Product[];
  onOpenProductDetails?: (product: Product) => void;
  onOpenProductModal?: (product: Product) => void;
  onRefresh: () => void;
}

type ResellerTab = 'overview' | 'catalog' | 'orders' | 'settings';

export const ResellerDashboardModal: React.FC<ResellerDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  currentUserId,
  currentUserName,
  products = [],
  onOpenProductDetails,
  onOpenProductModal,
  onRefresh
}) => {
  const [profile, setProfile] = useState<ResellerProfile | null>(null);
  const [settings, setSettings] = useState<ResellerSettings>(getResellerSettings());
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(getSettings());
  const [orders, setOrders] = useState<Order[]>(getOrders());

  const [activeTab, setActiveTab] = useState<ResellerTab>('overview');

  // Edit Profile States
  const [resellerName, setResellerName] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [nidFrontUrl, setNidFrontUrl] = useState('');
  const [nidBackUrl, setNidBackUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Reseller Zone Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  // Sync state on open & storage events
  useEffect(() => {
    const syncData = () => {
      setSettings(getResellerSettings());
      setSiteSettings(getSettings());
      setOrders(getOrders());

      const existing = getResellerProfileByUser(currentUserEmail, currentUserId);
      setProfile(existing);

      if (existing) {
        setResellerName(existing.resellerName || '');
        setNidNumber(existing.nidNumber || '');
        setNidFrontUrl(existing.nidFrontUrl || '');
        setNidBackUrl(existing.nidBackUrl || '');
        setPhone(existing.phone || '');
      } else if (currentUserName) {
        setResellerName((prev) => prev || currentUserName);
      }
    };

    if (isOpen) {
      syncData();
      window.addEventListener(STORAGE_CHANGE_EVENT, syncData);
      window.addEventListener('storage', syncData);

      return () => {
        window.removeEventListener(STORAGE_CHANGE_EVENT, syncData);
        window.removeEventListener('storage', syncData);
      };
    }
  }, [isOpen, currentUserEmail, currentUserId, currentUserName]);

  if (!isOpen) return null;

  // Handle NID Image File Compressor / Upload
  const handleNidFileChange = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (side === 'front') {
        setNidFrontUrl(result);
      } else {
        setNidBackUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Save / Update Reseller Profile Settings
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!resellerName.trim()) {
      setErrorMsg('অনুগ্রহ করে রিসেলার নাম প্রদান করুন।');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার হোয়াটসঅ্যাপ/মোবাইল নাম্বার প্রদান করুন।');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!profile) return;
      const updatedProfile: ResellerProfile = {
        ...profile,
        resellerName: resellerName.trim(),
        nidNumber: nidNumber.trim() || undefined,
        nidFrontUrl: nidFrontUrl.trim() || undefined,
        nidBackUrl: nidBackUrl.trim() || undefined,
        phone: phone.trim()
      };

      const saved = await saveResellerProfile(updatedProfile);
      setProfile(saved);
      setSuccessMsg('রিসেলার একাউন্ট তথ্য সফলভাবে আপডেট হয়েছে!');
      onRefresh();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Update reseller profile error:', err);
      setErrorMsg('তথ্য আপডেট করতে সমস্যা হয়েছে! আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reseller Products (Products where resellPrice is set & > 0)
  const resellerProducts = products.filter(
    (p) => p.isActive !== false && typeof p.resellPrice === 'number' && p.resellPrice > 0
  );

  const filteredResellerProducts = resellerProducts.filter((p) => {
    const matchesSearch = (p?.name || '').toLowerCase().includes((searchQuery || '').toLowerCase()) || (p?.id || '').includes(searchQuery || '');
    const matchesCat = selectedCategoryFilter === 'All' || p.category === selectedCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const handleCopyProductText = (p: Product) => {
    const profit = Math.max(0, p.price - (p.resellPrice || 0));
    const text = `🛍️ ${p.name}\n📂 ক্যাটাগরি: ${p.category}\n💰 রিটেইল প্রাইস: ৳${p.price}\n🔥 রিসেলিং পাইকারি প্রাইস: ৳${p.resellPrice}\n✨ রিসেলার প্রফিট: ৳${profit}\n\nবিবরণ:\n${p.description || 'ডিজিটাল ইনস্ট্যান্ট ডেলিভারি প্রোডাক্ট।'}\n\nঅর্ডার করতে যোগাযোগের ফোন/হোয়াটসঅ্যাপ দিন।`;
    navigator.clipboard.writeText(text);
    setCopiedProductId(p.id);
    setTimeout(() => setCopiedProductId(null), 2500);
  };

  // Reseller's own orders (filtered by phone or email or senderPhone)
  const resellerPhoneClean = (profile?.phone || '').replace(/[^0-9]/g, '');
  const resellerEmailClean = (profile?.userEmail || currentUserEmail || '').trim().toLowerCase();

  const resellerOrders = orders.filter((o) => {
    const oPhone = (o.whatsapp || o.senderPhone || '').replace(/[^0-9]/g, '');
    const oEmail = (o.gmail || '').trim().toLowerCase();
    if (resellerPhoneClean && oPhone.includes(resellerPhoneClean)) return true;
    if (resellerEmailClean && oEmail === resellerEmailClean) return true;
    return false;
  });

  const totalOrdersCount = resellerOrders.length;
  const verifiedOrdersCount = resellerOrders.filter((o) => o.status === 'Verified' || o.status === 'Completed').length;
  const totalSpent = resellerOrders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + (o.price || 0), 0);
  // Estimated profit calculation (if resellPrice exists)
  const totalEstimatedProfit = resellerOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => {
      const matchProd = products.find((p) => p.id === o.productId || p.name === o.productName);
      if (matchProd && matchProd.resellPrice && matchProd.price > matchProd.resellPrice) {
        return sum + (matchProd.price - matchProd.resellPrice);
      }
      return sum;
    }, 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[94vh] my-auto">
        
        {/* Top Header Bar (Light Color Premium, Natural Font Style, No Emojis/Icons in title) */}
        <div className="bg-white text-slate-900 p-4 sm:p-6 shrink-0 relative flex items-center justify-between border-b border-slate-200 shadow-xs">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900 font-sans tracking-tight">
                  Reseller Dashboard ({profile?.resellerName || 'Reseller'})
                </h2>
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <span>APPROVED RESELLER</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-sans mt-0.5">
                আপনার নিজস্ব রিসেলার ড্যাশবোর্ড থেকে পাইকারি মূল্যে প্রোডাক্ট অর্ডার করুন এবং প্রফিট ট্র্যাক করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dashboard Navigation Tabs (Light Color Premium, NO emojis or icons in front of names) */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {[
            { id: 'overview', label: 'ড্যাশবোর্ড ওভারভিউ' },
            { id: 'catalog', label: 'রিসেলিং জোন (পণ্যসমূহ)' },
            { id: 'orders', label: `আমার অর্ডার (${resellerOrders.length})` },
            { id: 'settings', label: 'একাউন্ট সেটিংস' }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ResellerTab)}
                className={`py-3 px-4 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 text-emerald-700 bg-white shadow-2xs font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/50 font-medium'
                }`}
              >
                <span className="font-sans">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dashboard Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50 font-sans">

          {/* TAB 1: OVERVIEW & STATS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl p-6 sm:p-8 shadow-lg relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
                <div className="space-y-2 relative z-10 text-center sm:text-left">
                  <span className="bg-white/20 text-emerald-100 border border-white/30 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider inline-flex items-center gap-1.5">
                    <span>Verified Reseller Partner</span>
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white">
                    স্বাগতম, {profile?.resellerName || 'রিসেলার পার্টনার'}!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-100 max-w-xl font-medium leading-relaxed">
                    আপনি এখন Quickify রিসেলার জোনের অফিসিয়াল মেম্বার। নিচে আপনার বর্তমান পরিসংখ্যান ও পাইকারি মূল্যের প্রোডাক্ট ক্যাটালগ দেখে সরাসরি অর্ডার করতে পারেন।
                  </p>
                </div>
                <div className="relative z-15 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="bg-white hover:bg-emerald-50 text-emerald-900 font-extrabold text-xs sm:text-sm px-6 py-3.5 rounded-2xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-2 border border-emerald-200"
                  >
                    <span>রিসেলিং ক্যাটালগ দেখুন</span>
                    <ArrowRight className="w-4 h-4 text-emerald-600" />
                  </button>
                </div>
              </div>

              {/* Stats Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500">মোট অর্ডার প্লেসড</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">{totalOrdersCount} টি</h4>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500">আনুমানিক মোট প্রফিট</p>
                    <h4 className="text-xl font-black text-emerald-600 font-mono mt-0.5">৳ {totalEstimatedProfit.toLocaleString()}</h4>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500">মোট কেনাকাটা (Spend)</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">৳ {totalSpent.toLocaleString()}</h4>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-500">উপলব্ধ পাইকারি পণ্য</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">{resellerProducts.length} টি</h4>
                  </div>
                </div>
              </div>

              {/* Profile Details Summary Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <span>রিসেলার পার্টনার প্রোফাইল তথ্য</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">রিসেলার নাম</span>
                    <p className="font-extrabold text-slate-900 text-sm">{profile?.resellerName}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">হোয়াটসঅ্যাপ / মোবাইল নাম্বার</span>
                    <p className="font-extrabold text-slate-900 text-sm font-mono">{profile?.phone}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">ইমেইল ঠিকানা</span>
                    <p className="font-extrabold text-slate-900 text-sm font-mono truncate">{profile?.userEmail}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">রেজিস্ট্রেশন ফি ও ট্রানজেকশন আইডি</span>
                    <p className="font-extrabold text-slate-900 text-xs font-mono">৳{profile?.feePaid} ({profile?.paymentMethod}) - {profile?.paymentTxnId || 'N/A'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">NID কার্ড নাম্বার</span>
                    <p className="font-extrabold text-slate-900 text-xs font-mono">{profile?.nidNumber || 'প্রদান করা হয়েছে'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                    <span className="text-slate-400 block font-bold">অ্যাপ্রুভালের তারিখ</span>
                    <p className="font-extrabold text-emerald-700 text-xs">{profile?.approvedAt ? new Date(profile.approvedAt).toLocaleDateString() : 'Active'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RESELLER ZONE PRODUCT CATALOG */}
          {activeTab === 'catalog' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="রিসেলিং প্রোডাক্টের নাম দিয়ে সার্চ করুন..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x pb-1 sm:pb-0 w-full">
                  {['All', ...CATEGORIES].map((cat, idx) => (
                    <button
                      key={`resell-dash-cat-${cat}-${idx}`}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        selectedCategoryFilter === cat
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reseller Products Catalog Grid */}
              {filteredResellerProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredResellerProducts.map((p, idx) => {
                    const profit = Math.max(0, p.price - (p.resellPrice || 0));
                    return (
                      <div
                        key={`resell-dash-prod-${p?.id || idx}-${idx}`}
                        onClick={() => {
                          onClose();
                          if (onOpenProductDetails) {
                            onOpenProductDetails(p);
                          } else if (onOpenProductModal) {
                            onOpenProductModal(p);
                          }
                        }}
                        className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500/60 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group cursor-pointer relative hover:-translate-y-1"
                      >
                        <div className="relative aspect-square w-full bg-slate-900 overflow-hidden">
                          <img
                            src={p.image?.trim() ? p.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
                            }}
                          />
                          <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10px] shadow-md border border-emerald-300">
                            <span>RESELLER</span>
                          </div>
                          <div className="absolute top-2.5 right-2.5 z-10 inline-flex items-center px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white font-bold text-[10px]">
                            <span>{p.category}</span>
                          </div>
                        </div>

                        <div className="p-3.5 flex-1 flex flex-col justify-between bg-white">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-emerald-600 transition-colors mb-2">
                              {p.name}
                            </h4>

                            <div className="flex items-center justify-between gap-1.5 mb-2.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-base font-bold text-emerald-600 font-mono tracking-tight">
                                  ৳ {p.resellPrice?.toLocaleString()}
                                </span>
                                {p.price && p.price > (p.resellPrice || 0) && (
                                  <span className="text-xs text-slate-400 line-through font-mono">
                                    ৳ {p.price.toLocaleString()}
                                  </span>
                                )}
                              </div>

                              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300 text-amber-900 font-black text-[10px] px-2 py-0.5 rounded-md shadow-2xs">
                                <span>+৳{profit} লাভ</span>
                              </span>
                            </div>

                            {p.description && (
                              <p className="text-xs text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100 mb-3">
                                {p.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyProductText(p);
                              }}
                              className={`h-9 px-3 rounded-xl border text-xs font-bold transition-all active:scale-90 cursor-pointer flex items-center justify-center gap-1 shrink-0 ${
                                copiedProductId === p.id
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                  : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {copiedProductId === p.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-slate-500" />
                              )}
                              <span>কপি বিবরণ</span>
                            </button>

                            {onOpenProductModal && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClose();
                                  onOpenProductModal(p);
                                }}
                                className="flex-1 h-9 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-sm cursor-pointer active:scale-95 transition-all"
                              >
                                <span>অর্ডার করুন (৳{p.resellPrice})</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                  <Package className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-600">কোনো রিসেলিং প্রোডাক্ট পাওয়া যায়নি</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY RESELLING ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-black text-slate-900">আপনার রিসেলিং অর্ডার হিস্ট্রি</h4>
                  <p className="text-xs text-slate-500">আপনার ফোন নাম্বার বা ইমেইল দিয়ে করা সকল অর্ডারের তালিকা</p>
                </div>
                <span className="bg-emerald-100 text-emerald-800 font-black text-xs px-3 py-1 rounded-xl">
                  মোট {resellerOrders.length} টি অর্ডার
                </span>
              </div>

              {resellerOrders.length > 0 ? (
                <div className="space-y-3">
                  {resellerOrders.map((o) => (
                    <div key={o.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded">#{o.id}</span>
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                            o.status === 'Verified' || o.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : o.status === 'Cancelled'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {o.status}
                          </span>
                          <span className="text-xs text-slate-400">{new Date(o.createdAt).toLocaleString()}</span>
                        </div>
                        <h5 className="font-bold text-slate-900 text-sm">{o.productName}</h5>
                        <p className="text-xs text-slate-600">কাস্টমার: {o.name} ({o.whatsapp || o.senderPhone})</p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 sm:border-l sm:border-slate-100 sm:pl-4 justify-between sm:justify-end">
                        <div className="text-right">
                          <p className="text-xs text-slate-400">মূল্য</p>
                          <p className="text-base font-black text-emerald-600 font-mono">৳ {o.price.toLocaleString()}</p>
                        </div>
                        {o.driveLink && (
                          <a
                            href={o.driveLink}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition-all flex items-center gap-1.5"
                          >
                            <span>ডেলিভারি লিংক</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-600">আপনার কোনো অর্ডার পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-400">রিসেলিং জোন থেকে প্রোডাক্ট অর্ডার করলে এখানে শো করবে।</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACCOUNT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div>
                <h4 className="text-sm font-black text-slate-900">রিসেলার পার্টনার সেটিংস</h4>
                <p className="text-xs text-slate-500">আপনার নাম, মোবাইল নাম্বার ও NID তথ্য আপডেট করুন</p>
              </div>

              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">রিসেলার নাম *</label>
                    <input
                      type="text"
                      required
                      value={resellerName}
                      onChange={(e) => setResellerName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">হোয়াটসঅ্যাপ / মোবাইল নাম্বার *</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">জাতীয় পরিচয়পত্র (NID Card No)</label>
                  <input
                    type="text"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">NID Front Photo</label>
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[11px] font-bold text-slate-600">NID Front আপলোড</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleNidFileChange(e, 'front')}
                        className="hidden"
                      />
                    </label>
                    {nidFrontUrl && (
                      <div className="h-16 w-full rounded-xl overflow-hidden border border-slate-300">
                        <img src={nidFrontUrl} alt="NID Front" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">NID Back Photo</label>
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[11px] font-bold text-slate-600">NID Back আপলোড</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleNidFileChange(e, 'back')}
                        className="hidden"
                      />
                    </label>
                    {nidBackUrl && (
                      <div className="h-16 w-full rounded-xl overflow-hidden border border-slate-300">
                        <img src={nidBackUrl} alt="NID Back" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-extrabold text-xs py-3 rounded-xl shadow-md cursor-pointer transition-all"
                >
                  {isSubmitting ? 'সেভ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
