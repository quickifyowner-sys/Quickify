import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Banner, Order, SiteSettings, CategoryType, ProductReview, Coupon, License, SmsTransaction, VipMember, VipMembershipPlan, isCategoryUnlockedForVip, isProductVipEligible, SellSubmission, SellerProfile, MerchantProfile, MerchantSettings, MerchantSettlement, ResellerProfile, ResellerSettings, FreeApp, CustomerSheetRecord, UserRecord } from '../types';
import { INITIAL_PRODUCTS, INITIAL_BANNERS, INITIAL_SETTINGS, INITIAL_COUPONS, INITIAL_LICENSES, INITIAL_RESELLER_SETTINGS, INITIAL_FREE_APPS } from '../data/initialData';

export function sanitizeFirestoreData<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map(sanitizeFirestoreData) as unknown as T;
  }
  const cleanObj: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      cleanObj[key] = typeof value === 'object' && value !== null ? sanitizeFirestoreData(value) : value;
    }
  }
  return cleanObj as T;
}

const LOCAL_STORAGE_KEYS = {
  PRODUCTS: 'digital_guru_products_v3',
  BANNERS: 'digital_guru_banners_v3',
  ORDERS: 'digital_guru_orders_v3',
  SETTINGS: 'digital_guru_settings_v3',
  REVIEWS: 'digital_guru_reviews_v3',
  COUPONS: 'digital_guru_coupons_v3',
  LICENSES: 'digital_guru_licenses_v3',
  SMS_TRANSACTIONS: 'digital_guru_sms_transactions_v3',
  VIP_MEMBERS: 'digital_guru_vip_members_v3',
  SELL_SUBMISSIONS: 'digital_guru_sell_submissions_v3',
  SELLER_PROFILES: 'digital_guru_seller_profiles_v3',
  MERCHANT_PROFILES: 'digital_guru_merchant_profiles_v3',
  MERCHANT_SETTINGS: 'digital_guru_merchant_settings_v3',
  RESELLER_PROFILES: 'digital_guru_reseller_profiles_v3',
  RESELLER_SETTINGS: 'digital_guru_reseller_settings_v3',
  FREE_APPS: 'digital_guru_free_apps_v3',
  CUSTOMER_SHEETS: 'digital_guru_customer_sheets_v3'
};

export const STORAGE_CHANGE_EVENT = 'digital_guru_storage_change';

export const DEFAULT_AUDIO_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

/**
 * Non-destructive merge for reading settings from Firestore/localStorage.
 * Preserves every admin-saved field verbatim and only fills genuinely missing keys.
 */
export function mergeSiteSettings(settings: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!settings || typeof settings !== 'object') {
    return { ...INITIAL_SETTINGS };
  }
  return {
    ...INITIAL_SETTINGS,
    ...settings,
  };
}

/**
 * Safety guard used ONLY when saving settings to Firestore so a save never exceeds
 * Firestore's hard 1MB (1,048,576 bytes) document size limit.
 * Never mutates valid saved fields unless total payload actually exceeds 900KB.
 */
export function cleanSiteSettings(settings: Partial<SiteSettings> | null | undefined): SiteSettings {
  const merged = mergeSiteSettings(settings);

  try {
    const totalBytes = JSON.stringify(merged).length;
    if (totalBytes > 900000) {
      console.warn(`Settings payload size is ${totalBytes} bytes (>900KB). Trimming oversized inline data URLs to fit Firestore 1MB limit.`);
      if (merged.welcomeAudioUrl?.startsWith('data:') && merged.welcomeAudioUrl.length > 200000) {
        merged.welcomeAudioUrl = DEFAULT_AUDIO_URL;
      }
      if (merged.checkoutAudioUrl?.startsWith('data:') && merged.checkoutAudioUrl.length > 200000) {
        merged.checkoutAudioUrl = DEFAULT_AUDIO_URL;
      }
      if (merged.customerOrderAudioUrl?.startsWith('data:') && merged.customerOrderAudioUrl.length > 200000) {
        merged.customerOrderAudioUrl = DEFAULT_AUDIO_URL;
      }
      if (merged.adminOrderAudioUrl?.startsWith('data:') && merged.adminOrderAudioUrl.length > 200000) {
        merged.adminOrderAudioUrl = DEFAULT_AUDIO_URL;
      }
    }
  } catch (e) {
    console.error('Error checking settings size:', e);
  }

  return merged;
}

const notifyStorageChange = (key: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STORAGE_CHANGE_EVENT, { detail: { key } }));
  }
};

const safeSetItem = (key: string, value: string) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // If localStorage quota is full, do NOT corrupt or truncate stored arrays/images.
    // Full intact data remains safely in memory and Firestore.
  }
};

// In-memory cache for ultra-fast UI rendering (never pre-populated with fake demo records)
let memoryProducts: Product[] = [];
let memoryBanners: Banner[] = [];
let memorySettings: SiteSettings = INITIAL_SETTINGS;
let memoryOrders: Order[] = [];
let memoryReviews: ProductReview[] = [];
let memoryCoupons: Coupon[] = [];
let memoryLicenses: License[] = [];
let memorySmsTransactions: SmsTransaction[] = [];
let memoryVipMembers: VipMember[] = [];
let memorySellSubmissions: SellSubmission[] = [];
let memorySellerProfiles: SellerProfile[] = [];
let memoryResellerProfiles: ResellerProfile[] = [];
let memoryResellerSettings: ResellerSettings = INITIAL_RESELLER_SETTINGS;
let memoryFreeApps: FreeApp[] = [];
let memoryCustomerSheets: CustomerSheetRecord[] = [];
let isFreeAppsLoaded = false;

let isFirestoreInitialized = false;

// Initial Load from localStorage while Firestore connects (strictly read-only, never mutates or deletes data)
if (typeof window !== 'undefined') {
  try {
    const p = localStorage.getItem(LOCAL_STORAGE_KEYS.PRODUCTS);
    memoryProducts = p ? JSON.parse(p) : [];

    const b = localStorage.getItem(LOCAL_STORAGE_KEYS.BANNERS);
    memoryBanners = b ? JSON.parse(b) : [];

    const s = localStorage.getItem(LOCAL_STORAGE_KEYS.SETTINGS);
    if (s) {
      try {
        memorySettings = mergeSiteSettings(JSON.parse(s));
      } catch {
        memorySettings = INITIAL_SETTINGS;
      }
    } else {
      memorySettings = INITIAL_SETTINGS;
    }

    const o = localStorage.getItem(LOCAL_STORAGE_KEYS.ORDERS);
    memoryOrders = o ? JSON.parse(o) : [];

    const r = localStorage.getItem(LOCAL_STORAGE_KEYS.REVIEWS);
    if (r) {
      try {
        const parsed = JSON.parse(r) as ProductReview[];
        memoryReviews = Array.isArray(parsed) ? parsed : [];
      } catch {
        memoryReviews = [];
      }
    } else {
      memoryReviews = [];
    }

    const c = localStorage.getItem(LOCAL_STORAGE_KEYS.COUPONS);
    memoryCoupons = c ? JSON.parse(c) : INITIAL_COUPONS;

    const sms = localStorage.getItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);
    memorySmsTransactions = sms ? JSON.parse(sms) : [];

    const vips = localStorage.getItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS);
    memoryVipMembers = vips ? JSON.parse(vips) : [];

    const ss = localStorage.getItem(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS);
    memorySellSubmissions = ss ? JSON.parse(ss) : [];

    const rp = localStorage.getItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);
    memoryResellerProfiles = rp ? JSON.parse(rp) : [];

    const rs = localStorage.getItem(LOCAL_STORAGE_KEYS.RESELLER_SETTINGS);
    memoryResellerSettings = rs ? { ...INITIAL_RESELLER_SETTINGS, ...JSON.parse(rs) } : INITIAL_RESELLER_SETTINGS;

    const fa = localStorage.getItem(LOCAL_STORAGE_KEYS.FREE_APPS);
    if (fa) {
      try {
        const parsedApps = JSON.parse(fa);
        memoryFreeApps = Array.isArray(parsedApps) ? parsedApps : [];
      } catch {
        memoryFreeApps = [];
      }
    } else {
      memoryFreeApps = [];
    }

    const l = localStorage.getItem(LOCAL_STORAGE_KEYS.LICENSES);
    if (l !== null) {
      try {
        const parsedLic: License[] = JSON.parse(l);
        memoryLicenses = Array.isArray(parsedLic) ? parsedLic : [];
      } catch {
        memoryLicenses = [];
      }
    } else {
      memoryLicenses = [];
    }

    const cs = localStorage.getItem(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS);
    if (cs !== null) {
      try {
        const parsedCs: CustomerSheetRecord[] = JSON.parse(cs);
        memoryCustomerSheets = Array.isArray(parsedCs) ? parsedCs : [];
      } catch {
        memoryCustomerSheets = [];
      }
    } else {
      memoryCustomerSheets = [];
    }

    if (memoryCustomerSheets.length === 0 && memoryOrders.length > 0) {
      const map = new Map<string, CustomerSheetRecord>();
      memoryOrders.forEach(o => {
        const phone = (o.whatsapp || o.senderPhone || '').replace(/[^0-9+]/g, '').trim();
        const email = (o.gmail || '').trim().toLowerCase();
        const key = phone || email || o.name.toLowerCase().trim();

        if (!map.has(key)) {
          map.set(key, {
            id: key,
            name: o.name || 'Customer',
            whatsapp: phone || o.whatsapp || o.senderPhone || '',
            email: o.gmail || '',
            paymentNumber: o.senderPhone || o.whatsapp || '',
            paymentMethod: o.paymentMethod || 'bKash',
            productNames: [o.productName].filter(Boolean),
            totalOrders: 1,
            totalSpent: o.price || 0,
            lastActive: o.createdAt || new Date().toISOString(),
            createdAt: o.createdAt || new Date().toISOString(),
            sources: ['Checkout Order']
          });
        } else {
          const existing = map.get(key)!;
          existing.totalOrders += 1;
          existing.totalSpent += o.price || 0;
          if (o.productName && !existing.productNames.includes(o.productName)) {
            existing.productNames.push(o.productName);
          }
          if (new Date(o.createdAt).getTime() > new Date(existing.lastActive).getTime()) {
            existing.lastActive = o.createdAt;
          }
        }
      });
      memoryCustomerSheets = Array.from(map.values());
    }
  } catch (err) {
    console.warn('Fallback to initial local cache:', err);
  }
}

