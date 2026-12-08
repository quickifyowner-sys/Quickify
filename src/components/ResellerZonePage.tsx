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
  ArrowLeft,
  ArrowRight,
  Tag,
  DollarSign,
  Share2,
  Lock,
  Flame,
  Search,
  ExternalLink,
  Package,
  Eye,
  CreditCard,
  User,
  Phone,
  FileText,
  Settings
} from 'lucide-react';
import {
  ResellerProfile,
  ResellerSettings,
  SiteSettings,
  Product,
  Order,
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
import { ProductCard } from './ProductCard';
import { CheckoutModal } from './CheckoutModal';

interface ResellerZonePageProps {
  currentUserEmail: string | null;
  currentUserId: string | null;
  currentUserName: string | null;
  products: Product[];
  onOpenProductDetails?: (product: Product) => void;
  onOpenProductModal?: (product: Product) => void;
  onRefresh: () => void;
  onBackToShop: () => void;
}

type DashboardTab = 'overview' | 'catalog' | 'orders' | 'settings';

export const ResellerZonePage: React.FC<ResellerZonePageProps> = ({
  currentUserEmail,
  currentUserId,
  currentUserName,
  products = [],
  onOpenProductDetails,
  onOpenProductModal,
  onRefresh,
  onBackToShop
}) => {
  const [profile, setProfile] = useState<ResellerProfile | null>(null);
  const [settings, setSettings] = useState<ResellerSettings>(getResellerSettings());
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(getSettings());
  const [orders, setOrders] = useState<Order[]>(getOrders());
  const [showFeeGateway, setShowFeeGateway] = useState(false);

  // View toggle between Reseller Zone Library & Reseller Dashboard
  const [isDashboardView, setIsDashboardView] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');

  // Registration & Edit Form States
  const [resellerName, setResellerName] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [nidFrontUrl, setNidFrontUrl] = useState('');
  const [nidBackUrl, setNidBackUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');
  const [dashSuccessMsg, setDashSuccessMsg] = useState('');
  const [dashErrorMsg, setDashErrorMsg] = useState('');

  // Reseller Zone Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  // Sync state on load and real-time storage events
  useEffect(() => {
    const syncData = () => {
      const s = getResellerSettings();
      setSettings(s);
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

    syncData();
    window.addEventListener(STORAGE_CHANGE_EVENT, syncData);
    window.addEventListener('storage', syncData);

    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, syncData);
      window.removeEventListener('storage', syncData);
    };
  }, [currentUserEmail, currentUserId, currentUserName]);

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

  // Save Reseller Registration Profile
  const submitResellerApplication = async (paidOrder?: Order) => {
    setIsSubmitting(true);
    setRegErrorMsg('');
    try {
      const newProfile: ResellerProfile = {
        id: profile?.id || 'reseller-' + Date.now(),
        userId: currentUserId || undefined,
        userEmail: currentUserEmail || paidOrder?.gmail || 'reseller@store.com',
        resellerName: resellerName.trim() || paidOrder?.name || 'Reseller',
        nidNumber: nidNumber.trim() || undefined,
        nidFrontUrl: nidFrontUrl.trim() || undefined,
        nidBackUrl: nidBackUrl.trim() || undefined,
        phone: phone.trim() || paidOrder?.senderPhone || '',
        status: 'Pending',
        feePaid: paidOrder ? paidOrder.price : (settings.registrationFee || 0),
        paymentTxnId: (paidOrder?.transactionId || '').trim().toUpperCase(),
        paymentMethod: paidOrder?.paymentMethod || 'Free',
        createdAt: new Date().toISOString()
      };

      const saved = await saveResellerProfile(newProfile);
      setProfile(saved);
      onRefresh();
    } catch (err) {
      console.error('Reseller registration error:', err);
      setRegErrorMsg('আবেদন জমা দিতে সমস্যা হয়েছে! আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update Reseller Profile Settings
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setDashErrorMsg('');
    setDashSuccessMsg('');

    if (!resellerName.trim()) {
      setDashErrorMsg('অনুগ্রহ করে রিসেলার নাম প্রদান করুন।');
      return;
    }
    if (!phone.trim()) {
      setDashErrorMsg('অনুগ্রহ করে আপনার হোয়াটসঅ্যাপ/মোবাইল নাম্বার প্রদান করুন।');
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
      setDashSuccessMsg('রিসেলার একাউন্ট তথ্য সফলভাবে আপডেট হয়েছে!');
      onRefresh();
      setTimeout(() => setDashSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Update reseller profile error:', err);
      setDashErrorMsg('তথ্য আপডেট করতে সমস্যা হয়েছে! আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Validate Reseller Details -> Open Quickify Payment Gateway
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');

    if (!resellerName.trim()) {
      setRegErrorMsg('অনুগ্রহ করে রিসেলার নাম প্রদান করুন।');
      return;
    }
    if (!phone.trim()) {
      setRegErrorMsg('অনুগ্রহ করে আপনার হোয়াটসঅ্যাপ/মোবাইল নাম্বার প্রদান করুন।');
      return;
    }
    if (!nidNumber.trim() && !nidFrontUrl.trim()) {
      setRegErrorMsg('অনুগ্রহ করে আপনার NID কার্ডের নম্বর অথবা NID ফ্রন্ট সাইড ছবি প্রদান করুন।');
      return;
    }

    if (settings.registrationFee > 0) {
      setShowFeeGateway(true);
      return;
    }

    await submitResellerApplication();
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

  const isApproved = profile?.status === 'Approved';
  const isPending = profile?.status === 'Pending';
  const isRejected = profile?.status === 'Rejected';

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
  const totalEstimatedProfit = resellerOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => {
      const matchProd = products.find((p) => p.id === o.productId || p.name === o.productName);
      if (matchProd && matchProd.resellPrice && matchProd.price > matchProd.resellPrice) {
        return sum + (matchProd.price - matchProd.resellPrice);
      }
      return sum;
    }, 0);

  const resellerFeeAmount = settings.registrationFee > 0 ? settings.registrationFee : 199;
  const resellerFeeProduct: Product = {
    id: 'reseller-registration-fee',
    name: 'Reseller Account রেজিস্ট্রেশন ফি',
    category: 'Resource',
    price: resellerFeeAmount,
    image: siteSettings.logoUrl?.trim() ? siteSettings.logoUrl : '/quickify_logo.svg',
    description: settings.paymentInstructions || `রিসেলার অ্যাকাউন্ট রেজিস্ট্রেশন ফি (৳${resellerFeeAmount})`,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-12 font-bangla">
      
      {/* Top Banner Header with Reseller Dashboard / Library Toggle Button */}
      <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 text-white p-5 sm:p-7 rounded-3xl shadow-xl border border-emerald-500/30 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {isApproved ? (isDashboardView ? 'Reseller Dashboard' : 'Quickify Reseller Zone') : 'Reseller Account'}
            </h2>
            {isApproved && (
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 text-xs font-black px-3 py-1 rounded-full flex items-center gap-1.5 shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>APPROVED RESELLER</span>
              </span>
            )}
          </div>
          {!isApproved && (
            <p className="text-xs sm:text-sm text-slate-300 font-medium mt-1">
              রিসেলার অ্যাকাউন্টে আবেদন করে আকর্ষণীয় পাইকারি মূল্যে প্রোডাক্ট কিনুন
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isApproved && (
            <button
              type="button"
              onClick={() => setIsDashboardView(!isDashboardView)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs border border-emerald-400 transition-all cursor-pointer shrink-0 active:scale-95 shadow-sm font-sans"
            >
              <span>{isDashboardView ? 'Reseller Zone Library' : 'Reseller Dashboard'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-300" />
            <span>মেইন শপে ফিরুন</span>
          </button>
        </div>
      </div>

      {/* Main Body */}
      {isApproved ? (
        isDashboardView ? (
          /* ================= RESELLER DASHBOARD VIEW (Replaces Product Library Page) ================= */
          <div className="space-y-6 font-sans">
            
            {/* Dashboard Tabs */}
            <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar shadow-xs">
              {[
                { id: 'overview', label: 'ড্যাশবোর্ড ওভারভিউ' },
                { id: 'catalog', label: 'রিসেলিং জোন (পণ্যসমূহ)' },
                { id: 'orders', label: `আমার অর্ডার (${resellerOrders.length})` },
                { id: 'settings', label: 'একাউন্ট সেটিংস' }
              ].map((tab) => {
                const isActive = dashboardTab === tab.id;
                return (
                  <button
                    key={`dash-tab-${tab.id}`}
                    type="button"
                    onClick={() => setDashboardTab(tab.id as DashboardTab)}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-transparent text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: OVERVIEW */}
            {dashboardTab === 'overview' && (
              <div className="space-y-6">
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
                      onClick={() => setDashboardTab('catalog')}
                      className="bg-white hover:bg-emerald-50 text-emerald-900 font-extrabold text-xs sm:text-sm px-6 py-3.5 rounded-2xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-2 border border-emerald-200"
                    >
                      <span>রিসেলিং ক্যাটালগ দেখুন</span>
                      <ArrowRight className="w-4 h-4 text-emerald-600" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-bold text-slate-500">মোট অর্ডার প্লেসড</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">{totalOrdersCount} টি</h4>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-bold text-slate-500">আনুমানিক মোট প্রফিট</p>
                    <h4 className="text-xl font-black text-emerald-600 font-mono mt-0.5">৳ {totalEstimatedProfit.toLocaleString()}</h4>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-bold text-slate-500">মোট কেনাকাটা (Spend)</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">৳ {totalSpent.toLocaleString()}</h4>
                  </div>
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <p className="text-xs font-bold text-slate-500">উপলব্ধ পাইকারি পণ্য</p>
                    <h4 className="text-xl font-black text-slate-900 font-mono mt-0.5">{resellerProducts.length} টি</h4>
                  </div>
                </div>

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
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CATALOG */}
            {dashboardTab === 'catalog' && (
              <div className="space-y-5">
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
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 w-full">
                    {['All', ...CATEGORIES].map((cat, idx) => (
                      <button
                        key={`dash-cat-${cat}-${idx}`}
                        type="button"
                        onClick={() => setSelectedCategoryFilter(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                          selectedCategoryFilter === cat ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredResellerProducts.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredResellerProducts.map((p, idx) => {
                      const profit = Math.max(0, p.price - (p.resellPrice || 0));
                      return (
                        <div
                          key={`dash-prod-${p?.id || idx}`}
                          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group"
                        >
                          <div className="relative aspect-square w-full bg-slate-900 overflow-hidden">
                            <img
                              src={p.image?.trim() ? p.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                              alt={p.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10px]">
                              RESELLER
                            </div>
                          </div>
                          <div className="p-4 flex-1 flex flex-col justify-between">
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm mb-2">{p.name}</h4>
                              <div className="flex items-center justify-between mb-3">
                                <span className="text-base font-bold text-emerald-600 font-mono">৳ {p.resellPrice?.toLocaleString()}</span>
                                <span className="bg-amber-50 border border-amber-300 text-amber-900 font-black text-[10px] px-2 py-0.5 rounded-md">
                                  +৳{profit} লাভ
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCopyProductText(p)}
                                className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>কপি বিবরণ</span>
                              </button>
                              {onOpenProductModal && (
                                <button
                                  type="button"
                                  onClick={() => onOpenProductModal(p)}
                                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <span>অর্ডার করুন</span>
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
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                    <p className="text-sm font-bold text-slate-600">কোনো রিসেলিং প্রোডাক্ট পাওয়া যায়নি</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ORDERS */}
            {dashboardTab === 'orders' && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900">আপনার রিসেলিং অর্ডার হিস্ট্রি</h4>
                  <span className="bg-emerald-100 text-emerald-800 font-black text-xs px-3 py-1 rounded-xl">
                    মোট {resellerOrders.length} টি অর্ডার
                  </span>
                </div>
                {resellerOrders.length > 0 ? (
                  <div className="space-y-3">
                    {resellerOrders.map((o) => (
                      <div key={o.id} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-xs bg-slate-100 px-2 py-0.5 rounded">#{o.id}</span>
                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{o.status}</span>
                          </div>
                          <h5 className="font-bold text-slate-900 text-sm mt-1">{o.productName}</h5>
                          <p className="text-xs text-slate-600">কাস্টমার: {o.name} ({o.whatsapp || o.senderPhone})</p>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-black text-emerald-600 font-mono">৳ {o.price.toLocaleString()}</p>
                          {o.driveLink && (
                            <a href={o.driveLink} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline font-bold mt-1 inline-block">
                              ডেলিভারি লিংক
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                    <p className="text-sm font-bold text-slate-600">আপনার কোনো অর্ডার পাওয়া যায়নি</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: SETTINGS */}
            {dashboardTab === 'settings' && (
              <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h4 className="text-sm font-black text-slate-900">রিসেলার পার্টনার সেটিংস</h4>
                {dashSuccessMsg && <div className="bg-emerald-50 text-emerald-700 text-xs font-bold p-3 rounded-xl">{dashSuccessMsg}</div>}
                {dashErrorMsg && <div className="bg-rose-50 text-rose-700 text-xs font-bold p-3 rounded-xl">{dashErrorMsg}</div>}
                <form onSubmit={handleUpdateProfile} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">রিসেলার নাম *</label>
                    <input
                      type="text"
                      required
                      value={resellerName}
                      onChange={(e) => setResellerName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">হোয়াটসঅ্যাপ / মোবাইল নাম্বার *</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700">জাতীয় পরিচয়পত্র (NID No)</label>
                    <input
                      type="text"
                      value={nidNumber}
                      onChange={(e) => setNidNumber(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl cursor-pointer"
                  >
                    {isSubmitting ? 'সেভ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
                  </button>
                </form>
              </div>
            )}

          </div>
        ) : (
          /* ================= QUICKIFY RESELLER ZONE PRODUCT LIBRARY ================= */
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="রিসেলিং প্রোডাক্টের নাম দিয়ে সার্চ করুন..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x overscroll-contain snap-x snap-mandatory pb-1 sm:pb-0 w-full">
                {['All', ...CATEGORIES].map((cat, idx) => (
                  <button
                    key={`resell-cat-page-${cat}-${idx}`}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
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

            <div className="flex flex-col items-center justify-center text-center mt-2 mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight flex items-center justify-center gap-2">
                <span className="text-slate-900 font-extrabold tracking-tight font-sans">
                  Quickify Reseller Zone Product Library
                </span>
              </h2>
              <div className="relative mt-2 sm:mt-2.5 w-64 sm:w-80 md:w-96 h-[2px] bg-emerald-100/60 rounded-full overflow-hidden">
                <div className="absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-emerald-500 via-amber-400 to-teal-400 rounded-full shadow-xs animate-pulse" />
              </div>
            </div>

            {filteredResellerProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
                {filteredResellerProducts.map((p, idx) => (
                  <ProductCard
                    key={`resell-prod-page-${p?.id || idx}-${idx}`}
                    product={p}
                    isReseller={true}
                    onOpenDetails={(product) => {
                      if (onOpenProductDetails) {
                        onOpenProductDetails(product);
                      } else if (onOpenProductModal) {
                        onOpenProductModal(product);
                      }
                    }}
                    onBuyOrOrder={(product) => {
                      if (onOpenProductModal) {
                        onOpenProductModal(product);
                      } else if (onOpenProductDetails) {
                        onOpenProductDetails(product);
                      }
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3 max-w-lg mx-auto my-8">
                <Package className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-base font-bold text-slate-700">কোনো রিসেলিং প্রোডাক্ট পাওয়া যায়নি</p>
                <p className="text-xs text-slate-500">অ্যাডমিন বা এজেন্ট নতুন প্রোডাক্টে রিসেলিং প্রাইস যুক্ত করলে এখানে শো করবে।</p>
              </div>
            )}
          </div>
        )
      ) : isPending ? (
        /* ================= PENDING NOTICE ================= */
        <div className="bg-white border border-amber-200 rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-sm max-w-xl mx-auto my-6">
          <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-600 border border-amber-300 animate-pulse">
            <Clock className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-black text-slate-900">
              আপনার রিসেলার আবেদন পেন্ডিং রয়েছে
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed font-medium">
              আমরা আপনার জমা দেওয়া তথ্য ও পেমেন্ট TrxID (<code className="font-mono text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded">{profile?.paymentTxnId}</code>) ভেরিফাই করছি। অ্যাডমিন অ্যাপ্রুভ করার সাথে সাথে রিসেলিং ড্যাশবোর্ড আনলক হবে।
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-amber-900 font-bold space-y-1.5 text-left">
            <p>👤 রিসেলার নাম: {profile?.resellerName}</p>
            <p>📱 হোয়াটসঅ্যাপ: {profile?.phone}</p>
            <p>💳 জমাকৃত ফি: ৳{profile?.feePaid} ({profile?.paymentMethod})</p>
          </div>

          <button
            type="button"
            onClick={onBackToShop}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-3.5 rounded-2xl cursor-pointer"
          >
            মেইন শপে ফিরে যান
          </button>
        </div>
      ) : (
        /* ================= REGISTRATION FORM ================= */
        <div className="max-w-3xl mx-auto space-y-6">
          {isRejected && (
            <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl text-rose-800 text-xs sm:text-sm font-bold space-y-1">
              <p className="flex items-center gap-2 font-black text-rose-900 text-base">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                <span>আপনার পূর্বের আবেদনটি বাতিল করা হয়েছে</span>
              </p>
              <p>{profile?.rejectionReason || 'তথ্য সঠিকভাবে জমা না দেওয়ার কারণে আবেদন বাতিল করা হয়েছে।'}</p>
              <p className="text-xs text-rose-700">সঠিক তথ্য দিয়ে পুনরায় আবেদন করতে নিচের ফর্মটি ফিলাপ করুন।</p>
            </div>
          )}

          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 rounded-3xl p-6 space-y-3 shadow-xs">
            <h3 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <span>Reseller Account রেজিস্ট্রেশন ফর্ম</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
              {settings.noticeText || 'রিসেলার অ্যাকাউন্ট খুললে আপনি আমাদের সমস্ত ডিজিটাল প্রোডাক্ট পাইকারি হোলসেল মূল্যে কিনতে পারবেন এবং কাস্টমারদের কাছে নিজের সুবিধামতো মূল্যে বিক্রি করে লাভ করতে পারবেন।'}
            </p>
          </div>

          <form onSubmit={handleRegister} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5 shadow-sm">
            {regErrorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-4 rounded-2xl flex items-center gap-2">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{regErrorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">রিসেলার নাম *</label>
                <input
                  type="text"
                  required
                  value={resellerName}
                  onChange={(e) => setResellerName(e.target.value)}
                  placeholder="আপনার পূর্ণ নাম"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">হোয়াটসঅ্যাপ / মোবাইল নাম্বার *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01700000000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">জাতীয় পরিচয়পত্র (NID Card No) *</label>
              <input
                type="text"
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                placeholder="আপনার NID কার্ড নম্বর..."
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">NID Front Photo (সামনের অংশ)</label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl bg-slate-50 cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs font-bold text-slate-600">
                    {nidFrontUrl ? 'ছবি সিলেক্ট করা হয়েছে' : 'NID Front আপলোড'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleNidFileChange(e, 'front')}
                    className="hidden"
                  />
                </label>
                {nidFrontUrl && (
                  <div className="h-20 w-full rounded-2xl overflow-hidden border border-slate-300">
                    <img src={nidFrontUrl} alt="NID Front" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">NID Back Photo (পিছনের অংশ)</label>
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl bg-slate-50 cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-xs font-bold text-slate-600">
                    {nidBackUrl ? 'ছবি সিলেক্ট করা হয়েছে' : 'NID Back আপলোড'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleNidFileChange(e, 'back')}
                    className="hidden"
                  />
                </label>
                {nidBackUrl && (
                  <div className="h-20 w-full rounded-2xl overflow-hidden border border-slate-300">
                    <img src={nidBackUrl} alt="NID Back" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>

            {settings.registrationFee > 0 ? (
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-emerald-200/80 pb-2.5">
                  <span className="text-sm font-black text-emerald-950">
                    রেজিস্ট্রেশন ফি: ৳{settings.registrationFee} BDT
                  </span>
                  <span className="text-xs font-bold text-emerald-700">
                    {siteSettings.websiteName || 'Quickify'} Payment Gateway
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {settings.paymentInstructions || `উপরের তথ্যগুলো সঠিকভাবে পূরণ করে নিচের "রেজিস্ট্রেশন ফি" বাটনে ক্লিক করুন। Quickify Payment Gateway-তে পেমেন্ট করে Confirm Pay ক্লিক করলেই আপনার রিসেলার আবেদন সম্পন্ন হয়ে যাবে।`}
                </p>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-sm py-3.5 px-5 rounded-2xl shadow-md shadow-indigo-600/25 transition-all cursor-pointer flex items-center justify-center gap-2.5 border border-indigo-400/50"
                >
                  <CreditCard className="w-4.5 h-4.5 shrink-0" />
                  <span>{isSubmitting ? 'আবেদন জমা হচ্ছে...' : `রেজিস্ট্রেশন ফি (৳${settings.registrationFee})`}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-extrabold text-sm py-3.5 rounded-2xl shadow-md transition-all cursor-pointer border border-emerald-400"
              >
                {isSubmitting ? 'আবেদন জমা হচ্ছে...' : 'রিসেলার আবেদন জমা দিন'}
              </button>
            )}
          </form>
        </div>
      )}

      {showFeeGateway && (
        <CheckoutModal
          product={resellerFeeProduct}
          settings={siteSettings}
          currentUserEmail={currentUserEmail}
          currentUserId={currentUserId}
          nameLabel="রিসেলার নাম"
          namePlaceholder="যেমন: আপনার রিসেলার নাম"
          initialName={resellerName}
          hideGmailField={true}
          onClose={() => setShowFeeGateway(false)}
          onOrderComplete={async (order) => {
            setShowFeeGateway(false);
            await submitResellerApplication(order);
          }}
        />
      )}
    </div>
  );
};
