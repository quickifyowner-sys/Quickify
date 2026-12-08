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
  Lock,
  Flame,
  Search,
  ExternalLink,
  Package,
  Eye,
  CreditCard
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
  STORAGE_CHANGE_EVENT
} from '../services/storage';
import { CheckoutModal } from './CheckoutModal';

interface ResellerModalProps {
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

export const ResellerModal: React.FC<ResellerModalProps> = ({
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
  const [showFeeGateway, setShowFeeGateway] = useState(false);

  // Registration Form States
  const [resellerName, setResellerName] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [nidFrontUrl, setNidFrontUrl] = useState('');
  const [nidBackUrl, setNidBackUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');

  // Reseller Zone Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  // Sync state on open & real-time storage events
  useEffect(() => {
    const syncData = () => {
      const s = getResellerSettings();
      setSettings(s);
      setSiteSettings(getSettings());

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

  // Save Reseller Registration Profile (called immediately after Confirm Pay or directly if fee is 0)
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

  // Validate Reseller Details -> Open Quickify Payment Gateway (or submit directly if free)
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
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Modal Top Banner Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 text-white p-5 sm:p-6 shrink-0 relative flex items-center justify-between border-b border-emerald-500/20 shadow-md">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-white font-bangla tracking-tight">
                {isApproved ? 'Reseller Zone' : 'Reseller Account'}
              </h2>
              {isApproved && (
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>APPROVED RESELLER</span>
                </span>
              )}
            </div>
            {!isApproved && (
              <p className="text-xs text-slate-300 font-bangla mt-0.5">
                রিসেলার অ্যাকাউন্টে আবেদন করে আকর্ষণীয় পাইকারি মূল্যে প্রোডাক্ট কিনুন
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50 font-bangla">
          
          {/* CASE 1: APPROVED RESELLER ZONE (রিসেলিং জোন) */}
          {isApproved ? (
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

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-pan-x overscroll-contain snap-x snap-mandatory pb-1 sm:pb-0 w-full">
                  {['All', ...CATEGORIES].map((cat, idx) => (
                    <button
                      key={`resell-cat-${cat}-${idx}`}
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
                        key={`resell-prod-${p?.id || idx}-${idx}`}
                        onClick={() => {
                          onClose();
                          if (onOpenProductDetails) {
                            onOpenProductDetails(p);
                          } else if (onOpenProductModal) {
                            onOpenProductModal(p);
                          }
                        }}
                        className="bg-white rounded-2xl border border-slate-200/90 hover:border-emerald-500/60 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group cursor-pointer relative hover:-translate-y-1 hover:shadow-emerald-500/15"
                      >
                        {/* Pure Product Image (Aspect Square) - Identical to Digital Guru Product Library */}
                        <div className="relative aspect-square w-full bg-slate-900 overflow-hidden group/img cursor-pointer">
                          <img
                            src={p.image?.trim() ? p.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
                            }}
                          />

                          {/* Top Left Badge */}
                          <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white font-black text-[10px] tracking-wide uppercase shadow-md border border-emerald-300/80 ring-1 ring-black/10 select-none">
                            <TrendingUp className="w-3 h-3 text-amber-300 shrink-0" />
                            <span>RESELLER</span>
                          </div>

                          {/* Top Right Category Badge */}
                          <div className="absolute top-2.5 right-2.5 z-10 inline-flex items-center px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white font-bold text-[10px] tracking-wider uppercase border border-white/20 select-none">
                            <span>{p.category}</span>
                          </div>

                          {/* Glass Light Sweep Effect */}
                          <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none z-10" />
                        </div>

                        {/* Product Content */}
                        <div className="p-3 flex-1 flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50">
                          <div>
                            {/* Title */}
                            <h4 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-emerald-600 transition-colors mb-2">
                              {p.name}
                            </h4>

                            {/* Pricing & Reseller Profit */}
                            <div className="flex items-center justify-between gap-1.5 mb-2 pt-0.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-base font-bold text-emerald-600 font-mono tracking-tight whitespace-nowrap">
                                  ৳ {p.resellPrice?.toLocaleString()}
                                </span>
                                {p.price && p.price > (p.resellPrice || 0) && (
                                  <span className="text-xs text-slate-400 line-through decoration-rose-400/80 decoration-1 font-normal whitespace-nowrap font-mono">
                                    ৳ {p.price.toLocaleString()}
                                  </span>
                                )}
                              </div>

                              {/* Profit Pill */}
                              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300/90 text-amber-900 font-black text-[10px] px-2 py-0.5 rounded-md shadow-2xs shrink-0 whitespace-nowrap font-bangla">
                                <DollarSign className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>+৳{profit}</span>
                              </span>
                            </div>

                            {/* Product Description */}
                            {p.description && (
                              <p className="text-xs text-slate-500 line-clamp-2 bg-slate-100/70 p-2 rounded-xl border border-slate-200/60 font-sans mb-2.5">
                                {p.description}
                              </p>
                            )}
                          </div>

                          {/* Action Buttons Toolbar */}
                          <div className="flex items-center gap-1.5 w-full pt-1">
                            {/* Copy Details Button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyProductText(p);
                              }}
                              title={copiedProductId === p.id ? 'কপি হয়েছে!' : 'কপি বিবরণ'}
                              className={`h-9 px-2 rounded-xl border text-xs font-bold transition-all active:scale-90 cursor-pointer flex items-center justify-center gap-1 shrink-0 shadow-2xs ${
                                copiedProductId === p.id
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-1 ring-emerald-200'
                                  : 'bg-white hover:bg-emerald-50/80 text-slate-700 hover:text-emerald-700 border-slate-200/90 hover:border-emerald-300'
                              }`}
                            >
                              {copiedProductId === p.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-slate-500 group-hover:scale-110 transition-transform" />
                              )}
                              <span className="font-bangla text-[11px]">কপি</span>
                            </button>

                            {/* Quick View Button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                                if (onOpenProductDetails) {
                                  onOpenProductDetails(p);
                                } else if (onOpenProductModal) {
                                  onOpenProductModal(p);
                                }
                              }}
                              title="কুইক ভিউ (Quick View)"
                              className="h-9 px-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 text-xs font-bold transition-all active:scale-90 cursor-pointer flex items-center justify-center gap-1 shrink-0 shadow-2xs group/qv"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-500 group-hover/qv:text-blue-600 transition-colors" />
                              <span className="font-bangla text-[11px]">কুইক ভিউ</span>
                            </button>

                            {/* Main Action CTA Button */}
                            {onOpenProductModal && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClose();
                                  onOpenProductModal(p);
                                }}
                                className="flex-1 h-9 min-w-0 px-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-sm hover:shadow-md cursor-pointer whitespace-nowrap active:scale-95 transition-all font-bangla border border-emerald-500/40 group/btn"
                              >
                                <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                <span className="truncate font-black">অর্ডার (৳{p.resellPrice})</span>
                                <ArrowRight className="w-3 h-3 transition-transform group-hover/btn:translate-x-0.5 shrink-0 opacity-80" />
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
                  <p className="text-xs text-slate-400">অ্যাডমিন বা এজেন্ট নতুন প্রোডাক্টে রিসেলিং প্রাইস যুক্ত করলে এখানে শো করবে।</p>
                </div>
              )}
            </div>
          ) : isPending ? (
            /* CASE 2: PENDING APPLICATION NOTICE */
            <div className="bg-white border border-amber-200 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-sm max-w-lg mx-auto">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-600 border border-amber-300 animate-pulse">
                <Clock className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-lg font-black text-slate-900">
                  আপনার রিসেলার আবেদন পেন্ডিং রয়েছে
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  আমরা আপনার জমা দেওয়া তথ্য ও পেমেন্ট TrxID (<code className="font-mono text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded">{profile?.paymentTxnId}</code>) ভেরিফাই করছি। অ্যাডমিন অ্যাপ্রুভ করার সাথে সাথে রিসেলিং ড্যাশবোর্ড আনলক হবে।
                </p>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 font-bold space-y-1 text-left">
                <p>👤 রিসেলার নাম: {profile?.resellerName}</p>
                <p>📱 হোয়াটসঅ্যাপ: {profile?.phone}</p>
                <p>💳 জমাকৃত ফি: ৳{profile?.feePaid} ({profile?.paymentMethod})</p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-3 rounded-xl cursor-pointer"
              >
                প্যানেল বন্ধ করুন
              </button>
            </div>
          ) : (
            /* CASE 3: REGISTRATION FORM FOR NEW APPLICANT / REJECTED */
            <div className="max-w-2xl mx-auto space-y-5">
              {isRejected && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl text-rose-800 text-xs font-bold space-y-1">
                  <p className="flex items-center gap-1.5 font-black text-rose-900">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>আপনার পূর্বের আবেদনটি বাতিল করা হয়েছে</span>
                  </p>
                  <p>{profile.rejectionReason || 'তথ্য সঠিকভাবে জমা না দেওয়ার কারণে আবেদন বাতিল করা হয়েছে।'}</p>
                  <p className="text-[11px] text-rose-700">সঠিক তথ্য দিয়ে পুনরায় আবেদন করতে নিচের ফর্মটি ফিলাপ করুন।</p>
                </div>
              )}

              {/* Registration Instructions Banner */}
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-2">
                <h3 className="text-sm font-black text-emerald-950 flex items-center gap-2">
                  <span>Reseller Account রেজিস্ট্রেশন ফর্ম</span>
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {settings.noticeText || 'রিসেলার অ্যাকাউন্ট খুললে আপনি আমাদের সমস্ত ডিজিটাল প্রোডাক্ট পাইকারি হোলসেল মূল্যে কিনতে পারবেন এবং কাস্টমারদের কাছে নিজের সুবিধামতো মূল্যে বিক্রি করে লাভ করতে পারবেন।'}
                </p>
              </div>

              {/* Registration Form */}
              <form onSubmit={handleRegister} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
                {regErrorMsg && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{regErrorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">রিসেলার নাম *</label>
                    <input
                      type="text"
                      required
                      value={resellerName}
                      onChange={(e) => setResellerName(e.target.value)}
                      placeholder="আপনার পূর্ণ নাম"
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
                      placeholder="01700000000"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">জাতীয় পরিচয়পত্র (NID Card No) *</label>
                  <input
                    type="text"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="আপনার NID কার্ড নম্বর..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* NID Card Photo Uploads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">NID Front Photo (সামনের অংশ)</label>
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[11px] font-bold text-slate-600">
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
                      <div className="h-16 w-full rounded-xl overflow-hidden border border-slate-300">
                        <img src={nidFrontUrl} alt="NID Front" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">NID Back Photo (পিছনের অংশ)</label>
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 mb-1" />
                      <span className="text-[11px] font-bold text-slate-600">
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
                      <div className="h-16 w-full rounded-xl overflow-hidden border border-slate-300">
                        <img src={nidBackUrl} alt="NID Back" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Registration Fee Action Box (No manual Payment Method / TrxID fields) */}
                {settings.registrationFee > 0 ? (
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-emerald-200/80 pb-2">
                      <span className="text-xs font-black text-emerald-950">
                        রেজিস্ট্রেশন ফি: ৳{settings.registrationFee} BDT
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700">
                        {siteSettings.websiteName || 'Quickify'} Payment Gateway
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {settings.paymentInstructions || `উপরের তথ্যগুলো সঠিকভাবে পূরণ করে নিচের "রেজিস্ট্রেশন ফি" বাটনে ক্লিক করুন। Quickify Payment Gateway-তে পেমেন্ট করে Confirm Pay ক্লিক করলেই আপনার রিসেলার আবেদন সম্পন্ন হয়ে যাবে।`}
                    </p>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-md shadow-indigo-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 border border-indigo-400/50"
                    >
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span>{isSubmitting ? 'আবেদন জমা হচ্ছে...' : `রেজিস্ট্রেশন ফি (৳${settings.registrationFee})`}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-extrabold text-sm py-3 rounded-xl shadow-md transition-all cursor-pointer border border-emerald-400"
                  >
                    {isSubmitting ? 'আবেদন জমা হচ্ছে...' : 'রিসেলার আবেদন জমা দিন'}
                  </button>
                )}
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Quickify Payment Gateway Modal for Reseller Registration Fee */}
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