// Subscribe to real-time Firestore synchronization.
// STRICT RULE: Read listeners NEVER auto-seed, auto-overwrite, or auto-delete any document in Firestore.
// Empty cache-only snapshots (fromCache === true) are ignored so offline/cold-start devices never wipe cached data.
export const initFirestoreSync = () => {
  if (isFirestoreInitialized || typeof window === 'undefined') return;
  isFirestoreInitialized = true;

  // 1. Products Real-time Listener
  onSnapshot(collection(db, 'products'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const firestoreProds: Product[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Product;
        if (data && (data.id || docSnap.id)) {
          firestoreProds.push({
            ...data,
            id: data.id || docSnap.id,
            isActive: data.isActive !== false
          });
        }
      });

      firestoreProds.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryProducts = firestoreProds;
      safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(firestoreProds));
      notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);
    } catch (err) {
      console.error('Error in Products snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'products');
  });

  // 2. Banners Real-time Listener
  onSnapshot(collection(db, 'banners'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const banners: Banner[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Banner;
        if (data) {
          banners.push({
            ...data,
            id: data.id || docSnap.id
          });
        }
      });
      banners.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryBanners = banners;
      safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(banners));
      notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);
    } catch (err) {
      console.error('Error in Banners snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'banners');
  });

  // 3. Settings Real-time Listener (Strictly read-only — NEVER overwrites Firestore with INITIAL_SETTINGS)
  onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
    try {
      if (!docSnap.exists()) {
        return;
      }
      const data = docSnap.data() as SiteSettings;
      memorySettings = mergeSiteSettings(data);
      safeSetItem(LOCAL_STORAGE_KEYS.SETTINGS, JSON.stringify(memorySettings));
      notifyStorageChange(LOCAL_STORAGE_KEYS.SETTINGS);
    } catch (err) {
      console.error('Error in Settings snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'settings/global');
  });

  // 4. Orders Real-time Listener
  onSnapshot(collection(db, 'orders'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const orders: Order[] = [];
      snapshot.forEach((docSnap) => {
        orders.push(docSnap.data() as Order);
      });
      orders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryOrders = orders;
      safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(orders));
      notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);
    } catch (err) {
      console.error('Error in Orders snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'orders');
  });

  // 5. Reviews Real-time Listener (Strictly read-only — NEVER auto-deletes reviews)
  onSnapshot(collection(db, 'reviews'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const reviews: ProductReview[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ProductReview;
        if (data) {
          reviews.push({
            ...data,
            id: data.id || docSnap.id
          });
        }
      });

      reviews.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryReviews = reviews;
      safeSetItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
      notifyStorageChange(LOCAL_STORAGE_KEYS.REVIEWS);
    } catch (err) {
      console.error('Error in Reviews snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'reviews');
  });

  // 6. Coupons Real-time Listener
  onSnapshot(collection(db, 'coupons'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const coupons: Coupon[] = [];
      snapshot.forEach((docSnap) => {
        coupons.push(docSnap.data() as Coupon);
      });
      coupons.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryCoupons = coupons;
      safeSetItem(LOCAL_STORAGE_KEYS.COUPONS, JSON.stringify(coupons));
      notifyStorageChange(LOCAL_STORAGE_KEYS.COUPONS);
    } catch (err) {
      console.error('Error in Coupons snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'coupons');
  });

  // 7. Licenses Real-time Listener (Strictly read-only — NEVER auto-seeds or filters licenses)
  onSnapshot(collection(db, 'licenses'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const licenses: License[] = [];
      snapshot.forEach((docSnap) => {
        const lic = docSnap.data() as License;
        if (lic) {
          licenses.push({
            ...lic,
            id: lic.id || docSnap.id
          });
        }
      });
      licenses.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryLicenses = licenses;
      safeSetItem(LOCAL_STORAGE_KEYS.LICENSES, JSON.stringify(licenses));
      notifyStorageChange(LOCAL_STORAGE_KEYS.LICENSES);
    } catch (err) {
      console.error('Error in Licenses snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'licenses');
  });

  // 8. SMS Transactions Real-time Listener (Forwarded from SMS Forwarder Apps)
  onSnapshot(collection(db, 'sms_transactions'), async (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: SmsTransaction[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as SmsTransaction);
      });
      list.sort((a, b) => new Date(b.receivedAt || 0).getTime() - new Date(a.receivedAt || 0).getTime());
      memorySmsTransactions = list;
      safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);

      // Auto-verify any pending orders that match newly arrived SMS TrxID
      const currentSettings = getSettings();
      if (currentSettings.autoSmsVerificationEnabled) {
        for (const sms of list) {
          if (!sms.trxId) continue;
          const cleanTrx = sms.trxId.trim().toUpperCase();
          const pendingOrder = memoryOrders.find(o => 
            (o.status === 'Pending' || !o.status) && 
            o.transactionId && 
            o.transactionId.trim().toUpperCase() === cleanTrx
          );
          if (pendingOrder) {
            await updateOrderStatus(pendingOrder.id, 'Verified');
          }
        }
      }
    } catch (err) {
      console.error('Error in SMS Transactions snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'sms_transactions');
  });

  // 9. VIP Members Real-time Listener
  onSnapshot(collection(db, 'vip_members'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: VipMember[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as VipMember);
      });
      list.sort((a, b) => new Date(b.joinedAt || 0).getTime() - new Date(a.joinedAt || 0).getTime());
      memoryVipMembers = list;
      safeSetItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.VIP_MEMBERS);
    } catch (err) {
      console.error('Error in VIP Members snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'vip_members');
  });

  // 10. Sell Submissions Real-time Listener
  onSnapshot(collection(db, 'sell_submissions'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: SellSubmission[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as SellSubmission);
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memorySellSubmissions = list;
      safeSetItem(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS);
    } catch (err) {
      console.error('Error in Sell Submissions snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'sell_submissions');
  });

  // 11. Seller Profiles Real-time Listener
  onSnapshot(collection(db, 'seller_profiles'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: SellerProfile[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as SellerProfile);
      });
      memorySellerProfiles = list;
      safeSetItem(LOCAL_STORAGE_KEYS.SELLER_PROFILES, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.SELLER_PROFILES);
    } catch (err) {
      console.error('Error in Seller Profiles snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'seller_profiles');
  });

  // 12. Merchant Profiles Real-time Listener
  onSnapshot(collection(db, 'merchant_profiles'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: MerchantProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as MerchantProfile;
        list.push({ ...data, id: docSnap.id });
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryMerchantProfiles = list;
      safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES);
    } catch (err) {
      console.error('Error in Merchant Profiles snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'merchant_profiles');
  });

  // 13. Merchant Settings Real-time Listener
  onSnapshot(collection(db, 'merchant_settings'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      snapshot.forEach((docSnap) => {
        if (docSnap.id === 'config') {
          const cfg = docSnap.data() as MerchantSettings;
          if (cfg) {
            memoryMerchantSettings = { ...DEFAULT_MERCHANT_SETTINGS, ...cfg };
            safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_SETTINGS, JSON.stringify(memoryMerchantSettings));
            notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_SETTINGS);
          }
        }
      });
    } catch (err) {
      console.error('Error in Merchant Settings snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'merchant_settings');
  });

  // 14. Reseller Profiles Real-time Listener
  onSnapshot(collection(db, 'reseller_profiles'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      const list: ResellerProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ResellerProfile;
        if (data) {
          list.push({
            ...data,
            id: data.id || docSnap.id
          });
        }
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryResellerProfiles = list;
      safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(list));
      notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);
    } catch (err) {
      console.error('Error in Reseller Profiles snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'reseller_profiles');
  });

  // 15. Reseller Settings Real-time Listener
  onSnapshot(collection(db, 'reseller_settings'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      snapshot.forEach((docSnap) => {
        if (docSnap.id === 'config') {
          const cfg = docSnap.data() as ResellerSettings;
          if (cfg) {
            memoryResellerSettings = { ...INITIAL_RESELLER_SETTINGS, ...cfg };
            safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_SETTINGS, JSON.stringify(memoryResellerSettings));
            notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_SETTINGS);
          }
        }
      });
    } catch (err) {
      console.error('Error in Reseller Settings snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'reseller_settings');
  });

  // 16. Free Apps Real-time Listener (Strictly read-only — NEVER auto-seeds demo apps)
  onSnapshot(collection(db, 'free_apps'), (snapshot) => {
    try {
      if (snapshot.empty && snapshot.metadata.fromCache) return;

      isFreeAppsLoaded = true;
      const apps: FreeApp[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as FreeApp;
        if (data && (data.id || docSnap.id)) {
          apps.push({
            ...data,
            id: data.id || docSnap.id
          });
        }
      });
      apps.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      memoryFreeApps = apps;
      safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(apps));
      notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);
    } catch (err) {
      console.error('Error in Free Apps snapshot listener:', err);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'free_apps');
  });
};

// ---------------- FREE APPS ----------------

export const getFreeApps = (): FreeApp[] => {
  if (isFreeAppsLoaded) {
    return memoryFreeApps;
  }
  if (typeof window !== 'undefined' && localStorage.getItem(LOCAL_STORAGE_KEYS.FREE_APPS) !== null) {
    return memoryFreeApps;
  }
  return memoryFreeApps;
};

export const saveFreeApps = async (apps: FreeApp[]) => {
  isFreeAppsLoaded = true;
  memoryFreeApps = apps;
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(apps));
  safeSetItem('digital_guru_free_apps_seeded_v1', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    const batch = writeBatch(db);
    apps.forEach((a) => {
      batch.set(doc(db, 'free_apps', a.id), sanitizeFirestoreData(a));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'free_apps');
  }
};

export const addFreeApp = async (appData: Omit<FreeApp, 'id' | 'createdAt'>): Promise<FreeApp> => {
  isFreeAppsLoaded = true;
  const newApp: FreeApp = {
    ...appData,
    id: 'app-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString()
  };

  memoryFreeApps = [newApp, ...memoryFreeApps];
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(memoryFreeApps));
  safeSetItem('digital_guru_free_apps_seeded_v1', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    await setDoc(doc(db, 'free_apps', newApp.id), sanitizeFirestoreData(newApp));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `free_apps/${newApp.id}`);
  }

  return newApp;
};

export const updateFreeApp = async (id: string, updatedData: Partial<FreeApp>) => {
  isFreeAppsLoaded = true;
  const existingApp = memoryFreeApps.find(a => a.id === id);
  if (!existingApp) return;

  const updatedApp = { ...existingApp, ...updatedData };
  memoryFreeApps = memoryFreeApps.map(a => a.id === id ? updatedApp : a);
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(memoryFreeApps));
  safeSetItem('digital_guru_free_apps_seeded_v1', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    await setDoc(doc(db, 'free_apps', id), sanitizeFirestoreData(updatedApp), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `free_apps/${id}`);
  }
};

export const deleteFreeApp = async (id: string) => {
  isFreeAppsLoaded = true;
  memoryFreeApps = memoryFreeApps.filter(a => a.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(memoryFreeApps));
  safeSetItem('digital_guru_free_apps_seeded_v1', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    await deleteDoc(doc(db, 'free_apps', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `free_apps/${id}`);
  }
};

export const formatDownloadCount = (val?: number | string): string => {
  if (val === undefined || val === null || val === '') return '0 Downloads';
  let num: number;
  if (typeof val === 'number') {
    num = val;
  } else {
    const parsed = parseInt(String(val).replace(/[^0-9]/g, ''), 10);
    if (isNaN(parsed)) return '0 Downloads';
    num = parsed;
  }

  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M Downloads`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K Downloads`;
  }
  if (num === 1) return '1 Download';
  return `${num} Downloads`;
};

export const incrementFreeAppDownload = async (id: string) => {
  const existingApp = memoryFreeApps.find(a => a.id === id);
  if (!existingApp) return;

  let currentNum = 0;
  if (typeof existingApp.downloadsCount === 'number') {
    currentNum = existingApp.downloadsCount;
  } else if (typeof existingApp.downloadsCount === 'string') {
    const parsed = parseInt(String(existingApp.downloadsCount).replace(/[^0-9]/g, ''), 10);
    currentNum = isNaN(parsed) ? 0 : parsed;
  }

  const newCount = currentNum + 1;
  const updatedApp = { ...existingApp, downloadsCount: newCount };
  memoryFreeApps = memoryFreeApps.map(a => a.id === id ? updatedApp : a);
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(memoryFreeApps));
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    await setDoc(doc(db, 'free_apps', id), sanitizeFirestoreData(updatedApp), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `free_apps/${id}`);
  }
};

