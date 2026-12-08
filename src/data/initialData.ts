import { Product, Banner, SiteSettings, Coupon, License, ProductReview, FreeApp } from '../types';

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_LICENSES: License[] = [];

export const INITIAL_FREE_APPS: FreeApp[] = [];

export const INITIAL_BANNERS: Banner[] = [];

export const INITIAL_SETTINGS: SiteSettings = {
  websiteName: 'Quickify',
  websiteBio: 'Instant Delivery & Trusted Digital Products Store in Bangladesh',
  logoUrl: '/quickify_logo.png',
  metaTitle: 'Quickify - Buy Digital Products, E-books, Courses & Software',
  metaDescription: 'Quickify - Your trusted platform for instant digital products, e-books, courses, software, and premium gadgets in Bangladesh.',
  metaKeywords: 'digital products, e-books, online courses, software licenses, gadgets, quickify, buy online, bangladesh',
  adminPin: '1234',
  noticeText: '📢 Quickify তে আপনাকে স্বাগতম! যেকোনো ডিজিটাল প্রোডাক্ট অর্ডার করলে ১ মিনিটের মধ্যে পেয়ে যাবেন। বিকাশ, নগদ, রকেটে পেমেন্ট একসেপ্ট করা হয়।',
  showNotice: true,
  paymentTutorialVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  binancePaymentTutorialVideoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  banglaQrUrl: '',
  autoSmsVerificationEnabled: true,
  autoDeliveryMode: 'smart',
  smsForwarderApiKey: 'DG-SMS-KEY-8829',
  baseDollarRate: 120,
  binanceDollarRate: 130,
  checkoutAudioUrl: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
  enableCheckoutAudio: true,
  welcomeAudioUrl: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
  enableWelcomeAudio: true,
  customerOrderAudioUrl: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
  enableCustomerOrderAudio: true,
  customerOrderAudioDuration: 6,
  adminOrderAudioUrl: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3',
  enableAdminOrderAudio: true,
  adminOrderAudioDuration: 6,
  paymentMethods: {
    bkash: { number: '01875772983', type: 'Personal', active: true },
    nagad: { number: '01875772983', type: 'Personal', active: true },
    rocket: { number: '01875772983', type: 'Personal', active: true },
    upay: { number: '01875772983', type: 'Personal', active: true },
    binance: { number: '123456789 (Binance Pay ID)', type: 'Binance Pay / Pay ID', active: true },
    bank: {
      number: '20501234567890',
      type: 'Bank Transfer',
      active: true,
      bankName: 'Islami Bank Bangladesh PLC',
      accountName: 'Quickify',
      branchName: 'Dhanmondi Branch',
      routingNumber: '125271234',
      instructions: 'NPSB / BEFTN / CellFin বা আপনার পছন্দের ব্যাংক অ্যাপ থেকে ফান্ড ট্রান্সফার করুন।',
      logo: ''
    }
  },
  socialLinks: {
    facebook: 'https://facebook.com/QuickifyOfficial',
    youtube: 'https://youtube.com/@quickifyshop',
    telegram: 'https://t.me/quickifyofficial',
    tiktok: 'https://tiktok.com/@quickify_shop',
    whatsapp: '8801875772983'
  },
  pixelSettings: {
    facebookPixelId: '',
    facebookPixelEnabled: true,
    facebookCapiToken: '',
    facebookTestEventCode: '',
    facebookDomainVerification: '',
    tiktokPixelId: '',
    tiktokPixelEnabled: true,
    trackViewContent: true,
    trackAddToCart: true,
    trackInitiateCheckout: true,
    trackPurchase: true
  },
  vipPlan: {
    title: '👑 VIP লাইফটাইম মেম্বারশিপ',
    price: 999,
    regularPrice: 2999,
    description: 'Course, eBook এবং Resource ক্যাটাগরির সমস্ত বর্তমান ও ভবিষ্যতের সকল প্রিমিয়াম প্রোডাক্ট আজীবনের জন্য ১০০% ফ্রি আনলক!',
    benefits: [
      'Course ক্যাটাগরির সকল প্রিমিয়াম ভিডিও কোর্স লাইফটাইম আনলক',
      'eBook ক্যাটাগরির সকল পেইড ডিজিটাল বই লাইফটাইম আনলক',
      'Resource ক্যাটাগরির সকল ডিজাইন, কোড ও রিসোর্স লাইফটাইম আনলক',
      'একবার মেম্বারশিপ নিলে আজীবনের জন্য ফ্রি অ্যাক্সেস (No Monthly Fee)',
      'সরাসরি ১-ক্লিকে গুগল ড্রাইভ হাই-স্পিড ডাউনলোড লিংক',
      'VIP প্রায়োরিটি কাস্টমার সাপোর্ট ও নিয়মিত নতুন আপডেট'
    ],
    isActive: true,
    badgeText: 'LIFETIME ACCESS'
  },
  categoryImages: {},
  sellProductSettings: {
    enabled: true,
    notice: '',
    buyingRates: [
      {
        id: 'rate-1',
        accountType: 'জিমেইল অ্যাকাউন্ট (পুরাতন)',
        category: 'Gmail Accounts',
        ratePerAccount: 25,
        instructions: '২০১৯-২০২৩ সালের তৈরি পুরাতন জিমেইল অ্যাকাউন্ট।',
        image: 'https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=600&q=80',
        description: 'পুরাতন রিয়েল অ্যাক্টিভ জিমেইল অ্যাকাউন্ট আমরা নিয়মিত বাল্ক পরিমাণে কিনছি।',
        requirements: ['২০১৯ - ২০২৩ সালের তৈরি হতে হবে', 'রিকভারি ইমেইল যুক্ত থাকা বাধ্যতামূলক', 'ক্লিন অ্যান্ড ফোন ভেরিফাইড ইউজার আইডি'],
        unitName: 'অ্যাকাউন্ট',
        isActive: true
      },
      {
        id: 'rate-2',
        accountType: 'ফ্রেশ জিমেইল অ্যাকাউন্ট (নতুন)',
        category: 'Gmail Accounts',
        ratePerAccount: 15,
        instructions: '২০২৪ সালের তৈরি নতুন ফ্রেশ জিমেইল অ্যাকাউন্ট।',
        image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
        description: 'একদম নতুন তৈরি ফ্রেশ জিমেইল অ্যাকাউন্ট আমরা নিচ্ছি।',
        requirements: ['রিকভারি ইমেইল যুক্ত থাকা বাধ্যতামূলক', 'মিনিমাম ১০ টি একসাথেই জমা দিন'],
        unitName: 'অ্যাকাউন্ট',
        isActive: true
      },
      {
        id: 'rate-3',
        accountType: 'ফেসবুক প্রোফাইল আইডি (2FA)',
        category: 'Social Media',
        ratePerAccount: 30,
        instructions: 'টু-ফ্যাক্টর (2FA) সিকিউরিটি অন থাকা পুরাতন ফেসবুক আইডি।',
        image: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=600&q=80',
        description: '2FA সিকিউরিটি কোড সহ তৈরি বা পুরাতন ফেসবুক প্রোফাইল।',
        requirements: ['2FA সিক্রেট কি / ব্যাকআপ কোডসহ', 'প্রোফাইল পিকচার ও ৫০+ ফ্রেন্ডস যুক্ত'],
        unitName: 'আইডি',
        isActive: true
      },
      {
        id: 'rate-4',
        accountType: 'ইউটিউব মনিটাইজড চ্যানেল',
        category: 'YouTube & Content',
        ratePerAccount: 3500,
        instructions: 'মনিটাইজড বা ৪০০০ ঘণ্টা ওয়াচটাইম সম্পন্ন ইউটিউব চ্যানেল।',
        image: 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=600&q=80',
        description: 'অরিজিনাল কনটেন্ট বা সক্রিয় মনিটাইজড ইউটিউব চ্যানেল সেরা মূল্যে গ্রহণ করা হয়।',
        requirements: ['কোনো একটিভ কপিরাইট/কমিউনিটি স্ট্রাইক থাকা যাবে না', 'প্রাইমারি ওনারশিপ ট্রান্সফার করতে হবে'],
        unitName: 'চ্যানেল',
        isActive: true
      },
      {
        id: 'rate-5',
        accountType: 'ক্যানভা প্রক্সি / টিম ইনভাইট লিঙ্ক',
        category: 'Subscriptions',
        ratePerAccount: 60,
        instructions: 'ক্যানভা প্রক্সি বা এডুকেশন টিম মেম্বারশিপ লিঙ্ক।',
        image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=600&q=80',
        description: 'ক্যানভা প্রক্সি অন-ডিমান্ড মেম্বার ইনভাইট সার্ভিস লিঙ্ক।',
        requirements: ['৫০+ মেম্বার জয়েন সাপোর্ট থাকতে হবে', 'মিনিমাম ১ মাস ভ্যালিডিটি নিশ্চিত করতে হবে'],
        unitName: 'লিঙ্ক',
        isActive: true
      },
      {
        id: 'rate-6',
        accountType: 'গুগল অ্যাডসেন্স অ্যাকাউন্ট (AdSense)',
        category: 'Web & AdSense',
        ratePerAccount: 5000,
        instructions: 'পিন ভেরিফাইড অথবা ডোমেইন অনুমোদিত গুগল অ্যাডসেন্স।',
        image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80',
        description: 'পিন ভেরিফাইড গুগোল অ্যাডসেন্স অ্যাকাউন্ট আমরা উচ্চ মূল্যে কিনছি।',
        requirements: ['আইডেন্টিটি ও লেটার পিন ভেরিফাইড', 'ডোমেইন স্থানান্তরের সুবিধা'],
        unitName: 'অ্যাকাউন্ট',
        isActive: true
      }
    ]
  },
  returningVisitorPopup: {
    enabled: true,
    title: 'আমাদের অফিসিয়াল কমিউনিটিতে যুক্ত থাকুন!',
    description: 'নতুন স্পেশাল অফার, ডিসকাউন্ট ভাউচার ও জরুরি আপডেট সবার আগে পেতে আমাদের সোশ্যাল চ্যানেলগুলোতে যুক্ত থাকুন।',
    telegramLink: 'https://t.me/QuickifyBD',
    youtubeLink: 'https://youtube.com/QuickifyBD',
    tiktokLink: 'https://tiktok.com/@QuickifyBD',
    facebookLink: 'https://facebook.com/QuickifyBD',
    whatsappLink: '8801800000000',
    badgeText: 'OFFICIAL CHANNELS',
    showTiming: 'always',
    frequency: 'every_time'
  }
};

export const INITIAL_COUPONS: Coupon[] = [];

export const INITIAL_REVIEWS: ProductReview[] = [];

export const INITIAL_RESELLER_SETTINGS = {
  enabled: true,
  registrationFee: 199,
  noticeText: 'রিসেলার অ্যাকাউন্টে স্বাগতম! হোলসেল মূল্যে প্রোডাক্ট কিনে আপনার কাস্টমারদের কাছে রিসেল করুন এবং আকর্ষণীয় প্রফিট মার্জিন অর্জন করুন।',
  paymentInstructions: 'রিসেলার অ্যাকাউন্ট এক্টিভেশনের জন্য নিদিষ্ট রেজিস্ট্রেশন ফি Send Money করে TrxID প্রদান করুন। এডমিন ভেরিফাই করে অ্যাপ্রুভ করলে রিসেলার জোন সম্পূর্ণ আনলক হবে।',
  paymentNumbers: {
    bkash: '01800000000',
    nagad: '01700000000',
    rocket: '01900000000',
    upay: '01600000000'
  }
};

