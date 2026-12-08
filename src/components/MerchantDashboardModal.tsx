import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Product,
  Order,
  MerchantProfile,
  MerchantSettings,
  SiteSettings,
  CategoryType,
  CATEGORIES,
  getMerchantHandle
} from '../types';
import {
  getMerchantProfileByUser,
  getMerchantSettings,
  getSettings,
  saveMerchantProfile,
  saveProduct,
  deleteProduct,
  getOrders,
  updateOrderStatus,
  getProducts,
  addBanner
} from '../services/storage';
import { compressImage } from '../utils/imageCompressor';
import { GreenVerifyBadge } from './GreenVerifyBadge';
import { CheckoutModal } from './CheckoutModal';
import {
  Store,
  DollarSign,
  ShoppingBag,
  Package,
  HardDrive,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  CreditCard,
  Target,
  Settings,
  ArrowRight,
  Upload,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Check,
  Copy,
  Search,
  FileText,
  Building,
  Radio,
  ExternalLink,
  Layers,
  Phone,
  Rocket,
  Flame,
  QrCode,
  Video,
  Play,
  Tv,
  Mail,
  CloudDownload,
  ArrowLeft
} from 'lucide-react';

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?autoplay=1`;
  }
  if (url.includes('youtube.com/embed/')) return url;
  return null;
}

interface MerchantDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail?: string | null;
  currentUserId?: string | null;
  currentUserName?: string | null;
  products: Product[];
  orders: Order[];
  onRefresh: () => void;
}

type MerchantTab = 'products' | 'orders' | 'payment_gateway' | 'pixels' | 'settings';

export const MerchantDashboardModal: React.FC<MerchantDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  currentUserId,
  currentUserName,
  products,
  orders,
  onRefresh
}) => {
  const merchantSettings: MerchantSettings = useMemo(() => getMerchantSettings(), []);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => getSettings());
  const [showRegFeeGateway, setShowRegFeeGateway] = useState(false);

  // Current user's merchant profile
  const [profile, setProfile] = useState<MerchantProfile | null>(() =>
    getMerchantProfileByUser(currentUserEmail, currentUserId)
  );

  // Active sub-tab inside Merchant Dashboard
  const [activeTab, setActiveTab] = useState<MerchantTab>('products');

  // Registration Form State
  const [pageName, setPageName] = useState(profile?.pageName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [logoUrl, setLogoUrl] = useState(profile?.logoUrl || '');
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || '');
  const [facebookPageUrl, setFacebookPageUrl] = useState(profile?.facebookPageUrl || '');
  const [themeColor, setThemeColor] = useState(profile?.themeColor || '#2563eb');
  const [nidFrontUrl, setNidFrontUrl] = useState(profile?.nidFrontUrl || '');
  const [nidBackUrl, setNidBackUrl] = useState(profile?.nidBackUrl || '');
  const [isUploadingNidFront, setIsUploadingNidFront] = useState(false);
  const [isUploadingNidBack, setIsUploadingNidBack] = useState(false);
  const [isUploadingProdImage, setIsUploadingProdImage] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const compressed = await compressImage(file, 600, 600, 0.85);
      setLogoUrl(compressed);
    } catch (err) {
      console.error('Failed to process logo image:', err);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleProdImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingProdImage(true);
    try {
      const compressed = await compressImage(file, 1000, 1000, 0.85);
      setProdImage(compressed);
    } catch (err) {
      console.error('Failed to process product image:', err);
    } finally {
      setIsUploadingProdImage(false);
    }
  };

  const handleNidFrontFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingNidFront(true);
    try {
      const compressed = await compressImage(file, 1000, 1000, 0.8);
      setNidFrontUrl(compressed);
    } catch (err) {
      console.error('Failed to process NID front image:', err);
    } finally {
      setIsUploadingNidFront(false);
    }
  };

  const handleNidBackFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingNidBack(true);
    try {
      const compressed = await compressImage(file, 1000, 1000, 0.8);
      setNidBackUrl(compressed);
    } catch (err) {
      console.error('Failed to process NID back image:', err);
    } finally {
      setIsUploadingNidBack(false);
    }
  };

  // Green Verification State & Handler
  const [gvTxnId, setGvTxnId] = useState('');
  const [gvPaymentMethod, setGvPaymentMethod] = useState('bkash');
  const [isSubmittingGv, setIsSubmittingGv] = useState(false);
  const [gvErrorMsg, setGvErrorMsg] = useState('');

  const handleApplyGreenVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setGvErrorMsg('');

    const requiredFee = merchantSettings.greenVerifyFee ?? 0;
    if (requiredFee > 0 && !gvTxnId.trim()) {
      setGvErrorMsg('অনুগ্রহ করে ট্রানজেকশন আইডি (TrxID) প্রদান করুন।');
      return;
    }

    setIsSubmittingGv(true);
    try {
      const updated: MerchantProfile = {
        ...profile,
        greenVerifyStatus: 'Pending',
        greenVerifyPaymentTxnId: requiredFee > 0 ? gvTxnId.trim().toUpperCase() : 'FREE-0',
        greenVerifyPaymentMethod: requiredFee > 0 ? gvPaymentMethod : 'FREE',
        greenVerifyFeePaid: requiredFee,
        greenVerifyAppliedAt: new Date().toISOString()
      };
      const saved = await saveMerchantProfile(updated);
      setProfile(saved);
      alert('গ্রিন ভেরিফিকেশনের আবেদন সফলভাবে জমা হয়েছে! এডমিন রিভিউ শেষে ব্যাজ প্রদান করা হবে।');
      onRefresh();
    } catch (err) {
      console.error('Green verify application error:', err);
      setGvErrorMsg('আবেদন জমা দিতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    } finally {
      setIsSubmittingGv(false);
    }
  };

  // Merchant Custom Payment Settings Form State
  const [mBkash, setMBkash] = useState(profile?.paymentSettings?.bkash || '');
  const [mNagad, setMNagad] = useState(profile?.paymentSettings?.nagad || '');
  const [mRocket, setMRocket] = useState(profile?.paymentSettings?.rocket || '');
  const [mUpay, setMUpay] = useState(profile?.paymentSettings?.upay || '');
  const [mBank, setMBank] = useState(profile?.paymentSettings?.bankDetails || '');
  const [mInstructions, setMInstructions] = useState(profile?.paymentSettings?.instructions || '');
  const [mQrCode, setMQrCode] = useState(profile?.paymentQrCodeUrl || profile?.paymentSettings?.qrCodeUrl || '');
  const [isUploadingMQrCode, setIsUploadingMQrCode] = useState(false);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentSavedMsg, setPaymentSavedMsg] = useState(false);

  const handleQrCodeFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMQrCode(true);
    try {
      const compressed = await compressImage(file, 800, 800, 0.9);
      setMQrCode(compressed);
    } catch (err) {
      console.error('Failed to process QR code image:', err);
    } finally {
      setIsUploadingMQrCode(false);
    }
  };

  // Merchant Pixel Settings State
  const [fbPixelId, setFbPixelId] = useState(profile?.pixelSettings?.facebookPixelId || '');
  const [fbPixelEnabled, setFbPixelEnabled] = useState(profile?.pixelSettings?.facebookPixelEnabled ?? false);
  const [tiktokPixelId, setTiktokPixelId] = useState(profile?.pixelSettings?.tiktokPixelId || '');
  const [tiktokPixelEnabled, setTiktokPixelEnabled] = useState(profile?.pixelSettings?.tiktokPixelEnabled ?? false);
  const [isSavingPixels, setIsSavingPixels] = useState(false);
  const [pixelsSavedMsg, setPixelsSavedMsg] = useState(false);

  // Product Boosting State & Handler
  const [selectedBoostProduct, setSelectedBoostProduct] = useState<Product | null>(null);
  const [boostDays, setBoostDays] = useState<number>(7);
  const [boostFee, setBoostFee] = useState<number>(200);
  const [selectedPkgId, setSelectedPkgId] = useState<string>('pkg-7d');
  const [isSubmittingBoost, setIsSubmittingBoost] = useState(false);
  const [showProductBoostCheckoutModal, setShowProductBoostCheckoutModal] = useState(false);
  const [productBoostCheckoutProduct, setProductBoostCheckoutProduct] = useState<Product | null>(null);

  const handleOpenProductBoostCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBoostProduct) return;
    const finalDays = Math.max(1, boostDays || 1);
    const finalFee = Math.max(0, boostFee || 0);

    const boostProd: Product = {
      ...selectedBoostProduct,
      id: `prod-boost-pay-${Date.now()}`,
      name: `Product Boost: ${selectedBoostProduct.name} (${finalDays} দিন)`,
      category: 'Resource',
      price: finalFee,
      description: `Product Boost package for ${finalDays} days. Product ID: ${selectedBoostProduct.id}`,
      isActive: true,
    };
    setProductBoostCheckoutProduct(boostProd);
    setShowProductBoostCheckoutModal(true);
  };

  const handleOpenBoostModal = (p: Product) => {
    setSelectedBoostProduct(p);
    const latestSettings = getMerchantSettings();
    const availablePackages = (latestSettings.boostPackages && latestSettings.boostPackages.length > 0)
      ? latestSettings.boostPackages
      : [
          { id: 'pkg-3d', days: 3, price: 100, label: '৩ দিন (3 Days)' },
          { id: 'pkg-7d', days: 7, price: 200, label: '৭ দিন (7 Days)', isPopular: true },
          { id: 'pkg-15d', days: 15, price: 400, label: '১৫ দিন (15 Days)' },
          { id: 'pkg-30d', days: 30, price: 700, label: '১ মাস (30 Days)' },
        ];
    const popular = availablePackages.find((pkg) => pkg.isPopular) || availablePackages[0];
    if (popular) {
      setSelectedPkgId(popular.id);
      setBoostDays(popular.days);
      setBoostFee(popular.price);
    } else {
      setSelectedPkgId('custom');
      setBoostDays(7);
      setBoostFee(200);
    }
  };

  const handleProductBoostOrderComplete = async (order: Order) => {
    setShowProductBoostCheckoutModal(false);
    if (!selectedBoostProduct) return;
    const finalDays = Math.max(1, boostDays || 1);
    const finalFee = Math.max(0, boostFee || 0);

    setIsSubmittingBoost(true);
    try {
      const updatedProd: Product = {
        ...selectedBoostProduct,
        boostStatus: 'Pending',
        boostFeePaid: finalFee,
        boostDays: finalDays,
        boostPaymentTxnId: order.transactionId || 'GATEWAY-PAID',
        boostPaymentMethod: order.paymentMethod || 'gateway',
        boostAppliedAt: new Date().toISOString()
      };

      await saveProduct(updatedProd);
      setSelectedBoostProduct(null);
      alert(`প্রোডাক্ট বোস্ট করার আবেদন সফলভাবে জমা দেওয়া হয়েছে এবং পেমেন্ট সম্পন্ন হয়েছে!\nমেয়াদ: ${finalDays} দিন | ফি: ৳${finalFee}\nঅ্যাডমিন ভেরিফাই করে দ্রুত বোস্ট অ্যাক্টিভ করে দেবে।`);
      onRefresh();
    } catch (err) {
      console.error('Boost product error:', err);
      alert('আবেদন জমা দিতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    } finally {
      setIsSubmittingBoost(false);
    }
  };

  // Merchant Hero Banner Profile Boost State & Handlers
  const [showHeroBannerBoostModal, setShowHeroBannerBoostModal] = useState(false);
  const [heroBannerTitle, setHeroBannerTitle] = useState('');
  const [heroBannerUrl, setHeroBannerUrl] = useState('');
  const [heroBannerImage, setHeroBannerImage] = useState('');
  const [isUploadingHeroBannerImage, setIsUploadingHeroBannerImage] = useState(false);
  const [heroBannerDays, setHeroBannerDays] = useState<number>(7);
  const [heroBannerFee, setHeroBannerFee] = useState<number>(200);
  const [heroBannerPkgId, setHeroBannerPkgId] = useState<string>('pkg-7d');
  const [isSubmittingHeroBannerBoost, setIsSubmittingHeroBannerBoost] = useState(false);
  const [showHeroCheckoutModal, setShowHeroCheckoutModal] = useState(false);
  const [boostCheckoutProduct, setBoostCheckoutProduct] = useState<Product | null>(null);

  const handleOpenHeroBoostCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!heroBannerImage.trim()) {
      alert('অনুগ্রহ করে হিরো ব্যানার কাভার ফটো আপলোড করুন বা ছবি বেছে নিন।');
      return;
    }
    const finalDays = Math.max(1, heroBannerDays || 1);
    const finalFee = Math.max(0, heroBannerFee || 0);

    const boostProd: Product = {
      id: `hero-boost-${Date.now()}`,
      name: `Hero Banner Boost (${finalDays} দিন)`,
      category: 'Resource',
      price: finalFee,
      description: `Hero Banner Boost package for ${finalDays} days. Title: ${heroBannerTitle || profile.pageName}`,
      image: heroBannerImage || 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80',
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    setBoostCheckoutProduct(boostProd);
    setShowHeroCheckoutModal(true);
  };

  const handleHeroBoostOrderComplete = async (order: Order) => {
    setShowHeroCheckoutModal(false);
    if (!profile) return;
    const finalDays = Math.max(1, heroBannerDays || 1);
    const finalFee = Math.max(0, heroBannerFee || 0);

    setIsSubmittingHeroBannerBoost(true);
    try {
      const handle = getMerchantHandle(profile);
      const targetLink = heroBannerUrl.trim() || `#/store/${handle}`;
      await addBanner({
        title: heroBannerTitle || profile.pageName,
        image: heroBannerImage,
        link: targetLink,
        ctaText: 'শপ ভিজিট করুন',
        isActive: true,
        merchantEmail: profile.userEmail || profile.contactEmail,
        boostDays: finalDays,
        boostFeePaid: finalFee,
        boostPaymentTxnId: order.transactionId || 'GATEWAY-PAID',
        boostPaymentMethod: order.paymentMethod || 'gateway'
      });

      setShowHeroBannerBoostModal(false);
      alert(`আপনার এজেন্ট প্রোফাইল সফলভাবে হিরো ব্যানারে বোস্ট করা হয়েছে এবং পেমেন্ট সফল হয়েছে!\nমেয়াদ: ${finalDays} দিন | ফি: ৳${finalFee}`);
      onRefresh();
    } catch (err) {
      console.error('Hero banner boost error:', err);
      alert('আবেদন জমা দিতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    } finally {
      setIsSubmittingHeroBannerBoost(false);
    }
  };



  const handleOpenHeroBannerBoostModal = () => {
    if (!profile) return;
    const handle = getMerchantHandle(profile);
    setHeroBannerTitle(profile.pageName || 'Official Agent Store');
    setHeroBannerUrl(`#/store/${handle}`);
    setHeroBannerImage(profile.logoUrl || '');
    const latestSettings = getMerchantSettings();
    const availablePackages = (latestSettings.heroBannerBoostPackages && latestSettings.heroBannerBoostPackages.length > 0)
      ? latestSettings.heroBannerBoostPackages
      : [
          { id: 'hero-pkg-3d', days: 3, price: 300, label: '৩ দিন হিরো ব্যানার স্পট' },
          { id: 'hero-pkg-7d', days: 7, price: 600, label: '৭ দিন হিরো ব্যানার স্পট (7 Days)', isPopular: true },
          { id: 'hero-pkg-15d', days: 15, price: 1200, label: '১৫ দিন হিরো ব্যানার স্পট (15 Days)' },
          { id: 'hero-pkg-30d', days: 30, price: 2200, label: '১ মাস হিরো ব্যানার স্পট (30 Days)' },
        ];
    const popular = availablePackages.find((pkg) => pkg.isPopular) || availablePackages[0];
    if (popular) {
      setHeroBannerPkgId(popular.id);
      setHeroBannerDays(popular.days);
      setHeroBannerFee(popular.price);
    } else {
      setHeroBannerPkgId('custom');
      setHeroBannerDays(7);
      setHeroBannerFee(700);
    }
    setShowHeroBannerBoostModal(true);
  };

  const handleHeroBannerImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHeroBannerImage(true);
    try {
      const compressed = await compressImage(file, 1200, 600, 0.85);
      setHeroBannerImage(compressed);
    } catch (err) {
      console.error('Failed to process banner image:', err);
    } finally {
      setIsUploadingHeroBannerImage(false);
    }
  };



  // Add / Edit Product Modal inside Merchant Dashboard
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<CategoryType>('Software');
  const [prodPrice, setProdPrice] = useState<number | ''>(100);
  const [prodRegularPrice, setProdRegularPrice] = useState<number | ''>('');
  const [prodResellPrice, setProdResellPrice] = useState<number | ''>('');
  const [prodPlanType, setProdPlanType] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodDriveLink, setProdDriveLink] = useState('');
  const [prodVideoUrl, setProdVideoUrl] = useState('');
  const [prodDeliveryDetails, setProdDeliveryDetails] = useState('');
  const [prodDeliveryItemsText, setProdDeliveryItemsText] = useState('');
  const [prodItemReuseLimit, setProdItemReuseLimit] = useState<number>(1);
  const [prodDeliveryTab, setProdDeliveryTab] = useState<'drive' | 'pdf' | 'both'>('drive');
  const [prodDescription, setProdDescription] = useState('');
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodFormError, setProdFormError] = useState('');
  const [isSavingProd, setIsSavingProd] = useState(false);
  const [showTutorialVideoModal, setShowTutorialVideoModal] = useState(false);

  // Filter Merchant Orders
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'Verified' | 'Pending' | 'Cancelled'>('ALL');

  // Sync profile when opened
  React.useEffect(() => {
    if (isOpen) {
      setSiteSettings(getSettings());
      const existing = getMerchantProfileByUser(currentUserEmail, currentUserId);
      setProfile(existing);
      if (existing) {
        setPageName(existing.pageName || '');
        setUsername(existing.username || '');
        setLogoUrl(existing.logoUrl || '');
        setWhatsapp(existing.whatsapp || '');
        setFacebookPageUrl(existing.facebookPageUrl || '');
        setThemeColor(existing.themeColor || '#2563eb');
        setMBkash(existing.paymentSettings?.bkash || '');
        setMNagad(existing.paymentSettings?.nagad || '');
        setMRocket(existing.paymentSettings?.rocket || '');
        setMUpay(existing.paymentSettings?.upay || '');
        setMBank(existing.paymentSettings?.bankDetails || '');
        setMInstructions(existing.paymentSettings?.instructions || '');
        setMQrCode(existing.paymentQrCodeUrl || existing.paymentSettings?.qrCodeUrl || '');
        setFbPixelId(existing.pixelSettings?.facebookPixelId || '');
        setFbPixelEnabled(existing.pixelSettings?.facebookPixelEnabled ?? false);
        setTiktokPixelId(existing.pixelSettings?.tiktokPixelId || '');
        setTiktokPixelEnabled(existing.pixelSettings?.tiktokPixelEnabled ?? false);
      }
    }
  }, [isOpen, currentUserEmail, currentUserId]);

  if (!isOpen) return null;

  const merchantFeeAmount =
    typeof merchantSettings.registrationFee === 'number'
      ? merchantSettings.registrationFee
      : 99;

  const merchantFeeProduct: Product = {
    id: 'merchant-registration-fee',
    name: 'Agent Account রেজিস্ট্রেশন ফি',
    category: 'Resource',
    price: merchantFeeAmount > 0 ? merchantFeeAmount : 99,
    image: siteSettings.logoUrl?.trim() ? siteSettings.logoUrl : '/quickify_logo.svg',
    description:
      merchantSettings.paymentInstructions ||
      `এজেন্ট অ্যাকাউন্ট রেজিস্ট্রেশন ফি (৳${merchantFeeAmount})`,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  // Submit Merchant Registration Application (called immediately after Confirm Pay in Quickify Payment Gateway, or directly if free)
  const submitMerchantApplication = async (paidOrder?: Order) => {
    setIsSubmittingReg(true);
    setRegErrorMsg('');
    try {
      const newProfile: MerchantProfile = {
        id: profile?.id || 'merchant-' + Date.now(),
        userId: currentUserId || undefined,
        userEmail: currentUserEmail || paidOrder?.gmail || 'merchant@store.com',
        userName: currentUserName || paidOrder?.name || undefined,
        pageName: pageName.trim(),
        username:
          username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '') ||
          pageName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''),
        logoUrl: logoUrl.trim() || undefined,
        whatsapp: whatsapp.trim() || paidOrder?.senderPhone || '',
        facebookPageUrl: facebookPageUrl.trim() || undefined,
        nidFrontUrl: nidFrontUrl.trim(),
        nidBackUrl: nidBackUrl.trim(),
        status: 'Pending',
        feePaid: paidOrder ? paidOrder.price : merchantFeeAmount > 0 ? merchantFeeAmount : 0,
        paymentTxnId: (paidOrder?.transactionId || '').trim().toUpperCase(),
        paymentMethod: paidOrder?.paymentMethod || 'Free',
        createdAt: new Date().toISOString()
      };

      const saved = await saveMerchantProfile(newProfile);
      setProfile(saved);
      onRefresh();
    } catch (err) {
      console.error('Merchant registration error:', err);
      setRegErrorMsg('রেজিস্ট্রেশন করতে সমস্যা হয়েছে! আবার চেষ্টা করুন।');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // Validate Merchant Details -> Open Quickify Payment Gateway (or submit directly if free)
  const handleRegisterMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');

    if (!pageName.trim()) {
      setRegErrorMsg('অনুগ্রহ করে আপনার এজেন্ট পেজ বা স্টোরের নাম প্রদান করুন।');
      return;
    }
    if (!whatsapp.trim()) {
      setRegErrorMsg('অনুগ্রহ করে আপনার হোয়াটসঅ্যাপ নাম্বার প্রদান করুন।');
      return;
    }
    if (!nidFrontUrl.trim()) {
      setRegErrorMsg('অনুগ্রহ করে এনআইডি (NID) কার্ডের সামনের অংশ (Front Side) আপলোড করুন।');
      return;
    }
    if (!nidBackUrl.trim()) {
      setRegErrorMsg('অনুগ্রহ করে এনআইডি (NID) কার্ডের পিছনের অংশ (Back Side) আপলোড করুন।');
      return;
    }

    if (merchantFeeAmount > 0) {
      setShowRegFeeGateway(true);
      return;
    }

    await submitMerchantApplication();
  };

  // Save Agent Custom Payment Gateway Numbers
  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingPayment(true);
    try {
      const updatedProfile: MerchantProfile = {
        ...profile,
        paymentQrCodeUrl: mQrCode.trim(),
        paymentSettings: {
          bkash: mBkash.trim(),
          nagad: mNagad.trim(),
          rocket: mRocket.trim(),
          upay: mUpay.trim(),
          bankDetails: mBank.trim(),
          instructions: mInstructions.trim(),
          qrCodeUrl: mQrCode.trim()
        }
      };
      const saved = await saveMerchantProfile(updatedProfile);
      setProfile(saved);
      setPaymentSavedMsg(true);
      setTimeout(() => setPaymentSavedMsg(false), 3000);
      onRefresh();
    } catch (err) {
      console.error('Save merchant payment error:', err);
    } finally {
      setIsSavingPayment(false);
    }
  };

  // Save Merchant Pixels
  const handleSavePixels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingPixels(true);
    try {
      const updatedProfile: MerchantProfile = {
        ...profile,
        pixelSettings: {
          facebookPixelId: fbPixelId.trim(),
          facebookPixelEnabled: fbPixelEnabled,
          tiktokPixelId: tiktokPixelId.trim(),
          tiktokPixelEnabled: tiktokPixelEnabled
        }
      };
      const saved = await saveMerchantProfile(updatedProfile);
      setProfile(saved);
      setPixelsSavedMsg(true);
      setTimeout(() => setPixelsSavedMsg(false), 3000);
      onRefresh();
    } catch (err) {
      console.error('Save merchant pixels error:', err);
    } finally {
      setIsSavingPixels(false);
    }
  };

  // Save Profile Info
  const handleSaveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      const updatedProfile: MerchantProfile = {
        ...profile,
        pageName: pageName.trim(),
        username: username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''),
        logoUrl: logoUrl.trim(),
        whatsapp: whatsapp.trim(),
        facebookPageUrl: facebookPageUrl.trim(),
        themeColor: themeColor
      };
      const saved = await saveMerchantProfile(updatedProfile);
      setProfile(saved);
      alert('এজেন্ট পেজের তথ্য সফলভাবে আপডেট হয়েছে!');
      onRefresh();
    } catch (err) {
      console.error('Save profile info error:', err);
    }
  };

  // Filter Merchant's own products
  const merchantProducts = products.filter(
    (p) => p.merchantId === profile?.id || (currentUserEmail && p.merchantId === currentUserEmail)
  );

  // Filter Merchant's own orders
  const merchantOrders = orders.filter((o) => {
    if (profile && o.merchantId === profile.id) return true;
    const isProductMine = merchantProducts.some((p) => p.id === o.productId);
    return isProductMine;
  });

  // Calculate Merchant Metrics
  const totalRevenue = merchantOrders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.price, 0);
  const totalSettledByAdmin = (profile?.settlements || []).reduce(
    (sum, s) => sum + (s.amount || 0),
    0
  );
  const pendingDueFromAdmin = totalRevenue - totalSettledByAdmin;
  const totalOrdersCount = merchantOrders.length;
  const activeProductsCount = merchantProducts.filter((p) => p.isActive).length;
  const directDeliveriesCount = merchantOrders.filter(
    (o) => o.status === 'Verified' || Boolean(o.driveLink)
  ).length;

  // Open Product Modal
  const openAddProductModal = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategory('Software');
    setProdPrice(100);
    setProdRegularPrice('');
    setProdResellPrice('');
    setProdPlanType('');
    setProdImage('https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80');
    setProdDriveLink('');
    setProdVideoUrl('');
    setProdDeliveryDetails('');
    setProdDeliveryItemsText('');
    setProdItemReuseLimit(1);
    setProdDeliveryTab('drive');
    setProdDescription('');
    setProdIsActive(true);
    setProdFormError('');
    setShowProductModal(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdPrice(p.price);
    setProdRegularPrice(p.regularPrice || '');
    setProdResellPrice(p.resellPrice || '');
    setProdPlanType(p.planType || '');
    setProdImage(p.image);
    setProdDriveLink(p.driveLink || '');
    setProdVideoUrl(p.videoUrl || '');
    setProdDeliveryDetails(p.deliveryDetails || '');
    const itemsList = Array.isArray(p.deliveryItems) ? p.deliveryItems.join('\n') : '';
    setProdDeliveryItemsText(itemsList);
    setProdItemReuseLimit(p.itemReuseLimit || 1);

    if (p.driveLink && p.deliveryDetails) {
      setProdDeliveryTab('both');
    } else if (p.deliveryDetails) {
      setProdDeliveryTab('pdf');
    } else {
      setProdDeliveryTab('drive');
    }

    setProdDescription(p.description || '');
    setProdIsActive(p.isActive);
    setProdFormError('');
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) {
      setProdFormError('অনুগ্রহ করে প্রোডাক্টের নাম প্রদান করুন।');
      return;
    }
    if (!profile) return;

    setIsSavingProd(true);
    try {
      const deliveryItemsArray = prodDeliveryItemsText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const finalDriveLink = (prodDeliveryTab === 'drive' || prodDeliveryTab === 'both') ? prodDriveLink.trim() : undefined;
      const finalDeliveryDetails = (prodDeliveryTab === 'pdf' || prodDeliveryTab === 'both' || deliveryItemsArray.length > 0) ? prodDeliveryDetails.trim() : undefined;

      const existingProd = products.find(p => p.id === editingProductId);

      const prodObj: Product = {
        id: editingProductId || 'mprod-' + Date.now(),
        name: prodName.trim(),
        category: prodCategory,
        price: Number(prodPrice) || 0,
        regularPrice: prodRegularPrice ? Number(prodRegularPrice) : undefined,
        resellPrice: prodResellPrice ? Number(prodResellPrice) : undefined,
        planType: prodPlanType.trim() || undefined,
        image: prodImage.trim() || 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80',
        driveLink: finalDriveLink || (deliveryItemsArray.length > 0 ? deliveryItemsArray[0] : undefined),
        videoUrl: prodVideoUrl.trim() || undefined,
        deliveryDetails: finalDeliveryDetails,
        deliveryItems: (prodCategory === 'Software' && deliveryItemsArray.length > 0) ? deliveryItemsArray : undefined,
        itemReuseLimit: (prodCategory === 'Software' && deliveryItemsArray.length > 0) ? prodItemReuseLimit : undefined,
        currentItemUseCount: existingProd?.currentItemUseCount || 0,
        description: prodDescription.trim(),
        isActive: prodIsActive,
        createdAt: new Date().toISOString(),
        merchantId: profile.id,
        merchantName: profile.pageName,
        merchantLogo: profile.logoUrl,
        merchantWhatsapp: profile.whatsapp
      };

      await saveProduct(prodObj);
      setShowProductModal(false);
      onRefresh();
    } catch (err) {
      console.error('Save merchant product error:', err);
    } finally {
      setIsSavingProd(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (window.confirm('আপনি কি এই প্রোডাক্টটি মুছে ফেলতে চান?')) {
      try {
        await deleteProduct(id);
        onRefresh();
      } catch (err) {
        console.error('Delete product error:', err);
      }
    }
  };



  const filteredMerchantOrders = merchantOrders.filter((o) => {
    if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
    if (!orderSearchQuery.trim()) return true;
    const q = orderSearchQuery.toLowerCase().trim();
    return (
      o.id.toLowerCase().includes(q) ||
      o.name.toLowerCase().includes(q) ||
      o.whatsapp.toLowerCase().includes(q) ||
      o.transactionId.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q)
    );
  });

  return (
    <>
    <AnimatePresence>
      <div key="merchant-dashboard-modal" className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 flex flex-col w-full h-full min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 15 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full min-h-screen bg-slate-50 flex flex-col flex-1"
        >
          {/* Top Sticky Header Bar */}
          <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-slate-900 px-3 sm:px-8 py-3 flex items-center justify-between border-b border-purple-200/90 shrink-0 shadow-2xs">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">


              <div className="profile-logo-round w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-purple-100 border border-purple-200 flex items-center justify-center shrink-0 text-purple-600 shadow-2xs overflow-hidden">
                {profile?.logoUrl?.trim() ? (
                  <img
                    src={profile.logoUrl}
                    alt={profile.pageName || 'Agent Logo'}
                    className="profile-logo-round w-full h-full object-cover rounded-full"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Store className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-sm sm:text-lg font-black text-slate-900 flex items-center gap-1.5 truncate font-bangla">
                  <span>Agent Dashboard</span>
                  {profile?.isGreenVerified && (
                    <GreenVerifyBadge size="sm" />
                  )}
                </h2>
                <p className="text-[11px] sm:text-xs font-black truncate font-merchant-title-premium">
                  {profile ? profile.pageName : 'আপনার নিজস্ব এজেন্ট স্টোর খুলুন'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-2">
              {merchantSettings.merchantTutorialVideoUrl && (
                <button
                  type="button"
                  onClick={() => setShowTutorialVideoModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-[11px] sm:text-xs px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl transition-all cursor-pointer border border-red-500 flex items-center gap-1 shadow-xs shrink-0 active:scale-95"
                  title="টিউটোরিয়াল ভিডিও দেখুন"
                >
                  <Play className="w-3.5 h-3.5 text-white fill-white shrink-0" />
                  <span className="hidden xs:inline">টিউটোরিয়াল</span>
                </button>
              )}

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

          {/* Modal Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

            {/* SCENARIO A: User has NO merchant profile OR Rejected */}
            {(!profile || profile.status === 'Rejected') && (
              <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
                <div className="text-center space-y-2 border-b border-slate-100 pb-4">
                  <div className="profile-logo-round w-14 h-14 rounded-full bg-purple-100 border border-purple-200 text-purple-600 flex items-center justify-center mx-auto shadow-2xs">
                    <Store className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900">
                    এজেন্ট একাউন্ট রেজিস্ট্রেশন
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto">
                    আমাদের প্লাটফর্মে এজেন্ট হয়ে নিজস্ব প্রোডাক্ট বিক্রি করুন, সরাসরি পেমেন্ট গ্রহন করুন এবং মেটা/টিকটক পিক্সেল দিয়ে ট্র্যাকিং বাড়ান।
                  </p>
                </div>

                {profile?.status === 'Rejected' && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold p-3.5 rounded-xl space-y-1">
                    <p className="flex items-center gap-1.5 text-rose-700">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>পূর্বের আবেদনটি বাতিল হয়েছে:</span>
                    </p>
                    <p className="font-normal text-rose-600">{profile.rejectionReason}</p>
                    <p className="text-[11px] text-slate-500 pt-1">
                      অনুগ্রহ করে সঠিক পেমেন্ট ট্রানজেকশন আইডি দিয়ে পুনরায় আবেদন করুন।
                    </p>
                  </div>
                )}

                {/* Registration Fee Info Box */}
                {merchantFeeAmount > 0 && (
                  <div className="bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50/60 border border-purple-200/80 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-purple-600" />
                        <span>এজেন্ট একাউন্ট রেজিস্ট্রেশন ফি</span>
                      </span>
                      <span className="bg-purple-600 text-white font-black text-sm px-3 py-1 rounded-xl shadow-xs">
                        ৳ {merchantFeeAmount} BDT
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 font-medium leading-relaxed font-bangla">
                      নিচের তথ্যগুলো পূরণ করে <span className="font-bold text-purple-700">রেজিস্ট্রেশন ফি</span> বাটনে ক্লিক করলে Quickify Payment Gateway ওপেন হবে। পেমেন্ট সম্পন্ন করে <span className="font-bold text-purple-700">Confirm Pay</span> ক্লিক করলেই আপনার এজেন্ট একাউন্টের আবেদন জমা হয়ে যাবে।
                    </p>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleRegisterMerchant} className="space-y-4">
                  {regErrorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{regErrorMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">এজেন্ট পেজের নাম *</label>
                      <input
                        type="text"
                        value={pageName}
                        onChange={(e) => setPageName(e.target.value)}
                        placeholder="যেমন: Quickify Official Store"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">হোয়াটসঅ্যাপ নাম্বার *</label>
                      <input
                        type="text"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="যেমন: 01800000000"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">এজেন্ট ফেসবুক পেজ লিংক (Facebook Page URL)</label>
                    <input
                      type="text"
                      value={facebookPageUrl}
                      onChange={(e) => setFacebookPageUrl(e.target.value)}
                      placeholder="যেমন: https://facebook.com/yourpage"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">এজেন্ট লোগো (সরাসরি ইমেজ আপলোড করুন অথবা URL দিন)</label>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isUploadingLogo ? 'প্রসেসিং...' : 'লোগো আপলোড'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="অথবা লোগো ইমেজ URL লিংক দিন..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    {logoUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-300 shadow-2xs shrink-0">
                          <img src={logoUrl} alt="Logo Preview" className="w-full h-full rounded-full object-cover" />
                        </div>
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          লোগো প্রিভিউ প্রস্তুত
                        </span>
                      </div>
                    )}
                  </div>

                  {/* NID Card Upload Section */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                      <ShieldCheck className="w-4 h-4 text-purple-600" />
                      <h4 className="text-xs font-bold text-slate-800">
                        জাতীয় পরিচয়পত্র (NID Card) ভেরিফিকেশন *
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* NID Front */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          NID Card (Front Side / সামনের অংশ) *
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploadingNidFront ? 'প্রসেসিং...' : 'Front Side আপলোড'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleNidFrontFileChange}
                              className="hidden"
                            />
                          </label>
                          {nidFrontUrl && (
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Uploaded
                            </span>
                          )}
                        </div>
                        {nidFrontUrl && (
                          <div className="relative w-32 h-20 rounded-xl overflow-hidden border border-slate-300 shadow-2xs mt-1">
                            <img src={nidFrontUrl} alt="NID Front" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>

                      {/* NID Back */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          NID Card (Back Side / পিছনের অংশ) *
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploadingNidBack ? 'প্রসেসিং...' : 'Back Side আপলোড'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleNidBackFileChange}
                              className="hidden"
                            />
                          </label>
                          {nidBackUrl && (
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Uploaded
                            </span>
                          )}
                        </div>
                        {nidBackUrl && (
                          <div className="relative w-32 h-20 rounded-xl overflow-hidden border border-slate-300 shadow-2xs mt-1">
                            <img src={nidBackUrl} alt="NID Back" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {merchantFeeAmount > 0 ? (
                    <div className="pt-2 border-t border-slate-100">
                      <button
                        type="submit"
                        disabled={isSubmittingReg}
                        className="w-full bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-sm py-3.5 px-6 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border border-purple-500 font-bangla"
                      >
                        <CreditCard className="w-4 h-4 shrink-0" />
                        <span>
                          {isSubmittingReg
                            ? 'আবেদন জমা হচ্ছে...'
                            : `রেজিস্ট্রেশন ফি (৳${merchantFeeAmount})`}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmittingReg}
                      className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-xl shadow-md transition-all text-xs flex items-center justify-center gap-2 cursor-pointer border border-purple-500 uppercase tracking-wider"
                    >
                      {isSubmittingReg ? (
                        <span>আবেদন জমা হচ্ছে...</span>
                      ) : (
                        <>
                          <span>এজেন্ট আবেদন জমা দিন</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  )}
                </form>
              </div>
            )}

            {/* SCENARIO B: User's Profile is Pending */}
            {profile && profile.status === 'Pending' && (
              <div className="max-w-md mx-auto bg-white border border-amber-200 rounded-2xl p-6 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-2xs">
                  <Clock className="w-7 h-7 animate-spin" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    আবেদনটি পর্যালোচনায় রয়েছে
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    আপনার এজেন্ট পেজ <span className="font-bold text-purple-700">{profile.pageName}</span> এর ৳{profile.feePaid || merchantFeeAmount} রেজিস্ট্রেশন ফি যাচাই করা হচ্ছে। খুব শীঘ্রই একাউন্ট এপ্রুভ করা হবে।
                  </p>
                </div>
                {profile.paymentTxnId && (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs font-mono text-amber-900 font-bold">
                    {profile.paymentMethod ? `${profile.paymentMethod} • ` : ''}TrxID: {profile.paymentTxnId}
                  </div>
                )}
              </div>
            )}

            {/* SCENARIO C: Approved Merchant Dashboard */}
            {profile && (profile.status === 'Approved' || profile.status === 'Suspended') && (
              <div className="space-y-6">

                {profile.status === 'Suspended' && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold p-3.5 rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>আপনার এজেন্ট একাউন্টটি সাময়িকভাবে সাসপেন্ড রয়েছে। সাহায্যের জন্য এডমিনের সাথে যোগাযোগ করুন।</span>
                  </div>
                )}

                {/* 🎥 Merchant Dashboard YouTube Tutorial Banner Card */}
                {merchantSettings.merchantTutorialVideoUrl && (
                  <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border border-rose-200 text-slate-900 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Tv className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-2 font-bangla">
                          <span>এজেন্ট গাইডলাইন ও টিউটোরিয়াল ভিডিও</span>
                          <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-200">YouTube Guide</span>
                        </h4>
                        <p className="text-xs text-slate-600 font-bangla">
                          কিভাবে প্রোডাক্ট যুক্ত করবেন, সেল ম্যানেজ করবেন ও শপ বোস্ট করবেন তা ভিডিওতে দেখুন
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTutorialVideoModal(true)}
                      className="w-full sm:w-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer border border-red-500"
                    >
                      <Play className="w-4 h-4 fill-white text-white" />
                      <span>ভিডিও টিউটোরিয়াল দেখুন</span>
                    </button>
                  </div>
                )}

                {/* 🟢 GREEN VERIFICATION BADGE & APPLICATION CARD */}
                {(() => {
                  const completedSalesCount = merchantOrders.filter((o) => o.status === 'Completed' || o.status === 'Delivered').length;
                  const requiredFee = merchantSettings.greenVerifyFee ?? 0;

                  return (
                    <div className="bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-100/80 text-slate-900 rounded-2xl p-5 shadow-2xs border border-emerald-200/90 relative overflow-hidden">
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
                        <div className="space-y-1 max-w-xl">
                          <div className="flex items-center gap-2">
                            <span className="bg-emerald-600 text-white p-1.5 rounded-xl shadow-xs shrink-0">
                              <CheckCircle2 className="w-5 h-5 fill-emerald-600 text-white" />
                            </span>
                            <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                              <span>Green Verified Store Badge</span>
                              {profile.isGreenVerified ? (
                                <span className="text-[10px] bg-emerald-600 text-white px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider">
                                  🟢 Verified
                                </span>
                              ) : (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full font-bold">
                                  {completedSalesCount}/3 সেল সম্পন্ন
                                </span>
                              )}
                            </h3>
                          </div>

                          {profile.isGreenVerified ? (
                            <p className="text-xs text-emerald-900 font-medium leading-relaxed font-bangla">
                              অভিনন্দন! আপনার এজেন্ট স্টোরটি 🟢 Green Verified সম্পূর্ণ সক্রিয় রয়েছে। কাস্টমারদের কাছে আপনার স্টোরের নির্ভরযোগ্যতা বহুগুণ বৃদ্ধি পেয়েছে।
                            </p>
                          ) : profile.greenVerifyStatus === 'Pending' ? (
                            <p className="text-xs text-amber-900 font-bold leading-relaxed font-bangla">
                              ⏳ আপনার গ্রিন ভেরিফিকেশন আবেদনটি পর্যালোচনায় রয়েছে। এডমিন ভেরিফাই করলেই আপনার স্টোরে গ্রিন ব্যাজ প্রদর্শিত হবে। (TrxID: {profile.greenVerifyPaymentTxnId})
                            </p>
                          ) : (
                            <p className="text-xs text-slate-700 leading-relaxed font-bangla">
                              ৩ টি বা তার বেশি প্রোডাক্ট সেল সম্পন্ন হলে ভেরিফাইড গ্রিন টিক (🟢 Green Verified) ব্যাজ পাওয়ার আবেদন করার সুযোগ পাবেন।
                            </p>
                          )}
                        </div>

                        {!profile.isGreenVerified && profile.greenVerifyStatus !== 'Pending' && (
                          <div className="shrink-0 w-full md:w-auto">
                            {completedSalesCount >= 3 ? (
                              <div className="bg-white/90 backdrop-blur-md p-4 rounded-xl border border-emerald-200/90 shadow-2xs space-y-3 max-w-md">
                                <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                                  <span>৩ টি সেল সম্পন্ন! গ্রিন ভেরিফাই এলিজিবল</span>
                                  <span>ফি: ৳{requiredFee}</span>
                                </div>

                                <form onSubmit={handleApplyGreenVerify} className="space-y-2">
                                  {gvErrorMsg && (
                                    <p className="text-[11px] text-rose-600 font-bold">{gvErrorMsg}</p>
                                  )}

                                  {requiredFee > 0 ? (
                                    <div className="space-y-2">
                                      <div className="grid grid-cols-2 gap-2">
                                        <select
                                          value={gvPaymentMethod}
                                          onChange={(e) => setGvPaymentMethod(e.target.value)}
                                          className="bg-white border border-slate-300 text-slate-900 text-xs font-bold rounded-lg p-2 focus:outline-none focus:border-emerald-500"
                                        >
                                          <option value="bkash">bKash (বিকাশ)</option>
                                          <option value="nagad">Nagad (নগদ)</option>
                                          <option value="rocket">Rocket (রকেট)</option>
                                          <option value="upay">Upay (উপায়)</option>
                                        </select>
                                        <input
                                          type="text"
                                          value={gvTxnId}
                                          onChange={(e) => setGvTxnId(e.target.value)}
                                          placeholder="TrxID (যেমন: BLX92K4M)"
                                          className="bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold rounded-lg p-2 focus:outline-none focus:border-emerald-500 uppercase"
                                        />
                                      </div>
                                      <button
                                        type="submit"
                                        disabled={isSubmittingGv}
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer"
                                      >
                                        {isSubmittingGv ? 'আবেদন জমা হচ্ছে...' : `৳${requiredFee} দিয়ে গ্রিন ভেরিফাই আবেদন করুন`}
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="submit"
                                      disabled={isSubmittingGv}
                                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer"
                                    >
                                      {isSubmittingGv ? 'আবেদন জমা হচ্ছে...' : 'বিনামূল্যে গ্রিন ভেরিফাই আবেদন করুন'}
                                    </button>
                                  )}
                                </form>
                              </div>
                            ) : (
                              <div className="bg-white/90 backdrop-blur-md p-3.5 rounded-xl border border-emerald-200/90 text-center space-y-2 min-w-[220px] shadow-2xs">
                                <p className="text-xs font-bold text-amber-900">
                                  সেল অগ্রগতি: {completedSalesCount} / 3 টি সম্পন্ন
                                </p>
                                <div className="w-full bg-emerald-200/60 h-2.5 rounded-full overflow-hidden">
                                  <div
                                    className="bg-emerald-600 h-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, (completedSalesCount / 3) * 100)}%` }}
                                  />
                                </div>
                                <p className="text-[10px] text-slate-600 font-medium">
                                  আর {Math.max(0, 3 - completedSalesCount)} টি সেল সম্পন্ন হলে গ্রিন ভেরিফাই আনলক হবে!
                                </p>

                                {currentUserEmail?.trim().toLowerCase() === 'quickifyowner@gmail.com' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const updated: MerchantProfile = {
                                        ...profile,
                                        isGreenVerified: true,
                                        greenVerifyStatus: 'Approved',
                                        greenVerifyApprovedAt: new Date().toISOString()
                                      };
                                      const saved = await saveMerchantProfile(updated);
                                      setProfile(saved);
                                      alert('Owner Admin হিসেবে ৩ টি প্রোডাক্ট সেল ছাড়াই সফলভাবে Green Verify সক্রিয় করা হয়েছে!');
                                      onRefresh();
                                    }}
                                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] py-2 px-2.5 rounded-xl shadow-xs cursor-pointer flex items-center justify-center gap-1 transition-all mt-2 border border-emerald-500"
                                  >
                                    <ShieldCheck className="w-4 h-4 text-white shrink-0" />
                                    <span>🟢 [Owner Admin] ৩ সেল ছাড়াই Green Verify দিন</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 💳 ADMIN SETTLEMENT & DUE PAYABLE SUMMARY BANNER */}
                <div className="bg-gradient-to-r from-purple-50 via-slate-50 to-indigo-50 text-slate-900 rounded-2xl p-4 sm:p-5 shadow-2xs border border-purple-200/90 font-bangla space-y-3">

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="bg-white border border-purple-200/80 rounded-xl p-3 text-center shadow-2xs">
                      <span className="text-[10px] text-slate-500 uppercase font-sans font-bold block">
                        মোট বিক্রি (Total Store Sales)
                      </span>
                      <span className="text-lg font-black text-slate-900 block mt-0.5">
                        ৳ {totalRevenue.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 text-center shadow-2xs">
                      <span className="text-[10px] text-emerald-800 uppercase font-sans font-bold block">
                        এডমিন প্রদত্ত পরিশোধ (Paid)
                      </span>
                      <span className="text-lg font-black text-emerald-700 block mt-0.5">
                        ৳ {totalSettledByAdmin.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-center shadow-2xs">
                      <span className="text-[10px] text-amber-900 uppercase font-sans font-bold block">
                        এডমিন থেকে ডিউ পাওনা (Pending Due)
                      </span>
                      <span className="text-lg font-black text-amber-800 block mt-0.5">
                        ৳ {pendingDueFromAdmin.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Settlement History List for Merchant */}
                  {(profile.settlements || []).length > 0 && (
                    <div className="pt-2 border-t border-purple-200/60 space-y-2">
                      <p className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>এডমিন কর্তৃক পেমেন্ট পরিশোধের ইতিহাস (Settlement Payout History):</span>
                        <span className="text-[10px] text-emerald-700 font-mono font-extrabold">{(profile.settlements || []).length} টি পেমেন্ট প্রাপ্ত</span>
                      </p>
                      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                        {profile.settlements?.map((s, idx) => (
                          <div key={`settle-${s.id || idx}-${idx}`} className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs flex items-center justify-between shadow-2xs">
                            <div>
                              <p className="font-bold text-emerald-700">৳{s.amount.toLocaleString()} ({s.paymentMethod})</p>
                              <p className="text-[10px] text-slate-500">{new Date(s.paidAt).toLocaleString()} {s.paymentTxnId ? `• TrxID: ${s.paymentTxnId}` : ''}</p>
                            </div>
                            {s.notes && <span className="text-[10px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{s.notes}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 🚀 Hero Banner Profile Boost Promo Card */}
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50/80 to-amber-100/90 border border-amber-300 text-slate-900 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
                  <div>
                    <h3 className="text-base font-black text-slate-900 font-bangla">
                      হিরো ব্যানারে প্রোফাইল বোস্ট করুন
                    </h3>
                    <p className="text-xs text-slate-600 font-medium font-bangla mt-0.5">
                      ওয়েবসাইটের প্রধান হিরো স্লাইডার ব্যানারে আপনার এজেন্ট প্রোফাইল ডিসপ্লে ও শপ কাভার বোস্ট করুন
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenHeroBannerBoostModal}
                    className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:brightness-110 text-white font-black text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 font-sans border border-amber-400"
                  >
                    <Flame className="w-4 h-4 fill-white text-white" />
                    <span>BOOST PROFILE ON HERO BANNER</span>
                  </button>
                </div>

                {/* 🌟 4 TOP BOX CARDS: Total Revenue / Total Orders / Active Product / Direct Deliveries */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {/* Card 1: Total Revenue */}
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Revenue</p>
                      <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                        <DollarSign className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-xl font-black text-slate-900">
                      ৳ {totalRevenue.toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">Verified Orders</p>
                  </div>

                  {/* Card 2: Total Orders */}
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Orders</p>
                      <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-xl font-black text-slate-900">
                      {totalOrdersCount}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">Invoices & Orders</p>
                  </div>

                  {/* Card 3: Active Product */}
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Product</p>
                      <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-200">
                        <Package className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-xl font-black text-slate-900">
                      {activeProductsCount}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">Live Listed Products</p>
                  </div>

                  {/* Card 4: Direct Deliveries */}
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Direct Deliveries</p>
                      <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                        <HardDrive className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-xl font-black text-slate-900">
                      {directDeliveriesCount}
                    </p>
                    <p className="text-[10px] text-slate-400 font-medium">Delivered / Drive Links</p>
                  </div>
                </div>

                {/* 🌟 SUB-TABS NAVIGATION BAR - Touch optimized for Mobile */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 no-scrollbar scrollbar-none touch-pan-x overscroll-contain snap-x snap-mandatory border-b border-slate-200/90 w-full">
                  <button
                    onClick={() => setActiveTab('products')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activeTab === 'products'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Package className="w-4 h-4 shrink-0" />
                    <span>Add New Product ({merchantProducts.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('orders')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activeTab === 'orders'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>Orders & Invoices ({merchantOrders.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('payment_gateway')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activeTab === 'payment_gateway'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>Payment Number & Gateway</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('pixels')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activeTab === 'pixels'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Target className="w-4 h-4 shrink-0" />
                    <span>Meta & Tiktok Pixel</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                      activeTab === 'settings'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    <Settings className="w-4 h-4 shrink-0" />
                    <span>Profile Settings</span>
                  </button>
                </div>

                {/* TAB 1: ADD NEW PRODUCT & PRODUCTS CATALOG */}
                {activeTab === 'products' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          আপনার এজেন্ট প্রোডাক্ট ক্যাটালগ
                        </h3>
                        <p className="text-xs text-slate-500">
                          নতুন প্রোডাক্ট যোগ করুন যা কাস্টমাররা সরাসরি অর্ডার করতে পারবে
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={openAddProductModal}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Product</span>
                      </button>
                    </div>

                    {/* Products Grid */}
                    {merchantProducts.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {merchantProducts.map((p, idx) => (
                          <div key={`${p.id}-${idx}`} className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-2xs flex flex-col justify-between p-3.5 space-y-3">
                            {/* Top Boost Button Header on Product Card */}
                            <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
                              {p.isBoosted ? (
                                <span className="bg-gradient-to-r from-amber-500 to-rose-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs border border-amber-300 animate-pulse">
                                  <Rocket className="w-3 h-3 text-amber-100 shrink-0" />
                                  <span>🚀 Boosted (সক্রিয়)</span>
                                </span>
                              ) : p.boostStatus === 'Pending' ? (
                                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 animate-pulse">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  <span>⏳ বোস্ট আবেদন পেন্ডিং</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleOpenBoostModal(p)}
                                  className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:brightness-110 text-white font-black text-xs px-3.5 py-2 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer border border-amber-400 font-bangla"
                                  title="টাকার বিনিময়ে প্রোডাক্ট বোস্ট করুন"
                                >
                                  <Rocket className="w-5 h-5 fill-amber-100 text-amber-100 shrink-0" />
                                  <span>Boost Product</span>
                                </button>
                              )}
                            </div>

                            <div className="flex items-start gap-3">
                              <img
                                src={p.image}
                                alt={p.name}
                                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                                  {p.category}
                                </span>
                                <h4 className="text-xs font-bold text-slate-900 truncate mt-1">
                                  {p.name}
                                </h4>
                                <p className="text-sm font-black text-emerald-600 font-mono">
                                  ৳ {p.price}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                              }`}>
                                {p.isActive ? 'Active' : 'Disabled'}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEditProductModal(p)}
                                  className="p-1.5 text-slate-600 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                                  title="Edit"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                        <Package className="w-10 h-10 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">আপনার কোনো এজেন্ট প্রোডাক্ট যোগ করা নেই</p>
                        <button
                          onClick={openAddProductModal}
                          className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                        >
                          প্রথম প্রোডাক্ট যোগ করুন
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: ORDERS & INVOICES */}
                {activeTab === 'orders' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
                      <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                        {(['ALL', 'Pending', 'Verified', 'Cancelled'] as const).map((st, idx) => (
                          <button
                            key={`mord-st-${st}-${idx}`}
                            onClick={() => setOrderStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                              orderStatusFilter === st
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-64">
                        <input
                          type="text"
                          value={orderSearchQuery}
                          onChange={(e) => setOrderSearchQuery(e.target.value)}
                          placeholder="Search customer, TrxID..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-8 pr-3 text-xs font-semibold text-slate-900 focus:outline-none"
                        />
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    {filteredMerchantOrders.length > 0 ? (
                      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 shadow-2xs">
                        {filteredMerchantOrders.map((o, idx) => (
                          <div key={`${o.id}-${idx}`} className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-xs font-bold text-slate-900">#{o.id}</span>
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  o.status === 'Verified'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : o.status === 'Pending'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {o.status}
                                </span>
                                <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                                  {o.productName}
                                </span>
                              </div>

                              <p className="text-xs text-slate-700 font-medium">
                                কাস্টমার: <span className="font-bold">{o.name}</span> ({o.whatsapp}) | TrxID: <span className="font-mono font-bold text-purple-700">{o.transactionId}</span>
                              </p>

                              <p className="text-[11px] text-slate-400">
                                মূল্য: ৳{o.price} | তারিখ: {new Date(o.createdAt).toLocaleString()}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                              {o.status === 'Pending' ? (
                                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 flex items-center gap-1 font-bangla animate-pulse">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>এডমিন ভেরিফিকেশন প্রসেসিং...</span>
                                </span>
                              ) : o.status === 'Verified' ? (
                                <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1 font-bangla">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>এডমিন কর্তৃক ভেরিফাইড</span>
                                </span>
                              ) : (
                                <span className="text-[11px] font-bold text-rose-800 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 flex items-center gap-1 font-bangla">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>এডমিন কর্তৃক ক্যানসেলড</span>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                        কোনো এজেন্ট অর্ডার পাওয়া যায়নি।
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: PAYMENT NUMBER & GATEWAY */}
                {activeTab === 'payment_gateway' && (
                  <form onSubmit={handleSavePaymentSettings} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Agent Custom Payment Gateway Numbers
                      </h3>
                      <p className="text-xs text-slate-500">
                        আপনার নিজস্ব bKash, Nagad, Rocket, Upay নাম্বার যুক্ত করুন যাতে আপনার প্রোডাক্ট ক্রয়ের পেমেন্ট সরাসরি আপনার কাছে আসে।
                      </p>
                    </div>

                    {paymentSavedMsg && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>আপনার পেমেন্ট গেইটওয়ে নাম্বারসমূহ সেভ হয়েছে!</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">bKash Personal No</label>
                        <input
                          type="text"
                          value={mBkash}
                          onChange={(e) => setMBkash(e.target.value)}
                          placeholder="01700000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Nagad Personal No</label>
                        <input
                          type="text"
                          value={mNagad}
                          onChange={(e) => setMNagad(e.target.value)}
                          placeholder="01700000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Rocket No</label>
                        <input
                          type="text"
                          value={mRocket}
                          onChange={(e) => setMRocket(e.target.value)}
                          placeholder="01700000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Upay No</label>
                        <input
                          type="text"
                          value={mUpay}
                          onChange={(e) => setMUpay(e.target.value)}
                          placeholder="01700000000"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Bank Details (Optional)</label>
                      <input
                        type="text"
                        value={mBank}
                        onChange={(e) => setMBank(e.target.value)}
                        placeholder="Bank Name, Account Name, Account Number, Branch"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">কাস্টমারের জন্য পেমেন্ট নির্দেশিকা (Optional)</label>
                      <textarea
                        rows={2}
                        value={mInstructions}
                        onChange={(e) => setMInstructions(e.target.value)}
                        placeholder="কাস্টমারদের জন্য পেমেন্ট করার নির্দেশিকা লিখুন..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500 font-bangla"
                      />
                    </div>

                    {/* 📱 Payment QR Code Field (Scan & Pay) */}
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-purple-600" />
                        <span>Payment QR Code / পেমেন্ট কিউআর কোড (Scan to Pay)</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                        <div className="space-y-1.5">
                          <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 rounded-xl p-2.5 flex items-center justify-center gap-2 text-xs font-bold transition-all">
                            <Upload className="w-4 h-4 text-purple-600" />
                            <span>{isUploadingMQrCode ? 'আপলোড হচ্ছে...' : 'কিউআর কোড ফটো আপলোড করুন'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleQrCodeFileChange}
                              disabled={isUploadingMQrCode}
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={mQrCode}
                            onChange={(e) => setMQrCode(e.target.value)}
                            placeholder="অথবা QR কোড ইমেজের URL দিন..."
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-500 font-mono"
                          />
                        </div>
                        {mQrCode ? (
                          <div className="flex items-center gap-3 bg-purple-50/50 p-2.5 rounded-xl border border-purple-200">
                            <img src={mQrCode} alt="Payment QR Code Preview" className="w-16 h-16 object-contain bg-white rounded-lg border border-slate-300 shadow-2xs shrink-0" />
                            <div className="text-[11px] font-bold text-slate-700">
                              <span className="text-emerald-600 flex items-center gap-1">✓ QR কোড সক্রিয় আছে</span>
                              <span className="text-[10px] text-slate-500 block font-normal">কাস্টমাররা স্টোরে স্ক্যান করে পেমেন্ট করতে পারবে</span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-dashed border-slate-300 font-bangla">
                            আপনার bKash, Nagad বা Bank এর পেমেন্ট QR কোডের ছবি আপলোড করুন যাতে কাস্টমাররা সহজেই স্ক্যান করে পেমেন্ট করতে পারে।
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingPayment}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm cursor-pointer border border-purple-500"
                    >
                      {isSavingPayment ? 'সেভ হচ্ছে...' : 'পেমেন্ট নাম্বার সেভ করুন'}
                    </button>
                  </form>
                )}

                {/* TAB 4: META & TIKTOK PIXEL */}
                {activeTab === 'pixels' && (
                  <form onSubmit={handleSavePixels} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Agent Meta & TikTok Pixel Setup
                      </h3>
                      <p className="text-xs text-slate-500">
                        আপনার নিজস্ব Facebook Meta Pixel ID এবং TikTok Pixel ID যুক্ত করে কাস্টমার কনভার্সন ট্র্যাক করুন।
                      </p>
                    </div>

                    {pixelsSavedMsg && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>আপনার পিক্সেল আইডি সফলভাবে সেভ হয়েছে!</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Meta Pixel */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Target className="w-4 h-4 text-blue-600" />
                            <span>Facebook Meta Pixel</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={fbPixelEnabled}
                            onChange={(e) => setFbPixelEnabled(e.target.checked)}
                            className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                          />
                        </div>

                        <input
                          type="text"
                          value={fbPixelId}
                          onChange={(e) => setFbPixelId(e.target.value)}
                          placeholder="Pixel ID e.g. 123456789012345"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      {/* TikTok Pixel */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Target className="w-4 h-4 text-pink-600" />
                            <span>TikTok Pixel</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={tiktokPixelEnabled}
                            onChange={(e) => setTiktokPixelEnabled(e.target.checked)}
                            className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                          />
                        </div>

                        <input
                          type="text"
                          value={tiktokPixelId}
                          onChange={(e) => setTiktokPixelId(e.target.value)}
                          placeholder="Pixel ID e.g. C1234567890ABC"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingPixels}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm cursor-pointer border border-purple-500"
                    >
                      {isSavingPixels ? 'সেভ হচ্ছে...' : 'পিক্সেল কনফিগারেশন সেভ করুন'}
                    </button>
                  </form>
                )}

                {/* TAB 5: PROFILE SETTINGS */}
                {activeTab === 'settings' && (
                  <form onSubmit={handleSaveProfileInfo} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Agent Store & Profile Settings
                      </h3>
                      <p className="text-xs text-slate-500">
                        আপনার এজেন্ট পেজের নাম, লোগো এবং হোয়াটসঅ্যাপ নাম্বার পরিবর্তন করুন
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">এজেন্ট পেজের নাম *</label>
                        <input
                          type="text"
                          value={pageName}
                          onChange={(e) => setPageName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">হোয়াটসঅ্যাপ নাম্বার *</label>
                        <input
                          type="text"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>কাস্টম ইউজারনেম (Store User Handle) *</span>
                        <span className="text-[10px] font-mono text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                          URL: /store/{username ? username.toLowerCase().replace(/[^a-z0-9_-]/g, '') : 'username'}
                        </span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-purple-600">@</span>
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                          placeholder="যেমন: techstore বা banglabazar"
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3.5 py-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500 font-mono"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 font-bangla">
                        কাস্টমাররা ডোমেইন ইউআরএল (URL) এর সাথে আপনার এই ইউজারনেম দিয়ে লিংকে ক্লিক করলে সরাসরি আপনার এজেন্ট প্রোফাইল স্টোর পেজ দেখতে পাবেন।
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">এজেন্ট ফেসবুক পেজ লিংক (Facebook Page URL)</label>
                      <input
                        type="text"
                        value={facebookPageUrl}
                        onChange={(e) => setFacebookPageUrl(e.target.value)}
                        placeholder="https://facebook.com/yourpage"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">এজেন্ট লোগো (সরাসরি ইমেজ আপলোড করুন অথবা URL দিন)</label>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploadingLogo ? 'প্রসেসিং...' : 'লোগো আপলোড'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoFileChange}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="text"
                          value={logoUrl}
                          onChange={(e) => setLogoUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                      {logoUrl && (
                        <div className="flex items-center gap-2 pt-1">
                          <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-300 shadow-2xs shrink-0">
                            <img src={logoUrl} alt="Logo Preview" className="w-full h-full rounded-full object-cover" />
                          </div>
                          <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            লোগো প্রিভিউ
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Store Branding Color Picker */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                        <span>এজেন্ট স্টোরের থিম ও ব্র্যান্ডিং কালার (Store Branding Color)</span>
                        <span className="text-[10px] font-mono text-slate-500 font-bold px-2 py-0.5 rounded bg-slate-100">{themeColor}</span>
                      </label>
                      <p className="text-[11px] text-slate-500">
                        আপনার এজেন্ট হোমপেজ/স্টোর পেজের ব্যানার ও হাইলাইট থিম কালার সিলেক্ট করুন
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {[
                          { name: 'Royal Blue', color: '#2563eb' },
                          { name: 'Emerald', color: '#059669' },
                          { name: 'Violet', color: '#7c3aed' },
                          { name: 'Crimson', color: '#dc2626' },
                          { name: 'Amber', color: '#d97706' },
                          { name: 'Dark Slate', color: '#0f172a' },
                          { name: 'Teal', color: '#0d9488' },
                          { name: 'Rose', color: '#e11d48' }
                        ].map((c, idx) => (
                          <button
                            key={`bg-c-${c.color || idx}-${idx}`}
                            type="button"
                            onClick={() => setThemeColor(c.color)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                              themeColor === c.color ? 'ring-2 ring-purple-600 ring-offset-2 scale-105' : 'opacity-85 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: c.color }}
                          >
                            <span>{c.name}</span>
                          </button>
                        ))}

                        {/* Custom Color Picker Input */}
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 px-2 py-1 rounded-xl shrink-0">
                          <input
                            type="color"
                            value={themeColor}
                            onChange={(e) => setThemeColor(e.target.value)}
                            className="w-6 h-6 rounded cursor-pointer border-none bg-transparent"
                            title="Choose Custom Hex Color"
                          />
                          <span className="text-[10px] font-mono text-slate-600 uppercase font-bold">Custom</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm cursor-pointer border border-purple-500"
                    >
                      প্রোফাইল তথ্য আপডেট করুন
                    </button>
                  </form>
                )}

              </div>
            )}

          </div>
        </motion.div>
      </div>

      {/* Add / Edit Product Modal for Merchant */}
      {showProductModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-purple-600" />
                <span>{editingProductId ? 'এজেন্ট প্রোডাক্ট এডিট করুন' : 'Add New Agent Product'}</span>
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              {prodFormError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold p-3 rounded-xl">
                  {prodFormError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">প্রোডাক্টের নাম *</label>
                <input
                  type="text"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="যেমন: Canva Pro Lifetime Membership"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">ক্যাটাগরি</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as CategoryType)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  >
                    {CATEGORIES.map((c, idx) => (
                      <option key={`${c}-${idx}`} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">বিক্রয় মূল্য (৳) *</label>
                  <input
                    type="number"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    placeholder="100"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">নিয়মিত মূল্য (Regular Price ৳)</label>
                  <input
                    type="number"
                    value={prodRegularPrice}
                    onChange={(e) => setProdRegularPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="যেমন: 300"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-emerald-700">রিসেলিং পাইকারি প্রাইস (৳) (Optional)</label>
                  <input
                    type="number"
                    value={prodResellPrice}
                    onChange={(e) => setProdResellPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="যেমন: 200 (রিসেলার জোনে শো করবে)"
                    className="w-full bg-emerald-50/60 border border-emerald-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  প্রোডাক্ট ছবি (সরাসরি ইমেজ আপলোড করুন অথবা URL দিন) *
                </label>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-300 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingProdImage ? 'প্রসেসিং...' : 'ছবি আপলোড'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProdImageFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder="অথবা প্রোডাক্ট ইমেজ URL লিংক দিন..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
                {prodImage && (
                  <div className="flex items-center gap-2 pt-1">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-300 shadow-2xs shrink-0 bg-slate-100">
                      <img src={prodImage} alt="Product Preview" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      প্রোডাক্ট ইমেজ প্রস্তুত
                    </span>
                  </div>
                )}
              </div>

              {/* Delivery System Mode & Inputs (for digital categories) */}
              {prodCategory !== 'Gadget' && (
                <div className="space-y-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 shadow-2xs">
                  {/* Software Category Gmail / Delivery Accounts Queue (১০-১৫ টি জিমেইল ও পাসওয়ার্ড স্টক স্টেশন) */}
                  {prodCategory === 'Software' && (
                    <div className="bg-gradient-to-br from-rose-50 to-pink-50 p-3.5 rounded-xl border border-rose-200/90 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-black text-rose-950 flex items-center gap-1.5">
                          <Mail className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>ডেলিভারি স্টেশন (১০-১৫ টি জিমেইল + পাসওয়ার্ড স্টক স্টেশন)</span>
                        </label>
                        <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border shadow-2xs ${
                          prodDeliveryItemsText.split('\n').filter(l => l.trim()).length > 0
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-red-100 text-red-800 border-red-300'
                        }`}>
                          স্টক: {prodDeliveryItemsText.split('\n').filter(l => l.trim()).length} টি একাউন্ট
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 leading-tight font-medium font-bangla">
                        এখানে ১০ থেকে ১৫ টি জিমেইল ও পাসওয়ার্ড (যেমন: <code className="bg-white/80 px-1 py-0.5 rounded text-rose-800 font-bold">user1@gmail.com | Pass: 123456</code>) প্রতিটি আলাদা লাইনে লিখুন। কাস্টমার অর্ডার করলে অটোমেটিক ১ টি জিমেইল কাস্টমারকে ডেলিভারি হবে এবং স্টক থেকে আপডেট হয়ে যাবে।
                      </p>

                      <textarea
                        rows={4}
                        value={prodDeliveryItemsText}
                        onChange={(e) => setProdDeliveryItemsText(e.target.value)}
                        placeholder={`software.account1@gmail.com | Pass: 123456\nsoftware.account2@gmail.com | Pass: mySecret789\nsoftware.account3@gmail.com : Password123\n...\n(প্রতিটি আলাদা লাইনে জিমেইল ও পাসওয়ার্ড এড করুন)`}
                        className="w-full bg-white border border-rose-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono leading-relaxed shadow-xs"
                      />

                      {/* Reuse Limit Settings per Gmail */}
                      <div className="bg-white/80 p-3 rounded-xl border border-rose-200/80 space-y-2">
                        <label className="text-xs font-black text-rose-950 block">
                          ১টি জিমেইল/অ্যাকাউন্ট কতজন কাস্টমার পাবে (Account Reuse Limit):
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[1, 2, 3, 5, 10].map((num, idx) => (
                            <button
                              key={`merch-reuse-${num}-${idx}`}
                              type="button"
                              onClick={() => setProdItemReuseLimit(num)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer border ${
                                prodItemReuseLimit === num
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                  : 'bg-white text-rose-950 border-rose-200 hover:bg-rose-100/50'
                              }`}
                            >
                              {num} জন
                            </button>
                          ))}
                          <div className="flex items-center gap-1 ml-auto">
                            <span className="text-xs text-slate-500 font-bold">কাস্টম:</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={prodItemReuseLimit}
                              onChange={(e) => setProdItemReuseLimit(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 bg-white border border-rose-300 rounded-lg px-2 py-1 text-xs font-bold text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Delivery Mode Toggle Buttons */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 block">
                      কাস্টমার ডেলিভারি পদ্ধতি (Delivery Mode Selection):
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/80 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setProdDeliveryTab('drive')}
                        className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          prodDeliveryTab === 'drive'
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'text-slate-700 hover:bg-slate-300/60'
                        }`}
                      >
                        <CloudDownload className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Google Drive Link</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setProdDeliveryTab('pdf')}
                        className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          prodDeliveryTab === 'pdf'
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'text-slate-700 hover:bg-slate-300/60'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Customer PDF Delivery</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setProdDeliveryTab('both')}
                        className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          prodDeliveryTab === 'both'
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'text-slate-700 hover:bg-slate-300/60'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">উভয় ব্যবস্থা (Both)</span>
                      </button>
                    </div>
                  </div>

                  {/* Drive Link Input */}
                  {(prodDeliveryTab === 'drive' || prodDeliveryTab === 'both') && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Google Drive / লিংক ডেলিভারি URL *</label>
                      <input
                        type="text"
                        value={prodDriveLink}
                        onChange={(e) => setProdDriveLink(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-purple-500 font-mono"
                      />
                    </div>
                  )}

                  {/* Customer PDF Delivery Text Area */}
                  {(prodDeliveryTab === 'pdf' || prodDeliveryTab === 'both' || prodDeliveryItemsText.trim().length > 0) && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">কাস্টমার ডেলিভারি গাইডলাইন ও পিডিএফ ইন্সট্রাকশন (Delivery Details / PDF Text)</label>
                      <textarea
                        rows={3}
                        value={prodDeliveryDetails}
                        onChange={(e) => setProdDeliveryDetails(e.target.value)}
                        placeholder="কাস্টমার অর্ডার করার পর রসিদ বা পিডিএফে এই কাস্টম নির্দেশিকাগুলো পাবে..."
                        className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500 font-bangla"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Product Details Video URL Field */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Product Details Video URL / ডেমো ভিডিও ইউআরএল (Optional)</span>
                  <span className="text-[10px] text-purple-700 font-bold">ইউটিউব/ভিডিও লিংক</span>
                </label>
                <input
                  type="text"
                  value={prodVideoUrl}
                  onChange={(e) => setProdVideoUrl(e.target.value)}
                  placeholder="যেমন: https://www.youtube.com/watch?v=... বা https://youtu.be/..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">বিবরণ / বিস্তারিত বিবরণী</label>
                <textarea
                  rows={3}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="প্রোডাক্টের বৈশিষ্ট্য ও সুবিধা..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-purple-500 font-bangla"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="prodActive"
                  checked={prodIsActive}
                  onChange={(e) => setProdIsActive(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                />
                <label htmlFor="prodActive" className="text-xs font-bold text-slate-700 cursor-pointer">
                  প্রোডাক্টটি স্টোরে অ্যাক্টিভ রাখুন (Live Show)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSavingProd}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  {isSavingProd ? 'সেভ হচ্ছে...' : 'প্রোডাক্ট সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Boosting Application Modal for Merchant */}
      {selectedBoostProduct && !showProductBoostCheckoutModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Rocket className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>প্রোডাক্ট বোস্ট (Boost) পেকেজ সিলেক্ট করুন</span>
              </h3>
              <button
                onClick={() => setSelectedBoostProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-amber-950 flex items-center gap-1.5 text-sm">
                  <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
                  <span>{selectedBoostProduct.name}</span>
                </span>
                <span className="bg-amber-600 text-white font-black text-xs px-2.5 py-1 rounded-xl shadow-2xs">
                  ৳{boostFee} BDT ({boostDays} দিন)
                </span>
              </div>
              <p className="text-slate-700 font-bangla text-[11px] leading-relaxed">
                প্রোডাক্ট বোস্ট করলে এই প্রোডাক্টটি মূল শপ পেজ এবং আপনার এজেন্ট স্টোরের সবার উপরে পিন (Top Priority) হয়ে থাকবে।
              </p>
            </div>

            {/* Package Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>প্রোডাক্ট বোস্ট প্যাকেজ বেছে নিন *</span>
                <span className="text-[11px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  ডেইলি রেট: ৳{merchantSettings.productBoostDailyRate || 30}/দিন
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const s = getMerchantSettings();
                  const pkgs = (s.boostPackages && s.boostPackages.length > 0)
                    ? s.boostPackages
                    : [
                        { id: 'pkg-3d', days: 3, price: 100, label: '৩ দিন (3 Days)' },
                        { id: 'pkg-7d', days: 7, price: 200, label: '৭ দিন (7 Days)', isPopular: true },
                        { id: 'pkg-15d', days: 15, price: 400, label: '১৫ দিন (15 Days)' },
                        { id: 'pkg-30d', days: 30, price: 700, label: '১ মাস (30 Days)' },
                      ];
                  return pkgs.map((pkg, idx) => {
                    const isSelected = selectedPkgId === pkg.id;
                    return (
                      <button
                        key={`prod-pkg-${pkg.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedPkgId(pkg.id);
                          setBoostDays(pkg.days);
                          setBoostFee(pkg.price);
                        }}
                        className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/30'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pkg.isPopular && (
                          <span className="absolute -top-2 right-2 bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                            🔥 Popular
                          </span>
                        )}
                        <span className="text-xs font-black text-slate-900 block">{pkg.label}</span>
                        <span className="text-sm font-black text-amber-600 font-mono">৳{pkg.price} BDT ({pkg.days} দিন)</span>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Custom Package Builder */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPkgId('custom');
                    const dailyRate = merchantSettings.productBoostDailyRate || 30;
                    setBoostFee(boostDays * dailyRate);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedPkgId === 'custom'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/30'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">🛠️ Custom Budget Plan</span>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">নিজেই বেছে নিন</span>
                  </div>

                  {selectedPkgId === 'custom' && (
                    <div className="mt-3 grid grid-cols-2 gap-3 pt-2 border-t border-purple-200/60" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">কত দিন বোস্ট করবেন?</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={boostDays}
                            onChange={(e) => {
                              const d = Math.max(1, parseInt(e.target.value) || 1);
                              setBoostDays(d);
                              const dailyRate = merchantSettings.productBoostDailyRate || 30;
                              setBoostFee(d * dailyRate);
                            }}
                            className="w-full bg-white border border-purple-300 rounded-xl px-3 py-1.5 text-xs font-black text-slate-900 focus:outline-none"
                          />
                          <span className="text-xs font-bold text-slate-600">দিন</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">মোট বোস্ট ফি (৳)</label>
                        <input
                          type="number"
                          min={0}
                          value={boostFee}
                          onChange={(e) => setBoostFee(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-white border border-purple-300 rounded-xl px-3 py-1.5 text-xs font-black text-purple-700 font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Product Boosting Payment Button */}
            <form onSubmit={handleOpenProductBoostCheckout} className="space-y-3 pt-3">
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedBoostProduct(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBoost}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-lg cursor-pointer border border-amber-300 transition-all active:scale-95"
                >
                  <span>{isSubmittingBoost ? 'প্রসেসিং হচ্ছে...' : 'Product Boosting Payment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hero Banner Profile Boost Application Modal */}
      {showHeroBannerBoostModal && !showHeroCheckoutModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl border border-slate-200 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Rocket className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Hero Banner Boost</span>
              </h3>
              <button
                onClick={() => setShowHeroBannerBoostModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-amber-950 flex items-center gap-1.5 text-sm">
                  <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
                  <span>{profile?.pageName || 'Official Agent Page'}</span>
                </span>
                <span className="bg-amber-600 text-white font-black text-xs px-2.5 py-1 rounded-xl shadow-2xs">
                  ৳{heroBannerFee} BDT ({heroBannerDays} দিন)
                </span>
              </div>
              <p className="text-slate-700 font-bangla text-[11px] leading-relaxed">
                আপনার এজেন্ট প্রোফাইলের একটি আকর্ষণীয় কাভার ব্যানার দিয়ে প্রধান হিরো স্লাইডারে জায়গা করে নিন। কাস্টমার ব্যানারে ক্লিক করলেই সরাসরি নির্ধারিত লিংকে চলে যাবে।
              </p>
            </div>

            {/* Banner Customization */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800">ব্যানার টাইটেল</label>
                <input
                  type="text"
                  value={heroBannerTitle}
                  onChange={(e) => setHeroBannerTitle(e.target.value)}
                  placeholder="যেমন: Official Digital Shop Sale"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Target Link */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800">Target Link</label>
                <input
                  type="text"
                  value={heroBannerUrl}
                  onChange={(e) => setHeroBannerUrl(e.target.value)}
                  placeholder="যেমন: #/store/my-store অথবা https://..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-purple-700 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">হিরো ব্যানার কাভার পিকচার *</label>
                  <span className="text-[10px] font-extrabold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Fixed Size: 820 × 312 px
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="cursor-pointer bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-bold transition-all">
                    <Upload className="w-4 h-4" />
                    <span>{isUploadingHeroBannerImage ? 'ছবি আপলোড হচ্ছে...' : 'ডিভাইস থেকে 820×312 px ব্যানার আপলোড করুন'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleHeroBannerImageFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={heroBannerImage}
                    onChange={(e) => setHeroBannerImage(e.target.value)}
                    placeholder="অথবা সরাসরি ব্যানার ইমেজের URL লিংক দিন..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                {heroBannerImage && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-300 shadow-2xs aspect-[820/312] bg-slate-950 relative">
                    <img src={heroBannerImage} alt="Banner Preview" className="w-full h-full object-cover object-center" />
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      Live Preview (820 × 312 px)
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Package Selection */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>হিরো ব্যানার বোস্ট প্যাকেজ সিলেক্ট করুন *</span>
                <span className="text-[11px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  ডেইলি রেট: ৳{merchantSettings.heroBannerBoostDailyRate || 100}/দিন
                </span>
              </label>

              <div className="grid grid-cols-2 gap-2">
                {(() => {
                  const s = getMerchantSettings();
                  const pkgs = (s.heroBannerBoostPackages && s.heroBannerBoostPackages.length > 0)
                    ? s.heroBannerBoostPackages
                    : [
                        { id: 'hero-pkg-3d', days: 3, price: 300, label: '৩ দিন হিরো ব্যানার স্পট' },
                        { id: 'hero-pkg-7d', days: 7, price: 600, label: '৭ দিন হিরো ব্যানার স্পট (7 Days)', isPopular: true },
                        { id: 'hero-pkg-15d', days: 15, price: 1200, label: '১৫ দিন হিরো ব্যানার স্পট (15 Days)' },
                        { id: 'hero-pkg-30d', days: 30, price: 2200, label: '১ মাস হিরো ব্যানার স্পট (30 Days)' },
                      ];
                  return pkgs.map((pkg, idx) => {
                    const isSelected = heroBannerPkgId === pkg.id;
                    return (
                      <button
                        key={`hero-pkg-${pkg.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          setHeroBannerPkgId(pkg.id);
                          setHeroBannerDays(pkg.days);
                          setHeroBannerFee(pkg.price);
                        }}
                        className={`relative p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/30'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pkg.isPopular && (
                          <span className="absolute -top-2 right-2 bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                            🔥 Popular
                          </span>
                        )}
                        <span className="text-xs font-black text-slate-900 block">{pkg.label}</span>
                        <span className="text-sm font-black text-amber-600 font-mono">৳{pkg.price} BDT ({pkg.days} দিন)</span>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Custom Package Builder */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setHeroBannerPkgId('custom');
                    const dailyRate = merchantSettings.heroBannerBoostDailyRate || 100;
                    setHeroBannerFee(heroBannerDays * dailyRate);
                  }}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    heroBannerPkgId === 'custom'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/30'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">🛠️ Custom Budget Plan</span>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">কাস্টম বাজেট</span>
                  </div>

                  {heroBannerPkgId === 'custom' && (
                    <div className="mt-3 grid grid-cols-2 gap-3 pt-2 border-t border-purple-200/60" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">কত দিন বোস্ট করবেন?</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={heroBannerDays}
                            onChange={(e) => {
                              const d = Math.max(1, parseInt(e.target.value) || 1);
                              setHeroBannerDays(d);
                              const dailyRate = merchantSettings.heroBannerBoostDailyRate || 100;
                              setHeroBannerFee(d * dailyRate);
                            }}
                            className="w-full bg-white border border-purple-300 rounded-xl px-3 py-1.5 text-xs font-black text-slate-900 focus:outline-none"
                          />
                          <span className="text-xs font-bold text-slate-600">দিন</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">মোট ফি (৳)</label>
                        <input
                          type="number"
                          min={0}
                          value={heroBannerFee}
                          onChange={(e) => setHeroBannerFee(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-white border border-purple-300 rounded-xl px-3 py-1.5 text-xs font-black text-purple-700 font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Haro Boosting Payment Button */}
            <form onSubmit={handleOpenHeroBoostCheckout} className="space-y-3 pt-3">
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowHeroBannerBoostModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingHeroBannerBoost}
                  className="px-6 py-3 bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-lg cursor-pointer border border-amber-300 transition-all active:scale-95"
                >
                  <span>{isSubmittingHeroBannerBoost ? 'প্রসেসিং হচ্ছে...' : 'Haro Boosting Payment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🎥 Merchant Tutorial Video Popup Modal */}
      {showTutorialVideoModal && merchantSettings.merchantTutorialVideoUrl && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-4 sm:p-6 text-slate-900 space-y-4 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-red-600" />
                <h3 className="text-sm sm:text-base font-black text-slate-900 font-bangla">
                  এজেন্ট ড্যাশবোর্ড ব্যবহারের পূর্ণাঙ্গ ইউটিউব টিউটোরিয়াল
                </h3>
              </div>
              <button
                onClick={() => setShowTutorialVideoModal(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-black shadow-md">
              {(() => {
                const embedUrl = getYouTubeEmbedUrl(merchantSettings.merchantTutorialVideoUrl);
                if (embedUrl) {
                  return (
                    <iframe
                      src={embedUrl}
                      title="Agent Dashboard Tutorial"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  );
                }
                return (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <p className="text-xs text-slate-300 font-bangla">
                      ভিডিও প্লে করতে সমস্যা হলে নিচে লিংকে ক্লিক করে ইউটিউবে দেখুন:
                    </p>
                    <a
                      href={merchantSettings.merchantTutorialVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open in YouTube</span>
                    </a>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-500 font-bangla">
                Quickify Official Agent Training & Support Video
              </p>
              <button
                onClick={() => setShowTutorialVideoModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>

    {/* Quickify Payment Gateway Modal for Merchant Registration Fee */}
    {showRegFeeGateway && (
      <CheckoutModal
        product={merchantFeeProduct}
        settings={siteSettings}
        currentUserEmail={currentUserEmail}
        currentUserId={currentUserId}
        nameLabel="Agent Name"
        namePlaceholder="e.g. Quickify Official Store"
        initialName={pageName}
        hideGmailField={true}
        onClose={() => setShowRegFeeGateway(false)}
        onOrderComplete={async (order) => {
          setShowRegFeeGateway(false);
          await submitMerchantApplication(order);
        }}
      />
    )}

    {/* Quickify Payment Gateway Modal for Hero Banner Boost */}
    {showHeroCheckoutModal && boostCheckoutProduct && (
      <CheckoutModal
        product={boostCheckoutProduct}
        settings={siteSettings}
        currentUserEmail={currentUserEmail}
        currentUserId={currentUserId}
        initialName={profile?.pageName || currentUserName || ''}
        initialWhatsApp={profile?.contactPhone || ''}
        initialGmail={currentUserEmail || ''}
        onBack={() => setShowHeroCheckoutModal(false)}
        onClose={() => setShowHeroCheckoutModal(false)}
        onOrderComplete={handleHeroBoostOrderComplete}
      />
    )}

    {/* Quickify Payment Gateway Modal for Product Boost */}
    {showProductBoostCheckoutModal && productBoostCheckoutProduct && (
      <CheckoutModal
        product={productBoostCheckoutProduct}
        settings={siteSettings}
        currentUserEmail={currentUserEmail}
        currentUserId={currentUserId}
        initialName={profile?.pageName || currentUserName || ''}
        initialWhatsApp={profile?.contactPhone || ''}
        initialGmail={currentUserEmail || ''}
        onBack={() => setShowProductBoostCheckoutModal(false)}
        onClose={() => setShowProductBoostCheckoutModal(false)}
        onOrderComplete={handleProductBoostOrderComplete}
      />
    )}

    </>
  );
};
