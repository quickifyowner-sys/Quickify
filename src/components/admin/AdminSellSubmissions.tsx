import React, { useState } from 'react';
import {
  SiteSettings,
  SellSubmission,
  SellProductBuyingRate,
  SellProductSettings
} from '../../types';
import {
  getSellSubmissions,
  updateSellSubmissionStatus,
  deleteSellSubmission,
  saveSettings
} from '../../services/storage';
import { ConfirmModal } from '../ConfirmModal';
import { ImageCropperModal } from '../ImageCropperModal';
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  MessageSquare,
  Key,
  Eye,
  EyeOff,
  Plus,
  Save,
  DollarSign,
  Phone,
  User,
  ShieldCheck,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Edit,
  Upload,
  Crop,
  X,
  Tag,
  Layers,
  FileText
} from 'lucide-react';

interface AdminSellSubmissionsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminSellSubmissions: React.FC<AdminSellSubmissionsProps> = ({
  settings,
  onRefresh,
}) => {
  const [submissions, setSubmissions] = useState<SellSubmission[]>(() => getSellSubmissions());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Approved' | 'Rejected'>('ALL');

  // Show/Hide Credentials Toggle State
  const [showCredentialsMap, setShowCredentialsMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modal Dialogs State
  const [selectedSubForAction, setSelectedSubForAction] = useState<SellSubmission | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'delete' | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [paymentTrxInput, setPaymentTrxInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Settings Form State
  const [sellEnabled, setSellEnabled] = useState<boolean>(
    settings.sellProductSettings?.enabled ?? true
  );
  const [sellNotice, setSellNotice] = useState<string>(
    settings.sellProductSettings?.notice || ''
  );
  const [buyingRates, setBuyingRates] = useState<SellProductBuyingRate[]>(
    settings.sellProductSettings?.buyingRates || [
      { id: 'rate-1', accountType: 'জিমেইল অ্যাকাউন্ট (পুরাতন)', ratePerAccount: 20, instructions: '২০২০-২০২৩ সালের তৈরি জিমেইল', isActive: true },
      { id: 'rate-2', accountType: 'জিমেইল অ্যাকাউন্ট (নতুন)', ratePerAccount: 15, instructions: 'রিকভারি ইমেইল যুক্ত থাকা বাধ্যতামূলক', isActive: true },
      { id: 'rate-3', accountType: 'ফেসবুক প্রোফাইল আইডি', ratePerAccount: 25, instructions: 'টু-ফ্যাক্টর (2FA) কোডসহ', isActive: true },
      { id: 'rate-4', accountType: 'অন্যান্য অ্যাকাউন্ট / সার্ভিস', ratePerAccount: 0, instructions: 'আপনার প্রত্যাশিত দাম নিচে উল্লেখ করুন', isActive: true }
    ]
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccessMsg, setSettingsSuccessMsg] = useState(false);

  // Sell Product Modal & Cropper States (Matching Add New Product system)
  const [showRateModal, setShowRateModal] = useState(false);
  const [editingRateId, setEditingRateId] = useState<string | null>(null);

  // Form Fields for Sell Product Modal
  const [rateAccountType, setRateAccountType] = useState('');
  const [rateCategory, setRateCategory] = useState('Gmail Accounts');
  const [ratePrice, setRatePrice] = useState<number | ''>(20);
  const [rateUnitName, setRateUnitName] = useState('প্রতি পিস');
  const [rateImage, setRateImage] = useState('');
  const [rateInstructions, setRateInstructions] = useState('');
  const [rateDescription, setRateDescription] = useState('');
  const [rateRequirementsText, setRateRequirementsText] = useState('');
  const [rateIsActive, setRateIsActive] = useState(true);
  const [rateFormError, setRateFormError] = useState('');

  // Image Cropper & Delete Confirmation Modal
  const [showCropperModal, setShowCropperModal] = useState(false);
  const [pendingCropImage, setPendingCropImage] = useState('');
  const [deleteRateTargetId, setDeleteRateTargetId] = useState<string | null>(null);
  const [rateSearchFilter, setRateSearchFilter] = useState('');

  const refreshList = () => {
    setSubmissions(getSellSubmissions());
    onRefresh();
  };

  const openAddRateModal = () => {
    setEditingRateId(null);
    setRateAccountType('');
    setRateCategory('Gmail Accounts');
    setRatePrice(20);
    setRateUnitName('প্রতি পিস');
    setRateImage('https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80');
    setRateInstructions('');
    setRateDescription('');
    setRateRequirementsText('');
    setRateIsActive(true);
    setRateFormError('');
    setShowRateModal(true);
  };

  const openEditRateModal = (rate: SellProductBuyingRate) => {
    setEditingRateId(rate.id);
    setRateAccountType(rate.accountType);
    setRateCategory(rate.category || 'General');
    setRatePrice(rate.ratePerAccount);
    setRateUnitName(rate.unitName || 'প্রতি পিস');
    setRateImage(rate.image || '');
    setRateInstructions(rate.instructions || '');
    setRateDescription(rate.description || '');
    setRateRequirementsText(rate.requirements && rate.requirements.length > 0 ? rate.requirements.join('\n') : '');
    setRateIsActive(rate.isActive !== false);
    setRateFormError('');
    setShowRateModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingCropImage(reader.result);
          setShowCropperModal(true);
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const handleCropCurrentImage = () => {
    if (rateImage) {
      setPendingCropImage(rateImage);
      setShowCropperModal(true);
    }
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    setRateImage(croppedDataUrl);
  };

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateAccountType.trim()) {
      setRateFormError('অনুগ্রহ করে সেল প্রোডাক্টের নাম / টাইটেল প্রদান করুন।');
      return;
    }

    const reqsArray = rateRequirementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const newRateObj: SellProductBuyingRate = {
      id: editingRateId || 'rate-' + Date.now(),
      accountType: rateAccountType.trim(),
      category: rateCategory.trim() || 'General',
      ratePerAccount: Number(ratePrice) || 0,
      unitName: rateUnitName.trim() || 'প্রতি পিস',
      image: rateImage.trim() || 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80',
      instructions: rateInstructions.trim() || undefined,
      description: rateDescription.trim() || undefined,
      requirements: reqsArray.length > 0 ? reqsArray : undefined,
      isActive: rateIsActive
    };

    let updatedList: SellProductBuyingRate[];
    if (editingRateId) {
      updatedList = buyingRates.map(r => r.id === editingRateId ? newRateObj : r);
    } else {
      updatedList = [newRateObj, ...buyingRates];
    }

    setBuyingRates(updatedList);
    setShowRateModal(false);

    try {
      const updatedSellSettings: SellProductSettings = {
        enabled: sellEnabled,
        notice: sellNotice.trim(),
        buyingRates: updatedList
      };
      await saveSettings({
        ...settings,
        sellProductSettings: updatedSellSettings
      });
      onRefresh();
    } catch (err) {
      console.error('Error saving rate:', err);
    }
  };

  const handleToggleRateActive = async (rateId: string) => {
    const updatedList = buyingRates.map(r => r.id === rateId ? { ...r, isActive: !r.isActive } : r);
    setBuyingRates(updatedList);
    try {
      const updatedSellSettings: SellProductSettings = {
        enabled: sellEnabled,
        notice: sellNotice.trim(),
        buyingRates: updatedList
      };
      await saveSettings({
        ...settings,
        sellProductSettings: updatedSellSettings
      });
      onRefresh();
    } catch (err) {
      console.error('Error toggling rate active:', err);
    }
  };

  const handleConfirmDeleteRate = async () => {
    if (!deleteRateTargetId) return;
    const updatedList = buyingRates.filter(r => r.id !== deleteRateTargetId);
    setBuyingRates(updatedList);
    setDeleteRateTargetId(null);
    try {
      const updatedSellSettings: SellProductSettings = {
        enabled: sellEnabled,
        notice: sellNotice.trim(),
        buyingRates: updatedList
      };
      await saveSettings({
        ...settings,
        sellProductSettings: updatedSellSettings
      });
      onRefresh();
    } catch (err) {
      console.error('Error deleting rate:', err);
    }
  };

  const handleSaveSellSettings = async () => {
    setIsSavingSettings(true);
    try {
      const updatedSellSettings: SellProductSettings = {
        enabled: sellEnabled,
        notice: sellNotice.trim(),
        buyingRates
      };

      const updatedSiteSettings: SiteSettings = {
        ...settings,
        sellProductSettings: updatedSellSettings
      };

      await saveSettings(updatedSiteSettings);
      setSettingsSuccessMsg(true);
      setTimeout(() => setSettingsSuccessMsg(false), 3000);
      onRefresh();
    } catch (err) {
      console.error('Error saving sell settings:', err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const toggleShowCredentials = (id: string) => {
    setShowCredentialsMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Handle Approve / Reject / Delete Confirmations
  const handleConfirmAction = async () => {
    if (!selectedSubForAction || !actionType) return;
    setIsProcessing(true);

    try {
      if (actionType === 'approve') {
        await updateSellSubmissionStatus(
          selectedSubForAction.id,
          'Approved',
          adminNoteInput.trim() || undefined,
          paymentTrxInput.trim() || undefined
        );
      } else if (actionType === 'reject') {
        await updateSellSubmissionStatus(
          selectedSubForAction.id,
          'Rejected',
          adminNoteInput.trim() || 'Credentials invalid or not accepted'
        );
      } else if (actionType === 'delete') {
        await deleteSellSubmission(selectedSubForAction.id);
      }

      refreshList();
      setSelectedSubForAction(null);
      setActionType(null);
      setAdminNoteInput('');
      setPaymentTrxInput('');
    } catch (err) {
      console.error('Action error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter Submissions
  const filteredSubmissions = submissions.filter((sub) => {
    if (statusFilter !== 'ALL' && sub.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase().trim();
    return (
      sub.id.toLowerCase().includes(q) ||
      sub.sellerName.toLowerCase().includes(q) ||
      sub.sellerWhatsapp.toLowerCase().includes(q) ||
      sub.paymentNumber.toLowerCase().includes(q) ||
      sub.category.toLowerCase().includes(q) ||
      sub.credentials.toLowerCase().includes(q)
    );
  });

  const pendingCount = submissions.filter(s => s.status === 'Pending').length;
  const approvedCount = submissions.filter(s => s.status === 'Approved').length;
  const rejectedCount = submissions.filter(s => s.status === 'Rejected').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-5 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-400">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              Sell Product Submissions
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 font-black text-xs px-3 py-1 rounded-full flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>{pendingCount} টি পেন্ডিং সেলার রিকোয়েস্ট</span>
          </span>
        </div>
      </div>

      {/* Admin Settings & Catalog Section for Sell Product */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>Sell Product Catalog & Buying Rates</span>
                <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold font-sans">
                  {buyingRates.length} টি প্রোডাক্ট
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            {/* Toggle Enable Feature Button */}
            <button
              type="button"
              onClick={() => setSellEnabled(!sellEnabled)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                sellEnabled ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-500 border border-slate-300'
              }`}
            >
              {sellEnabled ? (
                <>
                  <ToggleRight className="w-5 h-5 text-emerald-600" />
                  <span>Feature Active</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-5 h-5 text-slate-400" />
                  <span>Disabled</span>
                </>
              )}
            </button>

            {/* Prominent Add Sell Product Button (identical to Add New Product) */}
            <button
              type="button"
              onClick={openAddRateModal}
              className="bg-gradient-to-r from-[#02C10D] via-[#03d60f] to-[#02a80b] hover:brightness-105 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 border border-emerald-400/50 uppercase font-bangla"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add Sell Product</span>
            </button>
          </div>
        </div>

        {/* Notice Field */}
        <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <label className="text-xs font-bold text-slate-700 block">
            সেলারদের জন্য নোটিশ (Notice Text Optional):
          </label>
          <textarea
            rows={2}
            value={sellNotice}
            onChange={(e) => setSellNotice(e.target.value)}
            placeholder="ওয়েবসাইটে সেল পেজে দেখানোর জন্য জরুরি নোটিশ লিখুন..."
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bangla"
          />
        </div>

        {/* Search Filter Bar for Sell Products */}
        <div className="flex items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rateSearchFilter}
              onChange={(e) => setRateSearchFilter(e.target.value)}
              placeholder="সেল প্রোডাক্ট খুঁজুন (নাম বা ক্যাটাগরি...)"
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500 font-bangla"
            />
          </div>

          <div className="flex items-center gap-2">
            {settingsSuccessMsg && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>সেভ হয়েছে!</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveSellSettings}
              disabled={isSavingSettings}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingSettings ? 'সেভ হচ্ছে...' : 'Save Catalog'}</span>
            </button>
          </div>
        </div>

        {/* Sell Product Cards Grid (Matching AdminProducts.tsx Product Grid style) */}
        {buyingRates.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-600">কোনো সেল প্রোডাক্ট যুক্ত করা নেই!</p>
            <button
              type="button"
              onClick={openAddRateModal}
              className="text-xs text-emerald-600 hover:underline font-bold"
            >
              + নতুন সেল প্রোডাক্ট তৈরি করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {buyingRates
              .filter((r) => {
                if (!rateSearchFilter.trim()) return true;
                const q = rateSearchFilter.toLowerCase();
                return r.accountType.toLowerCase().includes(q) || (r.category && r.category.toLowerCase().includes(q));
              })
              .map((rate, idx) => {
                const img = rate.image?.trim() ? rate.image : 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80';
                return (
                  <div
                    key={`sell-rate-${rate?.id || idx}-${idx}`}
                    className={`bg-white border rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                      rate.isActive !== false ? 'border-slate-200' : 'border-slate-200 opacity-60 bg-slate-50'
                    }`}
                  >
                    {/* Top Image Preview with Badges */}
                    <div className="relative aspect-video w-full bg-slate-100 overflow-hidden border-b border-slate-100 flex items-center justify-center">
                      <img
                        src={img}
                        alt={rate.accountType}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80';
                        }}
                      />

                      {/* Badges */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                        <span className="bg-slate-900/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md backdrop-blur-xs font-sans">
                          {rate.category || 'General'}
                        </span>
                      </div>

                      <div className="absolute top-2.5 right-2.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          rate.isActive !== false ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-slate-200 text-slate-600 border-slate-300'
                        }`}>
                          {rate.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between font-bangla">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                          {rate.accountType}
                        </h4>

                        <div className="flex items-baseline gap-1.5 mt-1.5">
                          <span className="text-base font-bold text-emerald-600 font-mono">
                            {rate.ratePerAccount > 0 ? `৳ ${rate.ratePerAccount.toLocaleString()}` : 'আলোচনা সাপেক্ষে'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">
                            / {rate.unitName || 'প্রতি পিস'}
                          </span>
                        </div>

                        {rate.instructions && (
                          <p className="text-[11px] text-slate-600 line-clamp-1 mt-1 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                            {rate.instructions}
                          </p>
                        )}
                      </div>

                      {/* Card Action Buttons (Edit, Toggle Status, Delete) */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleRateActive(rate.id)}
                          className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer ${
                            rate.isActive !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                          }`}
                          title={rate.isActive !== false ? 'Deactivate Product' : 'Activate Product'}
                        >
                          {rate.isActive !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span className="text-[11px]">{rate.isActive !== false ? 'Active' : 'Hidden'}</span>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditRateModal(rate)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                            title="Edit Product Details"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                            <span className="text-[11px]">Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteRateTargetId(rate.id)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'ALL' ? 'bg-slate-900 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Submissions ({submissions.length})
          </button>
          <button
            onClick={() => setStatusFilter('Pending')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              statusFilter === 'Pending' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Pending ({pendingCount})</span>
          </button>
          <button
            onClick={() => setStatusFilter('Approved')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              statusFilter === 'Approved' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Approved / Paid ({approvedCount})</span>
          </button>
          <button
            onClick={() => setStatusFilter('Rejected')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              statusFilter === 'Rejected' ? 'bg-red-600 text-white shadow-xs' : 'bg-red-50 text-red-900 hover:bg-red-100'
            }`}
          >
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            <span>Rejected ({rejectedCount})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="খুঁজুন (ID, নাম, বিকাশ/নম্বর...)"
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Submissions List / Cards */}
      {filteredSubmissions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 space-y-2">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="font-bold text-sm">কোনো সেলার সাবমিশন পাওয়া যায়নি!</p>
          <p className="text-xs text-slate-400">ফিল্টার পরিবর্তন করে চেক করুন।</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubmissions.map((sub, idx) => {
            const isCredentialsVisible = showCredentialsMap[sub.id] || false;
            const waClean = sub.sellerWhatsapp?.replace(/[^0-9]/g, '') || '';

            return (
              <div
                key={`${sub.id}-${idx}`}
                className={`bg-white rounded-2xl border p-5 transition-all space-y-4 shadow-xs ${
                  sub.status === 'Pending'
                    ? 'border-amber-300 bg-amber-50/20'
                    : sub.status === 'Approved'
                    ? 'border-emerald-300 bg-emerald-50/10'
                    : 'border-slate-200 opacity-80'
                }`}
              >
                {/* Card Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono font-black text-sm text-slate-900 bg-slate-100 border border-slate-300 px-3 py-1 rounded-xl">
                      {sub.id}
                    </span>

                    <span className="text-xs text-slate-500 font-medium">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                    </span>

                    <span className="bg-blue-100 text-blue-900 border border-blue-300 font-bold text-xs px-3 py-0.5 rounded-full">
                      {sub.category} ({sub.quantity}টি)
                    </span>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {sub.status === 'Pending' && (
                      <span className="bg-amber-500 text-slate-950 font-black text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <Clock className="w-3.5 h-3.5 text-slate-950" />
                        <span>Pending Review</span>
                      </span>
                    )}
                    {sub.status === 'Approved' && (
                      <span className="bg-emerald-600 text-white font-black text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approved & Paid</span>
                      </span>
                    )}
                    {sub.status === 'Rejected' && (
                      <span className="bg-red-600 text-white font-black text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-xs">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Rejected</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Main Info Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Seller Contact Info */}
                  <div className="space-y-1.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                      Seller Details (সেলার তথ্য)
                    </span>
                    <p className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                      <User className="w-4 h-4 text-slate-500" />
                      <span>{sub.sellerName}</span>
                    </p>
                    <p className="text-slate-700 flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp: {sub.sellerWhatsapp}</span>
                    </p>
                    {waClean && (
                      <a
                        href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                          `Salam ${sub.sellerName}! Regarding your sell submission ${sub.id} on ${settings.websiteName}...`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-3 py-1 rounded-lg transition-colors mt-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}
                  </div>

                  {/* Payment Details */}
                  <div className="space-y-1.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                      Payment Receive Info (পেমেন্ট নম্বর)
                    </span>
                    <p className="font-black text-emerald-700 text-base">
                      ৳ {sub.askingPrice.toLocaleString()} (দাবি করা মূল্য)
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-black uppercase text-slate-800 bg-emerald-100 border border-emerald-300 text-[11px] px-2 py-0.5 rounded-md">
                        {sub.paymentMethod}
                      </span>
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        {sub.paymentNumber}
                      </span>
                      <button
                        onClick={() => copyText(sub.paymentNumber, `pay-${sub.id}`)}
                        className="p-1 bg-white hover:bg-slate-200 border border-slate-300 rounded-md transition-colors cursor-pointer"
                        title="Copy Payment Number"
                      >
                        {copiedKey === `pay-${sub.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Notes & Admin Notes */}
                  <div className="space-y-1.5 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                      Additional Notes / Admin Remark
                    </span>
                    {sub.additionalNotes && (
                      <p className="text-slate-700 italic">
                        &quot;{sub.additionalNotes}&quot;
                      </p>
                    )}
                    {sub.adminNote && (
                      <p className="font-bold text-emerald-800 bg-emerald-100/80 p-2 rounded-lg border border-emerald-300">
                        Admin Note: {sub.adminNote}
                      </p>
                    )}
                    {sub.paymentTrxId && (
                      <p className="font-mono text-xs font-bold text-slate-900">
                        Payment TrxID: {sub.paymentTrxId}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submitted Credentials Box */}
                <div className="bg-slate-900 text-slate-100 p-4 rounded-xl space-y-2 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Key className="w-4 h-4 text-emerald-400" />
                      <span>Submitted Account Credentials (পাসওয়ার্ড ও ইমেইল তথ্য)</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleShowCredentials(sub.id)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1 border border-slate-700 transition-colors cursor-pointer"
                      >
                        {isCredentialsVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide Details</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Show Password</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => copyText(sub.credentials, `cred-${sub.id}`)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {copiedKey === `cred-${sub.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Credentials</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {isCredentialsVisible ? (
                    <pre className="text-xs font-mono bg-slate-950 p-3 rounded-lg text-emerald-300 border border-slate-800 whitespace-pre-wrap break-all leading-relaxed">
                      {sub.credentials}
                    </pre>
                  ) : (
                    <div className="text-xs font-mono text-slate-500 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                      •••••••••••••••••••••••••••••••••••••••••••• (পাসওয়ার্ড ও রিকভারি দেখতে &apos;Show Password&apos; বাটনে ক্লিক করুন)
                    </div>
                  )}
                </div>

                {/* Card Bottom Actions */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 flex-wrap">
                  {sub.status !== 'Approved' && (
                    <button
                      onClick={() => {
                        setSelectedSubForAction(sub);
                        setActionType('approve');
                        setAdminNoteInput('Paid via bKash/Nagad');
                      }}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve & Mark as Paid</span>
                    </button>
                  )}

                  {sub.status !== 'Rejected' && (
                    <button
                      onClick={() => {
                        setSelectedSubForAction(sub);
                        setActionType('reject');
                        setAdminNoteInput('Credentials invalid or duplicate account');
                      }}
                      className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setSelectedSubForAction(sub);
                      setActionType('delete');
                    }}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                    title="Delete Record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Action Dialog Modal */}
      {selectedSubForAction && actionType && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">
                {actionType === 'approve' && 'Approve & Send Payment Confirmation'}
                {actionType === 'reject' && 'Reject Seller Submission'}
                {actionType === 'delete' && 'Delete Submission Record'}
              </h3>
              <button
                onClick={() => {
                  setSelectedSubForAction(null);
                  setActionType(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Submission ID: <span className="font-mono font-bold text-slate-900">{selectedSubForAction.id}</span>
              </p>
              <p className="text-slate-600">
                Seller: <span className="font-bold text-slate-900">{selectedSubForAction.sellerName}</span> ({selectedSubForAction.paymentNumber})
              </p>

              {actionType === 'approve' && (
                <>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Payment Transaction ID (TrxID):</label>
                    <input
                      type="text"
                      value={paymentTrxInput}
                      onChange={(e) => setPaymentTrxInput(e.target.value)}
                      placeholder="e.g. B8A92K10"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-slate-900"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Admin Note / Remark:</label>
                    <input
                      type="text"
                      value={adminNoteInput}
                      onChange={(e) => setAdminNoteInput(e.target.value)}
                      placeholder="e.g. Paid via bKash Personal"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold text-slate-900"
                    />
                  </div>
                </>
              )}

              {actionType === 'reject' && (
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Reason for Rejection:</label>
                  <input
                    type="text"
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    placeholder="e.g. Password incorrect or 2FA missing"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-bold text-slate-900"
                  />
                </div>
              )}

              {actionType === 'delete' && (
                <p className="text-red-600 font-bold bg-red-50 p-3 rounded-xl border border-red-200">
                  Are you sure you want to permanently delete this submission record?
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setSelectedSubForAction(null);
                  setActionType(null);
                }}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmAction}
                disabled={isProcessing}
                className={`flex-1 font-black text-xs py-2.5 rounded-xl text-white transition-all shadow-md cursor-pointer disabled:opacity-50 ${
                  actionType === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {isProcessing ? 'Processing...' : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add / Edit Sell Product Modal */}
      {showRateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative w-full max-w-xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden text-slate-800 my-auto animate-fade-in">
            {/* Modal Header */}
            <div className="bg-white p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    {editingRateId ? 'Edit Sell Product' : 'Add New Sell Product'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    সেলারদের থেকে ক্রয়ের জন্য সার্ভিস বা অ্যাকাউন্ট ডিটেইলস পূরণ করুন
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRateModal(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveRate} className="p-5 sm:p-6 space-y-4 max-h-[78vh] overflow-y-auto custom-scrollbar font-bangla">
              {rateFormError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{rateFormError}</span>
                </div>
              )}

              {/* 1. Account / Product Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>প্রোডাক্টের নাম / অ্যাকাউন্ট টাইটেল *</span>
                  <span className="text-[10px] text-slate-400">e.g. জিমেইল অ্যাকাউন্ট (পুরাতন)</span>
                </label>
                <input
                  type="text"
                  required
                  value={rateAccountType}
                  onChange={(e) => setRateAccountType(e.target.value)}
                  placeholder="যেমন: জিমেইল অ্যাকাউন্ট (২০২০-২০২৩)"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {/* 2. Category & Price / Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">ক্যাটাগরি *</label>
                  <input
                    type="text"
                    value={rateCategory}
                    onChange={(e) => setRateCategory(e.target.value)}
                    placeholder="Gmail Accounts, Social Media..."
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">ক্রয় মূল্য (৳) *</label>
                  <input
                    type="number"
                    min={0}
                    value={ratePrice}
                    onChange={(e) => setRatePrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="20"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-emerald-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">ইউনিট নাম</label>
                  <input
                    type="text"
                    value={rateUnitName}
                    onChange={(e) => setRateUnitName(e.target.value)}
                    placeholder="প্রতি পিস / অ্যাকাউন্ট / আইডি"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* 3. Image Upload & Cropper Section */}
              <div className="space-y-2 border border-slate-200 rounded-2xl p-3.5 bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>প্রোডাক্ট ছবি (Card Thumbnail Image)</span>
                  <span className="text-[10px] text-slate-500">1:1 Square Format Recommended</span>
                </label>

                <div className="flex items-start gap-3">
                  {/* Square Image Preview Box */}
                  <div className="w-20 h-20 rounded-xl border border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center relative group">
                    <img
                      src={rateImage || 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80'}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    {rateImage && (
                      <button
                        type="button"
                        onClick={handleCropCurrentImage}
                        className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                        title="Crop Image"
                      >
                        <Crop className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={rateImage}
                      onChange={(e) => setRateImage(e.target.value)}
                      placeholder="ইমেজ URL লিখুন (https://...)"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-800 focus:outline-none focus:border-emerald-500"
                    />

                    <div className="flex items-center gap-2">
                      <label className="flex-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs">
                        <Upload className="w-3.5 h-3.5 text-emerald-600" />
                        <span>আপলোড করুন</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>

                      {rateImage && (
                        <button
                          type="button"
                          onClick={handleCropCurrentImage}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Crop className="w-3.5 h-3.5 text-emerald-600" />
                          <span>ক্রপ</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Short Instructions */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">সংক্ষিপ্ত নির্দেশনা (Short Note)</label>
                <input
                  type="text"
                  value={rateInstructions}
                  onChange={(e) => setRateInstructions(e.target.value)}
                  placeholder="যেমন: ২০২০-২০২৩ সালের তৈরি জিমেইল, রিকভারি ইমেইল আবশ্যক"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* 5. Detailed Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">বিস্তারিত বিবরণী (Detailed Description)</label>
                <textarea
                  rows={3}
                  value={rateDescription}
                  onChange={(e) => setRateDescription(e.target.value)}
                  placeholder="কার্ডে ও Quick View পেজে প্রদর্শনের জন্য বিস্তারিত বিবরণ লিখুন..."
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>

              {/* 6. Requirements (Point by Point) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>বিক্রয়ের আবশ্যক শর্তাবলী (Requirements)</span>
                  <span className="text-[10px] text-slate-400">প্রতি লাইনে একটি শর্ত লিখুন</span>
                </label>
                <textarea
                  rows={3}
                  value={rateRequirementsText}
                  onChange={(e) => setRateRequirementsText(e.target.value)}
                  placeholder={`উদাহরণ:\nরিকভারি ইমেইল অ্যাক্সেস প্রদান করতে হবে\nটু-ফ্যাক্টর (2FA) চালু থাকতে হবে\nপাসওয়ার্ড সঠিক হতে হবে`}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 leading-relaxed font-sans"
                />
              </div>

              {/* 7. Active Toggle Switch */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">প্রোডাক্ট স্ট্যাটাস (Active / Inactive)</span>
                  <span className="text-[10px] text-slate-500">চালু রাখলে কাস্টমাররা ওয়েবসাইট ও Sell Zone-এ দেখতে পাবে</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRateIsActive(!rateIsActive)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                    rateIsActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {rateIsActive ? 'Active (চালু)' : 'Inactive (বন্ধ)'}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRateModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingRateId ? 'হালনাগাদ করুন' : 'সেভ সেল প্রোডাক্ট'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Cropper Modal */}
      {showCropperModal && (
        <ImageCropperModal
          isOpen={showCropperModal}
          imageSrc={pendingCropImage}
          onClose={() => setShowCropperModal(false)}
          onCropComplete={(croppedUrl) => {
            handleCropComplete(croppedUrl);
            setShowCropperModal(false);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteRateTargetId && (
        <ConfirmModal
          isOpen={!!deleteRateTargetId}
          title="Delete Sell Item"
          message="Are you sure you want to delete this sell item rate permanently?"
          confirmLabel="Delete"
          cancelLabel="Cancel"
          isDangerous={true}
          onConfirm={handleConfirmDeleteRate}
          onClose={() => setDeleteRateTargetId(null)}
        />
      )}
    </div>
  );
};