export const rateFreeApp = async (id: string, userRating: number) => {
  const existingApp = memoryFreeApps.find(a => a.id === id);
  if (!existingApp) return;

  const currentRating = typeof existingApp.rating === 'number' && existingApp.rating > 0 ? existingApp.rating : userRating;
  const currentCount = existingApp.ratingsCount || (existingApp.rating ? 1 : 0);
  const newCount = currentCount + 1;
  const newRating = Number(((currentRating * (newCount - 1) + userRating) / newCount).toFixed(1));

  const updatedApp = {
    ...existingApp,
    rating: newRating,
    ratingsCount: newCount
  };

  memoryFreeApps = memoryFreeApps.map(a => a.id === id ? updatedApp : a);
  safeSetItem(LOCAL_STORAGE_KEYS.FREE_APPS, JSON.stringify(memoryFreeApps));
  notifyStorageChange(LOCAL_STORAGE_KEYS.FREE_APPS);

  try {
    await setDoc(doc(db, 'free_apps', id), sanitizeFirestoreData(updatedApp), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `free_apps/${id}`);
  }
};

// Start Firestore Sync immediately
if (typeof window !== 'undefined') {
  initFirestoreSync();
}

// ---------------- PRODUCTS ----------------

export const getProducts = (): Product[] => {
  return memoryProducts;
};

export const saveProducts = async (products: Product[]) => {
  memoryProducts = products;
  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    // Chunk writes in batches of 400 to respect Firestore 500 limits
    for (let i = 0; i < products.length; i += 400) {
      const chunk = products.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((p) => {
        batch.set(doc(db, 'products', p.id), sanitizeFirestoreData(p));
      });
      await batch.commit();
    }
  } catch (error) {
    console.error('Error saving products to Firestore:', error);
  }
};

export const saveProduct = async (product: Product): Promise<Product> => {
  const existingIdx = memoryProducts.findIndex((p) => p.id === product.id);
  const updatedProduct: Product = {
    ...product,
    createdAt: product.createdAt || new Date().toISOString()
  };

  if (existingIdx >= 0) {
    memoryProducts[existingIdx] = updatedProduct;
  } else {
    memoryProducts = [updatedProduct, ...memoryProducts];
  }

  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(memoryProducts));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    await setDoc(doc(db, 'products', updatedProduct.id), sanitizeFirestoreData(updatedProduct), { merge: true });
  } catch (error) {
    console.error('Error saving product to Firestore:', error);
  }

  return updatedProduct;
};

export const addProduct = async (productData: Omit<Product, 'id' | 'createdAt'>): Promise<Product> => {
  const newProduct: Product = {
    ...productData,
    id: 'prod-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString(),
    salesCount: 0
  };

  memoryProducts = [newProduct, ...memoryProducts];
  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(memoryProducts));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    await setDoc(doc(db, 'products', newProduct.id), sanitizeFirestoreData(newProduct));
  } catch (error) {
    console.error('Error saving new product to Firestore:', error);
  }

  return newProduct;
};

export const updateProduct = async (id: string, updatedData: Partial<Product>) => {
  const existingProduct = memoryProducts.find(p => p.id === id);
  if (!existingProduct) return;

  const updatedProduct = { ...existingProduct, ...updatedData };
  memoryProducts = memoryProducts.map(p => p.id === id ? updatedProduct : p);
  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(memoryProducts));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    await setDoc(doc(db, 'products', id), sanitizeFirestoreData(updatedProduct), { merge: true });
  } catch (error) {
    console.error('Error updating product in Firestore:', error);
  }
};

export const deleteProduct = async (id: string) => {
  memoryProducts = memoryProducts.filter(p => p.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(memoryProducts));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    console.error('Error deleting product from Firestore:', error);
  }
};

export const deleteProducts = async (ids: string[]) => {
  const set = new Set(ids);
  memoryProducts = memoryProducts.filter(p => !set.has(p.id));
  safeSetItem(LOCAL_STORAGE_KEYS.PRODUCTS, JSON.stringify(memoryProducts));
  notifyStorageChange(LOCAL_STORAGE_KEYS.PRODUCTS);

  try {
    for (let i = 0; i < ids.length; i += 400) {
      const chunk = ids.slice(i, i + 400);
      const batch = writeBatch(db);
      chunk.forEach((id) => {
        batch.delete(doc(db, 'products', id));
      });
      await batch.commit();
    }
  } catch (error) {
    console.error('Error batch deleting products from Firestore:', error);
  }
};

export const generateBulkProducts = async (count: number = 500) => {
  const sampleCategories: CategoryType[] = ['Course', 'Software', 'eBook', 'Resource', 'Gadget'];
  const sampleNames = [
    'Complete Python Automation & AI Agent Development',
    'Advanced Graphic Design Masterclass Pro Pack',
    'Canva Pro Lifetime Direct Team Invite Activation',
    'YouTube Automation & Content Monetization Guide',
    'TWS Wireless ANC Bluetooth Headset High Bass',
    'React 19 & Next.js 15 Master Course 2026',
    'Windows 11 Enterprise Key Bundle',
    'CapCut Pro Template Assets Pack',
    'E-Commerce Dropshipping Bangla Guide Book',
    'Portable Smart Handheld Mini Thermal Printer'
  ];

  const newItems: Product[] = [];
  for (let i = 1; i <= count; i++) {
    const cat = sampleCategories[i % sampleCategories.length];
    const nameIndex = i % sampleNames.length;
    const isGadget = cat === 'Gadget';
    newItems.push({
      id: `bulk-prod-${i}-${Date.now()}`,
      name: `${sampleNames[nameIndex]} #${i}`,
      category: cat,
      price: Math.floor(Math.random() * 800) + 99,
      regularPrice: Math.floor(Math.random() * 2000) + 1200,
      image: isGadget
        ? 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80'
        : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80',
      driveLink: isGadget ? undefined : `https://drive.google.com/drive/folders/digital-guru-bulk-item-${i}`,
      description: `This is a premium level ${cat} product. 100% verified on the Quickify platform with guaranteed real-time access.`,
      isActive: true,
      createdAt: new Date().toISOString(),
      salesCount: Math.floor(Math.random() * 100)
    });
  }

  saveProducts([...memoryProducts, ...newItems]);
  return memoryProducts.length;
};

// ---------------- BANNERS ----------------

export const getBanners = (): Banner[] => {
  return memoryBanners;
};

export const saveBanners = async (banners: Banner[]) => {
  memoryBanners = banners;
  safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(banners));
  notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);

  try {
    const batch = writeBatch(db);
    banners.forEach((b) => {
      batch.set(doc(db, 'banners', b.id), sanitizeFirestoreData(b));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'banners');
  }
};

export const addBanner = async (bannerData: Omit<Banner, 'id' | 'createdAt'>): Promise<Banner> => {
  const newBanner: Banner = {
    ...bannerData,
    id: 'banner-' + Date.now(),
    createdAt: new Date().toISOString()
  };

  memoryBanners = [newBanner, ...memoryBanners];
  safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(memoryBanners));
  notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);

  try {
    await setDoc(doc(db, 'banners', newBanner.id), sanitizeFirestoreData(newBanner));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `banners/${newBanner.id}`);
  }

  return newBanner;
};

export const updateBanner = async (updated: Banner) => {
  memoryBanners = memoryBanners.map(b => b.id === updated.id ? updated : b);
  safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(memoryBanners));
  notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);

  try {
    await setDoc(doc(db, 'banners', updated.id), sanitizeFirestoreData(updated), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `banners/${updated.id}`);
  }
};

export const toggleBannerActive = async (id: string) => {
  const banner = memoryBanners.find(b => b.id === id);
  if (banner) {
    await updateBanner({ ...banner, isActive: !banner.isActive });
  }
};

