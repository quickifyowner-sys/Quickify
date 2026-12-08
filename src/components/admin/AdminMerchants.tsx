import React, { useState, useEffect } from 'react';
import {
  MerchantProfile,
  MerchantSettings,
  Product,
  Order,
  BoostPackage,
  getMerchantHandle,
  MerchantSettlement,
  Banner
} from '../../types';
import {
  getMerchantProfiles,
  getMerchantSettings,
  saveMerchantSettings,
  updateMerchantStatus,
  deleteMerchantProfile,
  saveMerchantProfile,
  getProducts,
  getOrders,
  getSettings,
  updateProduct,
  deleteProduct,
  addMerchantSettlement,
  updateOrderStatus,
  recheckOrderVerification,
  getBanners,
  addBanner,
  updateBanner,
  toggleBannerActive,
  deleteBanner,
  STORAGE_CHANGE_EVENT
} from '../../services/storage';
import { compressImage } from '../../utils/imageCompressor';
import { MerchantDashboardModal } from '../MerchantDashboardModal';
import { GreenVerifyBadge } from '../GreenVerifyBadge';
import { AdminPinModal } from '../AdminPinModal';
import {
  Store,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  Search,
  Check,
  X,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Phone,
  Save,
  User,
  Edit,
  ExternalLink,
  Ban,
  Building,
  Package,
  Rocket,
  Eye,
  EyeOff,
  Filter,
  Plus,
  ShoppingBag,
  Flame,
  Upload,
  Link as LinkIcon,
  Video,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';

interface AdminMerchantsProps {
  onRefresh: () => void;
  products?: Product[];
  orders?: Order[];
}

export const AdminMerchants: React.FC<AdminMerchantsProps> = ({
  onRefresh,
  products = getProducts(),
  orders = getOrders()
}) => {
  const [merchants, setMerchants] = useState<MerchantProfile[]>(() => getMerchantProfiles());
  const [settings, setSettings] = useState<MerchantSettings>(() => getMerchantSettings());
  const [inspectingMerchant, setInspectingMerchant] = useState<MerchantProfile | null>(null);
  const [merchantToInspect, setMerchantToInspect] = useState<MerchantProfile | null>(null);
  const [showInspectPinModal, setShowInspectPinModal] = useState(false);

  // Sub Tab Navigation: 'merchants' | 'merchant_products' | 'merchant_orders' | 'hero_banner_boosts'
  const [activeSubTab, setActiveSubTab] = useState<'merchants' | 'merchant_products' | 'merchant_orders' | 'hero_banner_boosts'>('merchants');

  // Selected Merchant Setting View Mode: 'LIST' | 'REGISTRATION_FEE' | 'PRODUCT_BOOST_PACKAGES'
  const [selectedMerchantSettingView, setSelectedMerchantSettingView] = useState<'LIST' | 'REGISTRATION_FEE' | 'PRODUCT_BOOST_PACKAGES'>('LIST');

  // Hero Banner Boost Control State
  const [bannersList, setBannersList] = useState<Banner[]>(() => getBanners());
  const [heroSearch, setHeroSearch] = useState('');
  const [heroStatusFilter, setHeroStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [editingHeroBanner, setEditingHeroBanner] = useState<Banner | null>(null);
  const [showAddHeroModal, setShowAddHeroModal] = useState(false);

  // Collapsible Merchant Row Expansion State
  const [expandedMerchantIds, setExpandedMerchantIds] = useState<Set<string>>(new Set());

  const toggleMerchantExpand = (merchantId: string) => {
    setExpandedMerchantIds((prev) => {
      const next = new Set(prev);
      if (next.has(merchantId)) {
        next.delete(merchantId);
      } else {
        next.add(merchantId);
      }
      return next;
    });
  };

  // High Resolution NID Card Inspector Modal State
  const [nidPreviewModal, setNidPreviewModal] = useState<{
    frontUrl?: string;
    backUrl?: string;
    pageName: string;
    userEmail: string;
    whatsapp: string;
  } | null>(null);
  const [heroFormTitle, setHeroFormTitle] = useState('');
  const [heroFormImage, setHeroFormImage] = useState('');
  const [heroFormLink, setHeroFormLink] = useState('');
  const [heroFormCta, setHeroFormCta] = useState('শপ ভিজিট করুন');
  const [heroFormEmail, setHeroFormEmail] = useState('');
  const [heroFormDays, setHeroFormDays] = useState<number>(7);
  const [heroFormFee, setHeroFormFee] = useState<number>(200);
  const [heroFormTxnId, setHeroFormTxnId] = useState('');
  const [heroFormPaymentMethod, setHeroFormPaymentMethod] = useState('bkash');
  const [isUploadingHeroImg, setIsUploadingHeroImg] = useState(false);
  const [selectedMerchantForHero, setSelectedMerchantForHero] = useState<string>('');

  // In-app confirmation dialog (replaces window.confirm which is blocked in embedded iframes)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);

  const refreshBannersList = () => {
    setBannersList(getBanners());
  };

  useEffect(() => {
    const handleStorageChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      const changedKey = customEvent.detail?.key || '';
      if (!changedKey || changedKey.includes('banners')) {
        refreshBannersList();
      }
      if (!changedKey || changedKey.includes('merchant_profiles')) {
        setMerchants(getMerchantProfiles());
      }
    };
    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
  }, []);

  const handleToggleBannerLive = async (b: Banner) => {
    await toggleBannerActive(b.id);
    refreshBannersList();
    onRefresh();
  };

  const handleDeleteBannerItem = (id: string) => {
    setConfirmDialog({
      title: 'হিরো ব্যানার ডিলিট করুন',
      message: 'আপনি কি নিশ্চিত যে এই হিরো ব্যানারটি মুছে ফেলতে চান?',
      confirmLabel: 'হ্যাঁ, ডিলিট করুন',
      onConfirm: async () => {
        await deleteBanner(id);
        refreshBannersList();
        onRefresh();
      }
    });
  };

  const handleOpenAddHeroModal = () => {
    setEditingHeroBanner(null);
    setSelectedMerchantForHero(merchants[0]?.id || '');
    if (merchants[0]) {
      const handle = getMerchantHandle(merchants[0]);
      setHeroFormTitle(merchants[0].pageName);
      setHeroFormImage(merchants[0].logoUrl || '');
      setHeroFormLink(`#/store/${handle}`);
      setHeroFormEmail(merchants[0].userEmail || merchants[0].contactEmail);
    } else {
      setHeroFormTitle('');
      setHeroFormImage('');
      setHeroFormLink('#/store/');
      setHeroFormEmail('');
    }
    setHeroFormCta('শপ ভিজিট করুন');
    setHeroFormDays(7);
    setHeroFormFee(200);
    setHeroFormTxnId('');
    setHeroFormPaymentMethod('bkash');
    setShowAddHeroModal(true);
  };

  const handleOpenEditHeroModal = (b: Banner) => {
    setEditingHeroBanner(b);
    setHeroFormTitle(b.title || '');
    setHeroFormImage(b.image || '');
    setHeroFormLink(b.link || '');
    setHeroFormCta(b.ctaText || 'শপ ভিজিট করুন');
    setHeroFormEmail(b.merchantEmail || '');
    setHeroFormDays(b.boostDays || 7);
    setHeroFormFee(b.boostFeePaid || 0);
    setHeroFormTxnId(b.boostPaymentTxnId || '');
    setHeroFormPaymentMethod(b.boostPaymentMethod || 'bkash');
    setShowAddHeroModal(true);
  };

  const handleMerchantSelectForHero = (merchantId: string) => {
    setSelectedMerchantForHero(merchantId);
    const m = merchants.find((x) => x.id === merchantId || x.userEmail === merchantId);
    if (m) {
      const handle = getMerchantHandle(m);
      setHeroFormTitle(m.pageName);
      setHeroFormImage(m.logoUrl || heroFormImage);
      setHeroFormLink(`#/store/${handle}`);
      setHeroFormEmail(m.userEmail || m.contactEmail);
    }
  };

  const handleHeroImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHeroImg(true);
    try {
      // High-resolution banner compression (1920x960 at 0.92 quality for pristine HD clarity)
      const compressed = await compressImage(file, 1920, 960, 0.92);
      setHeroFormImage(compressed);
    } catch (err) {
      console.error('Failed to process banner image:', err);
    } finally {
      setIsUploadingHeroImg(false);
    }
  };

  const handleSaveHeroBannerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroFormImage.trim()) {
      alert('অনুগ্রহ করে হিরো ব্যানার কাভার ফটো প্রদান করুন।');
      return;
    }

    try {
      if (editingHeroBanner) {
        await updateBanner({
          ...editingHeroBanner,
          title: heroFormTitle.trim() || undefined,
          image: heroFormImage.trim(),
          link: heroFormLink.trim() || undefined,
          ctaText: heroFormCta.trim() || 'শপ ভিজিট করুন',
          merchantEmail: heroFormEmail.trim() || undefined,
          boostDays: Number(heroFormDays) || 7,
          boostFeePaid: Number(heroFormFee) || 0,
          boostPaymentTxnId: heroFormTxnId.trim().toUpperCase() || undefined,
          boostPaymentMethod: heroFormPaymentMethod
        });
      } else {
        await addBanner({
          title: heroFormTitle.trim() || undefined,
          image: heroFormImage.trim(),
          link: heroFormLink.trim() || undefined,
          ctaText: heroFormCta.trim() || 'শপ ভিজিট করুন',
          isActive: true,
          merchantEmail: heroFormEmail.trim() || undefined,
          boostDays: Number(heroFormDays) || 7,
          boostFeePaid: Number(heroFormFee) || 0,
          boostPaymentTxnId: heroFormTxnId.trim().toUpperCase() || 'ADMIN-ADDED',
          boostPaymentMethod: heroFormPaymentMethod
        });
      }

      setShowAddHeroModal(false);
      setEditingHeroBanner(null);
      refreshBannersList();
      onRefresh();
    } catch (err) {
      console.error('Error saving banner:', err);
      alert('ব্যানার সেভ করতে সমস্যা হয়েছে।');
    }
  };

  // Merchant Orders Filter State
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'Pending' | 'Verified' | 'Cancelled'>('ALL');
  const [orderMerchantFilter, setOrderMerchantFilter] = useState<string>('ALL');
  const [orderSearch, setOrderSearch] = useState<string>('');
  
  // Settings Form State
  const [regFee, setRegFee] = useState<number>(settings.registrationFee || 99);
  const [greenVerifyFee, setGreenVerifyFee] = useState<number>(settings.greenVerifyFee ?? 0);
  const [productBoostFee, setProductBoostFee] = useState<number>(settings.productBoostFee ?? 50);
  const [productBoostDailyRate, setProductBoostDailyRate] = useState<number>(settings.productBoostDailyRate ?? 30);

  const defaultBoostPackages: BoostPackage[] = [
    { id: 'pkg-3d', days: 3, price: 100, label: '3 Days' },
    { id: 'pkg-7d', days: 7, price: 200, label: '7 Days', isPopular: true },
    { id: 'pkg-15d', days: 15, price: 400, label: '15 Days' },
    { id: 'pkg-30d', days: 30, price: 700, label: '30 Days' },
  ];

  const [boostPackages, setBoostPackages] = useState<BoostPackage[]>(() => {
    return settings.boostPackages && settings.boostPackages.length > 0
      ? settings.boostPackages
      : defaultBoostPackages;
  });

  // Form inputs for adding a new boost package
  const [newPkgDays, setNewPkgDays] = useState<number | ''>(5);
  const [newPkgPrice, setNewPkgPrice] = useState<number | ''>(150);
  const [newPkgLabel, setNewPkgLabel] = useState<string>('5 Days');
  const [newPkgIsPopular, setNewPkgIsPopular] = useState<boolean>(false);

  const handleAddBoostPackage = () => {
    const daysNum = Number(newPkgDays) || 1;
    const priceNum = Number(newPkgPrice) || 0;
    const labelStr = newPkgLabel.trim() || `${daysNum} Days`;

    const newPkg: BoostPackage = {
      id: 'pkg-' + Date.now(),
      days: daysNum,
      price: priceNum,
      label: labelStr,
      isPopular: newPkgIsPopular
    };

    setBoostPackages(prev => [...prev, newPkg]);
    setNewPkgDays(7);
    setNewPkgPrice(200);
    setNewPkgLabel('7 Days');
    setNewPkgIsPopular(false);
  };

  const handleRemoveBoostPackage = (id: string) => {
    setBoostPackages(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdatePackage = (id: string, updatedFields: Partial<BoostPackage>) => {
    setBoostPackages(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updatedFields } : p))
    );
  };

  // Separate Hero Banner Boost Packages State & Handlers
  const [heroBannerBoostDailyRate, setHeroBannerBoostDailyRate] = useState<number>(settings.heroBannerBoostDailyRate ?? 100);

  const defaultHeroBannerPackages: BoostPackage[] = [
    { id: 'hero-pkg-3d', days: 3, price: 300, label: '৩ দিন হিরো ব্যানার স্পট' },
    { id: 'hero-pkg-7d', days: 7, price: 600, label: '৭ দিন হিরো ব্যানার স্পট (7 Days)', isPopular: true },
    { id: 'hero-pkg-15d', days: 15, price: 1200, label: '১৫ দিন হিরো ব্যানার স্পট (15 Days)' },
    { id: 'hero-pkg-30d', days: 30, price: 2200, label: '১ মাস হিরো ব্যানার স্পট (30 Days)' },
  ];

  const [heroBannerBoostPackages, setHeroBannerBoostPackages] = useState<BoostPackage[]>(() => {
    return settings.heroBannerBoostPackages && settings.heroBannerBoostPackages.length > 0
      ? settings.heroBannerBoostPackages
      : defaultHeroBannerPackages;
  });

  const [newHeroPkgDays, setNewHeroPkgDays] = useState<number | ''>(7);
  const [newHeroPkgPrice, setNewHeroPkgPrice] = useState<number | ''>(600);
  const [newHeroPkgLabel, setNewHeroPkgLabel] = useState<string>('৭ দিন হিরো ব্যানার স্পট');
  const [newHeroPkgIsPopular, setNewHeroPkgIsPopular] = useState<boolean>(false);

  const handleAddHeroBoostPackage = () => {
    const daysNum = Number(newHeroPkgDays) || 1;
    const priceNum = Number(newHeroPkgPrice) || 0;
    const labelStr = newHeroPkgLabel.trim() || `${daysNum} দিন হিরো ব্যানার স্পট`;

    const newPkg: BoostPackage = {
      id: 'hero-pkg-' + Date.now(),
      days: daysNum,
      price: priceNum,
      label: labelStr,
      isPopular: newHeroPkgIsPopular
    };

    setHeroBannerBoostPackages(prev => [...prev, newPkg]);
    setNewHeroPkgDays(7);
    setNewHeroPkgPrice(600);
    setNewHeroPkgLabel('৭ দিন হিরো ব্যানার স্পট');
    setNewHeroPkgIsPopular(false);
  };

  const handleRemoveHeroBoostPackage = (id: string) => {
    setHeroBannerBoostPackages(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdateHeroPackage = (id: string, updatedFields: Partial<BoostPackage>) => {
    setHeroBannerBoostPackages(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updatedFields } : p))
    );
  };

  const [bkashNo, setBkashNo] = useState<string>(settings.paymentNumbers?.bkash || '');
  const [nagadNo, setNagadNo] = useState<string>(settings.paymentNumbers?.nagad || '');
  const [rocketNo, setRocketNo] = useState<string>(settings.paymentNumbers?.rocket || '');
  const [upayNo, setUpayNo] = useState<string>(settings.paymentNumbers?.upay || '');
  const [instructions, setInstructions] = useState<string>(settings.paymentInstructions || '');
  const [merchantStoreTagline, setMerchantStoreTagline] = useState<string>(
    settings.merchantStoreTagline || 'Quickify প্ল্যাটফর্মের অফিসিয়াল সার্ভিস পার্টনার ও এজেন্ট স্টোর'
  );
  const [merchantTutorialVideoUrl, setMerchantTutorialVideoUrl] = useState<string>(
    settings.merchantTutorialVideoUrl || ''
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSuccessMsg, setSettingsSuccessMsg] = useState(false);

  // Merchant Account Filter State
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Approved' | 'Rejected' | 'Suspended' | 'GreenVerify'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Merchant Products Filter State
  const [prodSearch, setProdSearch] = useState('');
  const [prodMerchantFilter, setProdMerchantFilter] = useState('ALL');
  const [prodBoostFilter, setProdBoostFilter] = useState<'ALL' | 'BOOSTED' | 'PENDING_BOOST'>('ALL');

  // Edit Merchant Product Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editPrice, setEditPrice] = useState<number | ''>('');
  const [editRegularPrice, setEditRegularPrice] = useState<number | ''>('');
  const [editDriveLink, setEditDriveLink] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Action State
  const [selectedMerchant, setSelectedMerchant] = useState<MerchantProfile | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Settlement Payout Modal State
  const [settlingMerchant, setSettlingMerchant] = useState<MerchantProfile | null>(null);
  const [settleAmount, setSettleAmount] = useState<number | ''>('');
  const [settleMethod, setSettleMethod] = useState<string>('bKash');
  const [settleTxnId, setSettleTxnId] = useState<string>('');
  const [settleNotes, setSettleNotes] = useState<string>('');
  const [isSubmittingSettlement, setIsSubmittingSettlement] = useState(false);
  const [settlementSuccess, setSettlementSuccess] = useState('');

  const handleRecordSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingMerchant || !settleAmount || Number(settleAmount) <= 0) return;
    setIsSubmittingSettlement(true);
    try {
      await addMerchantSettlement(settlingMerchant.id, {
        amount: Number(settleAmount),
        paymentMethod: settleMethod,
        paymentTxnId: settleTxnId.trim() || undefined,
        notes: settleNotes.trim() || undefined,
      });
      setSettlementSuccess('এজেন্টের পেমেন্ট সেটেলমেন্ট সফলভাবে রেকর্ড হয়েছে!');
      setTimeout(() => {
        setSettlementSuccess('');
        setSettlingMerchant(null);
        setSettleAmount('');
        setSettleTxnId('');
        setSettleNotes('');
        refreshList();
      }, 1200);
    } catch (err: any) {
      alert(err?.message || 'সেটেলমেন্ট রেকর্ড করতে ব্যর্থ হয়েছে');
    } finally {
      setIsSubmittingSettlement(false);
    }
  };

  const refreshList = () => {
    setMerchants(getMerchantProfiles());
    const s = getMerchantSettings();
    setSettings(s);
    if (s.boostPackages && s.boostPackages.length > 0) {
      setBoostPackages(s.boostPackages);
    }
    if (s.heroBannerBoostPackages && s.heroBannerBoostPackages.length > 0) {
      setHeroBannerBoostPackages(s.heroBannerBoostPackages);
    }
    onRefresh();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const updated: MerchantSettings = {
        enabled: true,
        registrationFee: Number(regFee) || 99,
        greenVerifyFee: Number(greenVerifyFee) || 0,
        productBoostFee: Number(productBoostFee) || 50,
        productBoostDailyRate: Number(productBoostDailyRate) || 30,
        boostPackages: boostPackages,
        heroBannerBoostDailyRate: Number(heroBannerBoostDailyRate) || 50,
        heroBannerBoostPackages: heroBannerBoostPackages,
        paymentInstructions: instructions.trim(),
        merchantStoreTagline: merchantStoreTagline.trim() || 'Quickify প্ল্যাটফর্মের অফিসিয়াল সার্ভিস পার্টনার ও এজেন্ট স্টোর',
        merchantTutorialVideoUrl: merchantTutorialVideoUrl.trim() || undefined,
        paymentNumbers: {
          bkash: bkashNo.trim(),
          nagad: nagadNo.trim(),
          rocket: rocketNo.trim(),
          upay: upayNo.trim()
        }
      };
      await saveMerchantSettings(updated);
      setSettingsSuccessMsg(true);
      setTimeout(() => setSettingsSuccessMsg(false), 3000);
      refreshList();
    } catch (err) {
      console.error('Save merchant settings error:', err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleToggleGreenVerify = async (m: MerchantProfile, approve = true) => {
    try {
      const updated: MerchantProfile = {
        ...m,
        isGreenVerified: approve,
        greenVerifyStatus: approve ? 'Approved' : 'None',
        greenVerifyApprovedAt: approve ? new Date().toISOString() : undefined
      };
      await saveMerchantProfile(updated);
      refreshList();
    } catch (err) {
      console.error('Toggle green verify error:', err);
    }
  };

  const handleApprove = async (m: MerchantProfile) => {
    try {
      await updateMerchantStatus(m.id, 'Approved');
      refreshList();
    } catch (err) {
      console.error('Approve error:', err);
    }
  };

  const handleRejectConfirm = async () => {
    if (!selectedMerchant) return;
    try {
      await updateMerchantStatus(selectedMerchant.id, 'Rejected', rejectReason.trim() || 'Payment not verified');
      setShowRejectModal(false);
      setSelectedMerchant(null);
      setRejectReason('');
      refreshList();
    } catch (err) {
      console.error('Reject error:', err);
    }
  };

  const handleSuspendToggle = async (m: MerchantProfile) => {
    const nextStatus = m.status === 'Suspended' ? 'Approved' : 'Suspended';
    try {
      await updateMerchantStatus(m.id, nextStatus);
      refreshList();
    } catch (err) {
      console.error('Suspend error:', err);
    }
  };

  const handleDelete = (id: string) => {
    const targetMerchant = merchants.find((item) => item.id === id);
    const label = targetMerchant?.pageName ? ` "${targetMerchant.pageName}"` : '';
    setConfirmDialog({
      title: 'এজেন্ট প্রোফাইল ডিলিট করুন',
      message: `আপনি কি নিশ্চিত যে${label} এজেন্ট প্রোফাইলটি স্থায়ীভাবে মুছে ফেলতে চান?`,
      confirmLabel: 'হ্যাঁ, ডিলিট করুন',
      onConfirm: async () => {
        await deleteMerchantProfile(id);
        setExpandedMerchantIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        if (inspectingMerchant?.id === id) {
          setInspectingMerchant(null);
        }
        refreshList();
      }
    });
  };

  // Merchant Products List Logic
  const allMerchantProducts = products.filter(
    (p) => Boolean(p.merchantId || p.isMerchantProduct)
  );

  // Merchant Orders List Logic
  const merchantProductIds = new Set(allMerchantProducts.map((p) => p.id));

  const merchantOrdersList = orders.filter(
    (o) => Boolean(o.merchantId) || merchantProductIds.has(o.productId)
  );

  const pendingMerchantOrdersCount = merchantOrdersList.filter((o) => o.status === 'Pending').length;

  const filteredMerchantOrders = merchantOrdersList.filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (orderMerchantFilter !== 'ALL' && o.merchantId !== orderMerchantFilter) return false;
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase().trim();
    return (
      o.id.toLowerCase().includes(q) ||
      o.name.toLowerCase().includes(q) ||
      (o.whatsapp || '').toLowerCase().includes(q) ||
      (o.transactionId || '').toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q) ||
      (o.merchantName || '').toLowerCase().includes(q)
    );
  });

  const filteredMerchantProducts = allMerchantProducts.filter((p) => {
    if (prodMerchantFilter !== 'ALL' && p.merchantId !== prodMerchantFilter) {
      return false;
    }
    if (prodBoostFilter === 'BOOSTED' && !p.isBoosted) return false;
    if (prodBoostFilter === 'PENDING_BOOST' && p.boostStatus !== 'Pending') return false;
    if (!prodSearch.trim()) return true;
    const q = prodSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.merchantName || '').toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const handleToggleProductActive = async (p: Product) => {
    await updateProduct(p.id, { isActive: !p.isActive });
    refreshList();
  };

  const handleToggleProductBoost = async (p: Product) => {
    const nextBoosted = !p.isBoosted;
    const days = p.boostDays || 7;
    const expiresAt = nextBoosted ? new Date(Date.now() + days * 86400000).toISOString() : undefined;

    await updateProduct(p.id, {
      isBoosted: nextBoosted,
      boostStatus: nextBoosted ? 'Approved' : 'None',
      boostApprovedAt: nextBoosted ? new Date().toISOString() : undefined,
      boostExpiresAt: expiresAt
    });
    refreshList();
  };

  const handleDeleteMerchantProduct = (pId: string) => {
    setConfirmDialog({
      title: 'এজেন্ট প্রোডাক্ট ডিলিট করুন',
      message: 'আপনি কি নিশ্চিত যে এই এজেন্ট প্রোডাক্টটি মুছে ফেলতে চান?',
      confirmLabel: 'হ্যাঁ, ডিলিট করুন',
      onConfirm: async () => {
        await deleteProduct(pId);
        refreshList();
      }
    });
  };

  const handleOpenEditProductModal = (p: Product) => {
    setEditingProduct(p);
    setEditPrice(p.price);
    setEditRegularPrice(p.regularPrice || '');
    setEditDriveLink(p.driveLink || '');
    setEditDescription(p.description || '');
  };

  const handleSaveProductEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    await updateProduct(editingProduct.id, {
      price: Number(editPrice) || editingProduct.price,
      regularPrice: editRegularPrice ? Number(editRegularPrice) : undefined,
      driveLink: editDriveLink.trim() || undefined,
      description: editDescription.trim() || editingProduct.description
    });
    setEditingProduct(null);
    refreshList();
  };

  const filteredMerchants = merchants.filter((m) => {
    if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      m.pageName.toLowerCase().includes(q) ||
      m.userEmail.toLowerCase().includes(q) ||
      m.whatsapp.toLowerCase().includes(q) ||
      m.paymentTxnId.toLowerCase().includes(q)
    );
  });

  const pendingCount = merchants.filter((m) => m.status === 'Pending').length;
  const approvedCount = merchants.filter((m) => m.status === 'Approved').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white p-5 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center shrink-0 text-purple-400">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              Agent Control Hub
            </h2>
            <p className="text-xs text-purple-200 mt-0.5">
              এজেন্ট অ্যাকাউন্ট, ফি সেটিংস এবং এজেন্ট প্রোডাক্ট কন্ট্রোল সেন্টার
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="bg-purple-500/20 text-purple-300 border border-purple-400/30 font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Building className="w-4 h-4 text-purple-400" />
            <span>মোট {approvedCount} জন অ্যাক্টিভ এজেন্ট</span>
          </span>
          <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-400" />
            <span>{pendingCount} টি পেন্ডিং আবেদন</span>
          </span>
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Package className="w-4 h-4 text-emerald-400" />
            <span>{allMerchantProducts.length} টি এজেন্ট প্রোডাক্ট</span>
          </span>
        </div>
      </div>

      {/* Primary Sub Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveSubTab('merchants')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'merchants'
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>এজেন্ট অ্যাকাউন্ট ও রেজিস্ট্রেশন ({merchants.length})</span>
          {pendingCount > 0 && (
            <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('merchant_products')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'merchant_products'
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Package className="w-4 h-4 text-purple-400" />
          <span>এজেন্ট প্রোডাক্টস ({allMerchantProducts.length})</span>
          {allMerchantProducts.filter(p => p.boostStatus === 'Pending').length > 0 && (
            <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
              🚀 Boost Req
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('merchant_orders')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'merchant_orders'
              ? 'bg-purple-600 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4 text-emerald-400" />
          <span>এজেন্ট অর্ডারসমূহ ({merchantOrdersList.length})</span>
          {pendingMerchantOrdersCount > 0 && (
            <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
              {pendingMerchantOrdersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('hero_banner_boosts')}
          className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'hero_banner_boosts'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md ring-2 ring-amber-300 font-black'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
          <span>হিরো ব্যানার বোস্ট কন্ট্রোল ({bannersList.length})</span>
          {bannersList.filter(b => b.isActive).length > 0 && (
            <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-1.5 py-0.5 rounded-full">
              {bannersList.filter(b => b.isActive).length} Live
            </span>
          )}
        </button>
      </div>

      {/* Sub Tab 1: Merchant Accounts & Setup */}
      {activeSubTab === 'merchants' && (
        <div className="space-y-6">
          {/* 📋 Agent Setup & Boost Configuration Sessions List / Page Views */}
          {selectedMerchantSettingView === 'LIST' && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-purple-100/80 border border-purple-200 text-purple-700">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Agent Setup & Boost Configuration Sessions
                    </h3>
                    <p className="text-xs text-slate-500 font-bangla">
                      নিচের যেকোনো বক্সে ক্লিক করে এজেন্ট রেজিস্ট্রেশন ফি, পেমেন্ট নম্বর বা বোস্টিং পেজ ওপেন করুন
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Session Box 1: Agent Registration Fee & Payment Setup */}
                <div
                  onClick={() => setSelectedMerchantSettingView('REGISTRATION_FEE')}
                  className="group relative bg-gradient-to-br from-purple-50/60 via-white to-indigo-50/40 hover:from-purple-100/70 hover:to-indigo-100/60 border-2 border-purple-200/80 hover:border-purple-500 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                        <DollarSign className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-purple-700 transition-colors">
                          Agent Registration Fee & Payment Setup
                        </h4>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 font-bangla">
                          এজেন্ট অ্যাকাউন্ট খোলার ফি, সেন্ড মানির জন্য পেমেন্ট নম্বর, স্টোর ট্যাগলাইন ও টিউটোরিয়াল ভিডিও লিঙ্ক সেটআপ করুন
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-purple-100/80">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-purple-100 text-purple-900 text-[11px] font-black px-2.5 py-1 rounded-lg border border-purple-200">
                        ফি: ৳{regFee}
                      </span>
                      <span className="bg-slate-100 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200">
                        bKash: {bkashNo || 'সেট করা নেই'}
                      </span>
                    </div>
                    <span className="bg-purple-600 group-hover:bg-purple-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1 shadow-2xs group-hover:translate-x-0.5 transition-all">
                      <span>পেজ ওপেন করুন</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {/* Session Box 2: Product Boosting Packages Setup (Boost Packages) */}
                <div
                  onClick={() => setSelectedMerchantSettingView('PRODUCT_BOOST_PACKAGES')}
                  className="group relative bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 hover:from-amber-100/70 hover:to-orange-100/60 border-2 border-amber-200/80 hover:border-amber-500 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                        <Rocket className="w-6 h-6 fill-white/20" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-amber-800 transition-colors">
                          Boost Packages
                        </h4>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 font-sans">
                          Create, edit, and manage product boost package durations, prices, and daily rates for agents
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-amber-100/80">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-amber-100 text-amber-950 text-[11px] font-black px-2.5 py-1 rounded-lg border border-amber-300">
                        {boostPackages.length} Active Packages
                      </span>
                      <span className="bg-orange-100 text-orange-900 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-orange-200">
                        Daily Rate: ৳{productBoostDailyRate}/Day
                      </span>
                    </div>
                    <span className="bg-amber-600 group-hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1 shadow-2xs group-hover:translate-x-0.5 transition-all">
                      <span>Open Setup Page</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 💳 Dedicated Page View 1: Agent Registration Fee & Payment Setup */}
          {selectedMerchantSettingView === 'REGISTRATION_FEE' && (
            <form onSubmit={handleSaveSettings} className="bg-white border-2 border-purple-200 rounded-2xl p-5 shadow-lg space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMerchantSettingView('LIST')}
                    className="bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer border border-purple-300 active:scale-95"
                    title="ব্যাক লিষ্টে ফিরে যান"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>← ব্যাক (Back to List)</span>
                  </button>

                  <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />

                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-purple-600 text-white shadow-xs">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Agent Registration Fee & Payment Setup
                      </h3>
                      <p className="text-xs text-slate-500 font-bangla">
                        এজেন্ট অ্যাকাউন্ট রেজিস্ট্রেশন ফি এবং পেমেন্ট রিসিভ করার বিকাশ/নগদ নম্বর
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 border border-purple-500 shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSettings ? 'সেভ হচ্ছে...' : 'সেটিং সেভ করুন'}</span>
                </button>
              </div>

              {settingsSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3.5 rounded-xl flex items-center gap-2 shadow-2xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>এজেন্ট রেজিস্ট্রেশন ফি ও পেমেন্ট নম্বর সফলভাবে সেভ হয়েছে!</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <label className="text-xs font-bold text-slate-700">রেজিস্ট্রেশন ফি (৳ BDT)</label>
                  <input
                    type="number"
                    value={regFee}
                    onChange={(e) => setRegFee(Number(e.target.value))}
                    placeholder="99"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-black text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="space-y-1 bg-emerald-50/60 p-3 rounded-xl border border-emerald-200">
                  <label className="text-xs font-extrabold text-emerald-800 flex items-center gap-1">
                    <span>🟢 Green Verify ফি (৳ BDT)</span>
                  </label>
                  <input
                    type="number"
                    value={greenVerifyFee}
                    onChange={(e) => setGreenVerifyFee(Number(e.target.value))}
                    placeholder="0 (ফ্রি হলে 0 দিন)"
                    className="w-full bg-white border border-emerald-300 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1 bg-amber-50/60 p-3 rounded-xl border border-amber-200">
                  <label className="text-xs font-extrabold text-amber-900 flex items-center gap-1">
                    <span>🚀 Boost Product ফি (৳ BDT)</span>
                  </label>
                  <input
                    type="number"
                    value={productBoostFee}
                    onChange={(e) => setProductBoostFee(Number(e.target.value))}
                    placeholder="50"
                    className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-amber-600"
                  />
                </div>

                <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <label className="text-xs font-bold text-slate-700">bKash Personal No</label>
                  <input
                    type="text"
                    value={bkashNo}
                    onChange={(e) => setBkashNo(e.target.value)}
                    placeholder="01800000000"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <label className="text-xs font-bold text-slate-700">Nagad Personal No</label>
                  <input
                    type="text"
                    value={nagadNo}
                    onChange={(e) => setNagadNo(e.target.value)}
                    placeholder="01800000000"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                  <label className="text-xs font-bold text-slate-700">Rocket / Upay No</label>
                  <input
                    type="text"
                    value={rocketNo}
                    onChange={(e) => setRocketNo(e.target.value)}
                    placeholder="01800000000"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div className="space-y-1 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <label className="text-xs font-bold text-slate-800">
                  এজেন্ট স্টোর ট্যাগলাইন / ক্যাপশন (Agent Store Tagline)
                </label>
                <input
                  type="text"
                  value={merchantStoreTagline}
                  onChange={(e) => setMerchantStoreTagline(e.target.value)}
                  placeholder="Quickify প্ল্যাটফর্মের অফিসিয়াল সার্ভিস পার্টনার ও এজেন্ট স্টোর"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-600 font-bangla"
                />
              </div>

              {/* 🎥 Merchant Tutorial Video URL Configuration */}
              <div className="space-y-1.5 bg-purple-50/80 p-4 rounded-2xl border border-purple-300/80">
                <label className="text-xs font-bold text-purple-950 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-purple-600" />
                    <span>এজেন্ট টিউটোরিয়াল ভিডিও লিংক (Agent Dashboard YouTube Tutorial Video URL)</span>
                  </span>
                  <span className="text-[10px] text-purple-800 font-bold bg-purple-100 px-2 py-0.5 rounded-md border border-purple-200">
                    ড্যাশবোর্ডে ভিডিও চালু হবে
                  </span>
                </label>
                <input
                  type="text"
                  value={merchantTutorialVideoUrl}
                  onChange={(e) => setMerchantTutorialVideoUrl(e.target.value)}
                  placeholder="যেমন: https://www.youtube.com/watch?v=... বা https://youtu.be/..."
                  className="w-full bg-white border border-purple-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-purple-600"
                />
              </div>
            </form>
          )}

          {/* 🚀 Dedicated Page View 2: Product Boosting Packages Setup (Boost Packages) */}
          {selectedMerchantSettingView === 'PRODUCT_BOOST_PACKAGES' && (
            <form onSubmit={handleSaveSettings} className="bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-amber-50/90 border-2 border-amber-300 rounded-2xl p-5 shadow-lg space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200/80 pb-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMerchantSettingView('LIST')}
                    className="bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer border border-amber-300 active:scale-95"
                    title="Back to List"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>← Back to List</span>
                  </button>

                  <div className="h-6 w-[1px] bg-amber-200 hidden sm:block" />

                  <div>
                    <h4 className="text-base font-black text-amber-950 flex items-center gap-2">
                      <Rocket className="w-5 h-5 text-amber-600 fill-amber-500" />
                      <span>Boost Packages</span>
                    </h4>
                    <p className="text-xs text-amber-800 font-sans">
                      Create, edit, and manage product boost package durations, prices, and daily rates for agents
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-amber-300 shadow-2xs">
                    <span className="text-xs font-bold text-amber-900">Custom Daily Rate (৳/Day):</span>
                    <input
                      type="number"
                      value={productBoostDailyRate}
                      onChange={(e) => setProductBoostDailyRate(Number(e.target.value))}
                      className="w-20 bg-amber-50 border border-amber-300 rounded-lg px-2 py-0.5 text-xs font-black text-amber-950 focus:outline-none"
                      placeholder="30"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingSettings}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 border border-amber-500 shrink-0"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingSettings ? 'Saving...' : 'Save Settings'}</span>
                  </button>
                </div>
              </div>

              {settingsSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3.5 rounded-xl flex items-center gap-2 shadow-2xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Boosting package settings saved successfully!</span>
                </div>
              )}

              {/* Existing Package List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {boostPackages.map((pkg, idx) => (
                  <div key={`admin-boost-pkg-${pkg.id || idx}-${idx}`} className="bg-white border-2 border-amber-200 rounded-2xl p-3.5 shadow-2xs space-y-2.5 relative group hover:border-amber-400 transition-colors">
                    <button
                      type="button"
                      onClick={() => handleRemoveBoostPackage(pkg.id)}
                      className="absolute top-2.5 right-2.5 p-1 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Package"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="pr-6 space-y-2">
                      <div>
                        <label className="text-[10px] font-extrabold text-slate-500 uppercase">Package Name / Label</label>
                        <input
                          type="text"
                          value={pkg.label}
                          onChange={(e) => handleUpdatePackage(pkg.id, { label: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-extrabold text-slate-500 uppercase">Duration (Days)</label>
                          <input
                            type="number"
                            value={pkg.days}
                            onChange={(e) => handleUpdatePackage(pkg.id, { days: Number(e.target.value) || 1 })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-black text-slate-900 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-extrabold text-slate-500 uppercase">Fee (৳ BDT)</label>
                          <input
                            type="number"
                            value={pkg.price}
                            onChange={(e) => handleUpdatePackage(pkg.id, { price: Number(e.target.value) || 0 })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-black text-amber-700 font-mono focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-1">
                        <input
                          type="checkbox"
                          id={`pop-${pkg.id}`}
                          checked={Boolean(pkg.isPopular)}
                          onChange={(e) => handleUpdatePackage(pkg.id, { isPopular: e.target.checked })}
                          className="w-4 h-4 text-amber-600 rounded cursor-pointer"
                        />
                        <label htmlFor={`pop-${pkg.id}`} className="text-xs font-bold text-amber-900 cursor-pointer">
                          🔥 Popular Tag
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Package Row */}
              <div className="bg-white/95 border-2 border-amber-300 rounded-2xl p-4 flex flex-col md:flex-row items-end gap-3 shadow-sm">
                <div className="space-y-1 flex-1 w-full">
                  <label className="text-xs font-extrabold text-amber-950">New Package Name (Label)</label>
                  <input
                    type="text"
                    value={newPkgLabel}
                    onChange={(e) => setNewPkgLabel(e.target.value)}
                    placeholder="e.g. 7 Days / 1 Month"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1 w-full md:w-32">
                  <label className="text-xs font-extrabold text-amber-950">Duration (Days)</label>
                  <input
                    type="number"
                    value={newPkgDays}
                    onChange={(e) => setNewPkgDays(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="7"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1 w-full md:w-32">
                  <label className="text-xs font-extrabold text-amber-950">Price (৳ BDT)</label>
                  <input
                    type="number"
                    value={newPkgPrice}
                    onChange={(e) => setNewPkgPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="200"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 h-10 px-2">
                  <input
                    type="checkbox"
                    id="newPkgPop"
                    checked={newPkgIsPopular}
                    onChange={(e) => setNewPkgIsPopular(e.target.checked)}
                    className="w-4.5 h-4.5 text-amber-600 rounded cursor-pointer"
                  />
                  <label htmlFor="newPkgPop" className="text-xs font-extrabold text-amber-950 cursor-pointer whitespace-nowrap">
                    Popular?
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleAddBoostPackage}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-black px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-md h-10 w-full md:w-auto active:scale-95 transition-all border border-amber-500"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Package</span>
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
              {(['ALL', 'Pending', 'Approved', 'Rejected', 'Suspended'] as const).map((st, idx) => {
                const count =
                  st === 'ALL'
                    ? merchants.length
                    : merchants.filter((m) => m.status === st).length;
                const isSel = statusFilter === st;

                return (
                  <button
                    key={`merch-st-${st}-${idx}`}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSel
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{st}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      isSel ? 'bg-purple-800 text-purple-100' : 'bg-slate-200 text-slate-800'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search page name, email, TrxID..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-8 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Merchants List Table / Cards */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {filteredMerchants.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {filteredMerchants.map((m, idx) => {
                  const isExpanded = expandedMerchantIds.has(m.id);
                  return (
                    <div key={`${m.id}-${idx}`} className="p-4 sm:p-5 hover:bg-slate-50/80 transition-colors space-y-3">
                      {/* 🟢 COMPACT TOP ROW: Logo, Page Name, Username, Badges & Expand Trigger */}
                      <div
                        onClick={() => toggleMerchantExpand(m.id)}
                        className="flex items-center justify-between gap-3 cursor-pointer group/mrow"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-12 h-12 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs group-hover/mrow:scale-105 transition-transform">
                            {m.logoUrl ? (
                              <img src={m.logoUrl} alt={m.pageName} className="w-full h-full object-cover rounded-full" />
                            ) : (
                              <Store className="w-6 h-6 text-purple-600" />
                            )}
                          </div>

                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover/mrow:text-purple-700 transition-colors truncate">
                                {m.pageName}
                              </h4>

                              <span className="text-[10px] font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 shrink-0">
                                @{getMerchantHandle(m)}
                              </span>

                              {m.isGreenVerified && (
                                <GreenVerifyBadge size="xs" />
                              )}

                              {/* Status Badge */}
                              <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                                m.status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : m.status === 'Pending'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                                  : m.status === 'Suspended'
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}>
                                {m.status === 'Approved' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                                {m.status === 'Pending' && <Clock className="w-3 h-3 text-amber-600" />}
                                {m.status === 'Suspended' && <Ban className="w-3 h-3 text-rose-600" />}
                                <span>{m.status}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Expand / Collapse Button Trigger */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleMerchantExpand(m.id);
                          }}
                          className="bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer border border-purple-200 shrink-0 shadow-2xs"
                        >
                          <span>{isExpanded ? 'তথ্য লুকান' : 'বিস্তারিত ও অ্যাকশন'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-purple-600 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-purple-600 shrink-0" />
                          )}
                        </button>
                      </div>

                      {/* 🔽 EXPANDABLE SECTION (Revealed when clicked) */}
                      {isExpanded && (
                        <div className="pt-3 border-t border-slate-200/80 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 bg-slate-50/80 p-4 rounded-2xl">
                          {/* Info Row: Email, WhatsApp, TrxID */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700 font-medium">
                            <span className="flex items-center gap-1">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <span>{m.userEmail}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span>{m.whatsapp}</span>
                            </span>
                            <span className="flex items-center gap-1 font-mono text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 font-bold">
                              <span>TrxID: {m.paymentTxnId}</span>
                              <span>(৳{m.feePaid})</span>
                            </span>
                            <span className="text-[11px] text-slate-400 ml-auto">
                              যোগদান: {new Date(m.createdAt).toLocaleString()}
                            </span>
                          </div>

                          {/* Merchant Sales Revenue & Settlement Due Summary */}
                          {(() => {
                            const mProds = products.filter((p) => p.merchantId === m.id);
                            const mProdIds = new Set(mProds.map((p) => p.id));
                            const mOrders = orders.filter(
                              (o) => o.status !== 'Cancelled' && (o.merchantId === m.id || mProdIds.has(o.productId))
                            );
                            const mTotalSales = mOrders.reduce((sum, o) => sum + (o.price || 0), 0);
                            const mTotalPaid = (m.settlements || []).reduce((sum, s) => sum + (s.amount || 0), 0);
                            const mCurrentDue = mTotalSales - mTotalPaid;

                            return (
                              <div className="flex flex-wrap items-center gap-2 pt-1 font-bangla">
                                <span className="bg-white text-slate-800 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border border-slate-200 flex items-center gap-1 shadow-2xs" title="মোট বেচাকিনা">
                                  <DollarSign className="w-3.5 h-3.5 text-slate-600" />
                                  <span>মোট বিক্রি: ৳{mTotalSales.toLocaleString()}</span>
                                </span>

                                <span className="bg-emerald-50 text-emerald-800 text-[11px] font-extrabold px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1 shadow-2xs" title="এডমিন কর্তৃক পরিশোধিত">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>পরিশোধিত: ৳{mTotalPaid.toLocaleString()}</span>
                                </span>

                                <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border flex items-center gap-1 shadow-2xs ${
                                  mCurrentDue > 0
                                    ? 'bg-rose-50 text-rose-800 border-rose-300'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`} title="এডমিনের নিকট ডিউ পাওনা">
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                                  <span>ডিউ পাওনা: ৳{mCurrentDue.toLocaleString()}</span>
                                </span>
                              </div>
                            );
                          })()}

                          {/* NID Card Preview & Open Section in Admin Panel */}
                          <div className="pt-2 border-t border-slate-200/80">
                            <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-purple-600" />
                                <span>জাতীয় পরিচয়পত্র (NID Card Photos):</span>
                              </p>
                              {(m.nidFrontUrl || m.nidBackUrl) ? (
                                <button
                                  type="button"
                                  onClick={() => setNidPreviewModal({
                                    frontUrl: m.nidFrontUrl,
                                    backUrl: m.nidBackUrl,
                                    pageName: m.pageName,
                                    userEmail: m.userEmail,
                                    whatsapp: m.whatsapp
                                  })}
                                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer border border-purple-500"
                                >
                                  <Eye className="w-3.5 h-3.5 text-white" />
                                  <span>জাতীয় পরিচয়পত্র ওপেন করুন (Open NID)</span>
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
                                  NID আপলোড করা হয়নি
                                </span>
                              )}
                            </div>

                            {(m.nidFrontUrl || m.nidBackUrl) && (
                              <div className="flex items-center gap-2.5 pt-1">
                                {m.nidFrontUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setNidPreviewModal({
                                      frontUrl: m.nidFrontUrl,
                                      backUrl: m.nidBackUrl,
                                      pageName: m.pageName,
                                      userEmail: m.userEmail,
                                      whatsapp: m.whatsapp
                                    })}
                                    className="group/nid relative w-28 h-18 rounded-xl overflow-hidden border-2 border-purple-200 hover:border-purple-500 shadow-2xs block bg-slate-900 cursor-pointer transition-all hover:scale-105"
                                    title="NID Front Side - বড় করে দেখতে ক্লিক করুন"
                                  >
                                    <img src={m.nidFrontUrl} alt="NID Front" className="w-full h-full object-cover group-hover/nid:opacity-90" />
                                    <span className="absolute bottom-0 inset-x-0 bg-purple-950/90 text-white text-[9px] font-extrabold text-center py-0.5">
                                      Front Side (সামনের অংশ)
                                    </span>
                                  </button>
                                )}
                                {m.nidBackUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setNidPreviewModal({
                                      frontUrl: m.nidFrontUrl,
                                      backUrl: m.nidBackUrl,
                                      pageName: m.pageName,
                                      userEmail: m.userEmail,
                                      whatsapp: m.whatsapp
                                    })}
                                    className="group/nid relative w-28 h-18 rounded-xl overflow-hidden border-2 border-purple-200 hover:border-purple-500 shadow-2xs block bg-slate-900 cursor-pointer transition-all hover:scale-105"
                                    title="NID Back Side - বড় করে দেখতে ক্লিক করুন"
                                  >
                                    <img src={m.nidBackUrl} alt="NID Back" className="w-full h-full object-cover group-hover/nid:opacity-90" />
                                    <span className="absolute bottom-0 inset-x-0 bg-purple-950/90 text-white text-[9px] font-extrabold text-center py-0.5">
                                      Back Side (পিছনের অংশ)
                                    </span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          {m.rejectionReason && (
                            <p className="text-xs text-rose-600 font-medium bg-rose-50 p-2 rounded-lg border border-rose-200">
                              কারণ: {m.rejectionReason}
                            </p>
                          )}

                          {/* Action Buttons Row */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                            {/* Inspect Merchant Dashboard Button */}
                            <button
                              onClick={() => {
                                setMerchantToInspect(m);
                                setShowInspectPinModal(true);
                              }}
                              className="bg-purple-600 hover:bg-purple-700 text-white border border-purple-500 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                              title="পাসওয়ার্ড দিয়ে এজেন্ট ড্যাশবোর্ড ইন্সপেক্ট ও এডিট করুন"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-white" />
                              <span>ড্যাশবোর্ড ইন্সপেক্ট (পাসওয়ার্ড)</span>
                            </button>

                            {/* Pay Settlement Button */}
                            {(() => {
                              const mProds = products.filter((p) => p.merchantId === m.id);
                              const mProdIds = new Set(mProds.map((p) => p.id));
                              const mOrders = orders.filter(
                                (o) => o.status !== 'Cancelled' && (o.merchantId === m.id || mProdIds.has(o.productId))
                              );
                              const mTotalSales = mOrders.reduce((sum, o) => sum + (o.price || 0), 0);
                              const mTotalPaid = (m.settlements || []).reduce((sum, s) => sum + (s.amount || 0), 0);
                              const mCurrentDue = mTotalSales - mTotalPaid;

                              return (
                                <button
                                  onClick={() => {
                                    setSettlingMerchant(m);
                                    setSettleAmount(mCurrentDue > 0 ? mCurrentDue : '');
                                    setSettleMethod('bKash');
                                    setSettleTxnId('');
                                    setSettleNotes('');
                                  }}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500 text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer font-bangla"
                                  title="এজেন্টকে পেমেন্ট সেটেলমেন্ট করুন"
                                >
                                  <DollarSign className="w-4 h-4 text-emerald-100 shrink-0" />
                                  <span>পেমেন্ট সেটেলমেন্ট করুন</span>
                                </button>
                              );
                            })()}

                            {/* Green Verify Action Buttons */}
                            {m.isGreenVerified ? (
                              <button
                                onClick={() => handleToggleGreenVerify(m, false)}
                                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                                title="Green Verify বাতিল করুন"
                              >
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 fill-emerald-600 shrink-0" />
                                <span>🟢 Green Verified</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => handleToggleGreenVerify(m, true)}
                                className={`bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                                  m.greenVerifyStatus === 'Pending' ? 'animate-pulse ring-2 ring-emerald-500' : ''
                                }`}
                                title="৩ টি সেল ছাড়াই সরাসরি গ্রিন ভেরিফিকেশন ব্যাজ দিন"
                              >
                                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>{m.greenVerifyStatus === 'Pending' ? 'এপ্রুভ Green Verify' : '🟢 ৩ সেল ছাড়াই Green Verify দিন'}</span>
                              </button>
                            )}

                            {m.status === 'Pending' && (
                              <>
                                <button
                                  onClick={() => handleApprove(m)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>এপ্রুভ করুন</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setSelectedMerchant(m);
                                    setShowRejectModal(true);
                                  }}
                                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                  <span>বাতিল</span>
                                </button>
                              </>
                            )}

                            {m.status === 'Approved' && (
                              <button
                                onClick={() => handleSuspendToggle(m)}
                                className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5 text-amber-700" />
                                <span>সাসপেন্ড</span>
                              </button>
                            )}

                            {m.status === 'Suspended' && (
                              <button
                                onClick={() => handleSuspendToggle(m)}
                                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                                <span>পুনরায় অ্যাক্টিভ</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(m.id);
                              }}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer ml-auto"
                              title="Delete Agent"
                              aria-label="Delete Agent"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-10 text-center space-y-2">
                <Store className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">কোনো এজেন্ট পাওয়া যায়নি</p>
                <p className="text-xs text-slate-400">ফিল্টার রিসেট করে আবার চেষ্টা করুন</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub Tab 2: Merchant Added Products Control Center */}
      {activeSubTab === 'merchant_products' && (
        <div className="space-y-4">
          {/* Active Product Boost Packages Overview Banner */}
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-orange-500/10 border border-amber-300 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="bg-amber-500 text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1">
                  <Rocket className="w-3 h-3 text-slate-950 fill-slate-950" />
                  <span>Product Boost Packages List</span>
                </span>
                <span className="text-xs font-bold text-amber-900 font-mono">
                  ডেইলি কাস্টম রেট: ৳{productBoostDailyRate}/দিন
                </span>
              </div>
              <p className="text-xs font-black text-slate-900 font-bangla">
                এজেন্ট প্রোডাক্ট বোস্টিং প্যাকেজ সেটআপ ও প্রাইজিং লিষ্ট
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {boostPackages.map((pkg, idx) => (
                <div key={`overview-pkg-${pkg.id || idx}-${idx}`} className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 shadow-2xs text-center">
                  <span className="text-[10px] font-bold text-slate-500 block">{pkg.label}</span>
                  <span className="text-xs font-black text-amber-600 font-mono">৳{pkg.price} BDT</span>
                </div>
              ))}
              <button
                onClick={() => setActiveSubTab('merchants')}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs px-3 py-2 rounded-xl transition-all cursor-pointer shadow-2xs shrink-0 flex items-center gap-1 border border-amber-400"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>প্যাকেজ এডিট করুন</span>
              </button>
            </div>
          </div>

          {/* Controls & Filter */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full sm:w-auto">
              <input
                type="text"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="খুঁজুন এজেন্ট প্রোডাক্টের নাম, শপের নাম বা ক্যাটাগরি..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Filter by Specific Merchant */}
              <select
                value={prodMerchantFilter}
                onChange={(e) => setProdMerchantFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-purple-500"
              >
                <option value="ALL">সকল এজেন্ট ({allMerchantProducts.length})</option>
                {merchants.map((m, idx) => (
                  <option key={`m-opt-1-${m.id || idx}-${idx}`} value={m.id}>
                    {m.pageName} ({allMerchantProducts.filter(p => p.merchantId === m.id).length})
                  </option>
                ))}
              </select>

              {/* Filter by Boost Status */}
              <select
                value={prodBoostFilter}
                onChange={(e) => setProdBoostFilter(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-purple-500"
              >
                <option value="ALL">সকল বোষ্ট স্ট্যাটাস</option>
                <option value="BOOSTED">🚀 অ্যাক্টিভ বোষ্ট করা</option>
                <option value="PENDING_BOOST">⏳ পেন্ডিং বোষ্ট আবেদন</option>
              </select>
            </div>
          </div>

          {/* Merchant Products Table / Cards */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {filteredMerchantProducts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200 uppercase">
                    <tr>
                      <th className="p-3">ইমেজ</th>
                      <th className="p-3">প্রোডাক্ট নাম</th>
                      <th className="p-3">এজেন্ট / শপ</th>
                      <th className="p-3">ক্যাটাগরি</th>
                      <th className="p-3">মূল্য</th>
                      <th className="p-3">বোষ্ট স্ট্যাটাস</th>
                      <th className="p-3">অবস্থা</th>
                      <th className="p-3 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredMerchantProducts.map((p, idx) => (
                      <tr key={`${p.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3">
                          <img
                            src={p.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                            alt={p.name}
                            className="w-10 h-10 object-cover rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="p-3 font-bold max-w-xs truncate">
                          {p.name}
                        </td>
                        <td className="p-3 font-semibold text-purple-700">
                          <div className="flex items-center gap-1.5">
                            <Store className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                            <span>{p.merchantName || 'Agent Store'}</span>
                          </div>
                        </td>
                        <td className="p-3 font-medium text-slate-600">
                          {p.category}
                        </td>
                        <td className="p-3 font-extrabold text-blue-600">
                          ৳{p.price}
                        </td>
                        <td className="p-3">
                          {p.isBoosted ? (
                            <span className="bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                              <Rocket className="w-3 h-3 text-amber-600 fill-amber-500" />
                              <span>🚀 Boosted</span>
                            </span>
                          ) : p.boostStatus === 'Pending' ? (
                            <span className="bg-amber-500 text-white font-extrabold text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 animate-pulse">
                              <Clock className="w-3 h-3 text-white" />
                              <span>Pending Boost</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px] font-semibold">সাধারণ</span>
                          )}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleToggleProductActive(p)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 cursor-pointer ${
                              p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {p.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {p.isActive ? 'Active' : 'Hidden'}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleProductBoost(p)}
                              className={`px-2 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer border transition-all ${
                                p.isBoosted
                                  ? 'bg-amber-100 text-amber-900 border-amber-300 font-black'
                                  : 'bg-slate-50 text-slate-600 hover:bg-amber-50 border-slate-200'
                              }`}
                              title={p.isBoosted ? 'বোষ্ট বন্ধ করুন' : 'বোষ্ট এপ্রুভ বা চালু করুন'}
                            >
                              <Rocket className="w-5 h-5 text-amber-600 shrink-0" />
                              <span>{p.isBoosted ? 'Boosted' : 'Boost'}</span>
                            </button>

                            <button
                              onClick={() => handleOpenEditProductModal(p)}
                              className="bg-blue-50 text-blue-600 hover:bg-blue-100 p-1.5 rounded-lg font-bold cursor-pointer border border-blue-200"
                              title="প্রোডাক্ট ডিটেইলস এডিট করুন"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDeleteMerchantProduct(p.id)}
                              className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg font-bold cursor-pointer border border-red-200"
                              title="প্রোডাক্ট মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-10 text-center space-y-2">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">কোনো এজেন্ট প্রোডাক্ট পাওয়া যায়নি</p>
                <p className="text-xs text-slate-400">এজেন্টরা প্রোডাক্ট এড করলে এখানে দেখা যাবে</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub Tab 3: Merchant Product Orders */}
      {activeSubTab === 'merchant_orders' && (
        <div className="space-y-4 font-bangla">
          {/* Header Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-500">মোট এজেন্ট অর্ডার</p>
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-black text-slate-900 mt-1">{merchantOrdersList.length}</p>
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-amber-800">পেন্ডিং অর্ডার</p>
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-black text-amber-900 mt-1">{pendingMerchantOrdersCount}</p>
            </div>

            <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-emerald-800">ভেরিফাইড অর্ডার</p>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-black text-emerald-900 mt-1">
                {merchantOrdersList.filter(o => o.status === 'Verified').length}
              </p>
            </div>

            <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-rose-800">ক্যানসেলড অর্ডার</p>
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <XCircle className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-black text-rose-900 mt-1">
                {merchantOrdersList.filter(o => o.status === 'Cancelled').length}
              </p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              {(['ALL', 'Pending', 'Verified', 'Cancelled'] as const).map((st, idx) => (
                <button
                  key={`adm-ord-st-${st}-${idx}`}
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    orderStatusFilter === st
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st === 'ALL' ? 'সকল অর্ডার' : st === 'Pending' ? 'পেন্ডিং' : st === 'Verified' ? 'ভেরিফাইড' : 'ক্যানসেলড'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={orderMerchantFilter}
                onChange={(e) => setOrderMerchantFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-500"
              >
                <option value="ALL">সকল এজেন্ট</option>
                {merchants.map((m, idx) => (
                  <option key={`m-opt-2-${m.id || idx}-${idx}`} value={m.id}>
                    {m.pageName} (@{getMerchantHandle(m)})
                  </option>
                ))}
              </select>

              <div className="relative flex-1 md:w-64">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="কাস্টমার, TrxID, প্রোডাক্ট..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-8 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>

          {/* Orders List */}
          {filteredMerchantOrders.length > 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 shadow-2xs">
              {filteredMerchantOrders.map((o, idx) => {
                const targetMerchant = merchants.find(m => m.id === o.merchantId) ||
                  merchants.find(m => m.pageName === o.merchantName);

                return (
                  <div key={`morder-item-${o.id || idx}-${idx}`} className="p-4 sm:p-5 hover:bg-slate-50/80 transition-colors space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                          #{o.id}
                        </span>

                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                          o.status === 'Verified'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : o.status === 'Pending'
                            ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
                            : 'bg-rose-100 text-rose-800 border-rose-300'
                        }`}>
                          {o.status === 'Verified' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {o.status === 'Pending' && <Clock className="w-3 h-3 text-amber-600" />}
                          {o.status === 'Cancelled' && <XCircle className="w-3 h-3 text-rose-600" />}
                          <span>{o.status}</span>
                        </span>

                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-md border border-purple-200">
                          {o.productName}
                        </span>

                        <span className="text-xs font-black text-emerald-600 font-mono">
                          ৳ {o.price}
                        </span>
                      </div>

                      {/* Merchant Tag */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-bold text-slate-500">এজেন্ট:</span>
                        <span className="text-xs font-black text-purple-800 bg-purple-100/80 px-2.5 py-1 rounded-xl border border-purple-200 flex items-center gap-1">
                          <Store className="w-3 h-3 text-purple-600" />
                          <span>{o.merchantName || targetMerchant?.pageName || 'Agent'}</span>
                          {targetMerchant && <span className="font-mono text-[10px] text-purple-600">(@{getMerchantHandle(targetMerchant)})</span>}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {/* Customer Info */}
                      <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                        <p className="font-extrabold text-slate-800 flex items-center gap-1 text-[11px] uppercase tracking-wider text-purple-700">
                          <User className="w-3.5 h-3.5" />
                          <span>কাস্টমারের তথ্য</span>
                        </p>
                        <p className="font-bold text-slate-900">{o.name}</p>
                        <p className="text-slate-600 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{o.whatsapp}</span>
                          <a
                            href={`https://wa.me/${o.whatsapp.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-emerald-600 hover:underline font-bold ml-1 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200"
                          >
                            WhatsApp Chat
                          </a>
                        </p>
                        {o.gmail && <p className="text-slate-600 font-mono text-[11px]">Gmail: {o.gmail}</p>}
                        {o.address && (
                          <p className="text-slate-600 text-[11px]">
                            ঠিকানা: {o.address}, {o.thana}, {o.district}
                          </p>
                        )}
                      </div>

                      {/* Payment Info */}
                      <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                        <p className="font-extrabold text-slate-800 flex items-center gap-1 text-[11px] uppercase tracking-wider text-emerald-700">
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>পেমেন্ট ও পেমেন্ট নম্বর</span>
                        </p>
                        <p className="text-slate-700 font-semibold">মেথড: <span className="font-bold text-slate-900">{o.paymentMethod}</span></p>
                        <p className="text-slate-700 font-semibold">প্রেরক নম্বর: <span className="font-bold text-slate-900 font-mono">{o.senderPhone || 'N/A'}</span></p>
                        <p className="text-slate-700 font-semibold flex items-center gap-1">
                          <span>TrxID:</span>
                          <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                            {o.transactionId}
                          </span>
                        </p>
                        <p className="text-[10px] text-slate-400 pt-0.5">
                          তারিখ: {new Date(o.createdAt).toLocaleString()}
                        </p>
                      </div>

                      {/* Delivery / Credentials Info */}
                      <div className="space-y-1 bg-slate-50/80 p-3 rounded-xl border border-slate-200/80">
                        <p className="font-extrabold text-slate-800 flex items-center gap-1 text-[11px] uppercase tracking-wider text-blue-700">
                          <Package className="w-3.5 h-3.5" />
                          <span>ডেলিভারি ড্যাশবোর্ড / ড্রাইভ লিংক</span>
                        </p>
                        {o.driveLink ? (
                          <div className="space-y-1">
                            <p className="text-emerald-700 font-bold text-[11px] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>ডেলিভারি এসাইনড:</span>
                            </p>
                            <a
                              href={o.driveLink.startsWith('http') ? o.driveLink : '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-mono font-bold text-blue-600 underline block truncate max-w-full"
                            >
                              {o.driveLink}
                            </a>
                          </div>
                        ) : (
                          <p className="text-slate-500 text-[11px] italic">
                            {o.status === 'Verified' ? 'ড্রাইভ লিংক/ক্রেডেনশিয়াল দেওয়া হয়নি' : 'অর্ডার পেন্ডিং রয়েছে'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Admin Action Buttons on Order */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      {o.status === 'Pending' && (
                        <>
                          <button
                            onClick={async () => {
                              await updateOrderStatus(o.id, 'Verified');
                              refreshList();
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer border border-emerald-500"
                          >
                            <Check className="w-4 h-4" />
                            <span>এপ্রুভ ও ভেরিফাই করুন</span>
                          </button>

                          <button
                            onClick={async () => {
                              await updateOrderStatus(o.id, 'Cancelled');
                              refreshList();
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer border border-rose-500"
                          >
                            <X className="w-4 h-4" />
                            <span>বাতিল করুন</span>
                          </button>

                          <button
                            onClick={async () => {
                              const updated = await recheckOrderVerification(o.id);
                              if (updated && updated.status === 'Verified') {
                                alert('এসএমএস ম্যাচ করে সফলভাবে অর্ডার ভেরিফাইড হয়েছে!');
                              } else {
                                alert('কোনো নতুন এসএমএস ম্যাচ করেনি।');
                              }
                              refreshList();
                            }}
                            className="bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <span>এসএমএস ম্যাচ চেক</span>
                          </button>
                        </>
                      )}

                      {o.status === 'Verified' && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDialog({
                              title: 'ভেরিফাইড অর্ডার বাতিল করুন',
                              message: 'আপনি কি এই ভেরিফাইড অর্ডারটি বাতিল করতে চান?',
                              confirmLabel: 'হ্যাঁ, বাতিল করুন',
                              onConfirm: async () => {
                                await updateOrderStatus(o.id, 'Cancelled');
                                refreshList();
                              }
                            });
                          }}
                          className="bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer border border-slate-200"
                        >
                          অর্ডার ক্যানসেল করুন
                        </button>
                      )}

                      {o.status === 'Cancelled' && (
                        <button
                          onClick={async () => {
                            await updateOrderStatus(o.id, 'Verified');
                            refreshList();
                          }}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer border border-emerald-200"
                        >
                          পুনরায় এপ্রুভ করুন
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">কোনো এজেন্ট অর্ডার পাওয়া যায়নি</p>
              <p className="text-xs text-slate-400">কাস্টমাররা এজেন্টের প্রোডাক্ট অর্ডার করলে এখানে দেখা যাবে</p>
            </div>
          )}
        </div>
      )}

      {/* Sub Tab 4: Hero Banner Profile Boost Control */}
      {activeSubTab === 'hero_banner_boosts' && (
        <div className="space-y-5">
          {/* Top Banner Control Header */}
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 border border-purple-800/50">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Flame className="w-3 h-3 text-amber-400" />
                  <span>Hero Banner Controller</span>
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black px-2 py-0.5 rounded-full">
                  Owner Admin Access
                </span>
              </div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <span>হিরো ব্যানার বোস্ট কন্ট্রোল সেন্টার</span>
              </h3>
              <p className="text-xs text-purple-200/90 max-w-xl">
                যেকোনো এজেন্ট প্রোফাইল বা এজেন্ট শপের জন্য হোমপেজ হিরো ব্যানার স্পট বোস্ট ও নিয়ন্ত্রণ করুন। সরাসরি লাইভ স্টেটাস পরিবর্তন, এডিট ও নতুন বোস্ট যুক্ত করুন।
              </p>
            </div>

            <button
              onClick={handleOpenAddHeroModal}
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0 border border-amber-400/50"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>নতুন হিরো ব্যানার বোস্ট যুক্ত করুন</span>
            </button>
          </div>

          {/* Metric Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-extrabold uppercase">মোট হিরো ব্যানার</span>
                <Layers className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 mt-1">{bannersList.length}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between text-emerald-600">
                <span className="text-xs font-extrabold uppercase">লাইভ / একটিভ বোস্ট</span>
                <Eye className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-emerald-700 mt-1">
                {bannersList.filter(b => b.isActive !== false).length}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between text-rose-600">
                <span className="text-xs font-extrabold uppercase">পজড / ইন-একটিভ</span>
                <EyeOff className="w-4 h-4 text-rose-600" />
              </div>
              <p className="text-2xl font-black text-rose-800 mt-1">
                {bannersList.filter(b => b.isActive === false).length}
              </p>
            </div>
          </div>

          {/* Interactive Merchant Hero Banner Boosting Packages Manager (LIGHT THEME) */}
          <div className="bg-gradient-to-r from-purple-50 via-indigo-50/70 to-purple-50 border border-purple-200/90 rounded-2xl p-5 shadow-xs space-y-4 font-bangla">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-purple-200 pb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-purple-600 text-white font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1 shadow-2xs">
                    <Flame className="w-3 h-3 text-amber-300 fill-amber-300" />
                    <span>হিরো ব্যানার বোস্ট প্যাকেজ লিষ্ট (দাম বেশি ও প্রিমিয়াম স্পট)</span>
                  </span>
                </div>
                <h4 className="text-base font-black text-purple-950 flex items-center gap-2">
                  <span>হিরো ব্যানার বোস্টিং প্যাকেজ সেটআপ ও প্রাইজিং কন্ট্রোলার</span>
                </h4>
                <p className="text-xs text-purple-800 font-medium">
                  হোমপেজের শীর্ষে সবার সামনে ভিজিবল প্রিমিয়াম স্পটের জন্য বোস্টিং প্যাকেজ ও ডেইলি রেট তৈরি ও সেভ করুন।
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-purple-300 shadow-2xs">
                  <span className="text-xs font-bold text-purple-900">হিরো ডেইলি রেট (৳/দিন):</span>
                  <input
                    type="number"
                    value={heroBannerBoostDailyRate}
                    onChange={(e) => setHeroBannerBoostDailyRate(Number(e.target.value))}
                    className="w-20 bg-purple-50 border border-purple-300 rounded-lg px-2 py-1 text-xs font-black text-purple-900 focus:outline-none font-mono text-center"
                    placeholder="100"
                  />
                </div>

                <button
                  type="button"
                  onClick={async (e) => {
                    await handleSaveSettings(e);
                  }}
                  className="bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer border border-purple-500"
                >
                  <Save className="w-4 h-4" />
                  <span>প্যাকেজ সেভ করুন</span>
                </button>
              </div>
            </div>

            {/* Existing Hero Package List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {heroBannerBoostPackages.map((pkg, idx) => (
                <div key={`tab4-hero-pkg-${pkg.id || idx}-${idx}`} className="bg-white border border-purple-200/90 rounded-xl p-3.5 shadow-2xs space-y-2 relative">
                  <button
                    type="button"
                    onClick={() => handleRemoveHeroBoostPackage(pkg.id)}
                    className="absolute top-2.5 right-2.5 p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="প্যাকেজ ডিলেট করুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="pr-6 space-y-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 uppercase block mb-0.5">প্যাকেজের নাম (Label)</label>
                      <input
                        type="text"
                        value={pkg.label}
                        onChange={(e) => handleUpdateHeroPackage(pkg.id, { label: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-black text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 uppercase block mb-0.5">মেয়াদ (দিন)</label>
                        <input
                          type="number"
                          value={pkg.days}
                          onChange={(e) => handleUpdateHeroPackage(pkg.id, { days: Number(e.target.value) || 1 })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-purple-900 uppercase block mb-0.5">দাম (৳ BDT)</label>
                        <input
                          type="number"
                          value={pkg.price}
                          onChange={(e) => handleUpdateHeroPackage(pkg.id, { price: Number(e.target.value) || 0 })}
                          className="w-full bg-purple-50/50 border border-purple-300 rounded-lg px-2 py-1 text-xs font-black text-purple-700 font-mono focus:outline-none focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="checkbox"
                        id={`tab4-hero-pop-${pkg.id}`}
                        checked={Boolean(pkg.isPopular)}
                        onChange={(e) => handleUpdateHeroPackage(pkg.id, { isPopular: e.target.checked })}
                        className="w-3.5 h-3.5 text-purple-600 rounded cursor-pointer"
                      />
                      <label htmlFor={`tab4-hero-pop-${pkg.id}`} className="text-[11px] font-bold text-purple-900 cursor-pointer">
                        🔥 Popular Tag
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Hero Package Row */}
            <div className="bg-white border border-purple-200 rounded-xl p-3.5 flex flex-col md:flex-row items-end gap-2.5 shadow-2xs">
              <div className="space-y-1 flex-1 w-full">
                <label className="text-[11px] font-bold text-purple-950">নতুন হিরো প্যাকেজের নাম (Label)</label>
                <input
                  type="text"
                  value={newHeroPkgLabel}
                  onChange={(e) => setNewHeroPkgLabel(e.target.value)}
                  placeholder="যেমন: ৭ দিন হিরো ব্যানার স্পট"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500"
                />
              </div>

              <div className="space-y-1 w-full md:w-28">
                <label className="text-[11px] font-bold text-purple-950">মেয়াদ (দিন)</label>
                <input
                  type="number"
                  value={newHeroPkgDays}
                  onChange={(e) => setNewHeroPkgDays(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="7"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500"
                />
              </div>

              <div className="space-y-1 w-full md:w-28">
                <label className="text-[11px] font-bold text-purple-950">দাম (৳ BDT)</label>
                <input
                  type="number"
                  value={newHeroPkgPrice}
                  onChange={(e) => setNewHeroPkgPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="600"
                  className="w-full bg-purple-50 border border-purple-200 rounded-xl px-3 py-1.5 text-xs font-black text-purple-700 font-mono focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-1.5 h-9 px-1">
                <input
                  type="checkbox"
                  id="tab4-newHeroPkgPop"
                  checked={newHeroPkgIsPopular}
                  onChange={(e) => setNewHeroPkgIsPopular(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                />
                <label htmlFor="tab4-newHeroPkgPop" className="text-xs font-bold text-purple-950 cursor-pointer whitespace-nowrap">
                  Popular?
                </label>
              </div>

              <button
                type="button"
                onClick={handleAddHeroBoostPackage}
                className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-2xs h-9 w-full md:w-auto"
              >
                <Plus className="w-4 h-4" />
                <span>প্যাকেজ যোগ করুন</span>
              </button>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st, idx) => (
                <button
                  key={`hero-filter-${st}-${idx}`}
                  onClick={() => setHeroStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    heroStatusFilter === st
                      ? 'bg-purple-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st === 'ALL' ? 'সকল ব্যানার' : st === 'ACTIVE' ? 'একটিভ (লাইভ)' : 'ইন-একটিভ (পজড)'}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="টাইটেল, ইমেইল, শপ লিংক বা TrxID..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-8 pr-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Banner Cards Grid */}
          {(() => {
            const filteredHeroBanners = bannersList.filter((b) => {
              const matchesSearch =
                !heroSearch.trim() ||
                (b.title || '').toLowerCase().includes(heroSearch.toLowerCase()) ||
                (b.merchantEmail || '').toLowerCase().includes(heroSearch.toLowerCase()) ||
                (b.link || '').toLowerCase().includes(heroSearch.toLowerCase()) ||
                (b.boostPaymentTxnId || '').toLowerCase().includes(heroSearch.toLowerCase());

              const matchesStatus =
                heroStatusFilter === 'ALL'
                  ? true
                  : heroStatusFilter === 'ACTIVE'
                  ? b.isActive !== false
                  : b.isActive === false;

              return matchesSearch && matchesStatus;
            });

            if (filteredHeroBanners.length === 0) {
              return (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
                  <Flame className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">কোনো হিরো ব্যানার বোস্ট পাওয়া যায়নি</p>
                  <p className="text-xs text-slate-400">নতুন ব্যানার বোস্ট করতে উপরের বাটনে ক্লিক করুন</p>
                </div>
              );
            }

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHeroBanners.map((b, idx) => {
                  const matchingMerchant = merchants.find(
                    m => (b.merchantEmail && (m.userEmail === b.merchantEmail || m.contactEmail === b.merchantEmail)) ||
                    (b.link && b.link.includes(getMerchantHandle(m)))
                  );

                  return (
                    <div
                      key={`hero-banner-item-${b.id || idx}-${idx}`}
                      className={`bg-white border rounded-2xl overflow-hidden shadow-2xs transition-all hover:shadow-md flex flex-col justify-between ${
                        b.isActive !== false ? 'border-purple-200' : 'border-slate-200 opacity-80 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        {/* Banner Cover Image (Fixed 820x312 px) */}
                        <div className="relative aspect-[820/312] bg-slate-900 overflow-hidden group">
                          <img
                            src={b.image}
                            alt={b.title || 'Hero Banner'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                          {/* Top Badges */}
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-black px-2.5 py-1 rounded-full border shadow-xs flex items-center gap-1 ${
                                b.isActive !== false
                                  ? 'bg-emerald-500 text-white border-emerald-400'
                                  : 'bg-rose-600 text-white border-rose-500'
                              }`}
                            >
                              {b.isActive !== false ? (
                                <>
                                  <Eye className="w-3 h-3" />
                                  <span>লাইভ হিরো ব্যানার</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>পজড / বন্ধ</span>
                                </>
                              )}
                            </span>

                            {b.boostFeePaid ? (
                              <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full border border-amber-300 shadow-xs flex items-center gap-1">
                                <span>৳{b.boostFeePaid} ({b.boostDays || 7} দিন)</span>
                              </span>
                            ) : null}
                          </div>

                          {/* Title Overlay */}
                          <div className="absolute bottom-2.5 left-3 right-3 text-white">
                            <h4 className="font-extrabold text-sm line-clamp-1 drop-shadow-md">
                              {b.title || matchingMerchant?.pageName || 'Hero Banner Profile'}
                            </h4>
                          </div>
                        </div>

                        {/* Details Body */}
                        <div className="p-4 space-y-3 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-slate-900 text-sm">
                                {b.title || matchingMerchant?.pageName || 'এজেন্ট প্রোফাইল'}
                              </p>
                              {b.merchantEmail && (
                                <p className="text-slate-500 font-mono text-[11px] truncate">{b.merchantEmail}</p>
                              )}
                            </div>

                            {matchingMerchant && (
                              <span className="bg-purple-100 text-purple-900 border border-purple-200 text-[10px] font-black px-2 py-0.5 rounded-lg shrink-0 flex items-center gap-1">
                                <Store className="w-3 h-3 text-purple-600" />
                                <span>@{getMerchantHandle(matchingMerchant)}</span>
                              </span>
                            )}
                          </div>

                          {/* Link & Txn Info */}
                          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1.5 font-sans">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-500 font-bold">টার্গেট লিংক:</span>
                              <a
                                href={b.link || '#'}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-purple-700 hover:underline font-bold text-[11px] truncate max-w-[200px] flex items-center gap-1"
                              >
                                <span>{b.link || 'N/A'}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>

                            {b.boostPaymentTxnId && (
                              <div className="flex items-center justify-between text-[11px] border-t border-slate-200/60 pt-1.5">
                                <span className="text-slate-500 font-bold">পেমেন্ট ট্রানজেকশন:</span>
                                <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                                  {b.boostPaymentMethod?.toUpperCase()} • {b.boostPaymentTxnId}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="bg-slate-50 border-t border-slate-100 p-3 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleToggleBannerLive(b)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 border ${
                            b.isActive !== false
                              ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                          }`}
                        >
                          {b.isActive !== false ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>পজড করুন</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>লাইভ করুন</span>
                            </>
                          )}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEditHeroModal(b)}
                            className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1 shadow-2xs"
                          >
                            <Edit className="w-3.5 h-3.5 text-slate-600" />
                            <span>এডিট</span>
                          </button>

                          <button
                            onClick={() => handleDeleteBannerItem(b.id)}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Edit Merchant Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">
                এডিট এজেন্ট প্রোডাক্ট: {editingProduct.name}
              </h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProductEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">বিক্রয় মূল্য (৳)</label>
                <input
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">রেগুলার প্রাইস (৳ - ঐচ্ছিক)</label>
                <input
                  type="number"
                  value={editRegularPrice}
                  onChange={(e) => setEditRegularPrice(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ড্রাইভ / প্রোডাক্ট লিংক</label>
                <input
                  type="text"
                  value={editDriveLink}
                  onChange={(e) => setEditDriveLink(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">বিবরণ (Description)</label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  সেভ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedMerchant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600" />
              <span>এজেন্ট আবেদন বাতিল করুন</span>
            </h3>

            <p className="text-xs text-slate-600">
              <span className="font-bold">{selectedMerchant.pageName}</span> এর এজেন্ট আবেদনটি কেন বাতিল করা হচ্ছে তা নিচে লিখে দিন:
            </p>

            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="যেমন: পেমেন্ট ট্রানজেকশন আইডি অমিল বা সঠিক নয়..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedMerchant(null);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                বাতিল সাবমিট করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pay Settlement Modal */}
      {settlingMerchant && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-black text-white font-bangla">
                    পেমেন্ট সেটেলমেন্ট — {settlingMerchant.pageName}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    এজেন্ট ইউজার: {settlingMerchant.userEmail}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSettlingMerchant(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form onSubmit={handleRecordSettlement} className="p-5 space-y-4 font-bangla">
              {settlementSuccess && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settlementSuccess}</span>
                </div>
              )}

              {/* Financial Calculation Summary Banner */}
              {(() => {
                const mProds = products.filter((p) => p.merchantId === settlingMerchant.id);
                const mProdIds = new Set(mProds.map((p) => p.id));
                const mOrders = orders.filter(
                  (o) => o.status !== 'Cancelled' && (o.merchantId === settlingMerchant.id || mProdIds.has(o.productId))
                );
                const mTotalSales = mOrders.reduce((sum, o) => sum + (o.price || 0), 0);
                const mTotalPaid = (settlingMerchant.settlements || []).reduce((sum, s) => sum + (s.amount || 0), 0);
                const mCurrentDue = mTotalSales - mTotalPaid;

                return (
                  <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-purple-950 text-white p-4 rounded-xl space-y-2 shadow-inner">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-sans">Total Sales</p>
                        <p className="text-sm font-black text-white">৳{mTotalSales.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-emerald-400 uppercase font-sans">Total Paid</p>
                        <p className="text-sm font-black text-emerald-400">৳{mTotalPaid.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-amber-400 uppercase font-sans">Pending Due</p>
                        <p className="text-sm font-black text-amber-300">৳{mCurrentDue.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">পরিশোধের পরিমাণ (৳ BDT) *</label>
                  <input
                    type="number"
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value ? Number(e.target.value) : '')}
                    placeholder="টাকার পরিমাণ লিখুন"
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">পেমেন্ট মেথড *</label>
                  <select
                    value={settleMethod}
                    onChange={(e) => setSettleMethod(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="bKash">bKash (বিকাশ)</option>
                    <option value="Nagad">Nagad (নগদ)</option>
                    <option value="Rocket">Rocket (রকেট)</option>
                    <option value="Upay">Upay (উপায়)</option>
                    <option value="Bank Transfer">Bank Transfer (ব্যাংক ট্রান্সফার)</option>
                    <option value="Cash">Cash (ক্যাশ)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">ট্রানজেকশন আইডি / রেফারেন্স নম্বর</label>
                <input
                  type="text"
                  value={settleTxnId}
                  onChange={(e) => setSettleTxnId(e.target.value)}
                  placeholder="যেমন: BXL91283M41 বা ব্যাংক রেফারেন্স"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500 uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">নোটস / বিবরণ (Optional)</label>
                <input
                  type="text"
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  placeholder="যেমন: আজকের বেচাকিনার সেটেলমেন্ট পেমেন্ট সম্পন্ন..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Previous Settlement History for this merchant */}
              {(settlingMerchant.settlements || []).length > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                    <span>পূর্ববর্তী সেটেলমেন্ট হিস্ট্রি ({settlingMerchant.settlements?.length})</span>
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {settlingMerchant.settlements?.map((s, idx) => (
                      <div key={`adm-settle-${s.id || idx}-${idx}`} className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-900">৳{s.amount.toLocaleString()} ({s.paymentMethod})</p>
                          <p className="text-[10px] text-slate-500">{new Date(s.paidAt).toLocaleString()} {s.paymentTxnId ? `• TrxID: ${s.paymentTxnId}` : ''}</p>
                        </div>
                        {s.notes && <span className="text-[10px] text-slate-600 bg-white px-2 py-0.5 rounded border">{s.notes}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSettlingMerchant(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingSettlement}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer border border-emerald-500 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingSettlement ? 'প্রসেসিং...' : 'পেমেন্ট সেটেলমেন্ট সম্পন্ন করুন'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Inspection Modal for Selected Merchant Dashboard */}
      {inspectingMerchant && (
        <MerchantDashboardModal
          isOpen={Boolean(inspectingMerchant)}
          onClose={() => setInspectingMerchant(null)}
          currentUserEmail={inspectingMerchant.userEmail}
          currentUserId={inspectingMerchant.userId}
          currentUserName={inspectingMerchant.pageName}
          products={products}
          orders={orders}
          onRefresh={() => {
            onRefresh();
            setMerchants(getMerchantProfiles());
          }}
        />
      )}

      {/* Admin PIN Modal for Inspecting Merchant */}
      {showInspectPinModal && merchantToInspect && (
        <AdminPinModal
          correctPin={getSettings().adminPin || '1234'}
          onSuccess={() => {
            setShowInspectPinModal(false);
            setInspectingMerchant(merchantToInspect);
            setMerchantToInspect(null);
          }}
          onClose={() => {
            setShowInspectPinModal(false);
            setMerchantToInspect(null);
          }}
        />
      )}

      {/* Add / Edit Hero Banner Profile Boost Modal */}
      {showAddHeroModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-900 to-indigo-950 text-white p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-black text-white">
                    {editingHeroBanner ? 'হিরো ব্যানার বোস্ট এডিট করুন' : 'নতুন হিরো ব্যানার বোস্ট যুক্ত করুন'}
                  </h3>
                  <p className="text-[11px] text-purple-200">
                    হোমপেজ হিরো ব্যানারে প্রদর্শিত এজেন্ট প্রোফাইল বোস্ট
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddHeroModal(false)}
                className="p-1 rounded-lg hover:bg-purple-800 text-purple-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveHeroBannerSubmit} className="p-5 overflow-y-auto space-y-4 text-xs font-sans">
              {/* Select Merchant shortcut */}
              {!editingHeroBanner && merchants.length > 0 && (
                <div className="bg-purple-50/80 border border-purple-200 p-3 rounded-xl space-y-1">
                  <label className="block text-xs font-extrabold text-purple-950">
                    এজেন্ট সিলেক্ট করুন (ডাটা অটো-ফিল হবে):
                  </label>
                  <select
                    value={selectedMerchantForHero}
                    onChange={(e) => handleMerchantSelectForHero(e.target.value)}
                    className="w-full bg-white border border-purple-300 rounded-xl px-3 py-2 text-xs font-bold text-purple-900 focus:outline-none focus:border-purple-600"
                  >
                    {merchants.map((m, idx) => (
                      <option key={`m-hero-opt-${m.id || idx}-${idx}`} value={m.id}>
                        {m.pageName} (@{getMerchantHandle(m)}) — {m.userEmail || m.contactEmail}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Banner Cover Image Input & Upload */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-800">
                  হিরো ব্যানার ইমেজ (820 × 312 px — Cover Image URL বা ফাইল আপলোড) *
                </label>

                {heroFormImage && (
                  <div className="relative aspect-[820/312] bg-slate-900 rounded-xl overflow-hidden border border-slate-300 shadow-xs">
                    <img src={heroFormImage} alt="Banner Preview" className="w-full h-full object-cover object-center" />
                    <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-xs">
                      প্রিভিউ (820 × 312 px)
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={heroFormImage}
                    onChange={(e) => setHeroFormImage(e.target.value)}
                    placeholder="https://... (ইমেজ ইউআরএল)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                  />

                  <label className="bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer flex items-center justify-center gap-2 text-center">
                    <Upload className="w-4 h-4 text-purple-600" />
                    <span>{isUploadingHeroImg ? 'প্রসেসিং...' : 'ডিভাইস থেকে ফটো আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleHeroImageFileChange}
                      disabled={isUploadingHeroImg}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Title & Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">টাইটেল / এজেন্ট নেম *</label>
                  <input
                    type="text"
                    required
                    value={heroFormTitle}
                    onChange={(e) => setHeroFormTitle(e.target.value)}
                    placeholder="যেমন: Quickify Store"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">টার্গেট শপ লিংক *</label>
                  <input
                    type="text"
                    required
                    value={heroFormLink}
                    onChange={(e) => setHeroFormLink(e.target.value)}
                    placeholder="#/store/handle-name"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-purple-700 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Email & CTA Text */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">এজেন্ট ইমেইল</label>
                  <input
                    type="email"
                    value={heroFormEmail}
                    onChange={(e) => setHeroFormEmail(e.target.value)}
                    placeholder="merchant@gmail.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">বাটন টেক্সট (CTA)</label>
                  <input
                    type="text"
                    value={heroFormCta}
                    onChange={(e) => setHeroFormCta(e.target.value)}
                    placeholder="শপ ভিজিট করুন"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Boost Duration & Fee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">মেয়াদ (দিন)</label>
                  <input
                    type="number"
                    value={heroFormDays}
                    onChange={(e) => setHeroFormDays(Number(e.target.value))}
                    min={1}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">পরিশোধিত ফি (৳)</label>
                  <input
                    type="number"
                    value={heroFormFee}
                    onChange={(e) => setHeroFormFee(Number(e.target.value))}
                    min={0}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-extrabold text-emerald-700"
                  />
                </div>
              </div>

              {/* Payment Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">পেমেন্ট মেথড</label>
                  <select
                    value={heroFormPaymentMethod}
                    onChange={(e) => setHeroFormPaymentMethod(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  >
                    <option value="bkash">bKash (বিকাশ)</option>
                    <option value="nagad">Nagad (নগদ)</option>
                    <option value="rocket">Rocket (রকেট)</option>
                    <option value="admin">Admin Special Approval</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">ট্রানজেকশন আইডি (TrxID)</label>
                  <input
                    type="text"
                    value={heroFormTxnId}
                    onChange={(e) => setHeroFormTxnId(e.target.value)}
                    placeholder="যেমন: BK1298410"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 uppercase"
                  />
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddHeroModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isUploadingHeroImg}
                  className="px-5 py-2.5 bg-gradient-to-r from-purple-700 to-indigo-800 hover:from-purple-800 hover:to-indigo-900 text-white font-black rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingHeroBanner ? 'হিরো ব্যানার সেভ করুন' : 'হিরো ব্যানার বোস্ট প্রকাশ করুন'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🆔 High-Resolution In-App NID Card Inspection Modal */}
      {nidPreviewModal && (
        <div className="fixed inset-0 z-60 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 space-y-5 shadow-2xl border border-purple-200 my-auto animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 font-bangla">
                    জাতীয় পরিচয়পত্র (NID Card Photos) — {nidPreviewModal.pageName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    ইমেইল: {nidPreviewModal.userEmail} | WhatsApp: {nidPreviewModal.whatsapp}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setNidPreviewModal(null)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Side-by-side HD NID Preview Images */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Front Side */}
              <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-purple-600" />
                    <span>NID Front Side (সামনের অংশ)</span>
                  </span>
                  {nidPreviewModal.frontUrl && (
                    <a
                      href={nidPreviewModal.frontUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 underline"
                    >
                      <span>Full Resolution</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {nidPreviewModal.frontUrl ? (
                  <div className="rounded-xl overflow-hidden border border-slate-300 bg-slate-900 shadow-sm aspect-16/10 flex items-center justify-center">
                    <img
                      src={nidPreviewModal.frontUrl}
                      alt="NID Front Side"
                      className="w-full h-full object-contain hover:scale-105 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400 font-bold bg-white rounded-xl border border-dashed border-slate-300">
                    Front Side NID আপলোড করা হয়নি
                  </div>
                )}
              </div>

              {/* Back Side */}
              <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-purple-950 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-purple-600" />
                    <span>NID Back Side (পিছনের অংশ)</span>
                  </span>
                  {nidPreviewModal.backUrl && (
                    <a
                      href={nidPreviewModal.backUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 underline"
                    >
                      <span>Full Resolution</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                {nidPreviewModal.backUrl ? (
                  <div className="rounded-xl overflow-hidden border border-slate-300 bg-slate-900 shadow-sm aspect-16/10 flex items-center justify-center">
                    <img
                      src={nidPreviewModal.backUrl}
                      alt="NID Back Side"
                      className="w-full h-full object-contain hover:scale-105 transition-transform"
                    />
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400 font-bold bg-white rounded-xl border border-dashed border-slate-300">
                    Back Side NID আপলোড করা হয়নি
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setNidPreviewModal(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer uppercase tracking-wider"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-70 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-black text-slate-900 font-bangla">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed font-bangla">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isConfirmingAction}
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isConfirmingAction}
                onClick={async () => {
                  setIsConfirmingAction(true);
                  try {
                    await confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  } catch (err) {
                    console.error('Confirm action error:', err);
                  } finally {
                    setIsConfirmingAction(false);
                  }
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors cursor-pointer disabled:opacity-60"
              >
                {isConfirmingAction ? 'ডিলিট হচ্ছে...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
