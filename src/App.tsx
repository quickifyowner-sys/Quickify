import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Product, Banner, Order, SiteSettings, CartItem, SellProductBuyingRate, MerchantProfile, getMerchantHandle } from './types';
import { MerchantStorePage } from './components/MerchantStorePage';
import {
  getProducts,
  getBanners,
  getOrders,
  getSettings,
  isUserVip,
  getVipMembers,
  getMerchantProfileByUser,
  getMerchantProfiles,
  getResellerProfileByUser,
  recordLoggedInUser,
  STORAGE_CHANGE_EVENT,
} from './services/storage';

import { Header } from './components/Header';
import { HeroSlider } from './components/HeroSlider';
import { CategoryFilter } from './components/CategoryFilter';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CheckoutModal } from './components/CheckoutModal';
import { ProductReceiveInfoModal } from './components/ProductReceiveInfoModal';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { VipMembershipModal } from './components/VipMembershipModal';
import { VipDeliveryLinksModal } from './components/VipDeliveryLinksModal';
import { SellProductModal } from './components/SellProductModal';
import { SellerDashboardModal } from './components/SellerDashboardModal';
import { MerchantDashboardModal } from './components/MerchantDashboardModal';
import { ResellerModal } from './components/ResellerModal';
import { ResellerDashboardModal } from './components/ResellerDashboardModal';
import { ResellerZonePage } from './components/ResellerZonePage';
import { SellLibraryPage } from './components/SellLibraryPage';
import { VipLibraryPage } from './components/VipLibraryPage';
import { AppInstallModal } from './components/AppInstallModal';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { BackToTopButton } from './components/BackToTopButton';
import { AdminPinModal } from './components/AdminPinModal';
import { GoogleLoginModal } from './components/GoogleLoginModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { CustomerReviewsSection } from './components/CustomerReviewsSection';
import { AdminDashboard, AdminTab } from './components/admin/AdminDashboard';
import { SideDrawer, UserProfile } from './components/SideDrawer';
import { OrderToastNotification } from './components/OrderToastNotification';
import { NotificationModal, OrderNotificationItem } from './components/NotificationModal';
import { ReturningVisitorPopupModal } from './components/ReturningVisitorPopupModal';
import { CartDrawer } from './components/CartDrawer';
import { CartToastPopup } from './components/CartToastPopup';
import { FreeAppsModal } from './components/FreeAppsModal';
import { WelcomeMusicPlayer, stopWelcomeMusic } from './components/WelcomeMusicPlayer';
import { playOrderNotificationSound, requestBrowserNotificationPermission, sendBrowserNotification } from './lib/notifications';
import { initPixels, trackPageView, trackViewContent, trackAddToCart, trackInitiateCheckout, trackPurchase } from './utils/pixel';
import {
  parseCurrentRoute,
  updateBrowserPath,
  buildProductPath,
  buildCategoryPath,
  buildStorePath,
  resolveCategoryFromSlug,
  matchProductByRouteKey,
  ParsedRoute,
} from './utils/routes';
import { auth } from './lib/firebase';
import { onAuthStateChanged, signOut, getRedirectResult } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Layers, AlertCircle } from 'lucide-react';

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => getProducts());
  const [banners, setBanners] = useState<Banner[]>(() => getBanners());
  const [orders, setOrders] = useState<Order[]>(() => getOrders());
  const [settings, setSettings] = useState<SiteSettings>(() => getSettings());

  // Shop Filters & Search State
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Navigation & Side Drawer State
  const [isSideDrawerOpen, setIsSideDrawerOpen] = useState<boolean>(false);

  // User Google Login State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('digitalguru_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showGoogleLoginModal, setShowGoogleLoginModal] = useState<boolean>(false);

  // Admin View State
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const handleGoogleLoginSuccess = (email: string, name?: string, phone?: string, password?: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const isOwnerAdmin = normalizedEmail === 'quickifyowner@gmail.com';

    const user: UserProfile = {
      name: name || (isOwnerAdmin ? 'Owner Admin' : normalizedEmail.split('@')[0]),
      email: normalizedEmail,
      avatar: isOwnerAdmin
        ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120&h=120'
        : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120&h=120',
    };

    setCurrentUser(user);
    try {
      localStorage.setItem('digitalguru_user', JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user session:', e);
    }
    recordLoggedInUser(normalizedEmail, user.name, 'Google', phone, password);

    // Do NOT automatically switch to Admin Dashboard on login
  };

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user?.email) {
          handleGoogleLoginSuccess(
            result.user.email,
            result.user.displayName || undefined
          );
        }
      })
      .catch((err) => {
        console.warn('Redirect sign-in error:', err);
      });

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser?.email) {
        handleGoogleLoginSuccess(
          firebaseUser.email,
          firebaseUser.displayName || undefined
        );
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    try {
      signOut(auth);
    } catch (e) {
      console.error('Firebase signout error:', e);
    }
    setCurrentUser(null);
    setIsAdmin(false);
    try {
      localStorage.removeItem('digitalguru_user');
    } catch (e) {
      console.error('Failed to clear user session:', e);
    }
  };

  const handleUpdateUserAvatar = (newAvatarUrl: string) => {
    if (currentUser) {
      const updated = { ...currentUser, avatar: newAvatarUrl };
      setCurrentUser(updated);
      try {
        localStorage.setItem('digitalguru_user', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to update user avatar in storage:', e);
      }
    }
  };

  // VIP Membership & Delivery Links State
  const [showVipModal, setShowVipModal] = useState<boolean>(false);
  const [showVipDeliveryLinksModal, setShowVipDeliveryLinksModal] = useState<boolean>(false);
  const [showVipLibraryView, setShowVipLibraryView] = useState<boolean>(false);
  const [showSellProductModal, setShowSellProductModal] = useState<boolean>(false);
  const [showSellerDashboardModal, setShowSellerDashboardModal] = useState<boolean>(false);
  const [showMerchantDashboardModal, setShowMerchantDashboardModal] = useState<boolean>(false);
  const [showResellerModal, setShowResellerModal] = useState<boolean>(false);
  const [showResellerDashboardModal, setShowResellerDashboardModal] = useState<boolean>(false);
  const [showFreeAppsModal, setShowFreeAppsModal] = useState<boolean>(false);
  const [showFreeAppsView, setShowFreeAppsView] = useState<boolean>(false);
  const [showSellLibraryView, setShowSellLibraryView] = useState<boolean>(false);
  const [showResellerZoneView, setShowResellerZoneView] = useState<boolean>(false);
  const [showAppInstallModal, setShowAppInstallModal] = useState<boolean>(false);
  const [selectedSellProductRate, setSelectedSellProductRate] = useState<SellProductBuyingRate | null>(null);
  const isVip = isUserVip(currentUser?.email);
  const currentMerchantProfile = getMerchantProfileByUser(currentUser?.email, currentUser?.uid);
  const isMerchant = Boolean(currentMerchantProfile);
  const currentResellerProfile = getResellerProfileByUser(currentUser?.email, currentUser?.uid);
  const isResellerApproved = currentResellerProfile?.status === 'Approved';

  const handleOpenResellerModal = () => {
    stopWelcomeMusic();
    setShowResellerZoneView(true);
    setShowSellLibraryView(false);
    setShowVipLibraryView(false);
    setShowFreeAppsView(false);
    setSelectedMerchantPage(null);
    setShowResellerModal(false);
    setShowResellerDashboardModal(false);
    const el = document.getElementById('reseller-zone-section') || document.getElementById('products');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenVipLibrary = () => {
    stopWelcomeMusic();
    setShowVipLibraryView(true);
    setShowSellLibraryView(false);
    setShowResellerZoneView(false);
    setShowFreeAppsView(false);
    setSelectedMerchantPage(null);
    const el = document.getElementById('vip-library-section') || document.getElementById('products');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenFreeAppsStore = () => {
    stopWelcomeMusic();
    setShowFreeAppsView(true);
    setShowSellLibraryView(false);
    setShowResellerZoneView(false);
    setShowVipLibraryView(false);
    setSelectedMerchantPage(null);
    setTimeout(() => {
      const el = document.getElementById('free-apps-section') || document.getElementById('products');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleOpenSellLibrary = () => {
    stopWelcomeMusic();
    setShowSellLibraryView(true);
    setShowResellerZoneView(false);
    setShowVipLibraryView(false);
    setShowFreeAppsView(false);
    setSelectedMerchantPage(null);
    setTimeout(() => {
      const el = document.getElementById('sell-library-section') || document.getElementById('products');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedMerchantPage(null);
    setShowSellLibraryView(false);
    setShowResellerZoneView(false);
    setShowVipLibraryView(false);
    setShowFreeAppsView(false);
    if (searchQuery) setSearchQuery('');

    setTimeout(() => {
      const el = document.getElementById('products') || document.getElementById('product-library-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 450, behavior: 'smooth' });
      }
    }, 60);
  };

  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('digitalguru_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showCartDrawer, setShowCartDrawer] = useState<boolean>(false);
  const [cartWarningMessage, setCartWarningMessage] = useState<string | null>(null);
  const [cartPopupProduct, setCartPopupProduct] = useState<Product | null>(null);
  const [showCartPopup, setShowCartPopup] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const lightweightCart = (cartItems || []).map((ci) => ({
        quantity: ci.quantity,
        product: {
          ...ci.product,
          image: typeof ci.product.image === 'string' && ci.product.image.length < 300 ? ci.product.image : '',
        },
      }));
      localStorage.setItem('digitalguru_cart', JSON.stringify(lightweightCart));
    } catch {
      // In-memory cart state continues working seamlessly
    }
  }, [cartItems]);

  const handleAddToCart = (product: Product) => {
    setCartWarningMessage(null);
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [...prev, { product, quantity: 1 }];
    });
    trackAddToCart(product, settings.pixelSettings);

    // Trigger bottom-right Shopping Cart popup
    setCartPopupProduct(product);
    setShowCartPopup(true);
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
    setCartWarningMessage(null);
  };

  const handleProceedToCheckoutFromCart = (items: CartItem[]) => {
    if (items.length === 0) return;
    stopWelcomeMusic();
    setShowCartDrawer(false);
    setCheckoutProduct(items[0].product);
    trackInitiateCheckout(items, settings.pixelSettings);
  };

  // Modals & Navigation
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [receiveInfoProduct, setReceiveInfoProduct] = useState<Product | null>(null);
  const [customerReceiveInfo, setCustomerReceiveInfo] = useState<{ name: string; whatsapp: string; gmail?: string } | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [selectedMerchantPage, setSelectedMerchantPage] = useState<MerchantProfile | null>(null);

  const handleOpenMerchantStorePage = (merchant: MerchantProfile) => {
    stopWelcomeMusic();
    setSelectedMerchantPage(merchant);
  };

  const [showAdminPinModal, setShowAdminPinModal] = useState<boolean>(false);
  const [showTrackOrderModal, setShowTrackOrderModal] = useState<boolean>(false);
  const [trackOrderInitialQuery, setTrackOrderInitialQuery] = useState<string>('');

  // URL Route Synchronization (Clean Unique Paths right after Domain: /product/..., /category/..., /free-apps, etc.)
  const hasInitializedUrlRef = useRef<boolean>(false);
  const isApplyingPopstateRef = useRef<boolean>(false);
  const pendingDeepLinkRef = useRef<ParsedRoute | null>(null);

  const findMerchantByHandle = useCallback((rawHandle: string): MerchantProfile | null => {
    const handle = rawHandle.toLowerCase().trim();
    if (!handle) return null;
    const allMerchants = getMerchantProfiles();
    return (
      allMerchants.find((m) => {
        const mHandle = getMerchantHandle(m);
        return (
          mHandle === handle ||
          m.id === handle ||
          (m.username && m.username.toLowerCase().replace(/[^a-z0-9_-]/g, '') === handle) ||
          (m.pageName && m.pageName.toLowerCase().replace(/[^a-z0-9_-]/g, '') === handle) ||
          (m.userEmail && m.userEmail.split('@')[0].toLowerCase() === handle)
        );
      }) || null
    );
  }, []);

  const applyParsedRoute = useCallback(
    (route: ParsedRoute, options?: { fromPopstate?: boolean }) => {
      if (options?.fromPopstate) {
        isApplyingPopstateRef.current = true;
      }

      const resetViews = () => {
        setSelectedMerchantPage(null);
        setShowSellLibraryView(false);
        setShowResellerZoneView(false);
        setShowVipLibraryView(false);
        setShowFreeAppsView(false);
        setShowVipModal(false);
        setShowTrackOrderModal(false);
        setShowMerchantDashboardModal(false);
        setShowSellerDashboardModal(false);
        setSelectedProductDetails(null);
      };

      switch (route.type) {
        case 'category': {
          const dynamicCats = Array.from(new Set(getProducts().map((p) => p.category).filter(Boolean)));
          const resolvedCat = resolveCategoryFromSlug(route.categorySlug, dynamicCats) || 'All';
          resetViews();
          setIsAdmin(false);
          setSelectedCategory(resolvedCat);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'free-apps': {
          resetViews();
          setIsAdmin(false);
          setShowFreeAppsView(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'sell-zone': {
          resetViews();
          setIsAdmin(false);
          setShowSellLibraryView(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'reseller-zone': {
          resetViews();
          setIsAdmin(false);
          setShowResellerZoneView(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'vip-library': {
          resetViews();
          setIsAdmin(false);
          setShowVipLibraryView(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'vip-membership': {
          resetViews();
          setIsAdmin(false);
          setShowVipModal(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'track-order': {
          resetViews();
          setIsAdmin(false);
          setShowTrackOrderModal(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'agent-dashboard': {
          resetViews();
          setIsAdmin(false);
          setShowMerchantDashboardModal(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'seller-dashboard': {
          resetViews();
          setIsAdmin(false);
          setShowSellerDashboardModal(true);
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'admin': {
          resetViews();
          if (currentUser?.email?.trim().toLowerCase() === 'quickifyowner@gmail.com') {
            setIsAdmin(true);
          } else {
            setShowAdminPinModal(true);
          }
          pendingDeepLinkRef.current = null;
          break;
        }
        case 'store': {
          const found = findMerchantByHandle(route.handle);
          resetViews();
          setIsAdmin(false);
          if (found) {
            setSelectedMerchantPage(found);
            pendingDeepLinkRef.current = null;
          } else {
            pendingDeepLinkRef.current = route;
          }
          break;
        }
        case 'product': {
          const allProds = getProducts();
          const targetProd = matchProductByRouteKey(allProds, route.productKey);
          resetViews();
          setIsAdmin(false);
          if (targetProd) {
            setSelectedProductDetails(targetProd);
            pendingDeepLinkRef.current = null;
          } else {
            pendingDeepLinkRef.current = route;
          }
          break;
        }
        case 'home':
        default: {
          resetViews();
          setIsAdmin(false);
          setSelectedCategory('All');
          pendingDeepLinkRef.current = null;
          break;
        }
      }
    },
    [currentUser, findMerchantByHandle]
  );

  // Parse URL on initial page load & browser Back/Forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleRouteParse = (fromPopstate = false) => {
      const parsed = parseCurrentRoute();
      applyParsedRoute(parsed, { fromPopstate });
      hasInitializedUrlRef.current = true;
    };

    handleRouteParse(false);

    const onPopState = () => handleRouteParse(true);
    const onHashChange = () => {
      if (window.location.hash && window.location.hash !== '#' && window.location.hash !== '#/') {
        handleRouteParse(true);
      }
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [applyParsedRoute]);

  // Retry resolving pending deep links (/product/... or /store/...) once Firestore products/merchants hydrate
  useEffect(() => {
    const pending = pendingDeepLinkRef.current;
    if (!pending) return;

    if (pending.type === 'product' && products.length > 0) {
      const found = matchProductByRouteKey(products, pending.productKey);
      if (found) {
        pendingDeepLinkRef.current = null;
        setSelectedProductDetails(found);
        trackViewContent(found, settings.pixelSettings);
      }
    } else if (pending.type === 'store') {
      const found = findMerchantByHandle(pending.handle);
      if (found) {
        pendingDeepLinkRef.current = null;
        setSelectedMerchantPage(found);
      }
    }
  }, [products, settings, findMerchantByHandle]);

  // Sync active state cleanly to domain-root path URL whenever user clicks any product, section, or category button
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!hasInitializedUrlRef.current) return;
    if (pendingDeepLinkRef.current) return;

    const wasPopstate = isApplyingPopstateRef.current;
    isApplyingPopstateRef.current = false;

    let targetPath = '/';

    if (selectedProductDetails) {
      targetPath = buildProductPath(selectedProductDetails);
    } else if (isAdmin) {
      targetPath = '/admin';
    } else if (showTrackOrderModal) {
      targetPath = '/track-order';
    } else if (showMerchantDashboardModal) {
      targetPath = '/agent-dashboard';
    } else if (showSellerDashboardModal) {
      targetPath = '/seller-dashboard';
    } else if (showVipModal) {
      targetPath = '/vip-membership';
    } else if (selectedMerchantPage) {
      const handle = getMerchantHandle(selectedMerchantPage);
      targetPath = buildStorePath(handle);
    } else if (showFreeAppsView) {
      // Preserve child app slug URL (/free-apps/<app-slug>) managed by FreeAppsModal
      if (window.location.pathname.startsWith('/free-apps/') && window.location.pathname.length > '/free-apps/'.length) {
        targetPath = window.location.pathname;
      } else {
        targetPath = '/free-apps';
      }
    } else if (showSellLibraryView) {
      // Preserve child sell item slug URL (/sell-zone/<item-slug>) managed by SellLibraryPage
      if (window.location.pathname.startsWith('/sell-zone/') && window.location.pathname.length > '/sell-zone/'.length) {
        targetPath = window.location.pathname;
      } else {
        targetPath = '/sell-zone';
      }
    } else if (showResellerZoneView) {
      targetPath = '/reseller-zone';
    } else if (showVipLibraryView) {
      targetPath = '/vip-member';
    } else if (selectedCategory && selectedCategory !== 'All') {
      targetPath = buildCategoryPath(selectedCategory);
    } else {
      targetPath = '/';
    }

    // Use replaceState when normalizing legacy query/hash URLs or handling popstate; pushState on user navigation
    const hasLegacyQueryOrHash = Boolean(window.location.search || window.location.hash);
    updateBrowserPath(targetPath, wasPopstate || hasLegacyQueryOrHash);
  }, [
    selectedCategory,
    selectedMerchantPage,
    showSellLibraryView,
    showResellerZoneView,
    showVipLibraryView,
    showFreeAppsView,
    showVipModal,
    showTrackOrderModal,
    showMerchantDashboardModal,
    showSellerDashboardModal,
    isAdmin,
    selectedProductDetails,
  ]);

  // Social Pop-up Modal State & Tracking
  const [showReturningVisitorModal, setShowReturningVisitorModal] = useState<boolean>(false);
  const hasShownOnCurrentHomeVisitRef = useRef<boolean>(false);

  const isMainHomeSection = !selectedMerchantPage && !showSellLibraryView && !showResellerZoneView && !isAdmin && !selectedProductDetails;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Reset shown ref when navigating away from Home Page so returning back can show 1 time again
    if (!isMainHomeSection) {
      hasShownOnCurrentHomeVisitRef.current = false;
      setShowReturningVisitorModal(false);
      return;
    }

    // On Home Page: If already shown once on this home visit, do not show again immediately
    if (hasShownOnCurrentHomeVisitRef.current) return;

    try {
      const popupConfig = settings.returningVisitorPopup;
      if (popupConfig && popupConfig.enabled === false) {
        return;
      }

      // Check if at least one link is actually configured
      const hasAnyLink = Boolean(
        popupConfig?.telegramLink?.trim() ||
        popupConfig?.youtubeLink?.trim() ||
        popupConfig?.tiktokLink?.trim() ||
        popupConfig?.facebookLink?.trim() ||
        popupConfig?.whatsappLink?.trim()
      );
      if (!hasAnyLink) {
        return;
      }

      // Check if session was already initialized in this tab/session
      const sessionActive = sessionStorage.getItem('dg_session_active');
      let visitCount = parseInt(localStorage.getItem('dg_customer_visits') || '0', 10) || 0;

      if (!sessionActive) {
        // Increment visit count for each fresh visit session
        sessionStorage.setItem('dg_session_active', 'true');
        visitCount += 1;
        localStorage.setItem('dg_customer_visits', String(visitCount));
      }

      const showTiming = popupConfig?.showTiming || 'always';
      const frequency = popupConfig?.frequency || 'every_time';

      // Check 24 hour limit if frequency is 'once_a_day'
      if (frequency === 'once_a_day') {
        const lastDismissedTime = localStorage.getItem('dg_visitor_popup_dismissed_time');
        if (lastDismissedTime) {
          const hoursPassed = (Date.now() - parseInt(lastDismissedTime, 10)) / (1000 * 60 * 60);
          if (hoursPassed < 24) {
            return;
          }
        }
      }

      // Timing check: 'always' (default: website open) vs 'second_visit'
      const timingMatches = showTiming === 'second_visit' ? visitCount >= 2 : true;

      // If customer enters the website and not admin
      if (timingMatches && isMainHomeSection) {
        hasShownOnCurrentHomeVisitRef.current = true;
        const timer = setTimeout(() => {
          setShowReturningVisitorModal(true);
        }, 1000);
        return () => clearTimeout(timer);
      }
    } catch (e) {
      console.error('Visitor visit counter tracking error:', e);
    }
  }, [isMainHomeSection, settings.returningVisitorPopup]);

  const handleCloseReturningVisitorModal = () => {
    setShowReturningVisitorModal(false);
    hasShownOnCurrentHomeVisitRef.current = true;
    try {
      localStorage.setItem('dg_visitor_popup_dismissed_time', String(Date.now()));
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenTrackOrder = (query?: string) => {
    stopWelcomeMusic();
    setTrackOrderInitialQuery(query || '');
    setShowTrackOrderModal(true);
  };

  // Notification State
  const [orderNotifications, setOrderNotifications] = useState<OrderNotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('digitalguru_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [latestToastOrder, setLatestToastOrder] = useState<Order | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab | undefined>(undefined);
  const [adminInitialOrderSearch, setAdminInitialOrderSearch] = useState<string>('');
  const [showNotificationModal, setShowNotificationModal] = useState<boolean>(false);
  const [isNotificationPermissionGranted, setIsNotificationPermissionGranted] = useState<boolean>(
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );

  const previousOrderMapRef = React.useRef<Map<string, string>>(new Map());
  const isInitialOrderLoadRef = React.useRef<boolean>(true);

  const previousProductIdsRef = React.useRef<Set<string>>(new Set());
  const isInitialProductLoadRef = React.useRef<boolean>(true);

  const previousNoticeRef = React.useRef<string>('');
  const isInitialNoticeLoadRef = React.useRef<boolean>(true);

  // Sync notifications to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const sanitized = (orderNotifications || []).slice(0, 30).map((item) => {
        const lightweightItem: OrderNotificationItem = {
          id: item.id,
          type: item.type,
          title: item.title,
          body: item.body,
          timestamp: item.timestamp,
          isRead: Boolean(item.isRead),
        };
        if (item.product) {
          lightweightItem.product = {
            ...item.product,
            description: typeof item.product.description === 'string' && item.product.description.length > 200 ? item.product.description.slice(0, 200) : item.product.description,
            image: typeof item.product.image === 'string' && item.product.image.length < 300 ? item.product.image : '',
          };
        }
        if (item.order) {
          lightweightItem.order = {
            ...item.order,
            receiptScreenshot: '',
          };
        }
        return lightweightItem;
      });

      localStorage.setItem('digitalguru_notifications', JSON.stringify(sanitized));
    } catch {
      try {
        // Fallback: minimal metadata only
        const minimal = (orderNotifications || []).slice(0, 10).map((item) => ({
          id: item.id,
          type: item.type,
          title: item.title,
          body: item.body,
          timestamp: item.timestamp,
          isRead: Boolean(item.isRead),
        }));
        localStorage.setItem('digitalguru_notifications', JSON.stringify(minimal));
      } catch {
        try {
          localStorage.removeItem('digitalguru_notifications');
        } catch {
          // no-op
        }
      }
    }
  }, [orderNotifications]);

  // Request notification permissions for all users on mount
  useEffect(() => {
    requestBrowserNotificationPermission().then((granted) => {
      setIsNotificationPermissionGranted(granted);
    });
  }, []);

  // 1. Real-time Product Addition Push Notification Detector (All Users & Admin)
  useEffect(() => {
    if (products.length === 0) return;

    if (isInitialProductLoadRef.current) {
      previousProductIdsRef.current = new Set(products.map((p) => p.id));
      isInitialProductLoadRef.current = false;
      return;
    }

    const newProducts = products.filter((p) => !previousProductIdsRef.current.has(p.id));

    if (newProducts.length > 0) {
      const newItems: OrderNotificationItem[] = newProducts.map((p) => ({
        id: 'notif-prod-' + p.id + '-' + Date.now(),
        product: p,
        type: 'product',
        title: '🛍️ নতুন প্রোডাক্ট যুক্ত হয়েছে!',
        body: `${p.name} - ৳${p.price.toLocaleString()}`,
        timestamp: p.createdAt || new Date().toISOString(),
        isRead: false,
      }));

      setOrderNotifications((prev) => [...newItems, ...prev]);

      const newestProd = newProducts[0];
      sendBrowserNotification(
        '🛍️ নতুন প্রোডাক্ট যুক্ত হয়েছে!',
        `${newestProd.name} - ৳${newestProd.price.toLocaleString()}`
      );

      previousProductIdsRef.current = new Set(products.map((p) => p.id));
    }
  }, [products]);

  // 2. Real-time Notice Update Push Notification Detector (All Users & Admin)
  useEffect(() => {
    const currentNoticeText = settings.showNotice ? (settings.noticeText || '').trim() : '';

    if (isInitialNoticeLoadRef.current) {
      previousNoticeRef.current = currentNoticeText;
      isInitialNoticeLoadRef.current = false;
      return;
    }

    if (currentNoticeText && currentNoticeText !== previousNoticeRef.current) {
      const newNoticeItem: OrderNotificationItem = {
        id: 'notif-notice-' + Date.now(),
        type: 'notice',
        title: '📢 নতুন সাইট নোটিশ / বার্তা!',
        body: currentNoticeText,
        timestamp: new Date().toISOString(),
        isRead: false,
      };

      setOrderNotifications((prev) => [newNoticeItem, ...prev]);

      sendBrowserNotification(
        '📢 নতুন সাইট নোটিশ / বার্তা!',
        currentNoticeText
      );

      previousNoticeRef.current = currentNoticeText;
    }
  }, [settings.noticeText, settings.showNotice]);

  // 3. Real-time Order Placed (Admin & Shop User) & Order Confirmed Status Detector (Shop User)
  useEffect(() => {
    if (orders.length === 0) return;

    if (isInitialOrderLoadRef.current) {
      previousOrderMapRef.current = new Map(orders.map((o) => [o.id, o.status]));
      isInitialOrderLoadRef.current = false;
      return;
    }

    // A. Identify New Orders (Placing an order -> Admin Notification Tone)
    const newOrders = orders.filter((o) => !previousOrderMapRef.current.has(o.id));

    if (newOrders.length > 0) {
      const isOwnerAdmin = currentUser?.email?.trim().toLowerCase() === 'quickifyowner@gmail.com';
      const isUserAdmin = isAdmin || isOwnerAdmin;

      // Admin Order Notification Tone System & Toast Alert: Automatically triggers ONLY for Admin / Owner Admin
      if (isUserAdmin) {
        playOrderNotificationSound(
          settings.adminOrderAudioUrl,
          settings.adminOrderAudioDuration ?? 6,
          settings.enableAdminOrderAudio ?? true
        );

        const newestOrder = newOrders[0];
        sendBrowserNotification(
          `🔔 নতুন অর্ডার প্রাপ্তি! #${newestOrder.id}`,
          `${newestOrder.productName} - ৳${newestOrder.price.toLocaleString()} (${newestOrder.name})`
        );

        setLatestToastOrder(newestOrder);
      }

      const newItems: OrderNotificationItem[] = newOrders.map((o) => ({
        id: 'notif-order-' + o.id + '-' + Date.now(),
        order: o,
        type: 'order',
        title: `🔔 নতুন অর্ডার #${o.id}`,
        body: `${o.productName} - ৳${o.price.toLocaleString()} (${o.name})`,
        timestamp: o.createdAt || new Date().toISOString(),
        isRead: false,
      }));

      setOrderNotifications((prev) => [...newItems, ...prev]);
    }

    // B. Identify Order Status Updates (Order Confirmed -> Shop User)
    const statusChangedOrders = orders.filter((o) => {
      const prevStatus = previousOrderMapRef.current.get(o.id);
      return prevStatus !== undefined && prevStatus !== o.status;
    });

    if (statusChangedOrders.length > 0) {
      const statusItems: OrderNotificationItem[] = statusChangedOrders.map((o) => {
        const statusLabel = o.status === 'Completed' ? 'কনফার্মড (Completed)' : o.status;
        return {
          id: 'notif-status-' + o.id + '-' + Date.now(),
          order: o,
          type: 'order_status',
          title: `✅ অর্ডার #${o.id} - ${statusLabel}`,
          body: `${o.productName} - আপনার অর্ডারটি ${o.status === 'Completed' ? 'সফলভাবে কনফার্ম করা হয়েছে' : 'স্ট্যাটাস আপডেট করা হয়েছে'}।`,
          timestamp: new Date().toISOString(),
          isRead: false,
        };
      });

      setOrderNotifications((prev) => [...statusItems, ...prev]);

      const latestUpdatedOrder = statusChangedOrders[0];
      const statusText = latestUpdatedOrder.status === 'Completed' ? 'কনফার্মড/সম্পন্ন' : latestUpdatedOrder.status;
      sendBrowserNotification(
        `✅ আপনার অর্ডারটি কনফার্ম হয়েছে! #${latestUpdatedOrder.id}`,
        `অর্ডার #${latestUpdatedOrder.id} (${latestUpdatedOrder.productName}) এর বর্তমান স্ট্যাটাস: ${statusText}।`
      );
    }

    previousOrderMapRef.current = new Map(orders.map((o) => [o.id, o.status]));
  }, [orders]);

  const handleMarkAllAsRead = () => {
    setOrderNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
  };

  const handleClearNotifications = () => {
    setOrderNotifications([]);
  };

  const handleRequestPermission = async () => {
    const granted = await requestBrowserNotificationPermission();
    setIsNotificationPermissionGranted(granted);
  };

  const handleSelectNotificationOrder = (order: Order) => {
    if (isAdmin || isUserAdmin) {
      setIsAdmin(true);
      setShowAdminPinModal(false);
      setShowNotificationModal(false);
      setSelectedProductDetails(null);
      setShowMerchantDashboardModal(false);
      setShowSellerDashboardModal(false);
      setShowResellerModal(false);
      setAdminInitialTab('orders');
      setAdminInitialOrderSearch(order.id);
    } else {
      handleOpenTrackOrder(order.id);
    }
    setOrderNotifications((prev) =>
      prev.map((item) => (item.order?.id === order.id ? { ...item, isRead: true } : item))
    );
  };

  // Owner Admin portal triggers: URL parameter ?admin or #admin or Ctrl+Shift+A
  useEffect(() => {
    const checkAdminTrigger = () => {
      const urlParams = new URLSearchParams(window.location.search);
      if (
        urlParams.has('admin') ||
        urlParams.get('login') === 'admin' ||
        window.location.hash === '#admin'
      ) {
        setShowAdminPinModal(true);
      }
    };

    checkAdminTrigger();
    window.addEventListener('popstate', checkAdminTrigger);
    window.addEventListener('hashchange', checkAdminTrigger);

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+A or Alt+Shift+A shortcut for Owner Admin
      if ((e.ctrlKey || e.metaKey || e.altKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setShowAdminPinModal(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', checkAdminTrigger);
      window.removeEventListener('hashchange', checkAdminTrigger);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Refresh data from storage
  const loadData = useCallback(() => {
    setProducts(getProducts());
    setBanners(getBanners());
    setOrders(getOrders());
    setSettings(getSettings());
  }, []);

  useEffect(() => {
    loadData();

    // Event listener for instant real-time synchronization
    const handleStorageChange = () => {
      loadData();
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadData]);

  // Initialize Pixel Tracking Scripts
  useEffect(() => {
    if (settings.pixelSettings) {
      initPixels(settings.pixelSettings);
    }
  }, [settings.pixelSettings]);

  // Dynamic SEO & Open Graph Meta Tags Updater
  useEffect(() => {
    const siteTitle = settings.websiteName || 'Quickify';
    const siteDesc = settings.metaDescription || 'Quickify - Your trusted platform for instant digital products, e-books, courses, software, and premium gadgets in Bangladesh.';
    const siteKeywords = settings.metaKeywords || 'quickify, digital products, e-books, courses, software, gadgets, buy online, bangladesh';
    
    const officialLogo = (settings.logoUrl && settings.logoUrl !== '/digital_guru_logo.svg' && settings.logoUrl !== '/digital_guru_logo.png')
      ? settings.logoUrl
      : '/quickify_logo.png';

    const defaultOgPng = '/og-image.png';
    const officialOgImage = (officialLogo === '/quickify_logo.svg')
      ? defaultOgPng
      : officialLogo;

    const absoluteOfficialLogoUrl = officialLogo.startsWith('http')
      ? officialLogo
      : window.location.origin + (officialLogo.startsWith('/') ? officialLogo : '/' + officialLogo);

    const absoluteOgImageUrl = officialOgImage.startsWith('http')
      ? officialOgImage
      : window.location.origin + (officialOgImage.startsWith('/') ? officialOgImage : '/' + officialOgImage);

    const currentUrl = window.location.href;

    const setMeta = (attrName: string, attrVal: string, contentVal: string) => {
      let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrVal);
        document.head.appendChild(el);
      }
      el.setAttribute('content', contentVal);
    };

    const setLink = (relVal: string, hrefVal: string, typeVal?: string, sizesVal?: string) => {
      const selector = sizesVal 
        ? `link[rel="${relVal}"][sizes="${sizesVal}"]` 
        : `link[rel="${relVal}"]`;
      let el = document.querySelector(selector) as HTMLLinkElement;
      if (!el) {
        el = document.createElement('link');
        el.rel = relVal;
        if (typeVal) el.type = typeVal;
        if (sizesVal) el.sizes = sizesVal;
        document.head.appendChild(el);
      }
      el.href = hrefVal;
    };

    // Always keep browser tab title clean
    document.title = siteTitle;

    // Dynamically update browser tab favicons & icons to official store logo (SVG / PNG / Custom Logo)
    const targetLogo = officialLogo || '/quickify_logo.svg';

    const iconLinks = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
    );
    iconLinks.forEach((link) => {
      if (link.rel === 'apple-touch-icon' && targetLogo.endsWith('.svg')) {
        link.href = '/apple-touch-icon.png';
        link.type = 'image/png';
        return;
      }
      link.href = targetLogo;
      if (targetLogo.endsWith('.svg')) {
        link.type = 'image/svg+xml';
      } else if (targetLogo.endsWith('.png') || targetLogo.startsWith('data:image/png')) {
        link.type = 'image/png';
      }
    });

    setLink('shortcut icon', targetLogo);
    setLink('icon', targetLogo, targetLogo.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
    setLink('apple-touch-icon', targetLogo.endsWith('.svg') ? '/apple-touch-icon.png' : targetLogo, 'image/png');
    setLink('manifest', '/manifest.json');

    // Meta keywords & site name
    if (siteKeywords) {
      setMeta('name', 'keywords', siteKeywords);
    }
    setMeta('property', 'og:site_name', siteTitle);
    setMeta('property', 'og:image:alt', `${siteTitle} Official Logo`);

    if (selectedProductDetails) {
      const prodTitle = `${selectedProductDetails.name} | ৳${selectedProductDetails.price.toLocaleString()} - ${siteTitle}`;
      const prodDesc = selectedProductDetails.description.slice(0, 160) + (selectedProductDetails.description.length > 160 ? '...' : '');
      const prodImg = selectedProductDetails.image?.startsWith('http')
        ? selectedProductDetails.image
        : window.location.origin + (selectedProductDetails.image?.startsWith('/') ? selectedProductDetails.image : '/' + (selectedProductDetails.image || 'og-image.png'));

      // Primary Meta
      setMeta('name', 'title', prodTitle);
      setMeta('name', 'description', prodDesc);

      // Open Graph
      setMeta('property', 'og:title', prodTitle);
      setMeta('property', 'og:description', prodDesc);
      setMeta('property', 'og:image', prodImg);
      setMeta('property', 'og:image:secure_url', prodImg);
      setMeta('property', 'og:url', currentUrl);
      setMeta('property', 'og:type', 'product');

      // Twitter Card
      setMeta('property', 'twitter:title', prodTitle);
      setMeta('property', 'twitter:description', prodDesc);
      setMeta('property', 'twitter:image', prodImg);
      setMeta('property', 'twitter:url', currentUrl);
    } else {
      setMeta('name', 'title', siteTitle);
      setMeta('name', 'description', siteDesc);

      setMeta('property', 'og:title', siteTitle);
      setMeta('property', 'og:description', siteDesc);
      setMeta('property', 'og:image', absoluteOgImageUrl);
      setMeta('property', 'og:image:secure_url', absoluteOgImageUrl);
      setMeta('property', 'og:url', currentUrl);
      setMeta('property', 'og:type', 'website');

      setMeta('property', 'twitter:title', siteTitle);
      setMeta('property', 'twitter:description', siteDesc);
      setMeta('property', 'twitter:image', absoluteOgImageUrl);
      setMeta('property', 'twitter:url', currentUrl);
    }

    // Dynamic Schema.org JSON-LD Structured Data
    try {
      let ldJsonScript = document.querySelector('script[type="application/ld+json"]') as HTMLScriptElement;
      if (!ldJsonScript) {
        ldJsonScript = document.createElement('script');
        ldJsonScript.type = 'application/ld+json';
        document.head.appendChild(ldJsonScript);
      }
      ldJsonScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'OnlineStore',
        'name': siteTitle,
        'alternateName': `${siteTitle} Shop`,
        'url': window.location.origin,
        'logo': absoluteOfficialLogoUrl,
        'image': absoluteOfficialLogoUrl,
        'description': siteDesc,
        'sameAs': [
          settings.socialLinks?.facebook,
          settings.socialLinks?.tiktok,
          settings.socialLinks?.telegram,
          settings.socialLinks?.youtube,
          settings.socialLinks?.whatsapp ? `https://wa.me/${settings.socialLinks.whatsapp}` : ''
        ].filter(Boolean)
      });
    } catch (e) {
      console.warn('Failed to update JSON-LD:', e);
    }
  }, [selectedProductDetails, settings]);

  // Track ViewContent when a direct shared product URL resolves from clean path or legacy query
  useEffect(() => {
    const parsed = parseCurrentRoute();
    if (parsed.type === 'product' && products.length > 0 && !selectedProductDetails) {
      const found = matchProductByRouteKey(products, parsed.productKey);
      if (found) {
        pendingDeepLinkRef.current = null;
        setSelectedProductDetails(found);
        trackViewContent(found, settings.pixelSettings);
      }
    }
  }, [products, settings.pixelSettings, selectedProductDetails]);

  // Track PageView on category switch
  useEffect(() => {
    trackPageView(`Shop - Category ${selectedCategory}`, settings.pixelSettings);
  }, [selectedCategory, settings.pixelSettings]);

  // Category counts calculation
  const categoryCounts = React.useMemo(() => {
    const merchantProfiles = getMerchantProfiles();
    const activeProds = products.filter((p) => {
      if (p.isActive === false) return false;
      if (p.merchantId) {
        const mProfile = merchantProfiles.find((m) => m.id === p.merchantId || m.userEmail === p.merchantId);
        if (!mProfile || mProfile.status !== 'Approved') return false;
      }
      return true;
    });
    const counts: Record<string, number> = { All: activeProds.length };
    activeProds.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Filtered products list for shop
  const shopProducts = React.useMemo(() => {
    const merchantProfiles = getMerchantProfiles();
    return products.filter((p) => {
      if (p.isActive === false && !isAdmin) return false;

      // Merchant Product Verification Check:
      // Products added by a merchant will ONLY show up on the public storefront once Admin approves the Merchant Account!
      if (p.merchantId && !isAdmin) {
        const mProfile = merchantProfiles.find((m) => m.id === p.merchantId || m.userEmail === p.merchantId);
        if (!mProfile || mProfile.status !== 'Approved') {
          return false;
        }
      }

      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    }).sort((a, b) => {
      const isAActive = Boolean(a.isBoosted && (!a.boostExpiresAt || new Date(a.boostExpiresAt) > new Date()));
      const isBActive = Boolean(b.isBoosted && (!b.boostExpiresAt || new Date(b.boostExpiresAt) > new Date()));
      if (isAActive && !isBActive) return -1;
      if (!isAActive && isBActive) return 1;
      return 0;
    });
  }, [products, selectedCategory, searchQuery, isAdmin]);

  // Open Product Details handler with Pixel ViewContent tracking
  const handleOpenProductDetails = (product: Product) => {
    stopWelcomeMusic();
    setSelectedProductDetails(product);
    trackViewContent(product, settings.pixelSettings);
  };

  // Handle Home Navigation (Reset filters, search, close detail modals, scroll to top)
  const handleGoHome = () => {
    pendingDeepLinkRef.current = null;
    setSelectedCategory('All');
    setSearchQuery('');
    setSelectedProductDetails(null);
    setSelectedMerchantPage(null);
    setShowSellLibraryView(false);
    setShowResellerZoneView(false);
    setShowVipLibraryView(false);
    setShowFreeAppsView(false);
    setShowVipModal(false);
    setShowTrackOrderModal(false);
    setShowMerchantDashboardModal(false);
    setShowSellerDashboardModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open Checkout handler with Pixel AddToCart & InitiateCheckout tracking
  const handleOpenCheckout = (product: Product) => {
    stopWelcomeMusic();
    trackAddToCart(product, settings.pixelSettings);
    trackInitiateCheckout(product, settings.pixelSettings);

    if (product.category === 'Gadget') {
      setCheckoutProduct(product);
    } else {
      setReceiveInfoProduct(product);
    }
  };

  const handleProceedFromReceiveInfo = (product: Product, customerInfo: { name: string; whatsapp: string; gmail?: string }) => {
    setReceiveInfoProduct(null);
    setCustomerReceiveInfo(customerInfo);
    setCheckoutProduct(product);
  };

  // Handle Order Completion with Pixel Purchase tracking
  const handleOrderComplete = (order: Order) => {
    setCheckoutProduct(null);
    setCompletedOrder(order);

    // Trigger Customer Order Confirmation Notification Tone System (5 to 7 seconds)
    playOrderNotificationSound(
      settings.customerOrderAudioUrl || settings.adminOrderAudioUrl,
      settings.customerOrderAudioDuration ?? 6,
      settings.enableCustomerOrderAudio ?? true
    );

    trackPurchase(order, settings.pixelSettings);
    loadData();
  };

  const isOwnerAdmin = currentUser?.email?.trim().toLowerCase() === 'quickifyowner@gmail.com';
  const isUserAdmin = isAdmin || isOwnerAdmin;

  // Filter notifications: Non-admin users see product/store updates and status notifications, but NEVER admin new order alerts (type === 'order')
  const visibleNotifications = isUserAdmin
    ? orderNotifications
    : orderNotifications.filter((n) => n.type !== 'order');

  // Unread notifications count
  const unreadNotificationCount = visibleNotifications.filter((n) => !n.isRead).length;

  // Check if user is on the main homepage (100% volume for welcome music, 20% on other pages/modals)
  const isHomePage =
    !isAdmin &&
    !selectedProductDetails &&
    !checkoutProduct &&
    !completedOrder &&
    !showAdminPinModal &&
    !showTrackOrderModal &&
    !showNotificationModal &&
    !showGoogleLoginModal &&
    !showVipModal &&
    !showVipDeliveryLinksModal &&
    !showCartDrawer &&
    !isSideDrawerOpen;

  // If in Admin Panel view
  if (isAdmin) {
    return (
      <>
        {/* Global Background Welcome Music Player */}
        <WelcomeMusicPlayer
          audioUrl={settings.welcomeAudioUrl}
          enabled={settings.enableWelcomeAudio}
          isHomePage={isHomePage}
        />
        <AdminDashboard
          products={products}
          banners={banners}
          orders={orders}
          settings={settings}
          onRefresh={loadData}
          onExitAdmin={() => setIsAdmin(false)}
          unreadNotificationCount={unreadNotificationCount}
          onOpenNotificationModal={() => setShowNotificationModal(true)}
          initialTab={adminInitialTab}
          initialOrderSearch={adminInitialOrderSearch}
        />
        <OrderToastNotification
          order={latestToastOrder}
          onDismiss={() => setLatestToastOrder(null)}
          onViewOrder={(order) => {
            setIsAdmin(true);
            setShowNotificationModal(false);
            setAdminInitialTab('orders');
            setAdminInitialOrderSearch(order.id);
            setLatestToastOrder(null);
          }}
        />
        <NotificationModal
          isOpen={showNotificationModal}
          onClose={() => setShowNotificationModal(false)}
          notifications={visibleNotifications}
          onMarkAllAsRead={handleMarkAllAsRead}
          onClearNotifications={handleClearNotifications}
          onSelectOrder={handleSelectNotificationOrder}
          isNotificationPermissionGranted={isNotificationPermissionGranted}
          onRequestPermission={handleRequestPermission}
          isAdmin={true}
        />
      </>
    );
  }



  return (
    <div className="min-h-screen w-full overflow-x-hidden relative bg-white text-slate-900 font-sans flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Global Background Welcome Music Player */}
      <WelcomeMusicPlayer
        audioUrl={settings.welcomeAudioUrl}
        enabled={settings.enableWelcomeAudio}
        isHomePage={isHomePage}
      />
      
      {/* Top Header & Navigation - Always visible above */}
      <div>
        <Header
          settings={settings}
          products={products}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isAdmin={isAdmin}
          onOpenAdminPinModal={() => {
            stopWelcomeMusic();
            setShowAdminPinModal(true);
          }}
          onExitAdmin={() => setIsAdmin(false)}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
          categoryCounts={categoryCounts}
          onOpenTrackOrder={() => handleOpenTrackOrder()}
          onOpenSideDrawer={() => {
            stopWelcomeMusic();
            setIsSideDrawerOpen(true);
          }}
          currentUser={currentUser}
          isVip={isVip}
          onOpenGoogleLoginModal={() => {
            stopWelcomeMusic();
            setShowGoogleLoginModal(true);
          }}
          onLogout={handleLogout}
          onUpdateUserAvatar={handleUpdateUserAvatar}
          unreadNotificationCount={unreadNotificationCount}
          onOpenNotificationModal={() => {
            stopWelcomeMusic();
            setShowNotificationModal(true);
          }}
          cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
          onOpenCart={() => {
            stopWelcomeMusic();
            setShowCartDrawer(true);
          }}
          onOpenSellProductModal={() => {
            stopWelcomeMusic();
            setSelectedSellProductRate(null);
            setShowSellProductModal(true);
          }}
          onOpenSellerDashboard={() => {
            stopWelcomeMusic();
            setShowSellerDashboardModal(true);
          }}
          onOpenSellLibrary={handleOpenSellLibrary}
          onOpenMerchantDashboard={() => {
            stopWelcomeMusic();
            setShowMerchantDashboardModal(true);
          }}
          isMerchant={isMerchant}
          onOpenResellerModal={handleOpenResellerModal}
          isResellerApproved={isResellerApproved}
          onOpenAppInstallModal={() => setShowAppInstallModal(true)}
        />

        {/* Top Hero Banner Auto Slider with embedded Category Filter Tabs on the white page - Always visible above */}
        {!searchQuery ? (
          <HeroSlider
            banners={banners}
            products={products}
            onOpenProductDetails={handleOpenProductDetails}
            onPurchaseProduct={handleOpenCheckout}
            onGoHome={handleGoHome}
            onOpenSideDrawer={() => {
              stopWelcomeMusic();
              setIsSideDrawerOpen(true);
            }}
            logoUrl={settings.logoUrl}
            websiteName={settings.websiteName}
            websiteBio={settings.websiteBio}
            socialLinks={settings.socialLinks}
          >
            <CategoryFilter
              selectedCategory={selectedCategory}
              onSelectCategory={handleSelectCategory}
              categoryCounts={categoryCounts}
              isVip={isVip}
              onOpenVipModal={() => {
                stopWelcomeMusic();
                setShowVipModal(true);
              }}
              onOpenVipDeliveryLinksModal={() => {
                handleOpenVipLibrary();
              }}
              onOpenSellProductModal={() => {
                stopWelcomeMusic();
                setShowSellProductModal(true);
              }}
              onOpenSellerDashboard={() => {
                stopWelcomeMusic();
                setShowSellerDashboardModal(true);
              }}
              onOpenSellLibrary={handleOpenSellLibrary}
              onOpenFreeAppsModal={() => {
                handleOpenFreeAppsStore();
              }}
              categoryImages={settings.categoryImages}
              embedded={true}
              vipPrice={settings.vipPlan?.price}
            />
          </HeroSlider>
        ) : (
          /* Standalone Category Filter during active search query */
          <CategoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            categoryCounts={categoryCounts}
            isVip={isVip}
            onOpenVipModal={() => {
              stopWelcomeMusic();
              setShowVipModal(true);
            }}
            onOpenVipDeliveryLinksModal={() => {
              handleOpenVipLibrary();
            }}
            onOpenSellProductModal={() => {
              stopWelcomeMusic();
              setShowSellProductModal(true);
            }}
            onOpenSellerDashboard={() => {
              stopWelcomeMusic();
              setShowSellerDashboardModal(true);
            }}
            onOpenSellLibrary={handleOpenSellLibrary}
            onOpenFreeAppsModal={() => {
              handleOpenFreeAppsStore();
            }}
            categoryImages={settings.categoryImages}
            embedded={false}
            vipPrice={settings.vipPlan?.price}
          />
        )}

        {/* Smooth Fade In / Fade Out View Switching in place of Product Library */}
        <AnimatePresence mode="wait">
          {selectedMerchantPage ? (
            <motion.div
              id="merchant-store-section"
              key={`merchant-store-${selectedMerchantPage.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <MerchantStorePage
                merchant={selectedMerchantPage}
                products={products}
                settings={settings}
                onBackToShop={() => setSelectedMerchantPage(null)}
                onOpenProductDetails={handleOpenProductDetails}
                onBuyOrOrder={handleOpenCheckout}
                onAddToCart={handleAddToCart}
                isVip={isVip}
                isOwnerAdmin={isUserAdmin}
              />
            </motion.div>
          ) : showSellLibraryView ? (
            <motion.div
              id="sell-library-section"
              key="sell-library-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <SellLibraryPage
                settings={settings}
                onOpenSellModalWithProduct={(rateItem) => {
                  stopWelcomeMusic();
                  setSelectedSellProductRate(rateItem);
                  setShowSellProductModal(true);
                }}
                onOpenGenericSellModal={() => {
                  stopWelcomeMusic();
                  setSelectedSellProductRate(null);
                  setShowSellProductModal(true);
                }}
                onOpenSellerDashboard={() => {
                  stopWelcomeMusic();
                  setShowSellerDashboardModal(true);
                }}
                onBackToShop={() => setShowSellLibraryView(false)}
              />
            </motion.div>
          ) : showResellerZoneView ? (
            <motion.div
              id="reseller-zone-section"
              key="reseller-zone-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <ResellerZonePage
                currentUserEmail={currentUser?.email}
                currentUserId={currentUser?.uid}
                currentUserName={currentUser?.name}
                products={products}
                onOpenProductDetails={handleOpenProductDetails}
                onOpenProductModal={(p) => {
                  handleOpenCheckout(p);
                }}
                onRefresh={() => {
                  setProducts(getProducts());
                  setOrders(getOrders());
                  setSettings(getSettings());
                }}
                onBackToShop={() => setShowResellerZoneView(false)}
              />
            </motion.div>
          ) : showVipLibraryView ? (
            <motion.div
              id="vip-library-section"
              key="vip-library-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <VipLibraryPage
                products={products}
                settings={settings}
                currentUser={currentUser}
                vipMembers={getVipMembers()}
                onBackToShop={() => setShowVipLibraryView(false)}
                onOpenProductDetails={handleOpenProductDetails}
                onOpenCheckout={handleOpenCheckout}
                onAddToCart={handleAddToCart}
                onOpenVipModal={() => {
                  stopWelcomeMusic();
                  setShowVipModal(true);
                }}
                isVip={isVip}
              />
            </motion.div>
          ) : showFreeAppsView ? (
            <motion.div
              id="free-apps-section"
              key="free-apps-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              <FreeAppsModal
                isOpen={true}
                embedded={true}
                onClose={() => setShowFreeAppsView(false)}
                onBackToShop={() => setShowFreeAppsView(false)}
              />
            </motion.div>
          ) : (
            <motion.div
              id="product-library-section"
              key="product-library-view"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
            >
              {/* Products Grid Section */}
              <main id="products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-1 sm:pt-2 pb-6">
                
                {/* Centered Section Heading (Moved higher up, lightly below the hero banner) */}
                <div className="flex flex-col items-center justify-center text-center mt-1 mb-4 sm:mt-2 sm:mb-6">
                  <h2 className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight flex items-center justify-center gap-2">
                    <span className="bg-gradient-to-r from-red-600 via-red-900 to-black bg-clip-text text-transparent drop-shadow-xs">
                      Quickify {selectedCategory === 'All' ? 'Product Library' : `${selectedCategory} Library`}
                    </span>
                  </h2>

                  {/* Sleek Slim Animated Red-Golden Loading Line (Longer & No Shade) */}
                  <div className="relative mt-2.5 sm:mt-3 w-64 sm:w-80 md:w-96 h-[2px] bg-red-100/60 rounded-full overflow-hidden">
                    <motion.div
                      className="absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-red-600 via-amber-400 to-yellow-400 rounded-full shadow-xs"
                      animate={{
                        left: ['-35%', '100%'],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.8,
                        ease: 'easeInOut',
                      }}
                    />
                  </div>
                </div>

                {/* Grid View */}
                {shopProducts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6">
                    {shopProducts.map((product, idx) => (
                      <ProductCard
                        key={`shop-prod-${product.id}-${idx}`}
                        product={product}
                        onOpenDetails={handleOpenProductDetails}
                        onBuyOrOrder={handleOpenCheckout}
                        onAddToCart={handleAddToCart}
                        isVip={isVip}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center my-8 shadow-xs max-w-md mx-auto">
                    <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-3">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-base">No Products Found!</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Try selecting another category or change your search keywords.
                    </p>
                    <button
                      onClick={() => {
                        setSelectedCategory('All');
                        setSearchQuery('');
                      }}
                      className="mt-4 bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors"
                    >
                      View All Products
                    </button>
                  </div>
                )}

                {/* Customer Reviews & Proofs Section (Seamlessly on same page under products) */}
                <CustomerReviewsSection
                  products={products}
                  onOpenProductDetails={handleOpenProductDetails}
                />

              </main>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <Footer
        settings={settings}
        currentUser={currentUser}
        onSelectCategory={handleSelectCategory}
        onOpenAdminPinModal={() => setShowAdminPinModal(true)}
        isHomePage={isHomePage}
      />

      {/* Side Navigation Drawer Sheet */}
      <SideDrawer
        isOpen={isSideDrawerOpen}
        onClose={() => setIsSideDrawerOpen(false)}
        settings={settings}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        categoryCounts={categoryCounts}
        currentUser={currentUser}
        onLoginWithGoogle={() => {
          stopWelcomeMusic();
          setShowGoogleLoginModal(true);
        }}
        onOpenGoogleLoginModal={() => {
          stopWelcomeMusic();
          setShowGoogleLoginModal(true);
        }}
        onLogout={handleLogout}
        onOpenTrackOrder={() => handleOpenTrackOrder()}
        isAdmin={isAdmin}
        onOpenAdminPinModal={() => {
          stopWelcomeMusic();
          setShowAdminPinModal(true);
        }}
        onExitAdmin={() => setIsAdmin(false)}
        isVip={isVip}
        onOpenVipModal={() => {
          stopWelcomeMusic();
          setShowVipModal(true);
        }}
        onOpenVipDeliveryLinksModal={() => {
          stopWelcomeMusic();
          setShowVipDeliveryLinksModal(true);
        }}
        onOpenSellProductModal={() => {
          stopWelcomeMusic();
          setSelectedSellProductRate(null);
          setShowSellProductModal(true);
        }}
        onOpenSellerDashboard={() => {
          stopWelcomeMusic();
          setShowSellerDashboardModal(true);
        }}
        onOpenSellLibrary={handleOpenSellLibrary}
        onOpenMerchantDashboard={() => {
          stopWelcomeMusic();
          setShowMerchantDashboardModal(true);
        }}
        isMerchant={isMerchant}
        onOpenResellerModal={handleOpenResellerModal}
        isResellerApproved={isResellerApproved}
        onOpenFreeAppsModal={() => {
          handleOpenFreeAppsStore();
        }}
        onOpenAppInstallModal={() => setShowAppInstallModal(true)}
      />

      {/* Floating Buttons */}
      <BackToTopButton
        hasWhatsApp={Boolean(settings.socialLinks?.whatsapp)}
        isCartPopupVisible={showCartPopup}
      />
      <WhatsAppButton number={settings.socialLinks.whatsapp} />

      {/* Small Bottom-Right Shopping Cart Popup when product is added */}
      <CartToastPopup
        product={cartPopupProduct}
        totalCartItems={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
        isOpen={showCartPopup}
        onClose={() => setShowCartPopup(false)}
        onViewCart={() => {
          setShowCartPopup(false);
          setShowCartDrawer(true);
        }}
        onCheckout={() => {
          setShowCartPopup(false);
          if (cartItems.length > 0) {
            handleProceedToCheckoutFromCart(cartItems);
          } else if (cartPopupProduct) {
            handleOpenCheckout(cartPopupProduct);
          }
        }}
      />

      {/* Modals */}
      <GoogleLoginModal
        isOpen={showGoogleLoginModal}
        onClose={() => setShowGoogleLoginModal(false)}
        onLoginSuccess={handleGoogleLoginSuccess}
        correctAdminPin={settings.adminPin}
      />
      {selectedProductDetails && (
        <ProductDetailModal
          product={selectedProductDetails}
          onClose={() => setSelectedProductDetails(null)}
          onBuyOrOrder={(p) => {
            setSelectedProductDetails(null);
            handleOpenCheckout(p);
          }}
          onAddToCart={handleAddToCart}
          isVip={isVip}
          onOpenVipModal={() => {
            setSelectedProductDetails(null);
            setShowVipModal(true);
          }}
          onOpenVipDeliveryLinksModal={() => {
            setSelectedProductDetails(null);
            handleOpenVipLibrary();
          }}
          onOpenMerchantStore={handleOpenMerchantStorePage}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={showCartDrawer}
        onClose={() => setShowCartDrawer(false)}
        cartItems={cartItems}
        warningMessage={cartWarningMessage}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onProceedToCheckout={handleProceedToCheckoutFromCart}
      />

      {checkoutProduct && (
        <CheckoutModal
          product={checkoutProduct}
          settings={settings}
          currentUserEmail={currentUser?.email}
          currentUserId={currentUser?.uid}
          initialName={customerReceiveInfo?.name}
          initialWhatsApp={customerReceiveInfo?.whatsapp}
          initialGmail={customerReceiveInfo?.gmail}
          onBack={checkoutProduct.category !== 'Gadget' ? () => {
            const prod = checkoutProduct;
            setCheckoutProduct(null);
            setReceiveInfoProduct(prod);
          } : undefined}
          onClose={() => {
            setCheckoutProduct(null);
            setCustomerReceiveInfo(null);
          }}
          onOrderComplete={(order) => {
            setCustomerReceiveInfo(null);
            handleOrderComplete(order);
          }}
        />
      )}

      {receiveInfoProduct && (
        <ProductReceiveInfoModal
          product={receiveInfoProduct}
          settings={settings}
          currentUserEmail={currentUser?.email}
          onClose={() => setReceiveInfoProduct(null)}
          onProceedToCheckout={handleProceedFromReceiveInfo}
        />
      )}

      {completedOrder && (
        <OrderSuccessModal
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}

      {showAdminPinModal && (
        <AdminPinModal
          correctPin={settings.adminPin}
          onSuccess={() => {
            setShowAdminPinModal(false);
            setIsAdmin(true);
          }}
          onClose={() => setShowAdminPinModal(false)}
        />
      )}

      {showTrackOrderModal && (
        <TrackOrderModal
          initialQuery={trackOrderInitialQuery}
          onClose={() => {
            setShowTrackOrderModal(false);
            setTrackOrderInitialQuery('');
          }}
        />
      )}

      {/* VIP Lifetime & Yearly Membership Modal */}
      <VipMembershipModal
        isOpen={showVipModal}
        onClose={() => setShowVipModal(false)}
        settings={settings}
        currentUser={currentUser}
        vipMembers={getVipMembers()}
        isVip={isVip}
        onOpenCheckout={(vipProduct) => {
          setShowVipModal(false);
          handleOpenCheckout(vipProduct);
        }}
        onOpenGoogleLoginModal={() => {
          setShowVipModal(false);
          setShowGoogleLoginModal(true);
        }}
        onOpenVipDeliveryLinksModal={() => {
          setShowVipModal(false);
          handleOpenVipLibrary();
        }}
      />

      {/* VIP Delivery Links Modal (Course, Resource, eBook) */}
      <VipDeliveryLinksModal
        isOpen={showVipDeliveryLinksModal}
        onClose={() => setShowVipDeliveryLinksModal(false)}
        products={products}
        isVip={isVip}
        onOpenProductDetails={(prod) => {
          setSelectedProductDetails(prod);
        }}
        onOpenVipModal={() => {
          setShowVipDeliveryLinksModal(false);
          setShowVipModal(true);
        }}
      />

      {/* Sell Product Modal for Sellers to submit Gmail/Accounts */}
      <SellProductModal
        isOpen={showSellProductModal}
        onClose={() => setShowSellProductModal(false)}
        settings={settings}
        selectedRateProduct={selectedSellProductRate}
        onOpenSellerDashboard={() => {
          setShowSellProductModal(false);
          setShowSellerDashboardModal(true);
        }}
      />

      {/* Secure Seller Dashboard Modal */}
      <SellerDashboardModal
        isOpen={showSellerDashboardModal}
        onClose={() => setShowSellerDashboardModal(false)}
        currentUser={currentUser}
        onOpenGoogleLoginModal={() => {
          setShowGoogleLoginModal(true);
        }}
        onOpenSellProductModal={() => {
          setShowSellerDashboardModal(false);
          setShowSellProductModal(true);
        }}
        settings={settings}
      />

      {/* Merchant Control Center Modal */}
      <MerchantDashboardModal
        isOpen={showMerchantDashboardModal}
        onClose={() => setShowMerchantDashboardModal(false)}
        currentUserEmail={currentUser?.email}
        currentUserId={currentUser?.uid}
        currentUserName={currentUser?.name}
        products={products}
        orders={orders}
        onRefresh={() => {
          setProducts(getProducts());
          setOrders(getOrders());
          setSettings(getSettings());
        }}
      />

      {/* Reseller Zone & Registration Modal */}
      <ResellerModal
        isOpen={showResellerModal}
        onClose={() => setShowResellerModal(false)}
        currentUserEmail={currentUser?.email}
        currentUserId={currentUser?.uid}
        currentUserName={currentUser?.name}
        products={products}
        onOpenProductDetails={handleOpenProductDetails}
        onOpenProductModal={(p) => {
          handleOpenCheckout(p);
        }}
        onRefresh={() => {
          setProducts(getProducts());
          setOrders(getOrders());
          setSettings(getSettings());
        }}
      />

      {/* Reseller Individual Dashboard Modal */}
      <ResellerDashboardModal
        isOpen={showResellerDashboardModal}
        onClose={() => setShowResellerDashboardModal(false)}
        currentUserEmail={currentUser?.email || null}
        currentUserId={currentUser?.uid || null}
        currentUserName={currentUser?.name || null}
        products={products}
        onOpenProductDetails={handleOpenProductDetails}
        onOpenProductModal={(p) => {
          handleOpenCheckout(p);
        }}
        onRefresh={() => {
          setProducts(getProducts());
          setOrders(getOrders());
          setSettings(getSettings());
        }}
      />

      {/* Global Real-time Notification Banner & Modal */}
      {isUserAdmin && (
        <OrderToastNotification
          order={latestToastOrder}
          onDismiss={() => setLatestToastOrder(null)}
          onViewOrder={(order) => {
            setIsAdmin(true);
            setShowNotificationModal(false);
            setSelectedProductDetails(null);
            setShowMerchantDashboardModal(false);
            setShowSellerDashboardModal(false);
            setShowResellerModal(false);
            setAdminInitialTab('orders');
            setAdminInitialOrderSearch(order.id);
            setLatestToastOrder(null);
          }}
        />
      )}

      <NotificationModal
        isOpen={showNotificationModal}
        onClose={() => setShowNotificationModal(false)}
        notifications={visibleNotifications}
        onMarkAllAsRead={handleMarkAllAsRead}
        onClearNotifications={handleClearNotifications}
        onSelectOrder={handleSelectNotificationOrder}
        onSelectProduct={(prod) => {
          setSelectedProductDetails(prod);
        }}
        onOpenTrackOrder={() => handleOpenTrackOrder()}
        isNotificationPermissionGranted={isNotificationPermissionGranted}
        onRequestPermission={handleRequestPermission}
        settings={settings}
        isAdmin={isUserAdmin}
      />

      {/* Free Apps Play Store Style Modal */}
      <FreeAppsModal
        isOpen={showFreeAppsModal}
        onClose={() => setShowFreeAppsModal(false)}
      />

      {/* App & APK Install Modal */}
      <AppInstallModal
        isOpen={showAppInstallModal}
        onClose={() => setShowAppInstallModal(false)}
        settings={settings}
      />

      {/* 2nd Visit Social Pop-up Modal */}
      <ReturningVisitorPopupModal
        isOpen={showReturningVisitorModal}
        onClose={handleCloseReturningVisitorModal}
        settings={settings}
      />
    </div>
  );
}