export const deleteBanner = async (id: string) => {
  memoryBanners = memoryBanners.filter(b => b.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(memoryBanners));
  notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);

  try {
    await deleteDoc(doc(db, 'banners', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${id}`);
  }
};

export const deleteBanners = async (ids: string[]) => {
  const set = new Set(ids);
  memoryBanners = memoryBanners.filter(b => !set.has(b.id));
  safeSetItem(LOCAL_STORAGE_KEYS.BANNERS, JSON.stringify(memoryBanners));
  notifyStorageChange(LOCAL_STORAGE_KEYS.BANNERS);

  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.delete(doc(db, 'banners', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'banners');
  }
};

// ---------------- ORDERS ----------------

export const getOrders = (): Order[] => {
  return memoryOrders;
};

export const saveOrders = async (orders: Order[]) => {
  memoryOrders = orders;
  safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);

  try {
    const batch = writeBatch(db);
    orders.forEach((o) => {
      batch.set(doc(db, 'orders', o.id), sanitizeFirestoreData(o));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'orders');
  }
};

export const createOrder = async (orderData: Omit<Order, 'id' | 'createdAt' | 'status'>): Promise<Order> => {
  const settings = getSettings();
  const rawTrx = (orderData.transactionId || '').trim().toUpperCase();
  const isDigital = orderData.orderType === 'BUY_NOW' || !orderData.orderType;

  // 1. STRICTURE: Prevent duplicate TrxID reuse for Confirm Pay / Order Submission
  if (rawTrx && rawTrx !== 'COD') {
    const existingDuplicateOrder = memoryOrders.find(
      o => o.transactionId && o.transactionId.trim().toUpperCase() === rawTrx
    );
    if (existingDuplicateOrder) {
      throw new Error(
        `এই Transaction ID (${rawTrx}) টি ইতিমধ্যে অর্ডার #${existingDuplicateOrder.id}-এ ব্যবহার করা হয়েছে! একই TrxID দিয়ে একাধিকবার অর্ডার বা পেমেন্ট কনফার্ম করা যাবে না। অনুগ্রহ করে নতুন পেমেন্ট সম্পন্ন করে সঠিক TrxID প্রদান করুন।`
      );
    }
  }

  let initialStatus: Order['status'] = 'Pending';
  let initialDriveLink = undefined;
  let initialDeliveryDetails = undefined;
  let isAutoDelivered = false;

  // 2. STRICTURE: Verify ONLY if a genuine matching SMS transaction exists in the system
  // If wrong or fake TrxID is provided, status remains 'Pending' and NO driveLink or delivery credentials will be assigned.
  if (isDigital && settings.autoSmsVerificationEnabled && rawTrx && rawTrx !== 'COD') {
    // Check if there is an UNMATCHED incoming SMS transaction matching the TrxID exactly
    const matchingSms = memorySmsTransactions.find(t => 
      t.trxId && 
      t.trxId.toUpperCase() === rawTrx && 
      (t.status !== 'matched' || !t.matchedOrderId)
    );

    // Strictly verify ONLY if matching genuine SMS exists in system
    if (matchingSms) {
      initialStatus = 'Verified';
      isAutoDelivered = true;

      // Find product to assign driveLink / delivery credentials
      const product = memoryProducts.find(p => p.id === orderData.productId || p.name === orderData.productName);
      if (product) {
        if (product.deliveryItems && product.deliveryItems.length > 0) {
          const nextDeliveryAccount = product.deliveryItems[0];
          initialDriveLink = nextDeliveryAccount;
          initialDeliveryDetails = product.deliveryDetails || undefined;

          const reuseLimit = Math.max(1, product.itemReuseLimit || 1);
          const currentCount = (product.currentItemUseCount || 0) + 1;

          let remainingQueue = product.deliveryItems;
          let nextUseCount = currentCount;

          if (currentCount >= reuseLimit) {
            remainingQueue = product.deliveryItems.slice(1);
            nextUseCount = 0;
          }

          const isStillInStock = remainingQueue.length > 0;
          updateProduct(product.id, {
            deliveryItems: remainingQueue,
            driveLink: remainingQueue[0] || '',
            currentItemUseCount: nextUseCount,
            isActive: isStillInStock ? product.isActive : false,
          }).catch(console.error);
        } else {
          initialDriveLink = product.driveLink || undefined;
          initialDeliveryDetails = product.deliveryDetails || undefined;
        }
      }
    }
  }

  const newOrder: Order = {
    ...orderData,
    id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
    status: initialStatus,
    driveLink: initialDriveLink,
    deliveryDetails: initialDeliveryDetails,
    verifiedAt: isAutoDelivered ? new Date().toISOString() : undefined,
    createdAt: new Date().toISOString()
  };

  memoryOrders = [newOrder, ...memoryOrders];
  safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
  notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);

  const cleanPhone = (newOrder.whatsapp || newOrder.senderPhone || '').replace(/[^0-9+]/g, '').trim();
  const cleanEmail = (newOrder.gmail || '').trim().toLowerCase();
  const customerKey = cleanPhone || cleanEmail || newOrder.name.toLowerCase().trim();

  const existingSheetIndex = memoryCustomerSheets.findIndex(r => 
    r.id === customerKey || 
    (cleanPhone && r.whatsapp.replace(/[^0-9+]/g, '').includes(cleanPhone)) || 
    (cleanEmail && r.email.toLowerCase() === cleanEmail)
  );

  let updatedSheetRecord: CustomerSheetRecord;
  if (existingSheetIndex !== -1) {
    const existing = memoryCustomerSheets[existingSheetIndex];
    const newProds = existing.productNames ? [...existing.productNames] : [];
    if (newOrder.productName && !newProds.includes(newOrder.productName)) {
      newProds.push(newOrder.productName);
    }
    updatedSheetRecord = {
      ...existing,
      name: newOrder.name || existing.name,
      whatsapp: cleanPhone || existing.whatsapp,
      email: newOrder.gmail || existing.email,
      paymentNumber: newOrder.senderPhone || existing.paymentNumber,
      paymentMethod: newOrder.paymentMethod || existing.paymentMethod,
      productNames: newProds,
      totalOrders: (existing.totalOrders || 1) + 1,
      totalSpent: (existing.totalSpent || 0) + (newOrder.price || 0),
      lastActive: newOrder.createdAt || new Date().toISOString(),
      sources: existing.sources.includes('Checkout Order') ? existing.sources : [...existing.sources, 'Checkout Order']
    };
    memoryCustomerSheets[existingSheetIndex] = updatedSheetRecord;
  } else {
    updatedSheetRecord = {
      id: customerKey || 'cs-' + Date.now(),
      name: newOrder.name || 'Customer',
      whatsapp: cleanPhone || newOrder.whatsapp || newOrder.senderPhone || '',
      email: newOrder.gmail || '',
      paymentNumber: newOrder.senderPhone || newOrder.whatsapp || '',
      paymentMethod: newOrder.paymentMethod || 'bKash',
      productNames: [newOrder.productName].filter(Boolean),
      totalOrders: 1,
      totalSpent: newOrder.price || 0,
      lastActive: newOrder.createdAt || new Date().toISOString(),
      createdAt: newOrder.createdAt || new Date().toISOString(),
      sources: ['Checkout Order']
    };
    memoryCustomerSheets = [updatedSheetRecord, ...memoryCustomerSheets];
  }

  safeSetItem(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS, JSON.stringify(memoryCustomerSheets));
  notifyStorageChange(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS);
  setDoc(doc(db, 'customer_sheets', updatedSheetRecord.id), sanitizeFirestoreData(updatedSheetRecord)).catch(console.error);

  // If SMS matched, mark SMS record as matched to prevent reuse by another order
  if (isAutoDelivered && rawTrx) {
    const smsIdx = memorySmsTransactions.findIndex(t => 
      t.trxId && t.trxId.toUpperCase() === rawTrx && (t.status !== 'matched' || !t.matchedOrderId)
    );
    if (smsIdx !== -1) {
      memorySmsTransactions[smsIdx] = {
        ...memorySmsTransactions[smsIdx],
        status: 'matched',
        matchedOrderId: newOrder.id
      };
      safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(memorySmsTransactions));
      notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);
      setDoc(doc(db, 'sms_transactions', memorySmsTransactions[smsIdx].id), sanitizeFirestoreData(memorySmsTransactions[smsIdx]), { merge: true }).catch(console.error);
    }
  }

  try {
    await setDoc(doc(db, 'orders', newOrder.id), sanitizeFirestoreData(newOrder));
    if (newOrder.couponCode) {
      incrementCouponUsage(newOrder.couponCode).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${newOrder.id}`);
  }

  // If Pathao is enabled and clientId is configured, auto-push to Pathao Courier for orders
  if (settings.pathaoSettings?.enabled && settings.pathaoSettings?.clientId) {
    (async () => {
      const pathaoCreds = settings.pathaoSettings;
      const requestPayload = {
        store_id: Number(pathaoCreds.storeId || 1),
        merchant_order_id: String(newOrder.id),
        recipient_name: String(newOrder.name || 'Customer'),
        recipient_phone: String(newOrder.whatsapp || newOrder.senderPhone || ''),
        recipient_address: String(newOrder.address || 'Bangladesh'),
        recipient_city: 1,
        recipient_zone: 1,
        delivery_type: 1,
        item_type: 2,
        special_instruction: 'Quickify Order Automation',
        item_quantity: 1,
        item_weight: 0.5,
        amount_to_collect: Number(newOrder.price || 0),
        item_description: String(newOrder.productName || 'Ecommerce Item')
      };

      try {
        const resp = await fetch('/api/pathao/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            credentials: {
              clientId: pathaoCreds.clientId,
              clientSecret: pathaoCreds.clientSecret,
              username: pathaoCreds.username,
              password: pathaoCreds.password,
              storeId: pathaoCreds.storeId,
              environment: pathaoCreds.environment || 'production'
            },
            order: requestPayload
          })
        });
        const pathaoData = await resp.json().catch(() => ({}));
        const currentSettings = getSettings();
        const existingLogs = currentSettings.pathaoLogs || [];

        if (resp.ok && pathaoData.success) {
          const updatedOrder = {
            ...newOrder,
            pathaoConsignmentId: pathaoData.consignmentId,
            pathaoTrackingCode: pathaoData.trackingCode,
            pathaoStatus: 'Pending'
          };
          const idx = memoryOrders.findIndex(o => o.id === newOrder.id);
          if (idx !== -1) {
            memoryOrders[idx] = updatedOrder;
            safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
            notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);
            setDoc(doc(db, 'orders', newOrder.id), sanitizeFirestoreData(updatedOrder), { merge: true }).catch(() => {});
          }

          const newLog = {
            id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
            orderId: newOrder.id,
            customerName: newOrder.name || 'Customer',
            phone: newOrder.whatsapp || newOrder.senderPhone || '',
            amount: newOrder.price || 0,
            status: 'success' as const,
            consignmentId: pathaoData.consignmentId,
            trackingCode: pathaoData.trackingCode,
            requestPayload,
            responsePayload: pathaoData,
            createdAt: new Date().toISOString()
          };

          saveSettings({
            ...currentSettings,
            pathaoLogs: [newLog, ...existingLogs]
          });
        } else {
          const errMessage = pathaoData.error || pathaoData.message || 'Failed to create order in Pathao';
          const newLog = {
            id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
            orderId: newOrder.id,
            customerName: newOrder.name || 'Customer',
            phone: newOrder.whatsapp || newOrder.senderPhone || '',
            amount: newOrder.price || 0,
            status: 'failed' as const,
            errorMessage: errMessage,
            requestPayload,
            responsePayload: pathaoData,
            createdAt: new Date().toISOString()
          };

          saveSettings({
            ...currentSettings,
            pathaoLogs: [newLog, ...existingLogs]
          });
        }
      } catch (err: any) {
        console.warn('[Pathao Auto-Push Notice]:', err);
        const currentSettings = getSettings();
        const existingLogs = currentSettings.pathaoLogs || [];
        const errMessage = err?.message || 'Network error during Pathao auto-push';
        const newLog = {
          id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
          orderId: newOrder.id,
          customerName: newOrder.name || 'Customer',
          phone: newOrder.whatsapp || newOrder.senderPhone || '',
          amount: newOrder.price || 0,
          status: 'failed' as const,
          errorMessage: errMessage,
          requestPayload,
          responsePayload: { error: errMessage },
          createdAt: new Date().toISOString()
        };
        saveSettings({
          ...currentSettings,
          pathaoLogs: [newLog, ...existingLogs]
        });
      }
    })();
  }

  return newOrder;
};

export const pushOrderToPathaoManually = async (orderId: string): Promise<{ success: boolean; error?: string }> => {
  const settings = getSettings();
  if (!settings.pathaoSettings?.enabled || !settings.pathaoSettings?.clientId) {
    return { success: false, error: 'পাঠাও সেটিংস এনাবল করা নেই অথবা ক্লায়েন্ট আইডি দেওয়া নেই।' };
  }
  const order = memoryOrders.find(o => o.id === orderId);
  if (!order) {
    return { success: false, error: 'অর্ডার পাওয়া যায়নি।' };
  }

  const pathaoCreds = settings.pathaoSettings;
  const requestPayload = {
    store_id: Number(pathaoCreds.storeId || 1),
    merchant_order_id: String(order.id),
    recipient_name: String(order.name || 'Customer'),
    recipient_phone: String(order.whatsapp || order.senderPhone || ''),
    recipient_address: String(order.address || 'Bangladesh'),
    recipient_city: 1,
    recipient_zone: 1,
    delivery_type: 1,
    item_type: 2,
    special_instruction: 'Manual Quickify Order Push',
    item_quantity: 1,
    item_weight: 0.5,
    amount_to_collect: Number(order.price || 0),
    item_description: String(order.productName || 'Ecommerce Item')
  };

  try {
    const resp = await fetch('/api/pathao/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        credentials: {
          clientId: pathaoCreds.clientId,
          clientSecret: pathaoCreds.clientSecret,
          username: pathaoCreds.username,
          password: pathaoCreds.password,
          storeId: pathaoCreds.storeId,
          environment: pathaoCreds.environment || 'production'
        },
        order: requestPayload
      })
    });
    const pathaoData = await resp.json().catch(() => ({}));
    const currentSettings = getSettings();
    const existingLogs = currentSettings.pathaoLogs || [];

    if (resp.ok && pathaoData.success) {
      const updatedOrder = {
        ...order,
        pathaoConsignmentId: pathaoData.consignmentId,
        pathaoTrackingCode: pathaoData.trackingCode,
        pathaoStatus: 'Pending'
      };
      const idx = memoryOrders.findIndex(o => o.id === order.id);
      if (idx !== -1) {
        memoryOrders[idx] = updatedOrder;
        safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
        notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);
        setDoc(doc(db, 'orders', order.id), sanitizeFirestoreData(updatedOrder), { merge: true }).catch(() => {});
      }

      const newLog = {
        id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
        orderId: order.id,
        customerName: order.name || 'Customer',
        phone: order.whatsapp || order.senderPhone || '',
        amount: order.price || 0,
        status: 'success' as const,
        consignmentId: pathaoData.consignmentId,
        trackingCode: pathaoData.trackingCode,
        requestPayload,
        responsePayload: pathaoData,
        createdAt: new Date().toISOString()
      };

      saveSettings({
        ...currentSettings,
        pathaoLogs: [newLog, ...existingLogs]
      });
      return { success: true };
    } else {
      const errMessage = pathaoData.error || pathaoData.message || 'Failed to create order in Pathao';
      const newLog = {
        id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
        orderId: order.id,
        customerName: order.name || 'Customer',
        phone: order.whatsapp || order.senderPhone || '',
        amount: order.price || 0,
        status: 'failed' as const,
        errorMessage: errMessage,
        requestPayload,
        responsePayload: pathaoData,
        createdAt: new Date().toISOString()
      };

      saveSettings({
        ...currentSettings,
        pathaoLogs: [newLog, ...existingLogs]
      });
      return { success: false, error: errMessage };
    }
  } catch (err: any) {
    const currentSettings = getSettings();
    const existingLogs = currentSettings.pathaoLogs || [];
    const errMessage = err?.message || 'Network error during Pathao manual push';
    const newLog = {
      id: 'log-' + Date.now() + '-' + Math.floor(Math.random()*1000),
      orderId: order.id,
      customerName: order.name || 'Customer',
      phone: order.whatsapp || order.senderPhone || '',
      amount: order.price || 0,
      status: 'failed' as const,
      errorMessage: errMessage,
      requestPayload,
      responsePayload: { error: errMessage },
      createdAt: new Date().toISOString()
    };
    saveSettings({
      ...currentSettings,
      pathaoLogs: [newLog, ...existingLogs]
    });
    return { success: false, error: errMessage };
  }
};

export const recheckOrderVerification = async (orderId: string): Promise<Order | null> => {
  const existingOrder = memoryOrders.find(o => o.id === orderId);
  if (!existingOrder) return null;

  if (existingOrder.status === 'Verified') {
    return existingOrder;
  }

  const rawTrx = (existingOrder.transactionId || '').trim().toUpperCase();
  if (!rawTrx || rawTrx === 'COD') return existingOrder;

  // Check if any matching UNMATCHED SMS has arrived in the meantime
  const matchingSms = memorySmsTransactions.find(t => 
    t.trxId && 
    t.trxId.toUpperCase() === rawTrx && 
    (t.status !== 'matched' || t.matchedOrderId === orderId)
  );

  // If wrong TrxID or SMS has not arrived, do NOT verify
  if (!matchingSms) {
    return existingOrder;
  }

  // Update order to Verified & assign delivery item/Drive link
  await updateOrderStatus(orderId, 'Verified');

  // Update matching SMS record
  const smsIdx = memorySmsTransactions.findIndex(t => t.id === matchingSms.id);
  if (smsIdx !== -1) {
    memorySmsTransactions[smsIdx] = {
      ...memorySmsTransactions[smsIdx],
      status: 'matched',
      matchedOrderId: orderId
    };
    safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(memorySmsTransactions));
    notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);
    setDoc(doc(db, 'sms_transactions', memorySmsTransactions[smsIdx].id), sanitizeFirestoreData(memorySmsTransactions[smsIdx]), { merge: true }).catch(console.error);
  }

  const updated = memoryOrders.find(o => o.id === orderId) || null;
  return updated;
};

export const updateOrderStatus = async (id: string, status: Order['status']) => {
  const existingOrder = memoryOrders.find(o => o.id === id);
  if (!existingOrder) return;

  let assignedDriveLink = existingOrder.driveLink;
  let assignedDeliveryDetails = existingOrder.deliveryDetails;

  // Assign product delivery item/account or link upon Admin confirmation/verification
  if (status === 'Verified' && !existingOrder.driveLink) {
    const product = memoryProducts.find(p => p.id === existingOrder.productId || p.name === existingOrder.productName);
    if (product) {
      if (product.deliveryItems && product.deliveryItems.length > 0) {
        const nextDeliveryAccount = product.deliveryItems[0];
        assignedDriveLink = nextDeliveryAccount;
        assignedDeliveryDetails = product.deliveryDetails || undefined;

        const reuseLimit = Math.max(1, product.itemReuseLimit || 1);
        const currentCount = (product.currentItemUseCount || 0) + 1;

        let remainingQueue = product.deliveryItems;
        let nextUseCount = currentCount;

        if (currentCount >= reuseLimit) {
          remainingQueue = product.deliveryItems.slice(1);
          nextUseCount = 0;
        }

        const isStillInStock = remainingQueue.length > 0;

        try {
          await updateProduct(product.id, {
            deliveryItems: remainingQueue,
            driveLink: remainingQueue[0] || '',
            currentItemUseCount: nextUseCount,
            isActive: isStillInStock ? product.isActive : false,
          });
        } catch (updateErr) {
          console.error('Error updating product delivery queue on order verification:', updateErr);
        }
      } else {
        assignedDriveLink = product.driveLink || undefined;
        assignedDeliveryDetails = product.deliveryDetails || undefined;
      }
    }
  }

  const updatedOrder = {
    ...existingOrder,
    status,
    driveLink: assignedDriveLink,
    deliveryDetails: assignedDeliveryDetails,
    verifiedAt: status === 'Verified' ? (existingOrder.verifiedAt || new Date().toISOString()) : existingOrder.verifiedAt
  };

  memoryOrders = memoryOrders.map(o => o.id === id ? updatedOrder : o);
  safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
  notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);

  try {
    await setDoc(doc(db, 'orders', id), sanitizeFirestoreData(updatedOrder), { merge: true });

    // If order was verified and it is for VIP Membership, automatically activate VIP status
    if (status === 'Verified') {
      const isVipOrder = existingOrder.productId === 'prod-vip-membership' || 
        existingOrder.productName?.toLowerCase().includes('vip');
      if (isVipOrder && existingOrder.gmail) {
        addOrActivateVipMember({
          email: existingOrder.gmail,
          name: existingOrder.name,
          phone: existingOrder.whatsapp || existingOrder.senderPhone,
          orderId: existingOrder.id,
          notes: `Auto-activated from order verification #${existingOrder.id}`
        }).catch(err => console.error('Error auto-activating VIP:', err));
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
  }
};

