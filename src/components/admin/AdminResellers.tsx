import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Search,
  Settings,
  Eye,
  Trash2,
  AlertCircle,
  X,
  Save,
  Check,
  FileText,
  TrendingUp,
  Package,
  ShoppingBag,
  Copy,
  Phone,
  Mail,
  ExternalLink,
  Layers,
  ArrowRight
} from 'lucide-react';
import {
  ResellerProfile,
  ResellerSettings,
  Product,
  Order,
  CATEGORIES
} from '../../types';
import {
  getResellerProfiles,
  getResellerSettings,
  saveResellerSettings,
  updateResellerStatus,
  deleteResellerProfile,
  deleteAllResellerProfiles,
  getProducts,
  STORAGE_CHANGE_EVENT
} from '../../services/storage';

interface AdminResellersProps {
  onRefresh?: () => void;
  products?: Product[];
  orders?: Order[];
}

export const AdminResellers: React.FC<AdminResellersProps> = ({
  onRefresh,
  products = getProducts(),
  orders = []
}) => {
  const [resellers, setResellers] = useState<ResellerProfile[]>(getResellerProfiles());
  const [settings, setSettings] = useState<ResellerSettings>(getResellerSettings());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Approved' | 'Rejected'>('ALL');

  // Settings form states
  const [fee, setFee] = useState<number>(settings.registrationFee || 199);
  const [notice, setNotice] = useState(settings.noticeText || '');
  const [instructions, setInstructions] = useState(settings.paymentInstructions || '');
  const [bkash, setBkash] = useState(settings.paymentNumbers?.bkash || '');
  const [nagad, setNagad] = useState(settings.paymentNumbers?.nagad || '');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState(false);

  // Delete confirmation modals state
  const [deletingTarget, setDeletingTarget] = useState<ResellerProfile | null>(null);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Rejection modal
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // NID Preview modal
  const [nidPreviewModal, setNidPreviewModal] = useState<{ front?: string; back?: string; title: string } | null>(null);

  // Inspect Reseller Dashboard Modal state
  const [inspectingReseller, setInspectingReseller] = useState<ResellerProfile | null>(null);
  const [inspectSearch, setInspectSearch] = useState('');
  const [inspectCategory, setInspectCategory] = useState<string>('All');
  const [inspectCopiedId, setInspectCopiedId] = useState<string | null>(null);

  const refreshData = () => {
    setResellers(getResellerProfiles());
    setSettings(getResellerSettings());
    if (onRefresh) onRefresh();
  };

  useEffect(() => {
    refreshData();

    window.addEventListener(STORAGE_CHANGE_EVENT, refreshData);
    window.addEventListener('storage', refreshData);
    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, refreshData);
      window.removeEventListener('storage', refreshData);
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const updated: ResellerSettings = {
        ...settings,
        registrationFee: Number(fee) || 0,
        noticeText: notice.trim(),
        paymentInstructions: instructions.trim(),
        paymentNumbers: {
          bkash: bkash.trim(),
          nagad: nagad.trim()
        }
      };
      await saveResellerSettings(updated);
      setSettings(updated);
      setSettingsSavedMsg(true);
      setTimeout(() => setSettingsSavedMsg(false), 3000);
      refreshData();
    } catch (err) {
      console.error('Error saving reseller settings:', err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleApprove = async (id: string) => {
    await updateResellerStatus(id, 'Approved');
    refreshData();
  };

  const handleConfirmReject = async () => {
    if (!rejectingId) return;
    await updateResellerStatus(rejectingId, 'Rejected', rejectReason.trim() || 'আবেদনের তথ্য সঠিক নয়');
    setRejectingId(null);
    setRejectReason('');
    refreshData();
  };

  const handleConfirmSingleDelete = async () => {
    if (!deletingTarget) return;
    setIsDeleting(true);
    try {
      const targetId = deletingTarget.id;
      setResellers((prev) => prev.filter((r) => r && r.id !== targetId));
      if (targetId && targetId !== 'undefined') {
        await deleteResellerProfile(targetId);
      } else {
        await deleteResellerProfile('');
      }
      setDeletingTarget(null);
      refreshData();
    } catch (err) {
      console.error('Error deleting reseller profile:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteAll = async () => {
    setIsDeleting(true);
    try {
      const idsToDelete = filteredResellers
        .map((r) => r?.id)
        .filter((id): id is string => Boolean(id && id !== 'undefined'));

      if (idsToDelete.length > 0) {
        setResellers((prev) => prev.filter((r) => r?.id && !idsToDelete.includes(r.id)));
        await deleteAllResellerProfiles(idsToDelete);
      } else {
        await deleteAllResellerProfiles();
        setResellers([]);
      }
      setShowDeleteAllModal(false);
      refreshData();
    } catch (err) {
      console.error('Error deleting all reseller profiles:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredResellers = resellers.filter((r) => {
    if (!r) return false;
    const q = (search || '').toLowerCase();
    const rName = (r.resellerName || '').toLowerCase();
    const rEmail = (r.userEmail || '').toLowerCase();
    const rPhone = (r.phone || '').toLowerCase();
    const rTxn = (r.paymentTxnId || '').toLowerCase();
    const matchesSearch =
      rName.includes(q) ||
      rEmail.includes(q) ||
      rPhone.includes(q) ||
      rTxn.includes(q);
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pendingCount = resellers.filter((r) => r.status === 'Pending').length;
  const approvedCount = resellers.filter((r) => r.status === 'Approved').length;

  return (
    <div className="space-y-6 font-bangla">
      {/* Top Title & Stats Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-600" />
            <span>Reseller Control Hub</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-center">
            <span className="text-[10px] text-amber-700 font-bold block">পেন্ডিং আবেদন</span>
            <span className="text-sm font-black text-amber-900 font-mono">{pendingCount}</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-center">
            <span className="text-[10px] text-emerald-700 font-bold block">অ্যাপ্রুভড রিসেলার</span>
            <span className="text-sm font-black text-emerald-900 font-mono">{approvedCount}</span>
          </div>
        </div>
      </div>

      {/* Global Reseller Settings Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-600" />
            <span>রিসেলার ফি ও অ্যাকাউন্ট সেটিংস (Admin Reseller Settings)</span>
          </h3>

          {settingsSavedMsg && (
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              সেটিংস সেভ হয়েছে!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                রিসেলার রেজিস্ট্রেশন ফি (BDT ৳) *
              </label>
              <input
                type="number"
                value={fee}
                onChange={(e) => setFee(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-black text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                bKash পেমেন্ট নাম্বার (Send Money)
              </label>
              <input
                type="text"
                value={bkash}
                onChange={(e) => setBkash(e.target.value)}
                placeholder="01800000000"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Nagad পেমেন্ট নাম্বার (Send Money)
              </label>
              <input
                type="text"
                value={nagad}
                onChange={(e) => setNagad(e.target.value)}
                placeholder="01700000000"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              রিসেলার নোটিশ / গাইডলাইন বার্তা
            </label>
            <textarea
              rows={2}
              value={notice}
              onChange={(e) => setNotice(e.target.value)}
              placeholder="রিসেলারদের উদ্দেশ্যে বার্তা..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingSettings}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingSettings ? 'সেভ হচ্ছে...' : 'রিসেলার সেটিংস সেভ করুন'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Reseller Applications & Accounts List Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto">
            <h3 className="text-sm font-black text-slate-900">
              সকল রিসেলার আবেদন ও একাউন্ট তালিকা ({resellers.length})
            </h3>

            {resellers.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDeleteAllModal(true)}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0 active:scale-95 font-bangla"
                title="সকল রিসেলার আবেদন ও একাউন্ট তালিকা ডিলেট করুন"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>সকল আবেদন ডিলেট ({filteredResellers.length})</span>
              </button>
            )}
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="নাম, ইমেইল বা TrxID সার্চ..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto pb-1 sm:pb-0 shrink-0">
              {(['ALL', 'Pending', 'Approved', 'Rejected'] as const).map((st, idx) => (
                <button
                  key={`resell-st-${st}-${idx}`}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === st
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Resellers Table / List */}
        {filteredResellers.length > 0 ? (
          <div className="space-y-3">
            {filteredResellers.map((r, idx) => (
              <div
                key={`resell-item-${r?.id || idx}-${idx}`}
                className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3 hover:border-emerald-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900">
                        {r.resellerName}
                      </h4>
                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                          r.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : r.status === 'Pending'
                            ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                            : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 font-mono">
                      {r.userEmail} • WhatsApp: <span className="font-bold text-slate-800">{r.phone}</span>
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setInspectingReseller(r)}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer font-bangla border border-purple-500"
                      title="রিসেলারের ড্যাশবোর্ড ও ক্যাটালগ ইন্সপেক্ট করুন"
                    >
                      <Eye className="w-3.5 h-3.5 text-purple-200" />
                      <span>ড্যাশবোর্ড দেখুন</span>
                    </button>

                    {r.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => handleApprove(r.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>অ্যাপ্রুভ করুন</span>
                      </button>
                    )}

                    {r.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => setRejectingId(r.id)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>বাতিল করুন</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeletingTarget(r)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="ডিলেট করুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white p-3 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">পেমেন্ট ট্রানজেকশন</span>
                    <span className="font-mono font-bold text-emerald-700">
                      ৳{r.feePaid} ({r.paymentMethod}) • TrxID: {r.paymentTxnId}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">NID নম্বর</span>
                    <span className="font-mono font-bold text-slate-800">
                      {r.nidNumber || 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">আবেদনের তারিখ</span>
                      <span className="text-slate-600">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {(r.nidFrontUrl || r.nidBackUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          setNidPreviewModal({
                            front: r.nidFrontUrl,
                            back: r.nidBackUrl,
                            title: r.resellerName
                          })
                        }
                        className="bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>NID ছবি দেখুন</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 text-xs">
            কোনো রিসেলার রেকর্ড পাওয়া যায়নি।
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectingId && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">রিসেলার আবেদন বাতিল করুন</h3>
              <button onClick={() => setRejectingId(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">বাতিল করার কারণ (রিসেলার দেখতে পাবে)</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="যেমন: পেমেন্ট TrxID পাওয়া যায়নি বা NID ছবি অস্পষ্ট..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500 font-bangla"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                আবেদন বাতিল নিশ্চিত করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution NID Card Preview Modal */}
      {nidPreviewModal && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                NID ফটো ইন্সপেকশন: {nidPreviewModal.title}
              </h3>
              <button onClick={() => setNidPreviewModal(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {nidPreviewModal.front && (
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-600 block">NID Front Side</span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-900">
                    <img src={nidPreviewModal.front} alt="Front" className="w-full h-auto object-contain max-h-64 mx-auto" />
                  </div>
                </div>
              )}
              {nidPreviewModal.back && (
                <div className="space-y-1">
                  <span className="text-xs font-bold text-slate-600 block">NID Back Side</span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-900">
                    <img src={nidPreviewModal.back} alt="Back" className="w-full h-auto object-contain max-h-64 mx-auto" />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setNidPreviewModal(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single Reseller Item Delete Confirm Modal */}
      {deletingTarget && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 font-bangla">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-rose-600 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>রিসেলার অ্যাকাউন্ট ডিলেট নিশ্চিতকরণ</span>
              </h3>
              <button
                type="button"
                onClick={() => setDeletingTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <p className="font-bold">
                আপনি কি নিশ্চিত যে এই রিসেলার একাউন্টটি তালিকা থেকে স্থায়ীভাবে মুছে ফেলতে চান?
              </p>
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl space-y-1">
                <p>👤 রিসেলার নাম: <span className="font-bold text-slate-900">{deletingTarget.resellerName}</span></p>
                <p>✉️ ইমেইল: <span className="font-mono font-bold text-slate-900">{deletingTarget.userEmail}</span></p>
                <p>📱 ফোন/হোয়াটসঅ্যাপ: <span className="font-mono font-bold text-slate-900">{deletingTarget.phone}</span></p>
                <p>💳 পেমেন্ট TrxID: <span className="font-mono font-bold text-emerald-700">{deletingTarget.paymentTxnId}</span></p>
              </div>
              <p className="text-[11px] text-rose-600 font-semibold">
                ⚠️ এই অ্যাকশনটি রিকভার করা যাবে না!
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingTarget(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmSingleDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, ডিলেট করুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Reseller Applications Confirm Modal */}
      {showDeleteAllModal && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 font-bangla">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-rose-600 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>সকল আবেদন ও একাউন্ট মুছে ফেলুন</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDeleteAllModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <p className="font-bold text-sm text-slate-900">
                আপনি কি নিশ্চিত যে সকল ({filteredResellers.length} টি) রিসেলার আবেদন ও অ্যাকাউন্ট তালিকা স্থায়ীভাবে মুছে ফেলতে চান?
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                এই অপশনটি সিলেক্ট করলে ফিল্টারকৃত সকল রিসেলার আবেদন এবং ফায়ারবেস ডেটাবেজ থেকে এন্ট্রিগুলো খালি হয়ে যাবে।
              </p>
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl text-[11px] text-rose-800 font-bold">
                ⚠️ মোট {filteredResellers.length} টি আবেদন ডিলেট করা হবে।
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDeleteAllModal(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteAll}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isDeleting ? 'সব মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, সকল আবেদন ডিলেট করুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reseller Dashboard Inspection View (Full Screen) */}
      {inspectingReseller && (
        <div className="fixed inset-0 z-60 bg-white flex flex-col w-full h-full overflow-hidden font-bangla">
          <div className="bg-white w-full h-full flex flex-col overflow-hidden">
            {/* Top Inspector Header */}
            <div className="bg-white text-slate-900 px-6 py-4 sm:px-8 sm:py-5 shrink-0 flex items-center justify-between border-b border-slate-200 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 border border-emerald-200/80 rounded-2xl text-emerald-600">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Admin Inspector
                    </h2>
                    <span
                      className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                        inspectingReseller.status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : inspectingReseller.status === 'Pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {inspectingReseller.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                    রিসেলার: <span className="text-slate-900 font-bold">{inspectingReseller.resellerName}</span> ({inspectingReseller.userEmail})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectingReseller(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  title="বন্ধ করুন"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-6 lg:p-8 overflow-y-auto flex-1 space-y-6 bg-slate-50">
              {/* Reseller Info & Admin Quick Controls Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-600" />
                      <span>রিসেলার প্রোফাইল তথ্য ও অ্যাডমিন কন্ট্রোল</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      আবেদনের তারিখ: {new Date(inspectingReseller.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Status Toggle Quick Buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {inspectingReseller.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await handleApprove(inspectingReseller.id);
                          setInspectingReseller({ ...inspectingReseller, status: 'Approved' });
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>অ্যাপ্রুভ করুন</span>
                      </button>
                    )}

                    {inspectingReseller.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(inspectingReseller.id);
                        }}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>বাতিল করুন</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">হোয়াটসঅ্যাপ/মোবাইল</span>
                    <span className="font-bold text-slate-900 font-mono flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      {inspectingReseller.phone}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">জাতীয় পরিচয়পত্র (NID)</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {inspectingReseller.nidNumber || 'N/A'}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">পেমেন্ট TrxID</span>
                    <span className="font-mono font-bold text-emerald-700">
                      ৳{inspectingReseller.feePaid} ({inspectingReseller.paymentMethod}) • {inspectingReseller.paymentTxnId}
                    </span>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">NID ছবি ভিউ</span>
                      <span className="font-bold text-slate-700">
                        {inspectingReseller.nidFrontUrl || inspectingReseller.nidBackUrl ? 'আপলোডকৃত' : 'নাই'}
                      </span>
                    </div>
                    {(inspectingReseller.nidFrontUrl || inspectingReseller.nidBackUrl) && (
                      <button
                        type="button"
                        onClick={() =>
                          setNidPreviewModal({
                            front: inspectingReseller.nidFrontUrl,
                            back: inspectingReseller.nidBackUrl,
                            title: inspectingReseller.resellerName
                          })
                        }
                        className="bg-purple-100 hover:bg-purple-200 text-purple-800 text-[11px] font-bold px-2 py-1 rounded-lg transition-all cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Reseller Wholesale Product Catalog Inspection Header */}
              <div className="bg-white text-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Wholesale Product Catalog
                  </h3>
                </div>

                {(() => {
                  const resellProds = products.filter(
                    (p) => p.isActive !== false && typeof p.resellPrice === 'number' && p.resellPrice > 0
                  );
                  return (
                    <div className="bg-emerald-50 border border-emerald-200/80 px-3.5 py-1.5 rounded-xl text-center">
                      <span className="text-[10px] text-emerald-700 font-bold block uppercase">মোট রিসেলিং প্রোডাক্ট</span>
                      <span className="text-sm font-mono font-black text-emerald-900">{resellProds.length} টি</span>
                    </div>
                  );
                })()}
              </div>

              {/* Search & Category Filter for Inspector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inspectSearch}
                    onChange={(e) => setInspectSearch(e.target.value)}
                    placeholder="হোলসেল প্রোডাক্ট সার্চ করুন..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {['All', ...CATEGORIES].map((cat, idx) => (
                    <button
                      key={`inspect-cat-${cat}-${idx}`}
                      type="button"
                      onClick={() => setInspectCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        inspectCategory === cat
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reseller Products Inspector Catalog Grid */}
              {(() => {
                const resellableProds = products.filter(
                  (p) => p.isActive !== false && typeof p.resellPrice === 'number' && p.resellPrice > 0
                );
                const filtered = resellableProds.filter((p) => {
                  const matchesQuery = (p?.name || '').toLowerCase().includes((inspectSearch || '').toLowerCase()) || (p?.id || '').includes(inspectSearch || '');
                  const matchesCat = inspectCategory === 'All' || p.category === inspectCategory;
                  return matchesQuery && matchesCat;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-xs">
                      কোনো রিসেলিং প্রোডাক্ট রেকর্ড পাওয়া যায়নি।
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filtered.map((p, idx) => {
                      const profit = Math.max(0, p.price - (p.resellPrice || 0));
                      return (
                        <div
                          key={`inspect-prod-${p?.id || idx}-${idx}`}
                          className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 hover:border-purple-300 transition-all shadow-2xs flex flex-col justify-between"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                            />
                            <div className="flex-1 min-w-0 space-y-0.5">
                              <span className="text-[10px] font-black text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                                {p.category}
                              </span>
                              <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-tight">
                                {p.name}
                              </h4>

                              <div className="flex items-center gap-2 pt-1">
                                <div>
                                  <span className="text-[10px] text-slate-400 block line-through">৳{p.price}</span>
                                  <span className="text-xs font-black text-emerald-600 font-mono">
                                    ৳{p.resellPrice} <span className="text-[9px] font-bold font-bangla text-emerald-800">(হোলসেল)</span>
                                  </span>
                                </div>

                                <div className="ml-auto bg-amber-50 border border-amber-200 text-amber-900 px-2 py-0.5 rounded-lg text-right">
                                  <span className="text-[8px] text-amber-700 font-bold block">রিসেলার লাভ</span>
                                  <span className="text-[11px] font-black text-amber-700 font-mono">+৳{profit}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => {
                                const text = `🛍️ ${p.name}\n📂 ক্যাটাগরি: ${p.category}\n💰 রিটেইল প্রাইস: ৳${p.price}\n🔥 রিসেলিং পাইকারি প্রাইস: ৳${p.resellPrice}\n✨ রিসেলার প্রফিট: ৳${profit}\n\nবিবরণ:\n${p.description || 'ডিজিটাল ইনস্ট্যান্ট ডেলিভারি প্রোডাক্ট।'}`;
                                navigator.clipboard.writeText(text);
                                setInspectCopiedId(p.id);
                                setTimeout(() => setInspectCopiedId(null), 2000);
                              }}
                              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold py-1.5 px-2.5 rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              {inspectCopiedId === p.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700">কপি হয়েছে</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-slate-500" />
                                  <span>প্রচার বিবরণ কপি</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Bottom Close Bar */}
            <div className="p-4 bg-white border-t border-slate-200 flex justify-end shadow-2xs">
              <button
                type="button"
                onClick={() => setInspectingReseller(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                ড্যাশবোর্ড ইন্সপেকশন বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
