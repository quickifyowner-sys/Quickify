import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Send,
  HelpCircle,
  Info,
  DollarSign,
  Phone,
  Key,
  ShieldCheck,
  FileText,
  BadgePercent,
  ArrowRight,
  Layers,
  CreditCard,
  Lock,
  MessageSquare
} from 'lucide-react';
import { SiteSettings, SellSubmission, SellProductBuyingRate } from '../types';
import { saveSellSubmission, getSellerProfile } from '../services/storage';
import { auth } from '../lib/firebase';

interface SellProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SiteSettings;
  onOpenSellerDashboard?: () => void;
  selectedRateProduct?: SellProductBuyingRate | null;
}

const DEFAULT_CATEGORIES = [
  'জিমেইল অ্যাকাউন্ট (Gmail Account)',
  'ফেসবুক প্রোফাইল / পেজ (Facebook)',
  'টিকটক / ইনস্টাগ্রাম (TikTok / Instagram)',
  'টেলিগ্রাম / ডিসকর্ড (Telegram / Discord)',
  'প্রিমিয়াম গেইমিং / সাবস্ক্রিপশন আইডি',
  'অন্যান্য ডিজিটাল অ্যাকাউন্ট / সার্ভিস'
];

export const SellProductModal: React.FC<SellProductModalProps> = ({
  isOpen,
  onClose,
  settings,
  onOpenSellerDashboard,
  selectedRateProduct,
}) => {
  const sellSettings = settings.sellProductSettings || {
    enabled: true,
    notice: '',
    buyingRates: [
      { id: 'rate-1', accountType: 'জিমেইল অ্যাকাউন্ট (পুরাতন)', ratePerAccount: 20, instructions: '২০২০-২০২৩ সালের তৈরি জিমেইল', isActive: true },
      { id: 'rate-2', accountType: 'জিমেইল অ্যাকাউন্ট (নতুন)', ratePerAccount: 15, instructions: 'রিকভারি ইমেইল যুক্ত থাকা বাধ্যতামূলক', isActive: true },
      { id: 'rate-3', accountType: 'ফেসবুক প্রোফাইল আইডি', ratePerAccount: 25, instructions: 'টু-ফ্যাক্টর (2FA) কোডসহ', isActive: true }
    ]
  };

  const activeRates = (sellSettings.buyingRates || []).filter((r) => r.isActive !== false);

  // Form State
  const [sellerName, setSellerName] = useState('');
  const [sellerWhatsapp, setSellerWhatsapp] = useState('');
  const [sellerEmail, setSellerEmail] = useState('');
  const [selectedRate, setSelectedRate] = useState<SellProductBuyingRate | null>(null);
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [quantity, setQuantity] = useState(1);
  const [credentials, setCredentials] = useState('');
  const [askingPrice, setAskingPrice] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<'bkash' | 'nagad' | 'rocket' | 'upay' | 'bank'>('bkash');
  const [paymentNumber, setPaymentNumber] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Prefill from current auth user, saved profile & selected product card
  React.useEffect(() => {
    if (!isOpen) return;

    const rateToUse = selectedRateProduct || activeRates[0] || null;
    if (rateToUse) {
      setSelectedRate(rateToUse);
      setCategory(rateToUse.accountType);
      const unitPrice = rateToUse.ratePerAccount || 0;
      setAskingPrice(unitPrice * Math.max(1, quantity));
    }

    const user = auth.currentUser;
    const email = user?.email || '';
    if (email) {
      setSellerEmail(email);
    }
    const profile = getSellerProfile(email || user?.uid);
    if (profile) {
      if (profile.sellerName && !sellerName) setSellerName(profile.sellerName);
      if (profile.sellerWhatsapp && !sellerWhatsapp) setSellerWhatsapp(profile.sellerWhatsapp);
      if (profile.defaultPaymentMethod) setPaymentMethod(profile.defaultPaymentMethod as any);
      if (profile.defaultPaymentNumber) setPaymentNumber(profile.defaultPaymentNumber);
    } else if (user?.displayName && !sellerName) {
      setSellerName(user.displayName);
    }
  }, [isOpen, selectedRateProduct]);

  // UI Flow State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<SellSubmission | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Handle Rate Card Selection
  const handleRateSelect = (rate: SellProductBuyingRate) => {
    setSelectedRate(rate);
    setCategory(rate.accountType);
    const unitPrice = rate.ratePerAccount || 0;
    setAskingPrice(unitPrice * Math.max(1, quantity));
  };

  // Auto-calculate suggested price when quantity changes based on admin set rate
  const handleQuantityChange = (newQty: number) => {
    const validQty = Math.max(1, newQty);
    setQuantity(validQty);
    const unitPrice = selectedRate?.ratePerAccount || selectedRateProduct?.ratePerAccount || 0;
    setAskingPrice(unitPrice * validQty);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!sellerWhatsapp.trim() || sellerWhatsapp.trim().length < 10) {
      setErrorMsg('অনুগ্রহ করে সঠিক হোয়াটসঅ্যাপ মোবাইল নাম্বার প্রদান করুন।');
      return;
    }
    if (!credentials.trim()) {
      setErrorMsg('অনুগ্রহ করে অ্যাকাউন্টের ইমেইল, পাসওয়ার্ড ও রিকভারি বিস্তারিত তথ্য লিখুন।');
      return;
    }
    if (!paymentNumber.trim() || paymentNumber.trim().length < 11) {
      setErrorMsg('অনুগ্রহ করে পেমেন্ট গ্রহণের জন্য আপনার সঠিক বিকাশ/নগদ/রকেট/উপায় নম্বর প্রদান করুন।');
      return;
    }

    setIsSubmitting(true);
    try {
      const currentUser = auth.currentUser;
      const fallbackSellerName = sellerName.trim() || currentUser?.displayName || sellerWhatsapp.trim() || 'Seller';
      const res = await saveSellSubmission({
        sellerName: fallbackSellerName,
        sellerWhatsapp: sellerWhatsapp.trim(),
        sellerEmail: currentUser?.email || sellerEmail.trim() || undefined,
        userId: currentUser?.uid || undefined,
        category: selectedRate?.accountType || category,
        quantity: Math.max(1, quantity),
        credentials: credentials.trim(),
        askingPrice: Number(askingPrice) || 0,
        paymentMethod,
        paymentNumber: paymentNumber.trim(),
        paymentAccountType: 'Personal',
        additionalNotes: additionalNotes.trim() || undefined
      });

      setSubmittedData(res);
    } catch (err: any) {
      console.error('Error saving sell submission:', err);
      setErrorMsg('অনুরোধ সেভ করতে ব্যর্থ হয়েছে! অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySubmissionId = () => {
    if (!submittedData) return;
    navigator.clipboard.writeText(submittedData.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const ownerWhatsapp = settings.socialLinks?.whatsapp?.replace(/[^0-9]/g, '') || '8801875772983';

  const resetAndClose = () => {
    setSubmittedData(null);
    setErrorMsg(null);
    setCredentials('');
    setAskingPrice('');
    setPaymentNumber('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div key="sell-product-modal" className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden text-slate-800 my-auto"
        >
          {/* Header Bar */}
          <div className="bg-white text-slate-900 p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 text-blue-600 shadow-2xs">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight font-bangla">
                    Product Sell Form
                  </h2>
                  <span className="bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    Official Owner Buy
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 font-bangla">
                  আমাদের কাছে জিমেইল বা অ্যাকাউন্ট বিক্রি করে সরাসরি পারসোনাল নম্বরে পেমেন্ট নিন।
                </p>
              </div>
            </div>

            <button
              onClick={resetAndClose}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-500 hover:text-slate-900 transition-all cursor-pointer shrink-0"
              title="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content Body */}
          <div className="p-5 sm:p-6 max-h-[82vh] overflow-y-auto space-y-5 relative z-10 bg-slate-50/50 custom-scrollbar font-bangla">
            {/* If Submission Success Receipt */}
            {submittedData ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-6 text-center py-2"
              >
                <div className="w-20 h-20 bg-blue-100 border-2 border-blue-400 rounded-full flex items-center justify-center mx-auto text-blue-600 shadow-lg shadow-blue-600/10">
                  <CheckCircle2 className="w-10 h-10 animate-pulse" />
                </div>

                <div>
                  <span className="bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    আপনার তথ্য সফলভাবে জমা হয়েছে!
                  </span>
                  <h3 className="text-2xl font-bold text-slate-900 mt-2">
                    Submission Received
                  </h3>
                  <p className="text-xs text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
                    আপনার জমাকৃত তথ্য আমাদের সিকিউর ডাটাবেজে রেকর্ড করা হয়েছে। অ্যাডমিন টিম অ্যাকাউন্ট ভেরিফাই করে দ্রুত আপনার বিকাশ/নগদ নম্বরে পেমেন্ট পাঠিয়ে দিবে।
                  </p>
                </div>

                {/* Submission Receipt Glass Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-left space-y-3.5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-500">Submission ID:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs sm:text-sm text-blue-700 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
                        {submittedData.id}
                      </span>
                      <button
                        onClick={handleCopySubmissionId}
                        className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors cursor-pointer border border-slate-200"
                        title="Copy Submission ID"
                      >
                        {copiedId ? <Check className="w-4 h-4 text-blue-600" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block font-medium">ক্যাটাগরি / আইটেম:</span>
                      <span className="font-bold text-slate-800">{submittedData.category}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block font-medium">পরিমাণ:</span>
                      <span className="font-bold text-slate-800">{submittedData.quantity} টি</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block font-medium">নির্ধারিত মূল্য:</span>
                      <span className="font-black text-blue-600 text-sm">৳ {submittedData.askingPrice}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block font-medium">পেমেন্ট নম্বর:</span>
                      <span className="font-bold text-slate-800 uppercase">{submittedData.paymentMethod} - {submittedData.paymentNumber}</span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">স্ট্যাটাস:</span>
                    <span className="bg-amber-50 text-amber-800 border border-amber-200 font-bold px-3 py-0.5 rounded-full flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                      পেন্ডিং রিভিউ (Pending Review)
                    </span>
                  </div>
                </div>

                {/* Direct Owner WhatsApp Button */}
                <div className="pt-2 space-y-3">
                  <a
                    href={`https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent(
                      `আসসালামু আলাইকুম অনার! আমি অ্যাকাউন্ট বিক্রি করার জন্য একটি সাবমিশন করেছি।\n\n📌 Submission ID: ${submittedData.id}\n👤 সেলার নাম: ${submittedData.sellerName}\n📦 আইটেম: ${submittedData.category} (${submittedData.quantity}টি)\n💰 নির্ধারিত মূল্য: ৳${submittedData.askingPrice}\n📱 পেমেন্ট নম্বর: ${submittedData.paymentMethod.toUpperCase()} (${submittedData.paymentNumber})\n\nঅনুগ্রহ করে চেক করে পেমেন্ট সম্পন্ন করবেন। ধন্যবাদ!`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all text-sm cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>হোয়াটসঅ্যাপে অনারকে মেসেজ দিন (Direct Owner Chat)</span>
                  </a>

                  {onOpenSellerDashboard && (
                    <button
                      type="button"
                      onClick={() => {
                        resetAndClose();
                        onOpenSellerDashboard();
                      }}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 px-6 rounded-2xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 border border-slate-200"
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                      <span>ড্যাশবোর্ডে গিয়ে সাবমিশন ট্র্যাক করুন (Open Seller Dashboard)</span>
                    </button>
                  )}

                  <button
                    onClick={resetAndClose}
                    className="w-full bg-white hover:bg-slate-50 text-slate-600 font-bold py-3 px-6 rounded-2xl text-xs transition-colors cursor-pointer border border-slate-200"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </motion.div>
            ) : (
              /* Submission Form */
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Section 01: Item & Buying Rate Selection */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center">01</span>
                      আইটেম ও বিক্রয় পরিমাণ
                    </span>
                    <span className="text-[10px] text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-bold">
                      লাইভ বাইং রেট
                    </span>
                  </div>

                  {/* Selected Item Title Display Card */}
                  {selectedRate && (
                    <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block">
                          নির্বাচিত বিক্রয় আইটেম:
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {selectedRate.accountType}
                        </span>
                      </div>
                      <span className="bg-blue-600 text-white font-bold text-xs px-3 py-1 rounded-xl shadow-2xs">
                        {selectedRate.ratePerAccount > 0 ? `৳${selectedRate.ratePerAccount} / পিস` : 'আলোচনা সাপেক্ষে'}
                      </span>
                    </div>
                  )}

                  {/* Active Buying Rates List if user wants to change item */}
                  {!selectedRateProduct && activeRates.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <BadgePercent className="w-4 h-4 text-blue-600" />
                        <span>বিক্রয়ের জন্য আইটেম বেছে নিন:</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {activeRates.map((rate, idx) => {
                          const isSelected = selectedRate?.id === rate.id || category === rate.accountType;
                          return (
                            <div
                              key={`${rate.id}-${idx}`}
                              onClick={() => handleRateSelect(rate)}
                              className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-md font-bold'
                                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <div className="pr-2">
                                <span className="font-bold block text-xs">{rate.accountType}</span>
                                {rate.instructions && (
                                  <span className={`text-[10px] block mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                                    {rate.instructions}
                                  </span>
                                )}
                              </div>
                              <span className={`font-bold text-xs px-2.5 py-1 rounded-lg shrink-0 ${isSelected ? 'bg-white text-blue-800' : 'bg-blue-100 text-blue-800 border border-blue-200'}`}>
                                {rate.ratePerAccount > 0 ? `৳${rate.ratePerAccount}` : 'আলোচনা'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity input only */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                      <span>পরিমাণ (Quantity) *</span>
                      <span className="text-[10px] text-slate-500">সর্বনিম্ন ১ টি</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={quantity}
                      onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                {/* Section 02: Account Credentials & Security */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center">02</span>
                      অ্যাকাউন্টের তথ্য (Account Credentials)
                    </span>
                    <span className="text-[10px] text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      100% সিকিউর্ড
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-blue-600" />
                      অ্যাকাউন্টের ইমেইল, পাসওয়ার্ড ও রিকভারি বিবরণী *
                    </label>
                    <textarea
                      rows={4}
                      value={credentials}
                      onChange={(e) => setCredentials(e.target.value)}
                      placeholder={`উদাহরণ স্বরূপ লিখুন:\n\n1. ইমেইল: user123@gmail.com\n   পাসওয়ার্ড: Pass@1234\n   রিকভারি ইমেইল: rec123@gmail.com\n   2FA কোড / অতিরিক্ত তথ্য: ...`}
                      className="w-full bg-white border border-slate-300 rounded-xl p-3.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all leading-relaxed placeholder:text-slate-400 placeholder:font-sans shadow-2xs"
                    />
                  </div>
                </div>

                {/* Section 03: Read-Only Price & Payment Details */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center">03</span>
                      পেমেন্ট গ্রহন করার তথ্য (Payment Receive Info)
                    </span>
                    <span className="text-[10px] text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-bold flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      ইনস্ট্যান্ট ডিসবার্সমেন্ট
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Read-Only Auto-Calculated Price Display */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>মোট নির্ধারিত মূল্য (৳)</span>
                        <span className="text-[10px] text-blue-800 bg-blue-100 font-bold px-2 py-0.5 rounded-md border border-blue-200">
                          এডমিন নির্ধারিত
                        </span>
                      </label>
                      <div className="w-full bg-blue-50/80 border border-blue-200 rounded-xl px-3.5 py-2.5 text-sm font-bold text-blue-700 flex items-center justify-between select-none shadow-2xs">
                        <span>
                          {askingPrice && Number(askingPrice) > 0 ? `৳ ${Number(askingPrice).toLocaleString()}` : 'আলোচনা সাপেক্ষে'}
                        </span>
                        {selectedRate && selectedRate.ratePerAccount > 0 && (
                          <span className="text-[10.5px] font-bold text-slate-500">
                            (৳{selectedRate.ratePerAccount} × {quantity}টি)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        পেমেন্ট মেথড *
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as any)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                      >
                        <option value="bkash">bKash (বিকাশ পারসোনাল)</option>
                        <option value="nagad">Nagad (নগদ পারসোনাল)</option>
                        <option value="rocket">Rocket (রকেট পারসোনাল)</option>
                        <option value="upay">Upay (উপায় পারসোনাল)</option>
                        <option value="bank">Bank Transfer (ব্যাংক অ্যাকাউন্ট)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        পেমেন্ট গ্রহণের একাউন্ট নাম্বার *
                      </label>
                      <input
                        type="text"
                        value={paymentNumber}
                        onChange={(e) => setPaymentNumber(e.target.value)}
                        placeholder="যেমন: 01712345678"
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-400 shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 04: Seller WhatsApp Contact & Error handling */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center justify-center">04</span>
                      যোগাযোগ ও জমা দিন
                    </span>
                    <span className="text-[10px] text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200/80 font-bold flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      হোয়াটসঅ্যাপ কনফার্মেশন
                    </span>
                  </div>

                  {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      হোয়াটসঅ্যাপ নাম্বার (WhatsApp) *
                    </label>
                    <input
                      type="text"
                      value={sellerWhatsapp}
                      onChange={(e) => setSellerWhatsapp(e.target.value)}
                      placeholder="যেমন: 01800000000"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>
                </div>

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 hover:brightness-105 text-white font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-red-600/20 transition-all text-sm cursor-pointer disabled:opacity-50 active:scale-98 border border-red-500 uppercase font-bangla"
                >
                  {isSubmitting ? (
                    <span>জমা দেওয়া হচ্ছে...</span>
                  ) : (
                    <>
                      <span>জমা দিন ও পেমেন্ট রিকোয়েস্ট পাঠান</span>
                      <ArrowRight className="w-4.5 h-4.5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