export const deleteOrder = async (id: string) => {
  memoryOrders = memoryOrders.filter(o => o.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
  notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);

  try {
    await deleteDoc(doc(db, 'orders', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${id}`);
  }
};

export const deleteOrders = async (ids: string[]) => {
  const set = new Set(ids);
  memoryOrders = memoryOrders.filter(o => !set.has(o.id));
  safeSetItem(LOCAL_STORAGE_KEYS.ORDERS, JSON.stringify(memoryOrders));
  notifyStorageChange(LOCAL_STORAGE_KEYS.ORDERS);

  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.delete(doc(db, 'orders', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'orders');
  }
};

// ---------------- CUSTOMER SHEETS ----------------

export const getCustomerSheets = (): CustomerSheetRecord[] => {
  return memoryCustomerSheets;
};

export const saveCustomerSheets = async (records: CustomerSheetRecord[]) => {
  memoryCustomerSheets = records;
  safeSetItem(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS, JSON.stringify(records));
  notifyStorageChange(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS);

  try {
    const batch = writeBatch(db);
    records.slice(0, 300).forEach((r) => {
      batch.set(doc(db, 'customer_sheets', r.id), sanitizeFirestoreData(r));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'customer_sheets');
  }
};

export const deleteCustomerSheetRecord = async (id: string) => {
  memoryCustomerSheets = memoryCustomerSheets.filter(r => r.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS, JSON.stringify(memoryCustomerSheets));
  notifyStorageChange(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS);

  try {
    await deleteDoc(doc(db, 'customer_sheets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `customer_sheets/${id}`);
  }
};

export const deleteCustomerSheetRecords = async (ids: string[]) => {
  const set = new Set(ids);
  memoryCustomerSheets = memoryCustomerSheets.filter(r => !set.has(r.id));
  safeSetItem(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS, JSON.stringify(memoryCustomerSheets));
  notifyStorageChange(LOCAL_STORAGE_KEYS.CUSTOMER_SHEETS);

  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.delete(doc(db, 'customer_sheets', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'customer_sheets');
  }
};

// ---------------- SETTINGS ----------------

export const getSettings = (): SiteSettings => {
  return memorySettings;
};

export const saveSettings = async (settings: SiteSettings) => {
  const prevPin = memorySettings?.adminPin;
  memorySettings = cleanSiteSettings(settings);
  safeSetItem(LOCAL_STORAGE_KEYS.SETTINGS, JSON.stringify(memorySettings));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SETTINGS);

  try {
    await setDoc(doc(db, 'settings', 'global'), sanitizeFirestoreData(memorySettings));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/global');
  }

  // Sync settings with server-side store.json using verified Admin auth headers
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;
      }
    } catch {
      // Fallback to Admin PIN header
    }
    const authPin = prevPin || memorySettings.adminPin;
    if (authPin) {
      headers['X-Admin-Pin'] = authPin;
    }

    await fetch('/api/settings', {
      method: 'POST',
      headers,
      body: JSON.stringify(sanitizeFirestoreData(memorySettings))
    });
  } catch (err) {
    console.warn('[Storage] Failed to sync settings to server-side storage:', err);
  }
};

// ---------------- REVIEWS ----------------

export const getReviews = (): ProductReview[] => {
  return memoryReviews;
};

export const saveReviews = async (reviews: ProductReview[]) => {
  memoryReviews = reviews;
  safeSetItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  notifyStorageChange(LOCAL_STORAGE_KEYS.REVIEWS);

  try {
    const batch = writeBatch(db);
    reviews.forEach((r) => {
      batch.set(doc(db, 'reviews', r.id), sanitizeFirestoreData(r));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reviews');
  }
};

export const getReviewsForProduct = (productId: string): ProductReview[] => {
  const reviews = getReviews();
  return reviews.filter(r => r.productId === productId);
};

export const addReview = async (reviewData: Omit<ProductReview, 'id' | 'createdAt'>): Promise<ProductReview> => {
  const newReview: ProductReview = {
    ...reviewData,
    id: 'rev-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString(),
    verifiedPurchase: true
  };

  memoryReviews = [newReview, ...memoryReviews];
  safeSetItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(memoryReviews));
  notifyStorageChange(LOCAL_STORAGE_KEYS.REVIEWS);

  try {
    await setDoc(doc(db, 'reviews', newReview.id), sanitizeFirestoreData(newReview));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${newReview.id}`);
  }

  return newReview;
};

export const deleteReview = async (id: string) => {
  memoryReviews = memoryReviews.filter(r => r.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(memoryReviews));
  notifyStorageChange(LOCAL_STORAGE_KEYS.REVIEWS);

  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
  }
};

export const getProductRatingSummary = (productId: string) => {
  const reviews = getReviewsForProduct(productId);
  if (reviews.length === 0) {
    return { average: 5.0, count: 0 };
  }
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  const average = Number((total / reviews.length).toFixed(1));
  return { average, count: reviews.length };
};

// ---------------- COUPONS ----------------

export const getCoupons = (): Coupon[] => {
  return memoryCoupons;
};

