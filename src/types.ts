export interface FreeApp {
  id: string;
  name: string;
  developer?: string;
  developerPhone?: string;
  icon: string;
  category: string;
  version?: string;
  fileSize?: string;
  downloadUrl: string;
  description: string;
  rating?: number;
  ratingsCount?: number;
  downloadsCount?: number | string;
  screenshots?: string[];
  isActive: boolean;
  createdAt: string;
}

export interface PathaoLogEntry {
  id: string;
  orderId: string;
  customerName: string;
  phone: string;
  amount: number;
  status: 'success' | 'failed';
  consignmentId?: string;
  trackingCode?: string;
  errorMessage?: string;
  requestPayload?: any;
  responsePayload?: any;
  createdAt: string;
}

export type CategoryType = 'Course' | 'Software' | 'eBook' | 'Resource' | 'Gadget';

export const CATEGORIES: CategoryType[] = ['Course', 'Software', 'eBook', 'Resource', 'Gadget'];

export interface ProductReview {
  id: string;
  productId: string;
  userName: string;
  rating: number; // 1 to 5
  comment: string;
  images?: string[]; // Array of image URLs or Base64 data strings uploaded by customer
  createdAt: string;
  verifiedPurchase?: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryType;
  price: number;
  regularPrice?: number;
  planType?: string; // e.g. 'Monthly Plan', '1 Month', 'Yearly', etc.
  image: string;
  driveLink?: string; // For digital products
  deliveryDetails?: string; // Custom text delivery details/instructions (delivered as PDF & text)
  deliveryItems?: string[]; // Stock queue array of delivery Gmails/links/credentials (e.g., 10 to 15 items)
  itemReuseLimit?: number; // How many times each delivery item/Gmail can be reused before shifting out (default: 1)
  currentItemUseCount?: number; // How many times the current top item has been used so far
  description: string;
  isActive: boolean;
  createdAt: string;
  salesCount?: number;
  videoUrl?: string; // Product details video link (YouTube / Vimeo / Direct video)
  isVipEligible?: boolean; // When true, VIP members can unlock this product for lifetime free access
  merchantId?: string; // Owner merchant ID if listed by a merchant
  isMerchantProduct?: boolean; // True if created by a merchant
  merchantName?: string;
  merchantLogo?: string;
  merchantWhatsapp?: string;

  // Optional Reseller Wholesale Price
  resellPrice?: number; // Optional reselling price in BDT. If present, product shows in Reseller Zone!

  // Merchant Product Boosting Fields
  isBoosted?: boolean; // True if product is currently boosted
  boostStatus?: 'None' | 'Pending' | 'Approved' | 'Rejected';
  boostFeePaid?: number;
  boostDays?: number;
  boostPaymentTxnId?: string;
  boostPaymentMethod?: string;
  boostAppliedAt?: string;
  boostApprovedAt?: string;
  boostExpiresAt?: string;
}

export interface Banner {
  id: string;
  title?: string;
  image: string;
  link?: string;
  ctaText?: string;
  merchantEmail?: string;
  boostDays?: number;
  boostFeePaid?: number;
  boostPaymentTxnId?: string;
  boostPaymentMethod?: string;
  isActive: boolean;
  createdAt: string;
}

export interface License {
  id: string;
  title: string;
  licenseNumber?: string;
  issuer?: string;
  issueDate?: string;
  image: string; // Base64 image string or URL of certificate/license document
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'upay' | 'binance' | 'bank' | string;

export interface CustomPaymentMethod {
  id: string;
  name: string;
  number: string;
  bankName?: string;
  accountName?: string;
  branchName?: string;
  routingNumber?: string;
  logo?: string;
  instructions?: string;
  active?: boolean;
}

export interface Order {
  id: string;
  orderType: 'BUY_NOW' | 'ORDER_NOW'; // BUY_NOW for digital, ORDER_NOW for gadget
  productName: string;
  productId: string;
  productCategory: CategoryType;
  productImage?: string;
  price: number;
  originalPrice?: number;
  couponCode?: string;
  discountAmount?: number;
  driveLink?: string;
  deliveryDetails?: string;
  
  // Customer details
  name: string;
  whatsapp: string;
  gmail?: string; // required for BUY_NOW
  address?: string; // required for ORDER_NOW
  thana?: string; // required for ORDER_NOW
  district?: string; // required for ORDER_NOW
  
  // Payment info
  paymentMethod: PaymentMethod;
  senderPhone: string;
  transactionId: string;
  
  // Order status
  status: 'Pending' | 'Verified' | 'Cancelled';
  createdAt: string;
  verifiedAt?: string;

