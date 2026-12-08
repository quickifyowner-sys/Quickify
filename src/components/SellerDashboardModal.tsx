import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ShieldCheck,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  User,
  Phone,
  Mail,
  Copy,
  Check,
  Search,
  PlusCircle,
  Send,
  AlertCircle,
  DollarSign,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Lock,
  LogOut,
  RefreshCw,
  Building2,
  ArrowLeft
} from 'lucide-react';
import { SellSubmission, SellerProfile, SiteSettings } from '../types';
import {
  getSellerSubmissionsByEmailOrUid,
  getSellerProfile,
  saveSellerProfile,
  STORAGE_CHANGE_EVENT
} from '../services/storage';
import { auth } from '../lib/firebase';
import { UserProfile } from './SideDrawer';

interface SellerDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onOpenGoogleLoginModal: () => void;
  onOpenSellProductModal: () => void;
  settings: SiteSettings;
}

export const SellerDashboardModal: React.FC<SellerDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onOpenGoogleLoginModal,
  onOpenSellProductModal,
  settings,
}) => {
  const [activeTab, setActiveTab] = useState<'submissions' | 'payment_info' | 'payout_history'>('submissions');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Submissions State from Storage Sync
  const [submissions, setSubmissions] = useState<SellSubmission[]>([]);

  // Payment Profile Form State
  const [sellerName, setSellerName] = useState('');
  const [sellerWhatsapp, setSellerWhatsapp] = useState('');
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState<'bkash' | 'nagad' | 'rocket' | 'upay' | 'bank' | string>('bkash');
  const [defaultPaymentNumber, setDefaultPaymentNumber] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Load User Submissions and Profile
  const loadSellerData = () => {
    const firebaseUser = auth.currentUser;
    const userEmail = currentUser?.email || firebaseUser?.email || '';
    const userId = firebaseUser?.uid || '';

    if (userEmail || userId) {
      const userSubs = getSellerSubmissionsByEmailOrUid(userEmail, userId);
      setSubmissions(userSubs);

      const prof = getSellerProfile(userEmail || userId);
      if (prof) {
        if (prof.sellerName) setSellerName(prof.sellerName);
        if (prof.sellerWhatsapp) setSellerWhatsapp(prof.sellerWhatsapp);
        if (prof.defaultPaymentMethod) setDefaultPaymentMethod(prof.defaultPaymentMethod);
        if (prof.defaultPaymentNumber) setDefaultPaymentNumber(prof.defaultPaymentNumber);
        if (prof.accountHolderName) setAccountHolderName(prof.accountHolderName);
        if (prof.bankName) setBankName(prof.bankName);
        if (prof.branchName) setBranchName(prof.branchName);
        if (prof.routingNumber) setRoutingNumber(prof.routingNumber);
      } else {
        if (currentUser?.name) setSellerName(currentUser.name);
      }
    } else {
      setSubmissions([]);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSellerData();
    }
  }, [isOpen, currentUser]);

  // Listen for storage changes in real time
  useEffect(() => {
    const handleStorageChange = () => {
      if (isOpen) {
        loadSellerData();
      }
    };
    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
  }, [isOpen, currentUser]);

  // Handle Save Payment Information Profile
  const handleSavePaymentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    const firebaseUser = auth.currentUser;
    const userEmail = currentUser?.email || firebaseUser?.email;

    if (!userEmail) {
      setProfileErrorMsg('পেমেন্ট সেটিং সেভ করার জন্য অনুগ্রহ করে প্রথমে গুগল দিয়ে লগইন করুন।');
      return;
    }

    if (!defaultPaymentNumber.trim() || defaultPaymentNumber.trim().length < 11) {
      setProfileErrorMsg('অনুগ্রহ করে সঠিক ১১ ডিজিটের মোবাইল / অ্যাকাউন্ট নম্বর লিখুন।');
      return;
    }

    setIsSavingProfile(true);
    try {
      await saveSellerProfile({
        userId: firebaseUser?.uid,
        email: userEmail,
        sellerName: sellerName.trim() || undefined,
        sellerWhatsapp: sellerWhatsapp.trim() || undefined,
        defaultPaymentMethod,
        defaultPaymentNumber: defaultPaymentNumber.trim(),
        accountHolderName: accountHolderName.trim() || undefined,
        bankName: bankName.trim() || undefined,
        branchName: branchName.trim() || undefined,
        routingNumber: routingNumber.trim() || undefined
      });

      setProfileSuccessMsg('আপনার পেমেন্ট গ্রহণের তথ্য সফলভাবে সেভ করা হয়েছে!');
      setTimeout(() => setProfileSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Error saving seller profile:', err);
      setProfileErrorMsg('পেমেন্ট তথ্য সেভ করতে সমস্যা হয়েছে! অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Filtered Submissions List
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      // Filter by status tab
      if (statusFilter !== 'all' && sub.status !== statusFilter) {
        return false;
      }
      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = sub.id.toLowerCase().includes(q);
        const matchesCat = sub.category.toLowerCase().includes(q);
        const matchesCred = sub.credentials?.toLowerCase().includes(q);
        const matchesMethod = sub.paymentMethod?.toLowerCase().includes(q);
        return matchesId || matchesCat || matchesCred || matchesMethod;
      }
      return true;
    });
  }, [submissions, statusFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = submissions.length;
    const pending = submissions.filter((s) => s.status === 'Pending');
    const approved = submissions.filter((s) => s.status === 'Approved');
    const rejected = submissions.filter((s) => s.status === 'Rejected');

    const totalEarned = approved.reduce((acc, curr) => acc + (curr.askingPrice || 0), 0);
    const pendingValue = pending.reduce((acc, curr) => acc + (curr.askingPrice || 0), 0);

    return {
      total,
      pendingCount: pending.length,
      pendingValue,
      approvedCount: approved.length,
      totalEarned,
      rejectedCount: rejected.length,
    };
  }, [submissions]);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!isOpen) return null;

  const firebaseUser = auth.currentUser;
  const userEmail = currentUser?.email || firebaseUser?.email;
  const isLoggedIn = Boolean(userEmail);

  const ownerWhatsapp = settings.socialLinks?.whatsapp?.replace(/[^0-9]/g, '') || '8801875772983';

  return (
    <AnimatePresence>
      <div key="seller-dashboard-modal" className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 flex flex-col w-full h-full min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 15 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full min-h-screen bg-slate-50 flex flex-col flex-1"
        >
          {/* Top Sticky Header Bar - Clean Light Premium Design */}
          <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-slate-900 px-3 sm:px-8 py-3.5 flex items-center justify-between border-b border-emerald-200/90 shrink-0 shadow-2xs">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">


              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 text-emerald-700 shadow-2xs">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm sm:text-lg font-black text-slate-900 flex items-center gap-1.5 truncate font-bangla">
                  <span>Seller Dashboard</span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate font-bangla">
                  আপনার বিক্রয়কৃত অ্যাকাউন্ট ও জিমেইলের রিয়েল-টাইম স্ট্যাটাস ও পেমেন্ট ট্র্যাক করুন।
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-2">
              <button
                onClick={onClose}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs p-2 sm:px-4 sm:py-2 rounded-xl transition-all cursor-pointer border border-slate-200 flex items-center gap-1 shadow-2xs shrink-0 active:scale-95"
                title="Close Dashboard"
              >
                <span className="hidden md:inline font-bangla">Back To Shop</span>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Modal Content Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-5 bg-slate-50">
            {/* If NOT Logged In: Show Secure Login Verification Gate */}
            {!isLoggedIn ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 text-center space-y-6 shadow-xs my-4">
                <div className="w-20 h-20 bg-emerald-50 border-4 border-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-sm">
                  <Lock className="w-10 h-10 text-emerald-600" />
                </div>

                <div className="max-w-md mx-auto space-y-2">
                  <span className="bg-amber-100 text-amber-800 border border-amber-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                    Login Verification Required
                  </span>
                  <h3 className="text-2xl font-black text-slate-900">
                    সেকশনটি দেখতে প্রথমে লগইন করুন
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    আপনার জমাকৃত সমস্ত ডিজিটাল অ্যাকাউন্ট, পেমেন্ট স্ট্যাটাস এবং উপার্জন বিবরণী সুরক্ষিত রাখতে লগইন করা আবশ্যক।
                  </p>
                </div>

                <div className="pt-2 max-w-sm mx-auto space-y-3">
                  <button
                    onClick={onOpenGoogleLoginModal}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-emerald-600/25 transition-all text-sm cursor-pointer active:scale-98"
                  >
                    <svg className="w-5 h-5 bg-white p-0.5 rounded-full shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করুন</span>
                  </button>

                  <p className="text-[11px] text-slate-400">
                    🔒 শতভাগ নিরাপদ ফায়ারবেস অথেন্টিকেশন প্রসেস
                  </p>
                </div>
              </div>
            ) : (
              /* User Logged In: Full Seller Dashboard View */
              <>
                {/* Seller Top Info & Action Header */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-lg flex items-center justify-center shrink-0 border border-emerald-200">
                      {userEmail?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">
                          {sellerName || userEmail?.split('@')[0]}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Logged In
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{userEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={onOpenSellProductModal}
                      className="flex-1 sm:flex-initial bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-95"
                    >
                      <PlusCircle className="w-4 h-4 text-emerald-300" />
                      <span>নতুন প্রোডাক্ট সেল করুন</span>
                    </button>
                  </div>
                </div>

                {/* Seller Overview Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="text-[11px] font-bold uppercase tracking-wider">মোট সাবমিশন</span>
                      <ShoppingBag className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900">{stats.total}</span>
                      <span className="text-[10px] text-slate-400 font-medium">আইটেম</span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/30 shadow-2xs">
                    <div className="flex items-center justify-between text-amber-800">
                      <span className="text-[11px] font-bold uppercase tracking-wider">পেন্ডিং রিভিউ</span>
                      <Clock className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-black text-amber-900">{stats.pendingCount}</span>
                      <span className="text-xs font-black text-amber-700">৳{stats.pendingValue}</span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
                    <div className="flex items-center justify-between text-emerald-800">
                      <span className="text-[11px] font-bold uppercase tracking-wider">পেমেন্ট সম্পন্ন (Sold)</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-black text-emerald-900">{stats.approvedCount}</span>
                      <span className="text-xs font-black text-emerald-700">৳{stats.totalEarned}</span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-red-200 bg-red-50/30 shadow-2xs">
                    <div className="flex items-center justify-between text-red-800">
                      <span className="text-[11px] font-bold uppercase tracking-wider">বাতিল / Rejected</span>
                      <XCircle className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-black text-red-900">{stats.rejectedCount}</span>
                      <span className="text-[10px] text-red-600 font-medium">আইটেম</span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Tabs Bar */}
                <div className="bg-slate-200/80 p-1.5 rounded-2xl flex items-center gap-1.5 text-xs font-black overflow-x-auto">
                  <button
                    onClick={() => setActiveTab('submissions')}
                    className={`flex-1 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'submissions'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    <span>আমার সাবমিশন ও ট্র্যাকিং ({submissions.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('payment_info')}
                    className={`flex-1 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'payment_info'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <span>পেমেন্ট গ্রহণের তথ্য (Payout Info)</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('payout_history')}
                    className={`flex-1 py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === 'payout_history'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                    }`}
                  >
                    <TrendingUp className="w-4 h-4 text-purple-600" />
                    <span>উপার্জন ও সাপোর্ট</span>
                  </button>
                </div>

                {/* TAB 1: SUBMISSIONS & TRACKING */}
                {activeTab === 'submissions' && (
                  <div className="space-y-4">
                    {/* Filters & Search Bar */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                      {/* Filter Pills */}
                      <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 w-full sm:w-auto overflow-x-auto">
                        <button
                          onClick={() => setStatusFilter('all')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                            statusFilter === 'all'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          সবগুলো ({submissions.length})
                        </button>
                        <button
                          onClick={() => setStatusFilter('Pending')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                            statusFilter === 'Pending'
                              ? 'bg-amber-600 text-white'
                              : 'text-amber-800 hover:bg-amber-50'
                          }`}
                        >
                          পেন্ডিং ({stats.pendingCount})
                        </button>
                        <button
                          onClick={() => setStatusFilter('Approved')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                            statusFilter === 'Approved'
                              ? 'bg-emerald-600 text-white'
                              : 'text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          অনুমোদিত ({stats.approvedCount})
                        </button>
                        <button
                          onClick={() => setStatusFilter('Rejected')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                            statusFilter === 'Rejected'
                              ? 'bg-red-600 text-white'
                              : 'text-red-800 hover:bg-red-50'
                          }`}
                        >
                          বাতিল ({stats.rejectedCount})
                        </button>
                      </div>

                      {/* Search Bar */}
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Submission ID বা কি-ওয়ার্ড খুঁজুন..."
                          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Submissions List */}
                    {filteredSubmissions.length === 0 ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                        <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">কোনো সাবমিশন রেকর্ড পাওয়া যায়নি</p>
                        <p className="text-xs text-slate-400">
                          {searchQuery
                            ? `"${searchQuery}" ফিল্টারে কোনো তথ্য মেলেনি।`
                            : 'আপনি এখনো কোনো জিমেইল বা অ্যাকাউন্ট বিক্রির জন্য জমা দেননি।'}
                        </p>
                        <button
                          onClick={onOpenSellProductModal}
                          className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all"
                        >
                          + জিমেইল / অ্যাকাউন্ট বিক্রি করুন
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredSubmissions.map((sub, idx) => {
                          const isExpanded = expandedSubmissionId === sub.id;
                          return (
                            <div
                              key={`${sub.id}-${idx}`}
                              className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden transition-all hover:border-slate-300"
                            >
                              {/* Main Row */}
                              <div
                                onClick={() => setExpandedSubmissionId(isExpanded ? null : sub.id)}
                                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none hover:bg-slate-50/50"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-black text-xs text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 flex items-center gap-1.5">
                                      <span>{sub.id}</span>
                                      <button
                                        onClick={(e) => handleCopyId(sub.id, e)}
                                        className="text-slate-400 hover:text-slate-700 p-0.5"
                                        title="Copy ID"
                                      >
                                        {copiedId === sub.id ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    </span>

                                    {/* Status Badge */}
                                    {sub.status === 'Pending' && (
                                      <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                                        পেন্ডিং রিভিউ (Pending)
                                      </span>
                                    )}
                                    {sub.status === 'Approved' && (
                                      <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        অনুমোদিত ও পেমেন্ট সম্পন্ন!
                                      </span>
                                    )}
                                    {sub.status === 'Rejected' && (
                                      <span className="bg-red-100 text-red-900 border border-red-300 text-[11px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                                        <XCircle className="w-3.5 h-3.5 text-red-600" />
                                        বাতিল (Rejected)
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 pt-0.5">
                                    <span>{sub.category}</span>
                                    <span>•</span>
                                    <span>{sub.quantity} টি</span>
                                    <span>•</span>
                                    <span className="text-slate-400 font-normal">
                                      {new Date(sub.createdAt).toLocaleDateString('bn-BD', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric'
                                      })}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                  <div className="text-left sm:text-right">
                                    <span className="text-[10px] text-slate-400 block font-medium">বিক্রয় মূল্য:</span>
                                    <span className="font-black text-emerald-700 text-base">৳ {sub.askingPrice}</span>
                                  </div>

                                  <button
                                    type="button"
                                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
                                  >
                                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                  </button>
                                </div>
                              </div>

                              {/* Expanded Details Panel */}
                              {isExpanded && (
                                <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs space-y-3">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                                      <span className="text-slate-500 font-bold block text-[11px]">পেমেন্ট গ্রহনের মাধ্যম:</span>
                                      <span className="font-extrabold text-slate-900 uppercase">
                                        {sub.paymentMethod} - {sub.paymentNumber}
                                      </span>
                                    </div>

                                    {sub.paymentTrxId && (
                                      <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 space-y-1">
                                        <span className="text-emerald-800 font-bold block text-[11px]">পেমেন্ট ট্রানজেকশন ID:</span>
                                        <span className="font-mono font-black text-emerald-950 text-sm">
                                          {sub.paymentTrxId}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Credentials Provided */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1">
                                    <span className="text-slate-500 font-bold block text-[11px]">জমাকৃত অ্যাকাউন্ট তথ্যাবলী:</span>
                                    <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                      {sub.credentials}
                                    </pre>
                                  </div>

                                  {sub.adminNote && (
                                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 space-y-1">
                                      <span className="text-amber-900 font-bold block text-[11px]">অ্যাডমিন নোট / বার্তা:</span>
                                      <p className="text-amber-950 text-xs">{sub.adminNote}</p>
                                    </div>
                                  )}

                                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                                    <span>হোয়াটসঅ্যাপ: {sub.sellerWhatsapp}</span>
                                    <a
                                      href={`https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent(
                                        `আসসালামু আলাইকুম অনার! আমার সেল সাবমিশন ID ${sub.id} সম্পর্কে জানতে চাচ্ছি।`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                      <span>অনুনয় / অ্যাডমিন চ্যাট</span>
                                    </a>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: PAYMENT INFO MANAGEMENT */}
                {activeTab === 'payment_info' && (
                  <form onSubmit={handleSavePaymentProfile} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4 shadow-2xs">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-emerald-600" />
                        <span>ডিফল্ট পেমেন্ট গ্রহণের অ্যাকাউন্ট সেট করুন (Saved Payment Methods)</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        এখানে আপনার বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্ট সেট করে রাখলে পরবর্তীতে দ্রুত অ্যাকাউন্ট বিক্রি করতে পারবেন।
                      </p>
                    </div>

                    {profileSuccessMsg && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{profileSuccessMsg}</span>
                      </div>
                    )}

                    {profileErrorMsg && (
                      <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>{profileErrorMsg}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          আপনার নাম (Seller Name)
                        </label>
                        <input
                          type="text"
                          value={sellerName}
                          onChange={(e) => setSellerName(e.target.value)}
                          placeholder="আপনার নাম লিখুন"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          হোয়াটসঅ্যাপ মোবাইল নম্বর (WhatsApp)
                        </label>
                        <input
                          type="text"
                          value={sellerWhatsapp}
                          onChange={(e) => setSellerWhatsapp(e.target.value)}
                          placeholder="যেমন: 01800000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          ডিফল্ট পেমেন্ট মেথড *
                        </label>
                        <select
                          value={defaultPaymentMethod}
                          onChange={(e) => setDefaultPaymentMethod(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="bkash">bKash (বিকাশ পারসোনাল)</option>
                          <option value="nagad">Nagad (নগদ পারসোনাল)</option>
                          <option value="rocket">Rocket (রকেট পারসোনাল)</option>
                          <option value="upay">Upay (উপায় পারসোনাল)</option>
                          <option value="bank">Bank Transfer (ব্যাংক অ্যাকাউন্ট)</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          পেমেন্ট গ্রহণের একাউন্ট নাম্বার *
                        </label>
                        <input
                          type="text"
                          value={defaultPaymentNumber}
                          onChange={(e) => setDefaultPaymentNumber(e.target.value)}
                          placeholder="যেমন: 01712345678"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    {defaultPaymentMethod === 'bank' && (
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-emerald-600" />
                          ব্যাংক অ্যাকাউন্ট বিবরণী (Bank Account Details)
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={accountHolderName}
                            onChange={(e) => setAccountHolderName(e.target.value)}
                            placeholder="অ্যাকাউন্ট হোল্ডারের নাম"
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                          />
                          <input
                            type="text"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="ব্যাংকের নাম (e.g. Dutch Bangla Bank)"
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                          />
                          <input
                            type="text"
                            value={branchName}
                            onChange={(e) => setBranchName(e.target.value)}
                            placeholder="ব্রাঞ্চের নাম (Branch)"
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                          />
                          <input
                            type="text"
                            value={routingNumber}
                            onChange={(e) => setRoutingNumber(e.target.value)}
                            placeholder="রাউটিং নম্বর (Routing Number)"
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3.5 px-6 rounded-xl transition-all shadow-md text-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSavingProfile ? 'সেভ করা হচ্ছে...' : 'পেমেন্ট প্রোফাইল সেভ করুন (Save Settings)'}
                    </button>
                  </form>
                )}

                {/* TAB 3: PAYOUT HISTORY & SUPPORT */}
                {activeTab === 'payout_history' && (
                  <div className="space-y-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-2xs">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-purple-600" />
                          <span>সফল পেমেন্ট হিস্ট্রি (Completed Payouts)</span>
                        </h3>
                        <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                          মোট উপার্জিত: ৳{stats.totalEarned}
                        </span>
                      </div>

                      {stats.approvedCount === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                          <p className="font-bold text-slate-700">এখনো কোনো উপার্জিত পেমেন্ট সম্পূর্ণ হয়নি</p>
                          <p className="text-slate-400">
                            আপনার অ্যাকাউন্ট অথবা জিমেইল সাবমিশন অ্যাডমিন টিম চেক করে অনুমোদিত করলে পেমেন্ট পাঠিয়ে ট্রানজেকশন ID যোগ করে দিবে।
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {submissions
                            .filter((s) => s.status === 'Approved')
                            .map((sub, idx) => (
                              <div
                                key={`${sub.id}-${idx}`}
                                className="bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <div className="flex items-center gap-2 font-bold text-slate-900">
                                    <span>{sub.category} ({sub.quantity}টি)</span>
                                    <span className="text-emerald-700">• ৳{sub.askingPrice}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    পেমেন্ট নম্বর: {sub.paymentMethod.toUpperCase()} ({sub.paymentNumber})
                                  </p>
                                </div>

                                <div className="text-left sm:text-right font-mono">
                                  <span className="text-[10px] text-emerald-800 font-bold block">
                                    TrxID: {sub.paymentTrxId || 'N/A'}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(sub.updatedAt || sub.createdAt).toLocaleDateString('bn-BD')}
                                  </span>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Direct Owner Chat Card */}
                    <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 rounded-2xl space-y-3 shadow-md">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-emerald-400 shrink-0">
                          <Send className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-white">অনারের সাথে সরাসরি যোগাযোগ</h4>
                          <p className="text-xs text-slate-300">
                            পেমেন্ট বা অ্যাকাউন্ট কেনাবেচা সংক্রান্ত প্রয়োজনে অনারের অফিশিয়াল হোয়াটসঅ্যাপে ডায়রেক্ট নক দিন।
                          </p>
                        </div>
                      </div>

                      <a
                        href={`https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent(
                          `আসসালামু আলাইকুম অনার! আমি একজন ভেরিফাইড সেলার (${userEmail})। আমার সেল সংক্রান্ত বিষয়ে সাহায্য চাচ্ছি।`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs transition-all shadow-md cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>অনার হোয়াটসঅ্যাপ চ্যাট অপেন করুন (Official Owner WhatsApp)</span>
                      </a>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