export const saveCoupons = async (coupons: Coupon[]) => {
  memoryCoupons = coupons;
  safeSetItem(LOCAL_STORAGE_KEYS.COUPONS, JSON.stringify(coupons));
  notifyStorageChange(LOCAL_STORAGE_KEYS.COUPONS);

  try {
    const batch = writeBatch(db);
    coupons.forEach((c) => {
      batch.set(doc(db, 'coupons', c.id), sanitizeFirestoreData(c));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'coupons');
  }
};

export const addCoupon = async (couponData: Omit<Coupon, 'id' | 'createdAt' | 'usedCount'>): Promise<Coupon> => {
  const newCoupon: Coupon = {
    ...couponData,
    code: couponData.code.trim().toUpperCase(),
    id: 'coup-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString(),
    usedCount: 0
  };

  memoryCoupons = [newCoupon, ...memoryCoupons];
  safeSetItem(LOCAL_STORAGE_KEYS.COUPONS, JSON.stringify(memoryCoupons));
  notifyStorageChange(LOCAL_STORAGE_KEYS.COUPONS);

  try {
    await setDoc(doc(db, 'coupons', newCoupon.id), sanitizeFirestoreData(newCoupon));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `coupons/${newCoupon.id}`);
  }

  return newCoupon;
};

export const updateCoupon = async (id: string, updatedData: Partial<Coupon>) => {
  const existing = memoryCoupons.find(c => c.id === id);
  if (!existing) return;

  const updated = { ...existing, ...updatedData };
  if (updated.code) {
    updated.code = updated.code.trim().toUpperCase();
  }

  memoryCoupons = memoryCoupons.map(c => c.id === id ? updated : c);
  safeSetItem(LOCAL_STORAGE_KEYS.COUPONS, JSON.stringify(memoryCoupons));
  notifyStorageChange(LOCAL_STORAGE_KEYS.COUPONS);

  try {
    await setDoc(doc(db, 'coupons', id), sanitizeFirestoreData(updated), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coupons/${id}`);
  }
};

export const deleteCoupon = async (id: string) => {
  memoryCoupons = memoryCoupons.filter(c => c.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.COUPONS, JSON.stringify(memoryCoupons));
  notifyStorageChange(LOCAL_STORAGE_KEYS.COUPONS);

  try {
    await deleteDoc(doc(db, 'coupons', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${id}`);
  }
};

export interface ValidateCouponResult {
  valid: boolean;
  message: string;
  discountAmount: number;
  coupon?: Coupon;
}

export const validateCoupon = (inputCode: string, subtotal: number): ValidateCouponResult => {
  const code = inputCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, message: 'অনুগ্রহ করে একটি কুপন কোড লিখুন', discountAmount: 0 };
  }

  const coupons = getCoupons();
  const found = coupons.find(c => c.code === code);

  if (!found) {
    return { valid: false, message: 'দুঃখিত, কুপন কোডটি সঠিক নয়!', discountAmount: 0 };
  }

  if (!found.isActive) {
    return { valid: false, message: 'এই কুপন কোডটির মেয়াদ শেষ বা নিস্ক্রিয় রয়েছে', discountAmount: 0 };
  }

  if (found.minOrderAmount && subtotal < found.minOrderAmount) {
    return {
      valid: false,
      message: `এই কুপনটি ব্যবহার করতে সর্বনিম্ন ৳${found.minOrderAmount} টাকার কেনাকাটা প্রয়োজন`,
      discountAmount: 0
    };
  }

  let discount = 0;
  if (found.type === 'fixed') {
    discount = found.value;
  } else if (found.type === 'percentage') {
    discount = Math.round((subtotal * found.value) / 100);
    if (found.maxDiscount && discount > found.maxDiscount) {
      discount = found.maxDiscount;
    }
  }

  // Cap discount to subtotal
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    message: `অভিনন্দন! ৳${discount} ছাড় প্রয়োগ করা হয়েছে!`,
    discountAmount: discount,
    coupon: found
  };
};

export const incrementCouponUsage = async (couponCode: string) => {
  const code = couponCode.trim().toUpperCase();
  const coupons = getCoupons();
  const found = coupons.find(c => c.code === code);
  if (found) {
    await updateCoupon(found.id, { usedCount: (found.usedCount || 0) + 1 });
  }
};

// ---------------- LICENSES ----------------

export const getLicenses = (): License[] => {
  return memoryLicenses;
};

export const saveLicenses = async (licenses: License[]) => {
  memoryLicenses = licenses;
  safeSetItem(LOCAL_STORAGE_KEYS.LICENSES, JSON.stringify(licenses));
  safeSetItem('digital_guru_licenses_seeded_v3', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.LICENSES);

  try {
    const batch = writeBatch(db);
    licenses.forEach((l) => {
      batch.set(doc(db, 'licenses', l.id), sanitizeFirestoreData(l));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'licenses');
  }
};

export const addLicense = async (licenseData: Omit<License, 'id' | 'createdAt'>): Promise<License> => {
  const newLicense: License = {
    ...licenseData,
    id: 'lic-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString()
  };

  memoryLicenses = [newLicense, ...memoryLicenses];
  safeSetItem(LOCAL_STORAGE_KEYS.LICENSES, JSON.stringify(memoryLicenses));
  safeSetItem('digital_guru_licenses_seeded_v3', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.LICENSES);

  try {
    await setDoc(doc(db, 'licenses', newLicense.id), sanitizeFirestoreData(newLicense));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `licenses/${newLicense.id}`);
  }

  return newLicense;
};

export const updateLicense = async (id: string, updatedData: Partial<License>) => {
  const existing = memoryLicenses.find(l => l.id === id);
  if (!existing) return;

  const updated = { ...existing, ...updatedData };
  memoryLicenses = memoryLicenses.map(l => l.id === id ? updated : l);
  safeSetItem(LOCAL_STORAGE_KEYS.LICENSES, JSON.stringify(memoryLicenses));
  notifyStorageChange(LOCAL_STORAGE_KEYS.LICENSES);

  try {
    await setDoc(doc(db, 'licenses', id), sanitizeFirestoreData(updated), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `licenses/${id}`);
  }
};

export const deleteLicense = async (id: string) => {
  memoryLicenses = memoryLicenses.filter(l => l.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.LICENSES, JSON.stringify(memoryLicenses));
  safeSetItem('digital_guru_licenses_seeded_v3', 'true');
  notifyStorageChange(LOCAL_STORAGE_KEYS.LICENSES);

  try {
    await deleteDoc(doc(db, 'licenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `licenses/${id}`);
  }
};

// ---------------- SMS TRANSACTIONS ----------------

export const getSmsTransactions = (): SmsTransaction[] => {
  return memorySmsTransactions;
};

export const saveSmsTransactions = async (list: SmsTransaction[]) => {
  memorySmsTransactions = list;
  safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(list));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);

  try {
    const batch = writeBatch(db);
    list.slice(0, 100).forEach((sms) => {
      batch.set(doc(db, 'sms_transactions', sms.id), sanitizeFirestoreData(sms));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sms_transactions');
  }
};

export const addSmsTransaction = async (data: Omit<SmsTransaction, 'id' | 'receivedAt'>): Promise<SmsTransaction> => {
  const newSms: SmsTransaction = {
    ...data,
    id: 'sms-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    receivedAt: new Date().toISOString()
  };

  memorySmsTransactions = [newSms, ...memorySmsTransactions];
  safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(memorySmsTransactions));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);

  try {
    await setDoc(doc(db, 'sms_transactions', newSms.id), sanitizeFirestoreData(newSms));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sms_transactions/${newSms.id}`);
  }

  return newSms;
};

export const deleteSmsTransaction = async (id: string) => {
  memorySmsTransactions = memorySmsTransactions.filter(s => s.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(memorySmsTransactions));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);

  try {
    await deleteDoc(doc(db, 'sms_transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sms_transactions/${id}`);
  }
};

export const deleteSmsTransactions = async (ids: string[]) => {
  const set = new Set(ids);
  memorySmsTransactions = memorySmsTransactions.filter(s => !set.has(s.id));
  safeSetItem(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS, JSON.stringify(memorySmsTransactions));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SMS_TRANSACTIONS);

  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.delete(doc(db, 'sms_transactions', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'sms_transactions');
  }
};

// ---------------- VIP MEMBERSHIP & UNLOCKING ----------------

export const getVipMembers = (): VipMember[] => {
  return memoryVipMembers;
};

export const getVipMemberByEmail = (email?: string | null): VipMember | undefined => {
  if (!email) return undefined;
  const normalized = email.trim().toLowerCase();
  return (memoryVipMembers || []).find((m) => m.email?.trim().toLowerCase() === normalized);
};

export const isUserVip = (email?: string | null, customList?: VipMember[]): boolean => {
  let normalized = email ? email.trim().toLowerCase() : '';
  if (!normalized && typeof window !== 'undefined') {
    try {
      normalized = localStorage.getItem('digitalguru_vip_verified_email')?.trim().toLowerCase() || '';
    } catch {
      // ignore storage error
    }
  }
  if (!normalized) return false;

  // Owner Admin is always VIP
  if (normalized === 'quickifyowner@gmail.com') return true;
  
  const list = customList && Array.isArray(customList) ? customList : (memoryVipMembers || []);
  const member = list.find((m) => m.email?.trim().toLowerCase() === normalized);
  if (!member || member.status !== 'active') return false;

  // If member has a yearly plan with validUntil, check expiry
  if (member.membershipType === 'Yearly' && member.validUntil) {
    const expiry = new Date(member.validUntil).getTime();
    if (Date.now() > expiry) return false;
  }

  return true;
};

/**
 * Checks if a product is lifetime unlocked for a VIP member.
 * As per requirement: Course, Resource and eBook are unlocked for VIP members.
 * Software and Gadget are not included (they require separate purchase).
 */
export const isProductUnlockedForVip = (product: Product, isVip: boolean): boolean => {
  if (!isVip) return false;
  return isProductVipEligible(product);
};

export const getVipUnlockedProducts = (allProducts?: Product[]): Product[] => {
  const list = allProducts && Array.isArray(allProducts) ? allProducts : memoryProducts;
  return list.filter((p) => p.isActive && isProductVipEligible(p));
};

export const addOrActivateVipMember = async (data: {
  email: string;
  name: string;
  phone?: string;
  orderId?: string;
  notes?: string;
  membershipType?: 'Lifetime' | 'Yearly';
  validUntil?: string;
}): Promise<VipMember> => {
  const normalizedEmail = data.email.trim().toLowerCase();
  const existing = memoryVipMembers.find((m) => m.email?.trim().toLowerCase() === normalizedEmail);

  // If yearly plan without specified validUntil, default to 1 year from now
  const membershipType = data.membershipType || existing?.membershipType || 'Yearly';
  const defaultYearlyExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const validUntil = data.validUntil || existing?.validUntil || (membershipType === 'Yearly' ? defaultYearlyExpiry : undefined);

  if (existing) {
    const updated: VipMember = {
      ...existing,
      status: 'active',
      name: data.name || existing.name,
      phone: data.phone || existing.phone,
      orderId: data.orderId || existing.orderId,
      membershipType,
      validUntil,
      notes: data.notes || existing.notes
    };
    memoryVipMembers = memoryVipMembers.map((m) => (m.id === existing.id ? updated : m));
    safeSetItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS, JSON.stringify(memoryVipMembers));
    notifyStorageChange(LOCAL_STORAGE_KEYS.VIP_MEMBERS);

    try {
      await setDoc(doc(db, 'vip_members', existing.id), sanitizeFirestoreData(updated), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `vip_members/${existing.id}`);
    }
    return updated;
  }

  const newMember: VipMember = {
    id: 'vip-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    email: normalizedEmail,
    name: data.name || normalizedEmail.split('@')[0],
    phone: data.phone,
    orderId: data.orderId,
    status: 'active',
    joinedAt: new Date().toISOString(),
    membershipType,
    validUntil,
    notes: data.notes
  };

  memoryVipMembers = [newMember, ...memoryVipMembers];
  safeSetItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS, JSON.stringify(memoryVipMembers));
  notifyStorageChange(LOCAL_STORAGE_KEYS.VIP_MEMBERS);

  try {
    await setDoc(doc(db, 'vip_members', newMember.id), sanitizeFirestoreData(newMember));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `vip_members/${newMember.id}`);
  }

  return newMember;
};

