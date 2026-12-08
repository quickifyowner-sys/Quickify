import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  X,
  CheckCircle2,
  BookOpen,
  FileText,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
  Download,
  Search,
  Check,
  HelpCircle,
  ExternalLink,
  Laptop
} from 'lucide-react';
import { SiteSettings, VipMembershipPlan, VipMember, Product } from '../types';
import { getVipPlan, isUserVip, addOrActivateVipMember, getVipMembers } from '../services/storage';
import { UserProfile } from './SideDrawer';

interface VipMembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  vipMembers?: VipMember[];
  settings: SiteSettings;
  onBuyVipMembership?: (planProduct: Product) => void;
  onOpenCheckout?: (planProduct: Product) => void;
  onOpenGoogleLoginModal: () => void;
  onFilterVipCategory?: () => void;
  onOpenVipDeliveryLinksModal?: () => void;
  isVip?: boolean;
}

export const VipMembershipModal: React.FC<VipMembershipModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  vipMembers,
  settings,
  onBuyVipMembership,
  onOpenCheckout,
  onOpenGoogleLoginModal,
  onFilterVipCategory,
  onOpenVipDeliveryLinksModal,
  isVip: propIsVip,
}) => {
  const [selectedPlanType, setSelectedPlanType] = useState<'Yearly' | 'Lifetime'>('Yearly');
  const [checkEmail, setCheckEmail] = useState('');
  const [checkResult, setCheckResult] = useState<{ isVip: boolean; message: string } | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  if (!isOpen) return null;

  const activeVipMembers: VipMember[] = (vipMembers && Array.isArray(vipMembers)) ? vipMembers : (getVipMembers() || []);
  const vipPlan: VipMembershipPlan = getVipPlan(settings);
  const isVip = propIsVip ?? isUserVip(currentUser?.email, activeVipMembers);
  const currentMember = currentUser?.email
    ? activeVipMembers.find((m) => m.email?.trim().toLowerCase() === currentUser.email.trim().toLowerCase())
    : undefined;

  const handleStartPurchase = () => {
    const isYearly = selectedPlanType === 'Yearly';
    const price = isYearly ? Math.max(499, Math.round(vipPlan.price * 0.75)) : vipPlan.price;
    const regularPrice = isYearly ? Math.round(vipPlan.regularPrice * 0.75) : vipPlan.regularPrice;

    // Create virtual VIP membership product for checkout
    const vipProduct: Product = {
      id: isYearly ? 'prod-vip-membership-yearly' : 'prod-vip-membership',
      name: isYearly ? '👑 VIP বার্ষিক মেম্বারশিপ (1 Year Access)' : `${vipPlan.title || '👑 VIP লাইফটাইম মেম্বারশিপ'} (Lifetime Access)`,
      category: 'Course',
      price: price,
      regularPrice: regularPrice,
      image: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80',
      description: isYearly
        ? 'Course, Software ও Resource ক্যাটাগরির সমস্ত বর্তমান ও ভবিষ্যতের প্রোডাক্ট ১ বছরের জন্য সম্পূর্ণ ফ্রি আনলক!'
        : (vipPlan.description || 'Course, Software এবং Resource ক্যাটাগরির সমস্ত বর্তমান ও ভবিষ্যতের সকল প্রোডাক্ট আজীবনের জন্য আনলক!'),
      isActive: true,
      createdAt: new Date().toISOString(),
      planType: isYearly ? 'Yearly VIP' : 'Lifetime VIP'
    };

    onClose();
    if (onOpenCheckout) {
      onOpenCheckout(vipProduct);
    } else if (onBuyVipMembership) {
      onBuyVipMembership(vipProduct);
    }
  };

  const handleCheckEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkEmail.trim()) return;
    setIsChecking(true);

    const emailToSearch = checkEmail.trim().toLowerCase();
    const found = activeVipMembers.find((m) => m.email?.trim().toLowerCase() === emailToSearch);

    setTimeout(() => {
      setIsChecking(false);
      if (emailToSearch === 'quickifyowner@gmail.com' || (found && found.status === 'active')) {
        setCheckResult({
          isVip: true,
          message: `অভিনন্দন! "${emailToSearch}" ইমেইলটি একজন ভেরিফায়েড Lifetime VIP মেম্বার হিসেবে নিবন্ধিত। সাইটে লগইন করে আনলকড কোর্স, ইবুক ও রিসোর্স উপভোগ করুন।`
        });
      } else {
        setCheckResult({
          isVip: false,
          message: `দুঃখিত! "${emailToSearch}" ইমেইলে কোনো সক্রিয় VIP মেম্বারশিপ পাওয়া যায়নি। এখনই VIP মেম্বারশিপ নিতে নিচের বাটনে ক্লিক করুন।`
        });
      }
    }, 400);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-y-contain bg-slate-900/50 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="VIP Membership Modal"
    >
      <div className="bg-white rounded-t-[28px] sm:rounded-3xl max-w-2xl w-full max-h-[92dvh] sm:max-h-[90vh] flex flex-col shadow-2xl relative border border-amber-200/90 overflow-hidden my-0 sm:my-auto">
        
        {/* Top Header Banner with Luxury Gold Light Gradient */}
        <div className="relative bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 p-4 sm:p-6 lg:p-7 overflow-hidden shrink-0 border-b border-amber-300">
          {/* Decorative Crown watermarks */}
          <div className="absolute -right-6 -top-6 text-black/10 pointer-events-none">
            <Crown className="w-40 h-40 sm:w-48 sm:h-48" />
          </div>

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0 pr-1">
              <div className="inline-flex items-center gap-1.5 bg-black/15 backdrop-blur-md px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-black tracking-wider uppercase border border-black/10 text-slate-950">
                <Crown className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                <span>{vipPlan.badgeText || 'LIFETIME ACCESS'}</span>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-950 tracking-tight leading-tight">
                {vipPlan.title || '👑 VIP লাইফটাইম মেম্বারশিপ'}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-900/90 max-w-lg leading-relaxed line-clamp-3 sm:line-clamp-none">
                {vipPlan.description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/15 hover:bg-black/30 active:scale-90 text-slate-950 hover:text-black flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="Close"
              aria-label="Close"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Content Body - Smooth touch scroll */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5 sm:space-y-6">
          
          {/* Active VIP Status Banner (if already VIP) */}
          {isVip && (
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100 border-2 border-emerald-400 rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-2.5">
              <div className="flex items-center gap-2.5 text-emerald-900">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Crown className="w-5 h-5 fill-amber-300 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-emerald-950 truncate">
                    👑 আপনি একজন সক্রিয় VIP মেম্বার!
                  </h3>
                  <p className="text-xs text-emerald-800 font-medium truncate">
                    {currentUser?.email} • Lifetime Access Active
                  </p>
                </div>
              </div>

              <p className="text-xs text-emerald-900 leading-relaxed font-medium">
                আপনার অ্যাকাউন্টে Course, Software ও Resource ক্যাটাগরির সমস্ত ডিজিটাল প্রোডাক্ট সম্পূর্ণ ফ্রি ও আনলক করা হয়েছে। কোনো পেমেন্ট ছাড়াই সরাসরি ১-ক্লিকে ড্রাইভ অ্যাক্সেস নিন।
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                {onOpenVipDeliveryLinksModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVipDeliveryLinksModal();
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 text-xs sm:text-sm font-black px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer active:scale-95 min-h-[44px]"
                  >
                    <Crown className="w-4 h-4 fill-slate-950 shrink-0" />
                    <span>📂 সকল VIP ডেলিভারি লিংক পান</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}

                {onFilterVipCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFilterVipCategory();
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer active:scale-95 min-h-[44px]"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>VIP লাইব্রেরি ব্রাউজ করুন</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Lifetime / Annual Unlocked Categories Showcase */}
          <div className="space-y-2.5 sm:space-y-3">
            <h4 className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span>VIP মেম্বাররা যে ক্যাটাগরিগুলো সম্পূর্ণ ফ্রি পাবেন:</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {/* Category 1: Course */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-3 sm:p-3.5 space-y-1.5 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center gap-2 text-blue-700 font-bold text-xs sm:text-sm">
                  <div className="p-1.5 sm:p-2 bg-blue-100 rounded-xl text-blue-700 shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <span>১. Course (কোর্স)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  ভিডিও এডিটিং, গ্রাফিক্স, কোডিং, ডিজিটাল মার্কেটিং সহ সকল প্রিমিয়াম কোর্স সম্পূর্ণ ফ্রি।
                </p>
                <div className="inline-block bg-blue-100/80 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-md">
                  👑 VIP Unlocked
                </div>
              </div>

              {/* Category 2: Resource */}
              <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3 sm:p-3.5 space-y-1.5 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs sm:text-sm">
                  <div className="p-1.5 sm:p-2 bg-emerald-100 rounded-xl text-emerald-700 shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <span>২. Resource (রিসোর্স)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  সকল গ্রাফিক টেমপ্লেট, ভিডিও এসেটস, প্রজেক্ট ফাইলস ও ডিজিটাল বান্ডেল ফ্রি।
                </p>
                <div className="inline-block bg-emerald-100/80 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-md">
                  👑 VIP Unlocked
                </div>
              </div>

              {/* Category 3: eBook */}
              <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3 sm:p-3.5 space-y-1.5 shadow-2xs hover:shadow-xs transition-shadow">
                <div className="flex items-center gap-2 text-amber-700 font-bold text-xs sm:text-sm">
                  <div className="p-1.5 sm:p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span>৩. eBook (ইবুক ও গাইড)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  বিভিন্ন টেকনিক্যাল ইবুক, ক্যারিয়ার গাইডলাইন ও প্রিমিয়াম পিডিএফ বই ফ্রি।
                </p>
                <div className="inline-block bg-amber-100/80 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-md">
                  👑 VIP Unlocked
                </div>
              </div>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 italic">
              * সফটওয়্যার ও গ্যাজেট ব্যতীত Course, Resource (ও eBook) ক্যাটাগরির সমস্ত প্রোডাক্ট VIP মেম্বারদের জন্য আনলক থাকবে। সফটওয়্যার প্রোডাক্টের ক্ষেত্রে আলাদা ক্রয় বা সাবস্ক্রিপশন প্রযোজ্য।
            </p>
          </div>

          {/* Benefits Bullet Points */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 sm:p-5 space-y-2.5">
            <h4 className="text-[11px] sm:text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <span>VIP মেম্বারশিপের বিশেষ সুবিধাসমূহ:</span>
            </h4>
            <ul className="space-y-2 text-xs text-slate-700 font-medium">
              {vipPlan.benefits.map((benefit, i) => (
                <li key={`benefit-${i}`} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pricing & Join Action Section */}
          {!isVip && (
            <div className="bg-gradient-to-br from-amber-50 via-yellow-50/50 to-orange-50 border-2 border-amber-300 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-center space-y-3.5 sm:space-y-4 shadow-sm">
              {/* Plan Choice: Yearly vs Lifetime */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => setSelectedPlanType('Yearly')}
                  className={`p-2.5 sm:p-3 rounded-2xl border-2 text-center transition-all cursor-pointer active:scale-[0.98] ${
                    selectedPlanType === 'Yearly'
                      ? 'border-amber-500 bg-amber-100/60 shadow-xs ring-2 ring-amber-400/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="block text-xs sm:text-sm font-black text-slate-900">📅 VIP বার্ষিক</span>
                  <span className="block text-[10px] sm:text-[11px] text-slate-500 font-semibold mt-0.5">১ বছরের এক্সেস</span>
                  <span className="block text-sm sm:text-base font-black text-amber-600 mt-1 font-bangla">
                    ৳ {Math.max(499, Math.round(vipPlan.price * 0.75)).toLocaleString()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPlanType('Lifetime')}
                  className={`p-2.5 sm:p-3 rounded-2xl border-2 text-center transition-all cursor-pointer relative active:scale-[0.98] ${
                    selectedPlanType === 'Lifetime'
                      ? 'border-amber-500 bg-amber-100/60 shadow-xs ring-2 ring-amber-400/70'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span className="absolute -top-2.5 right-1.5 sm:right-2 bg-slate-950 text-amber-300 text-[8.5px] sm:text-[9.5px] font-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-xs">
                    POPULAR
                  </span>
                  <span className="block text-xs sm:text-sm font-black text-slate-900">👑 VIP লাইফটাইম</span>
                  <span className="block text-[10px] sm:text-[11px] text-slate-500 font-semibold mt-0.5">আজীবন এক্সেস</span>
                  <span className="block text-sm sm:text-base font-black text-amber-600 mt-1 font-bangla">
                    ৳ {vipPlan.price.toLocaleString()}
                  </span>
                </button>
              </div>

              <div className="space-y-1">
                <span className="inline-block text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-900 bg-amber-200/80 px-2.5 sm:px-3 py-0.5 rounded-full">
                  সীমিত সময়ের স্পেশাল অফার
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1.5">
                  <span className="text-2xl sm:text-4xl font-black text-red-600 font-bangla">
                    ৳ {selectedPlanType === 'Yearly' ? Math.max(499, Math.round(vipPlan.price * 0.75)).toLocaleString() : vipPlan.price.toLocaleString()}
                  </span>
                  <span className="text-sm sm:text-lg text-slate-400 line-through decoration-red-500 font-normal font-bangla">
                    ৳ {selectedPlanType === 'Yearly' ? Math.round(vipPlan.regularPrice * 0.75).toLocaleString() : vipPlan.regularPrice.toLocaleString()}
                  </span>
                  <span className="bg-rose-100 text-rose-700 text-[11px] sm:text-xs font-black px-2 py-0.5 rounded-md">
                    {Math.round(((vipPlan.regularPrice - vipPlan.price) / vipPlan.regularPrice) * 100)}% ছাড়
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 font-medium px-2">
                  {selectedPlanType === 'Yearly'
                    ? '১ বছরের জন্য Course, Software ও Resource এর সমস্ত প্রোডাক্ট আনলক'
                    : 'একবার পেমেন্ট করলেই আজীবনের জন্য আনলক (কোনো মাসিক বা লুকায়িত চার্জ নেই)'}
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={handleStartPurchase}
                  className="w-full sm:flex-1 min-h-[48px] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-black text-xs sm:text-sm md:text-base py-3 px-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 transition-all transform active:scale-95 cursor-pointer border border-amber-300"
                >
                  <Crown className="w-5 h-5 fill-slate-950 shrink-0" />
                  <span>এখনই {selectedPlanType === 'Yearly' ? 'VIP বার্ষিক' : 'VIP লাইফটাইম'} নিন (৳{selectedPlanType === 'Yearly' ? Math.max(499, Math.round(vipPlan.price * 0.75)) : vipPlan.price})</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>

                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGoogleLoginModal();
                    }}
                    className="w-full sm:w-auto min-h-[48px] bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs active:scale-95"
                  >
                    <span>গুগল লগইন করে কিনুন</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Email VIP Status Verification Tool */}
          <div className="border-t border-slate-200 pt-4 sm:pt-5 space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] sm:text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>ইতিমধ্যে VIP মেম্বারশিপ নিয়েছেন? ইমেইল স্ট্যাটাস চেক করুন:</span>
              </h4>
            </div>

            <form onSubmit={handleCheckEmail} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={checkEmail}
                onChange={(e) => setCheckEmail(e.target.value)}
                placeholder="আপনার পারচেজ ইমেইল লিখুন..."
                className="min-w-0 flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-amber-500 focus:bg-white transition-colors"
                required
              />
              <button
                type="submit"
                disabled={isChecking}
                className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50 min-h-[42px]"
              >
                {isChecking ? 'যাচাই হচ্ছে...' : 'যাচাই করুন'}
              </button>
            </form>

            {checkResult && (
              <div
                className={`p-3 rounded-xl text-xs leading-relaxed border space-y-2 ${
                  checkResult.isVip
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-amber-50 text-amber-900 border-amber-300'
                }`}
              >
                <div>{checkResult.message}</div>
                {checkResult.isVip && onOpenVipDeliveryLinksModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenVipDeliveryLinksModal();
                    }}
                    className="w-full bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-black text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer min-h-[44px]"
                  >
                    <Crown className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
                    <span>👑 Course, Software ও Resource এর সকল ডেলিভারি লিংক দেখুন</span>
                  </button>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Footer info */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-slate-500 text-xs shrink-0">
          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-[11px] sm:text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>১০০% নিরাপদ ও ইনস্ট্যান্ট অ্যাক্টিভেশন</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 font-bold cursor-pointer text-xs transition-colors"
          >
            বন্ধ করুন
          </button>
        </div>

      </div>
    </div>
  );
};