  // Merchant info
  merchantId?: string;
  merchantName?: string;
}

export interface Coupon {
  id: string;
  code: string; // uppercase, e.g., 'GURU50', 'OFF10'
  type: 'fixed' | 'percentage'; // 'fixed' amount in Tk or 'percentage' %
  value: number; // e.g. 50 or 10
  minOrderAmount?: number; // minimum cart value required
  maxDiscount?: number; // max cap for percentage discounts
  isActive: boolean;
  createdAt: string;
  usedCount?: number;
}

export interface PaymentAccountInfo {
  number: string;
  type: string; // e.g., 'Personal' or 'Bank Transfer'
  active: boolean;
  logo?: string; // Base64 or Image URL for official logo
  bankName?: string;
  accountName?: string;
  branchName?: string;
  routingNumber?: string;
  instructions?: string;
}

export interface TermItem {
  id: string;
  title: string;
  content: string;
  order: number;
  isActive: boolean;
}

export interface SmsTransaction {
  id: string;
  trxId: string; // uppercase normalized
  amount: number;
  senderPhone?: string;
  provider: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'Binance' | string;
  rawMessage: string;
  receivedAt: string;
  status: 'matched' | 'unmatched';
  matchedOrderId?: string;
  simSlot?: string;
}

export interface SellSubmission {
  id: string;
  sellerName: string;
  sellerWhatsapp: string;
  sellerEmail?: string;
  userId?: string;
  category: string; // e.g. 'Gmail Account', 'Facebook Profile', 'TikTok Account', etc.
  quantity: number;
  credentials: string; // Email / Username / Password / Recovery details
  password?: string;
  askingPrice: number;
  paymentMethod: 'bkash' | 'nagad' | 'rocket' | 'upay' | 'bank' | string;
  paymentNumber: string;
  paymentAccountType?: string; // e.g. 'Personal'
  accountHolderName?: string;
  additionalNotes?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminNote?: string;
  paymentTrxId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SellerProfile {
  id: string;
  userId?: string;
  email: string;
  sellerName?: string;
  sellerWhatsapp?: string;
  defaultPaymentMethod?: 'bkash' | 'nagad' | 'rocket' | 'upay' | 'bank' | string;
  defaultPaymentNumber?: string;
  accountHolderName?: string;
  bankName?: string;
  branchName?: string;
  routingNumber?: string;
  updatedAt: string;
}

export interface SellProductBuyingRate {
  id: string;
  accountType: string; // e.g., "জিমেইল অ্যাকাউন্ট (পুরাতন)"
  ratePerAccount: number; // e.g., 20
  instructions?: string;
  isActive: boolean;
  image?: string; // High quality thumbnail image
  category?: string; // e.g., "Gmail Accounts", "Social Media", "Subscriptions", etc.
  description?: string; // Short description/highlight
  requirements?: string[]; // Requirement points for the seller
  unitName?: string; // e.g., "অ্যাকাউন্ট", "পিস", "আইডি", "চ্যানেল"
}

export interface SellProductSettings {
  enabled: boolean;
  notice?: string;
  buyingRates?: SellProductBuyingRate[];
}

export interface SiteSettings {
  websiteName: string;
  websiteBio?: string;
  logoUrl?: string; // Base64 or Image URL for official store logo
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  adminPin: string;
  adminPassword?: string;
  noticeText: string;
  showNotice: boolean;
  paymentTutorialVideoUrl: string;
  binancePaymentTutorialVideoUrl?: string;
  banglaQrUrl?: string;
  banglaQrButtonLogoUrl?: string;
  autoSmsVerificationEnabled: boolean;
  autoDeliveryMode?: 'smart' | 'strict';
  smsForwarderApiKey?: string;
  baseDollarRate?: number; // Base Dollar Rate in BDT (e.g. 120)
  binanceDollarRate?: number; // Binance Dollar Rate in BDT (e.g. 130 = baseDollarRate + 10)
  checkoutAudioUrl?: string;
  enableCheckoutAudio?: boolean;
  welcomeAudioUrl?: string;
  enableWelcomeAudio?: boolean;
  customerOrderAudioUrl?: string;
  enableCustomerOrderAudio?: boolean;
  customerOrderAudioDuration?: number; // 5 to 7 seconds
  adminOrderAudioUrl?: string;
  enableAdminOrderAudio?: boolean;
  adminOrderAudioDuration?: number; // 5 to 7 seconds
  pathaoSettings?: {
    enabled?: boolean;
    clientId?: string;
    clientSecret?: string;
    username?: string;
    password?: string;
    storeId?: string;
    environment?: 'sandbox' | 'production';
    webhookSecret?: string;
  };
  pathaoLogs?: PathaoLogEntry[];
  sellProductSettings?: SellProductSettings;
  paymentMethods: {
    bkash: PaymentAccountInfo;
    nagad: PaymentAccountInfo;
    rocket: PaymentAccountInfo;
    upay: PaymentAccountInfo;
    binance: PaymentAccountInfo;
    [key: string]: PaymentAccountInfo;
  };
  customPaymentMethods?: CustomPaymentMethod[];
  socialLinks: {
    facebook: string;
    youtube: string;
    telegram: string;
    tiktok: string;
    whatsapp: string;
  };
  pixelSettings?: {
    facebookPixelId: string;
    facebookPixelEnabled: boolean;
    facebookCapiToken?: string;
    facebookTestEventCode?: string;
    facebookDomainVerification?: string;
    tiktokPixelId: string;
    tiktokPixelEnabled: boolean;
    trackViewContent: boolean;
    trackAddToCart: boolean;
    trackInitiateCheckout: boolean;
    trackPurchase: boolean;
  };
  vipPlan?: VipMembershipPlan;
  categoryImages?: Record<string, string>;
  returningVisitorPopup?: ReturningVisitorPopupSettings;
  adsterraSmartlinkUrl?: string; // Adsterra Smartlink URL for Free Apps Page
  adsterraBannerScript?: string; // Adsterra Script / Banner Ad Code for Free Apps Page
  freeAppsTutorialVideoUrl?: string; // Tutorial Video URL for Free Apps Download
}

export interface ReturningVisitorPopupSettings {
  enabled: boolean;
  title?: string;
  description?: string;
  telegramLink?: string;
  youtubeLink?: string;
  tiktokLink?: string;
  facebookLink?: string;
  whatsappLink?: string;
  badgeText?: string;
  showTiming?: 'always' | 'second_visit';
  frequency?: 'per_session' | 'once_a_day' | 'every_time';
}

export interface VipMember {
  id: string;
  email: string;
  name: string;
  phone?: string;
  orderId?: string;
  status: 'active' | 'inactive';
  joinedAt: string;
  membershipType: 'Lifetime' | 'Yearly';
  validUntil?: string; // Valid date for yearly plan
  notes?: string;
}

export interface VipMembershipPlan {
  title: string;
  price: number; // Yearly / Annual price
  regularPrice: number;
  yearlyPrice?: number;
  lifetimePrice?: number;
  regularLifetimePrice?: number;
  description: string;
  benefits: string[];
  isActive: boolean;
  badgeText?: string;
}

export const VIP_UNLOCKED_CATEGORIES: CategoryType[] = ['Course', 'Resource', 'eBook'];

export const isCategoryUnlockedForVip = (category?: string): boolean => {
  if (!category) return false;
  const c = category.trim().toLowerCase();
  // Software and Gadget categories will NEVER be automatically unlocked for VIP
  return c === 'course' || c === 'resource' || c === 'ebook';
};

export const isProductVipEligible = (product?: Product | null): boolean => {
  if (!product) return false;
  // If explicitly configured by admin (e.g. for Software, Course, Resource, eBook):
  if (typeof product.isVipEligible === 'boolean') {
    // Physical Gadget is strictly false
    if ((product.category || '').trim().toLowerCase() === 'gadget') {
      return false;
    }
    return product.isVipEligible;
  }
  const cat = (product.category || '').trim().toLowerCase();
  // Software and Gadget categories do NOT get automatic VIP access by default
  if (cat === 'software' || cat === 'gadget') {
    return false;
  }
  return isCategoryUnlockedForVip(product.category);
};

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface MerchantProfile {
  id: string; // e.g., 'merchant-12345'
  userId?: string;
  userEmail: string;
  userName?: string;
  username?: string; // Unique URL handle / Username (e.g., 'techstore')
  pageName: string; // Merchant Page / Store Name
  logoUrl?: string; // Merchant Logo Base64 or URL
  whatsapp: string; // Merchant WhatsApp Number
  facebookPageUrl?: string; // Merchant Facebook Page URL
  nidFrontUrl?: string; // NID Card Front Side Image Base64 or URL
  nidBackUrl?: string;  // NID Card Back Side Image Base64 or URL
  status: 'Pending' | 'Approved' | 'Rejected' | 'Suspended';
  feePaid: number; // e.g. 99
  paymentTxnId: string; // Payment Transaction ID for fee
  paymentMethod: string; // bKash, Nagad, Rocket, Upay, Bank
  createdAt: string;
  approvedAt?: string;
  rejectionReason?: string;
  
  // Green Verified Badge Status
  isGreenVerified?: boolean; // True if approved Green Verified Merchant
  greenVerifyStatus?: 'None' | 'Pending' | 'Approved' | 'Rejected';
  greenVerifyPaymentTxnId?: string;
  greenVerifyPaymentMethod?: string;
  greenVerifyFeePaid?: number;
  greenVerifyAppliedAt?: string;
  greenVerifyApprovedAt?: string;

  // Store Branding Custom Color
  themeColor?: string; // Custom theme/branding color hex code, e.g. '#2563eb'

  // Custom Merchant Payment Gateway Numbers & Payment QR Code
  paymentQrCodeUrl?: string; // Merchant bKash/Nagad/Bank Payment Scan QR Code Image URL
  paymentSettings?: {
    bkash?: string;
    nagad?: string;
    rocket?: string;
    upay?: string;
    bankDetails?: string;
    instructions?: string;
    qrCodeUrl?: string;
  };
  
  // Custom Merchant Pixels
  pixelSettings?: {
    facebookPixelId?: string;
    facebookPixelEnabled?: boolean;
    tiktokPixelId?: string;
    tiktokPixelEnabled?: boolean;
  };

  // Merchant Settlement Payout History
  settlements?: MerchantSettlement[];
}

export interface MerchantSettlement {
  id: string;
  merchantId: string;
  amount: number;
  paymentMethod: string;
  paymentTxnId?: string;
  paidAt: string;
  notes?: string;
}

export interface BoostPackage {
  id: string;
  days: number;
  price: number;
  label: string;
  isPopular?: boolean;
}

export interface MerchantSettings {
  enabled: boolean;
  registrationFee: number; // Default: 99 BDT
  greenVerifyFee?: number; // Green Verification fee BDT (0 = free)
  productBoostFee?: number; // Product boosting fee BDT (default 50 BDT)
  productBoostDailyRate?: number; // Daily rate for custom boost calculation, e.g., 30 BDT/day
  boostPackages?: BoostPackage[];
  heroBannerBoostPackages?: BoostPackage[]; // Separate Hero Banner Boost Packages List
  heroBannerBoostDailyRate?: number; // Daily rate for Hero Banner boost calculation, e.g., 50 BDT/day
  paymentInstructions?: string;
  merchantStoreTagline?: string; // Custom tagline text displayed on merchant store pages
  merchantTutorialVideoUrl?: string; // YouTube tutorial video link for merchant dashboard
  paymentNumbers?: {
    bkash?: string;
    nagad?: string;
    rocket?: string;
    upay?: string;
  };
}

export const getMerchantHandle = (merchant?: Partial<MerchantProfile> | null): string => {
  if (!merchant) return 'store';
  if (merchant.username?.trim()) {
    const customHandle = merchant.username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (customHandle) return customHandle;
  }
  if (merchant.pageName?.trim()) {
    const slug = merchant.pageName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (slug) return slug;
  }
  if (merchant.userEmail?.trim()) {
    const emailPrefix = merchant.userEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (emailPrefix) return emailPrefix;
  }
  return merchant.id || 'store';
};

export interface ResellerProfile {
  id: string; // e.g., 'reseller-171200000'
  userId?: string;
  userEmail: string;
  resellerName: string; // রিসেলার নাম
  nidNumber?: string;   // NID card number
  nidFrontUrl?: string; // NID Front photo URL / base64
  nidBackUrl?: string;  // NID Back photo URL / base64
  phone: string;        // মোবাইল নাম্বার / WhatsApp
  status: 'Pending' | 'Approved' | 'Rejected' | 'Suspended';
  feePaid: number;      // Registration Fee paid
  paymentTxnId: string; // TrxID
  paymentMethod: string;// bKash, Nagad, etc.
  createdAt: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export interface ResellerSettings {
  enabled: boolean;
  registrationFee: number; // Admin configurable Reseller Registration Fee (default: 199 BDT)
  noticeText?: string;
  paymentInstructions?: string;
  paymentNumbers?: {
    bkash?: string;
    nagad?: string;
    rocket?: string;
    upay?: string;
  };
}

export interface CustomerSheetRecord {
  id: string;
  name: string;
  whatsapp: string;
  email: string;
  paymentNumber: string;
  paymentMethod: string;
  productNames: string[];
  totalOrders: number;
  totalSpent: number;
  lastActive: string;
  createdAt: string;
  sources: string[];
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone?: string;
  password?: string;
  resetOtp?: string;
  loginTime: string;
  lastActive: string;
  authMethod?: string;
}