export const updateVipMember = async (id: string, updates: Partial<VipMember>) => {
  const existing = memoryVipMembers.find((m) => m.id === id);
  if (!existing) return;

  const updated: VipMember = {
    ...existing,
    ...updates,
    email: updates.email ? updates.email.trim().toLowerCase() : existing.email
  };

  memoryVipMembers = memoryVipMembers.map((m) => (m.id === id ? updated : m));
  safeSetItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS, JSON.stringify(memoryVipMembers));
  notifyStorageChange(LOCAL_STORAGE_KEYS.VIP_MEMBERS);

  try {
    await setDoc(doc(db, 'vip_members', id), sanitizeFirestoreData(updated), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `vip_members/${id}`);
  }
};

export const deleteVipMember = async (id: string) => {
  memoryVipMembers = memoryVipMembers.filter((m) => m.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.VIP_MEMBERS, JSON.stringify(memoryVipMembers));
  notifyStorageChange(LOCAL_STORAGE_KEYS.VIP_MEMBERS);

  try {
    await deleteDoc(doc(db, 'vip_members', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `vip_members/${id}`);
  }
};

export const getVipPlan = (customSettings?: SiteSettings): VipMembershipPlan => {
  const s = customSettings || getSettings();
  if (s.vipPlan) return s.vipPlan;
  return INITIAL_SETTINGS.vipPlan!;
};

export const updateVipPlan = async (plan: VipMembershipPlan): Promise<void> => {
  const currentSettings = getSettings();
  const updatedSettings: SiteSettings = {
    ...currentSettings,
    vipPlan: plan
  };
  await saveSettings(updatedSettings);
};

// ---------------- SELL SUBMISSIONS ----------------

export const getSellSubmissions = (): SellSubmission[] => {
  return memorySellSubmissions;
};

export const saveSellSubmission = async (
  submissionData: Omit<SellSubmission, 'id' | 'createdAt' | 'status'>
): Promise<SellSubmission> => {
  const newSubmission: SellSubmission = {
    ...submissionData,
    id: 'SELL-' + Math.floor(100000 + Math.random() * 900000),
    status: 'Pending',
    createdAt: new Date().toISOString()
  };

  memorySellSubmissions = [newSubmission, ...memorySellSubmissions];
  safeSetItem(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS, JSON.stringify(memorySellSubmissions));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS);

  try {
    await setDoc(doc(db, 'sell_submissions', newSubmission.id), sanitizeFirestoreData(newSubmission));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sell_submissions/${newSubmission.id}`);
  }

  return newSubmission;
};

export const updateSellSubmissionStatus = async (
  id: string,
  status: 'Pending' | 'Approved' | 'Rejected',
  adminNote?: string,
  paymentTrxId?: string
): Promise<void> => {
  const updated = memorySellSubmissions.map((s) => {
    if (s.id === id) {
      return {
        ...s,
        status,
        adminNote: adminNote !== undefined ? adminNote : s.adminNote,
        paymentTrxId: paymentTrxId !== undefined ? paymentTrxId : s.paymentTrxId,
        updatedAt: new Date().toISOString()
      };
    }
    return s;
  });

  memorySellSubmissions = updated;
  safeSetItem(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS, JSON.stringify(updated));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS);

  const targetDoc = updated.find((s) => s.id === id);
  if (targetDoc) {
    try {
      await setDoc(doc(db, 'sell_submissions', id), sanitizeFirestoreData(targetDoc), { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sell_submissions/${id}`);
    }
  }
};

export const deleteSellSubmission = async (id: string): Promise<void> => {
  memorySellSubmissions = memorySellSubmissions.filter((s) => s.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS, JSON.stringify(memorySellSubmissions));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SELL_SUBMISSIONS);

  try {
    await deleteDoc(doc(db, 'sell_submissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sell_submissions/${id}`);
  }
};

// ---------------- SELLER PROFILES ----------------

export const getSellerProfiles = (): SellerProfile[] => {
  return memorySellerProfiles;
};

export const getSellerProfile = (emailOrUid?: string | null): SellerProfile | undefined => {
  if (!emailOrUid) return undefined;
  const q = emailOrUid.trim().toLowerCase();
  return memorySellerProfiles.find(
    (p) => (p.email && p.email.trim().toLowerCase() === q) || (p.userId && p.userId === emailOrUid)
  );
};

export const saveSellerProfile = async (
  data: Omit<SellerProfile, 'id' | 'updatedAt'> & { id?: string }
): Promise<SellerProfile> => {
  const profileId = data.id || (data.userId ? `profile-${data.userId}` : `profile-${data.email.replace(/[^a-zA-Z0-9]/g, '_')}`);
  const updatedProfile: SellerProfile = {
    ...data,
    id: profileId,
    email: data.email.trim().toLowerCase(),
    updatedAt: new Date().toISOString(),
  };

  const existingIdx = memorySellerProfiles.findIndex(
    (p) => p.id === profileId || (p.email && p.email.trim().toLowerCase() === updatedProfile.email)
  );
  if (existingIdx >= 0) {
    memorySellerProfiles[existingIdx] = updatedProfile;
  } else {
    memorySellerProfiles = [updatedProfile, ...memorySellerProfiles];
  }

  safeSetItem(LOCAL_STORAGE_KEYS.SELLER_PROFILES, JSON.stringify(memorySellerProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.SELLER_PROFILES);

  try {
    await setDoc(doc(db, 'seller_profiles', profileId), sanitizeFirestoreData(updatedProfile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seller_profiles/${profileId}`);
  }

  return updatedProfile;
};

export const getSellerSubmissionsByEmailOrUid = (
  email?: string | null,
  userId?: string | null,
  whatsapp?: string | null
): SellSubmission[] => {
  const normEmail = email ? email.trim().toLowerCase() : '';
  const normUid = userId ? userId.trim() : '';
  const normWhatsapp = whatsapp ? whatsapp.trim().replace(/[^0-9]/g, '') : '';

  return (memorySellSubmissions || []).filter((s) => {
    if (normUid && s.userId === normUid) return true;
    if (normEmail && s.sellerEmail && s.sellerEmail.trim().toLowerCase() === normEmail) return true;
    if (normWhatsapp && s.sellerWhatsapp && s.sellerWhatsapp.trim().replace(/[^0-9]/g, '') === normWhatsapp) return true;
    return false;
  });
};

export const DEFAULT_BOOST_PACKAGES = [
  { id: 'pkg-3d', days: 3, price: 100, label: '৩ দিন (3 Days)' },
  { id: 'pkg-7d', days: 7, price: 200, label: '৭ দিন (7 Days)', isPopular: true },
  { id: 'pkg-15d', days: 15, price: 400, label: '১৫ দিন (15 Days)' },
  { id: 'pkg-30d', days: 30, price: 700, label: '১ মাস (30 Days)' },
];

export const DEFAULT_HERO_BANNER_BOOST_PACKAGES = [
  { id: 'hero-pkg-3d', days: 3, price: 300, label: '৩ দিন হিরো ব্যানার স্পট' },
  { id: 'hero-pkg-7d', days: 7, price: 600, label: '৭ দিন হিরো ব্যানার স্পট (7 Days)', isPopular: true },
  { id: 'hero-pkg-15d', days: 15, price: 1200, label: '১৫ দিন হিরো ব্যানার স্পট (15 Days)' },
  { id: 'hero-pkg-30d', days: 30, price: 2200, label: '১ মাস হিরো ব্যানার স্পট (30 Days)' },
];

const DEFAULT_MERCHANT_SETTINGS: MerchantSettings = {
  enabled: true,
  registrationFee: 99,
  greenVerifyFee: 0,
  productBoostFee: 50,
  productBoostDailyRate: 30,
  boostPackages: DEFAULT_BOOST_PACKAGES,
  heroBannerBoostDailyRate: 100,
  heroBannerBoostPackages: DEFAULT_HERO_BANNER_BOOST_PACKAGES,
  paymentInstructions: 'এজেন্ট অ্যাকাউন্ট রেজিস্ট্রেশন ফি ৯৯ টাকা আমাদের বিকাশ বা নগদ পারসোনাল নম্বরে সেন্ড মানি করুন এবং নিচে ট্রানজেকশন আইডি প্রদান করুন।',
  merchantStoreTagline: 'Quickify প্ল্যাটফর্মের অফিসিয়াল সার্ভিস পার্টনার ও এজেন্ট স্টোর',
  paymentNumbers: {
    bkash: '01800000000',
    nagad: '01800000000',
    rocket: '01800000000',
    upay: '01800000000'
  }
};

let memoryMerchantProfiles: MerchantProfile[] = (() => {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
})();

let memoryMerchantSettings: MerchantSettings = (() => {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEYS.MERCHANT_SETTINGS);
    return saved ? { ...DEFAULT_MERCHANT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_MERCHANT_SETTINGS;
  } catch {
    return DEFAULT_MERCHANT_SETTINGS;
  }
})();

export const getMerchantProfiles = (): MerchantProfile[] => {
  return [...memoryMerchantProfiles];
};

export const getMerchantSettings = (): MerchantSettings => {
  return { ...memoryMerchantSettings };
};

export const saveMerchantSettings = async (settings: MerchantSettings): Promise<MerchantSettings> => {
  const merged = { ...DEFAULT_MERCHANT_SETTINGS, ...settings };
  memoryMerchantSettings = merged;
  safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_SETTINGS, JSON.stringify(merged));
  notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_SETTINGS);

  try {
    await setDoc(doc(db, 'merchant_settings', 'config'), sanitizeFirestoreData(merged), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'merchant_settings/config');
  }
  return merged;
};

export const saveMerchantProfile = async (profile: MerchantProfile): Promise<MerchantProfile> => {
  const id = profile.id || 'merchant-' + Date.now();
  const updatedProfile: MerchantProfile = {
    ...profile,
    id,
    createdAt: profile.createdAt || new Date().toISOString()
  };

  const existingIdx = memoryMerchantProfiles.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    memoryMerchantProfiles[existingIdx] = updatedProfile;
  } else {
    memoryMerchantProfiles = [updatedProfile, ...memoryMerchantProfiles];
  }

  safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES, JSON.stringify(memoryMerchantProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES);

  try {
    await setDoc(doc(db, 'merchant_profiles', id), sanitizeFirestoreData(updatedProfile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `merchant_profiles/${id}`);
  }

  return updatedProfile;
};

export const updateMerchantStatus = async (
  id: string,
  status: 'Pending' | 'Approved' | 'Rejected' | 'Suspended',
  rejectionReason?: string
): Promise<void> => {
  const existingIdx = memoryMerchantProfiles.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    memoryMerchantProfiles[existingIdx] = {
      ...memoryMerchantProfiles[existingIdx],
      status,
      approvedAt: status === 'Approved' ? new Date().toISOString() : memoryMerchantProfiles[existingIdx].approvedAt,
      rejectionReason: rejectionReason || memoryMerchantProfiles[existingIdx].rejectionReason
    };
    safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES, JSON.stringify(memoryMerchantProfiles));
    notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES);

    try {
      await setDoc(
        doc(db, 'merchant_profiles', id),
        sanitizeFirestoreData({
          status,
          approvedAt: status === 'Approved' ? new Date().toISOString() : undefined,
          rejectionReason
        }),
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `merchant_profiles/${id}`);
    }
  }
};

export const deleteMerchantProfile = async (id: string): Promise<void> => {
  memoryMerchantProfiles = memoryMerchantProfiles.filter((p) => p.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES, JSON.stringify(memoryMerchantProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.MERCHANT_PROFILES);

  try {
    await deleteDoc(doc(db, 'merchant_profiles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `merchant_profiles/${id}`);
  }
};

export const getMerchantProfileByUser = (email?: string | null, userId?: string | null): MerchantProfile | null => {
  if (!email && !userId) return null;
  const normEmail = email ? email.trim().toLowerCase() : '';
  const normUid = userId ? userId.trim() : '';

  return (
    memoryMerchantProfiles.find((m) => {
      if (normUid && m.userId === normUid) return true;
      if (normEmail && m.userEmail && m.userEmail.trim().toLowerCase() === normEmail) return true;
      return false;
    }) || null
  );
};

export const addMerchantSettlement = async (
  merchantId: string,
  settlementData: Omit<MerchantSettlement, 'id' | 'paidAt' | 'merchantId'>
): Promise<MerchantSettlement> => {
  const existingMerchant = memoryMerchantProfiles.find((m) => m.id === merchantId);
  if (!existingMerchant) {
    throw new Error('Agent profile not found');
  }

  const newSettlement: MerchantSettlement = {
    ...settlementData,
    id: 'set-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    merchantId,
    paidAt: new Date().toISOString()
  };

  const updatedSettlements = [newSettlement, ...(existingMerchant.settlements || [])];
  const updatedMerchant: MerchantProfile = {
    ...existingMerchant,
    settlements: updatedSettlements
  };

  await saveMerchantProfile(updatedMerchant);
  return newSettlement;
};

// ==========================================
// RESELLER PROFILES & SETTINGS persistence
// ==========================================

export const getResellerProfiles = (): ResellerProfile[] => {
  return [...memoryResellerProfiles];
};

export const getResellerSettings = (): ResellerSettings => {
  return { ...memoryResellerSettings };
};

export const saveResellerSettings = async (settings: ResellerSettings): Promise<ResellerSettings> => {
  const merged = { ...INITIAL_RESELLER_SETTINGS, ...settings };
  memoryResellerSettings = merged;
  safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_SETTINGS, JSON.stringify(merged));
  notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_SETTINGS);

  try {
    await setDoc(doc(db, 'reseller_settings', 'config'), sanitizeFirestoreData(merged), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'reseller_settings/config');
  }
  return merged;
};

export const saveResellerProfile = async (profile: ResellerProfile): Promise<ResellerProfile> => {
  const id = profile.id || 'reseller-' + Date.now();
  const updatedProfile: ResellerProfile = {
    ...profile,
    id,
    createdAt: profile.createdAt || new Date().toISOString()
  };

  const existingIdx = memoryResellerProfiles.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    memoryResellerProfiles[existingIdx] = updatedProfile;
  } else {
    memoryResellerProfiles = [updatedProfile, ...memoryResellerProfiles];
  }

  safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(memoryResellerProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);

  try {
    await setDoc(doc(db, 'reseller_profiles', id), sanitizeFirestoreData(updatedProfile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reseller_profiles/${id}`);
  }

  return updatedProfile;
};

export const updateResellerStatus = async (
  id: string,
  status: 'Pending' | 'Approved' | 'Rejected' | 'Suspended',
  rejectionReason?: string
): Promise<void> => {
  const existingIdx = memoryResellerProfiles.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    memoryResellerProfiles[existingIdx] = {
      ...memoryResellerProfiles[existingIdx],
      status,
      approvedAt: status === 'Approved' ? new Date().toISOString() : memoryResellerProfiles[existingIdx].approvedAt,
      rejectionReason: rejectionReason || memoryResellerProfiles[existingIdx].rejectionReason
    };
    safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(memoryResellerProfiles));
    notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);

    try {
      await setDoc(
        doc(db, 'reseller_profiles', id),
        sanitizeFirestoreData({
          status,
          approvedAt: status === 'Approved' ? new Date().toISOString() : undefined,
          rejectionReason
        }),
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reseller_profiles/${id}`);
    }
  }
};

export const deleteResellerProfile = async (id: string): Promise<void> => {
  if (!id || id === 'undefined') {
    memoryResellerProfiles = memoryResellerProfiles.filter((p) => p.id && p.id !== 'undefined');
    safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(memoryResellerProfiles));
    notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);
    return;
  }

  memoryResellerProfiles = memoryResellerProfiles.filter((p) => p.id !== id);
  safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(memoryResellerProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);

  try {
    await deleteDoc(doc(db, 'reseller_profiles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reseller_profiles/${id}`);
  }
};

export const deleteAllResellerProfiles = async (idsToDelete?: string[]): Promise<void> => {
  const validIds = (idsToDelete || memoryResellerProfiles.map((p) => p.id)).filter(
    (id): id is string => Boolean(id && id !== 'undefined')
  );

  memoryResellerProfiles = memoryResellerProfiles.filter((p) => p.id && !validIds.includes(p.id));
  safeSetItem(LOCAL_STORAGE_KEYS.RESELLER_PROFILES, JSON.stringify(memoryResellerProfiles));
  notifyStorageChange(LOCAL_STORAGE_KEYS.RESELLER_PROFILES);

  if (validIds.length > 0) {
    try {
      for (let i = 0; i < validIds.length; i += 400) {
        const chunk = validIds.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach((id) => {
          if (id && id !== 'undefined') {
            batch.delete(doc(db, 'reseller_profiles', id));
          }
        });
        await batch.commit();
      }
    } catch (error) {
      console.error('Error deleting reseller profiles batch from Firestore:', error);
      for (const id of validIds) {
        if (id && id !== 'undefined') {
          try {
            await deleteDoc(doc(db, 'reseller_profiles', id));
          } catch {
            // ignore
          }
        }
      }
    }
  }
};

export const getResellerProfileByUser = (email?: string | null, userId?: string | null): ResellerProfile | null => {
  if (!email && !userId) return null;
  const normEmail = email ? email.trim().toLowerCase() : '';
  const normUid = userId ? userId.trim() : '';

  return (
    memoryResellerProfiles.find((r) => {
      if (normUid && r.userId === normUid) return true;
      if (normEmail && r.userEmail && r.userEmail.trim().toLowerCase() === normEmail) return true;
      return false;
    }) || null
  );
};

export let memoryUserRecords: UserRecord[] = [
  {
    id: 'user-default-1',
    email: 'quickifyowner@gmail.com',
    name: 'Owner Admin',
    loginTime: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    authMethod: 'Google'
  }
];

const encryptRecords = (records: UserRecord[]): string => {
  try {
    return btoa(encodeURIComponent(JSON.stringify(records)));
  } catch {
    return JSON.stringify(records);
  }
};

const decryptRecords = (str: string): UserRecord[] | null => {
  try {
    const decoded = decodeURIComponent(atob(str));
    const parsed = JSON.parse(decoded);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
};

export const getLoggedInUsers = (): UserRecord[] => {
  try {
    const saved = localStorage.getItem('quickify_logged_in_users');
    if (saved) {
      const decrypted = decryptRecords(saved);
      if (decrypted && decrypted.length > 0) {
        memoryUserRecords = decrypted;
      }
    }
  } catch (e) {
    // ignore
  }
  return memoryUserRecords;
};

export const recordLoggedInUser = (email: string, name?: string, authMethod = 'Google', phone?: string, password?: string) => {
  if (!email) return;
  const normalizedEmail = email.trim().toLowerCase();
  const existingIndex = memoryUserRecords.findIndex(u => u.email.trim().toLowerCase() === normalizedEmail);
  
  if (existingIndex >= 0) {
    memoryUserRecords[existingIndex] = {
      ...memoryUserRecords[existingIndex],
      name: name || memoryUserRecords[existingIndex].name,
      phone: phone || memoryUserRecords[existingIndex].phone,
      password: password || memoryUserRecords[existingIndex].password,
      lastActive: new Date().toISOString(),
      authMethod: authMethod || memoryUserRecords[existingIndex].authMethod
    };
  } else {
    memoryUserRecords.unshift({
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      email: normalizedEmail,
      name: name || normalizedEmail.split('@')[0],
      phone: phone || '',
      password: password || '',
      loginTime: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      authMethod
    });
  }

  try {
    localStorage.setItem('quickify_logged_in_users', encryptRecords(memoryUserRecords));
    window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
  } catch (e) {
    // ignore
  }
};

export const deleteUserRecord = (id: string) => {
  memoryUserRecords = memoryUserRecords.filter(u => u.id !== id);
  try {
    localStorage.setItem('quickify_logged_in_users', encryptRecords(memoryUserRecords));
    window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
  } catch (e) {
    // ignore
  }
};

export const deleteUserRecords = (ids: string[]) => {
  const idSet = new Set(ids);
  memoryUserRecords = memoryUserRecords.filter(u => !idSet.has(u.id));
  try {
    localStorage.setItem('quickify_logged_in_users', encryptRecords(memoryUserRecords));
    window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
  } catch (e) {
    // ignore
  }
};

export const updateUserRecord = (updatedUser: UserRecord) => {
  const index = memoryUserRecords.findIndex(u => u.id === updatedUser.id);
  if (index >= 0) {
    memoryUserRecords[index] = { ...updatedUser };
    try {
      localStorage.setItem('quickify_logged_in_users', encryptRecords(memoryUserRecords));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch (e) {
      // ignore
    }
  }
};

export const setUserResetOtp = (email: string, otp: string) => {
  const norm = email.trim().toLowerCase();
  const users = getLoggedInUsers();
  const idx = users.findIndex(u => u.email.trim().toLowerCase() === norm);
  if (idx >= 0) {
    users[idx].resetOtp = otp;
    try {
      localStorage.setItem('quickify_logged_in_users', encryptRecords(users));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {}
  } else {
    memoryUserRecords.unshift({
      id: `user-${Date.now()}`,
      email: norm,
      name: norm.split('@')[0],
      loginTime: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      authMethod: 'Email',
      resetOtp: otp
    });
    try {
      localStorage.setItem('quickify_logged_in_users', encryptRecords(memoryUserRecords));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {}
  }
};

export const getUserRecordByEmail = (email: string): UserRecord | undefined => {
  const norm = email.trim().toLowerCase();
  return getLoggedInUsers().find(u => u.email.trim().toLowerCase() === norm);
};

export const updateUserPasswordByEmail = (email: string, newPassword: string): boolean => {
  const norm = email.trim().toLowerCase();
  const users = getLoggedInUsers();
  const idx = users.findIndex(u => u.email.trim().toLowerCase() === norm);
  if (idx >= 0) {
    users[idx].password = newPassword;
    users[idx].resetOtp = undefined; // clear OTP after successful reset
    try {
      localStorage.setItem('quickify_logged_in_users', encryptRecords(users));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
      return true;
    } catch {
      return false;
    }
  }
  return false;
};







