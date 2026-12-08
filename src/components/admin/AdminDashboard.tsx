import React, { useState, useRef, useEffect } from 'react';
import { Product, Banner, Order, SiteSettings, Coupon } from '../../types';
import { AdminProducts } from './AdminProducts';
import { AdminMerchants } from './AdminMerchants';
import { AdminResellers } from './AdminResellers';
import { AdminOrders } from './AdminOrders';
import { AdminBanners } from './AdminBanners';
import { AdminPaymentSettings } from './AdminPaymentSettings';
import { AdminSocialSettings } from './AdminSocialSettings';
import { AdminPixelSettings } from './AdminPixelSettings';
import { AdminReviews } from './AdminReviews';
import { AdminCoupons } from './AdminCoupons';
import { AdminSmsForwarder } from './AdminSmsForwarder';
import { AdminVipMembers } from './AdminVipMembers';
import { AdminCategories } from './AdminCategories';
import { AdminSellSubmissions } from './AdminSellSubmissions';
import { AdminFreeApps } from './AdminFreeApps';
import { AdminCustomerList } from './AdminCustomerList';
import { AdminUserList } from './AdminUserList';
import { AdminPathaoSettings } from './AdminPathaoSettings';
import { AdminPathaoLogs } from './AdminPathaoLogs';
import {
  getCoupons,
  getVipMembers,
  getSellSubmissions,
  getMerchantProfiles,
  getResellerProfiles
} from '../../services/storage';
import {
  Package,
  ShoppingBag,
  Image,
  CreditCard,
  Share2,
  LogOut,
  ShieldCheck,
  Star,
  DollarSign,
  HardDrive,
  ArrowRight,
  CheckCircle,
  Clock,
  XCircle,
  Activity,
  Bell,
  Ticket,
  ChevronLeft,
  ChevronRight,
  Radio,
  Crown,
  Layers,
  Store,
  TrendingUp,
  Search,
  ListFilter,
  X,
  ChevronDown,
  LayoutGrid,
  Zap,
  Smartphone,
  FileSpreadsheet,
  Users
} from 'lucide-react';

interface AdminDashboardProps {
  products: Product[];
  banners: Banner[];
  orders: Order[];
  settings: SiteSettings;
  onRefresh: () => void;
  onExitAdmin: () => void;
  unreadNotificationCount?: number;
  onOpenNotificationModal?: () => void;
  initialTab?: AdminTab;
  initialOrderSearch?: string;
}

export type AdminTab =
  | 'products'
  | 'merchants'
  | 'resellers'
  | 'orders'
  | 'sell_submissions'
  | 'sms_forwarder'
  | 'vip'
  | 'categories'
  | 'payment'
  | 'reviews'
  | 'banners'
  | 'social'
  | 'pixel'
  | 'coupons'
  | 'free_apps'
  | 'customer_list'
  | 'user_list'
  | 'pathao'
  | 'pathao_logs';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  banners,
  orders,
  settings,
  onRefresh,
  onExitAdmin,
  unreadNotificationCount = 0,
  onOpenNotificationModal,
  initialTab,
  initialOrderSearch,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab || 'products');
  const [orderSearchFilter, setOrderSearchFilter] = useState<string>(initialOrderSearch || '');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'Verified' | 'Pending' | 'Cancelled'>('ALL');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
    if (initialOrderSearch !== undefined && initialOrderSearch !== '') {
      setActiveTab('orders');
      setOrderStatusFilter('ALL');
      setOrderSearchFilter(initialOrderSearch);
    }
  }, [initialTab, initialOrderSearch]);

  // Organized Page Directory Drawer / Dropdown State
  const [showFunctionDirectory, setShowFunctionDirectory] = useState<boolean>(false);
  const [directorySearchQuery, setDirectorySearchQuery] = useState<string>('');

  // Mouse Drag, Wheel & Scroll Controls for Tab Bar
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const isMouseDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const isDraggingRef = useRef(false);

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const handleScrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -240, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  const handleScrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 240, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    isMouseDownRef.current = true;
    isDraggingRef.current = false;
    startXRef.current = e.pageX - scrollContainerRef.current.offsetLeft;
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDownRef.current || !scrollContainerRef.current) return;
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    if (Math.abs(walk) > 4) {
      isDraggingRef.current = true;
    }
    scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk;
    checkScroll();
  };

  const handleMouseUpOrLeave = () => {
    isMouseDownRef.current = false;
  };

  const selectTab = (tab: AdminTab) => {
    if (isDraggingRef.current) return;
    setActiveTab(tab);
    setShowFunctionDirectory(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (scrollContainerRef.current && e.deltaY !== 0) {
      scrollContainerRef.current.scrollLeft += e.deltaY;
      checkScroll();
    }
  };

  // Live Count Calculations
  const totalRevenue = orders.reduce((sum, o) => sum + o.price, 0);
  const activeProductsCount = products.filter((p) => p.isActive).length;
  const driveDeliveriesCount = orders.filter((o) => o.driveLink).length;

  const pendingMerchantsCount = getMerchantProfiles().filter((m) => m.status === 'Pending').length;
  const pendingResellersCount = getResellerProfiles().filter((r) => r.status === 'Pending').length;
  const pendingSellSubsCount = getSellSubmissions().filter((s) => s.status === 'Pending').length;
  const activeVipMembersCount = getVipMembers().filter((m) => m.status === 'active').length;
  const couponsCount = getCoupons().length;

  // Complete List of Admin Pages Grouped Categorically for the Directory List
  const ADMIN_FUNCTION_DIRECTORY = [
    {
      categoryName: 'Core Sales & Catalog',
      items: [
        {
          id: 'products' as AdminTab,
          label: 'Products Catalog',
          icon: Package,
          badge: products.length,
          badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
          desc: 'Create, edit products, set wholesale pricing & delivery links'
        },
        {
          id: 'free_apps' as AdminTab,
          label: 'App Upload',
          icon: Smartphone,
          desc: 'Upload, edit and manage Play Store style free Android apps'
        },
        {
          id: 'orders' as AdminTab,
          label: 'Orders & Invoices',
          icon: ShoppingBag,
          badge: orders.length,
          badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          desc: 'Verify customer payments, transactions & PDF invoices'
        },
        {
          id: 'banners' as AdminTab,
          label: 'Hero Banners',
          icon: Image,
          badge: banners.length,
          badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          desc: 'Website primary promotional slider management'
        },
        {
          id: 'categories' as AdminTab,
          label: 'Category Images',
          icon: Layers,
          desc: 'Change category filter icons and photos'
        }
      ]
    },
    {
      categoryName: 'Agents, Resellers & VIP',
      items: [
        {
          id: 'merchants' as AdminTab,
          label: 'Agent Control',
          icon: Store,
          badge: pendingMerchantsCount > 0 ? `${pendingMerchantsCount} Pending` : `${getMerchantProfiles().length} Stores`,
          badgeClass: pendingMerchantsCount > 0 ? 'bg-amber-500 text-slate-950 font-black animate-pulse' : 'bg-purple-100 text-purple-800 border-purple-200',
          desc: 'Approve agent applications, green verify & payouts'
        },
        {
          id: 'resellers' as AdminTab,
          label: 'Reseller Network',
          icon: TrendingUp,
          badge: pendingResellersCount > 0 ? `${pendingResellersCount} Pending` : `${getResellerProfiles().length} Resellers`,
          badgeClass: pendingResellersCount > 0 ? 'bg-amber-500 text-slate-950 font-black animate-pulse' : 'bg-emerald-100 text-emerald-800 border-emerald-200',
          desc: 'Reseller registration, wholesale commissions & rate controls'
        },
        {
          id: 'sell_submissions' as AdminTab,
          label: 'Sell Requests',
          icon: ShoppingBag,
          badge: pendingSellSubsCount > 0 ? `${pendingSellSubsCount} Pending` : `${getSellSubmissions().length} Requests`,
          badgeClass: pendingSellSubsCount > 0 ? 'bg-amber-500 text-slate-950 font-black animate-pulse' : 'bg-teal-100 text-teal-800 border-teal-200',
          desc: 'User account & service selling applications'
        },
        {
          id: 'vip' as AdminTab,
          label: 'VIP Membership',
          icon: Crown,
          badge: `${activeVipMembersCount} Active`,
          badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
          desc: 'VIP members lifetime free product access'
        }
      ]
    },
    {
      categoryName: 'Automation & Payments',
      items: [
        {
          id: 'sms_forwarder' as AdminTab,
          label: 'Auto Delivery & SMS Forwarder',
          icon: Radio,
          badge: settings.autoSmsVerificationEnabled ? 'Live ON' : 'Setup',
          badgeClass: settings.autoSmsVerificationEnabled ? 'bg-emerald-600 text-white font-black' : 'bg-slate-200 text-slate-700',
          desc: 'bKash / Nagad automated payment verification'
        },
        {
          id: 'payment' as AdminTab,
          label: 'Payment Gateways & Numbers',
          icon: CreditCard,
          desc: 'bKash, Nagad, Rocket numbers & audio alert settings'
        },
        {
          id: 'pathao' as AdminTab,
          label: 'Courier',
          icon: Package,
          badge: settings.pathaoSettings?.enabled ? 'চালু' : 'বন্ধ',
          badgeClass: settings.pathaoSettings?.enabled ? 'bg-red-600 text-white font-black' : 'bg-slate-200 text-slate-700',
          desc: 'পাঠাও মার্চেন্ট অ্যাকাউন্ট ও অটো পার্সেল এন্ট্রি'
        },
        {
          id: 'pathao_logs' as AdminTab,
          label: 'Courier Logs',
          icon: FileSpreadsheet,
          badge: `${(settings.pathaoLogs || []).length} Logs`,
          badgeClass: 'bg-slate-900 text-white font-bold',
          desc: 'পাঠাও পার্সেল এন্ট্রি সফল ও ব্যর্থ হিস্ট্রি ও লগ'
        }
      ]
    },
    {
      categoryName: 'Marketing, Coupons & Settings',
      items: [
        {
          id: 'coupons' as AdminTab,
          label: 'Discount Coupons',
          icon: Ticket,
          badge: `${couponsCount} Coupons`,
          badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
          desc: 'Configure promo codes and discount rates'
        },
        {
          id: 'pixel' as AdminTab,
          label: 'Meta & TikTok Pixel',
          icon: Activity,
          desc: 'Facebook & TikTok Pixel tracking ID setup'
        },
        {
          id: 'reviews' as AdminTab,
          label: 'Customer Reviews',
          icon: Star,
          desc: 'Customer feedback & photo proof gallery'
        },
        {
          id: 'social' as AdminTab,
          label: 'SEO, Social & Notice',
          icon: Share2,
          desc: 'Logo, site title, announcement message & social channels'
        },
        {
          id: 'customer_list' as AdminTab,
          label: 'Customer List',
          icon: FileSpreadsheet,
          badge: `${orders.length} Orders`,
          badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
          desc: 'Excel-like sheet view of all customers, whatsapp & gmail'
        },
        {
          id: 'user_list' as AdminTab,
          label: 'User List',
          icon: Users,
          badge: 'Gmail Logins',
          badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          desc: 'Sheet view of all registered customers logged in with Gmail'
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-4 sm:py-6 px-3 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        
        {/* Admin Navigation Bar Header - Light Color Theme */}
        <div className="bg-white text-slate-900 rounded-2xl p-3.5 sm:p-5 shadow-sm border border-slate-200/90 flex flex-row items-center justify-between gap-2.5 sm:gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <img
              src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
              alt={`${settings.websiteName || 'Store'} Logo`}
              className="profile-logo-round w-9 h-9 sm:w-11 sm:h-11 rounded-full object-cover shadow-xs border border-slate-200 shrink-0 bg-white"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/quickify_logo.svg';
              }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-sm sm:text-base md:text-xl font-black text-slate-900 truncate">
                  {settings.websiteName} Admin Control Panel
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {onOpenNotificationModal && (
              <button
                onClick={onOpenNotificationModal}
                className="relative p-2 sm:p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl border border-slate-200 flex items-center justify-center transition-all shadow-2xs cursor-pointer touch-manipulation active:scale-95 shrink-0"
                title={`Notifications (${unreadNotificationCount})`}
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={onExitAdmin}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="hidden xs:inline">Back to Store View</span>
              <span className="xs:hidden">Store View</span>
            </button>
          </div>
        </div>

        {/* Stats Summary Bar - 2 columns on mobile for clean touch layout */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {/* Total Revenue Card */}
          <div
            className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col justify-between ${
              activeTab === 'orders' && orderStatusFilter === 'ALL'
                ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                : 'bg-white border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    setActiveTab('orders');
                    setOrderSearchFilter('');
                    setOrderStatusFilter('ALL');
                  }}
                  className="text-left group cursor-pointer w-full"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-slate-500 group-hover:text-blue-600 transition-colors">
                      Total Revenue
                    </p>
                    <DollarSign className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                  </div>
                  <p className="text-lg sm:text-xl font-black text-slate-900 mt-1">
                    ৳ {totalRevenue.toLocaleString()}
                  </p>
                </button>
              </div>

              {/* Status Filter Buttons */}
              <div className="grid grid-cols-3 gap-1 mt-2.5 pt-2.5 border-t border-slate-100">
                <button
                  onClick={() => {
                    setActiveTab('orders');
                    setOrderSearchFilter('');
                    setOrderStatusFilter('Verified');
                  }}
                  className={`p-1 rounded-lg text-left border transition-all cursor-pointer ${
                    activeTab === 'orders' && orderStatusFilter === 'Verified'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200/80 hover:bg-emerald-100'
                  }`}
                  title="Filter Verified Orders"
                >
                  <div className="text-[9px] font-extrabold flex items-center justify-between">
                    <span>Verified</span>
                    <CheckCircle className="w-2.5 h-2.5 text-emerald-600" />
                  </div>
                  <div className="text-[11px] font-black mt-0.5">
                    {orders.filter((o) => o.status === 'Verified').length}
                  </div>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('orders');
                    setOrderSearchFilter('');
                    setOrderStatusFilter('Pending');
                  }}
                  className={`p-1 rounded-lg text-left border transition-all cursor-pointer ${
                    activeTab === 'orders' && orderStatusFilter === 'Pending'
                      ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                      : 'bg-amber-50 text-amber-900 border-amber-200/80 hover:bg-amber-100'
                  }`}
                  title="Filter Pending Orders"
                >
                  <div className="text-[9px] font-extrabold flex items-center justify-between">
                    <span>Pending</span>
                    <Clock className="w-2.5 h-2.5 text-amber-600" />
                  </div>
                  <div className="text-[11px] font-black mt-0.5">
                    {orders.filter((o) => o.status === 'Pending').length}
                  </div>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('orders');
                    setOrderSearchFilter('');
                    setOrderStatusFilter('Cancelled');
                  }}
                  className={`p-1 rounded-lg text-left border transition-all cursor-pointer ${
                    activeTab === 'orders' && orderStatusFilter === 'Cancelled'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-red-50 text-red-900 border-red-200/80 hover:bg-red-100'
                  }`}
                  title="Filter Cancelled Orders"
                >
                  <div className="text-[9px] font-extrabold flex items-center justify-between">
                    <span>Cancel</span>
                    <XCircle className="w-2.5 h-2.5 text-red-600" />
                  </div>
                  <div className="text-[11px] font-black mt-0.5">
                    {orders.filter((o) => o.status === 'Cancelled').length}
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Total Orders Button */}
          <button
            onClick={() => {
              setActiveTab('orders');
              setOrderSearchFilter('');
              setOrderStatusFilter('ALL');
            }}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer group active:scale-[0.98] ${
              activeTab === 'orders' && orderSearchFilter === '' && orderStatusFilter === 'ALL'
                ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-slate-500 group-hover:text-blue-600 transition-colors">
                Total Orders
              </p>
              <ShoppingBag className="w-4 h-4 text-blue-500 group-hover:text-blue-600 transition-colors" />
            </div>
            <p className="text-lg sm:text-xl font-black text-blue-600 mt-1">
              {orders.length}
            </p>
            <div className="mt-2 text-[10px] font-extrabold text-blue-600 flex items-center gap-1 opacity-80 group-hover:opacity-100">
              <span>View All Invoices</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Active Products Button */}
          <button
            onClick={() => {
              setActiveTab('products');
            }}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer group active:scale-[0.98] ${
              activeTab === 'products'
                ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                : 'bg-white border-slate-200 hover:border-emerald-400 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-slate-500 group-hover:text-emerald-600 transition-colors">
                Active Products
              </p>
              <Package className="w-4 h-4 text-emerald-500 group-hover:text-emerald-600 transition-colors" />
            </div>
            <p className="text-lg sm:text-xl font-black text-emerald-600 mt-1">
              {activeProductsCount}
            </p>
            <div className="mt-2 text-[10px] font-extrabold text-emerald-600 flex items-center gap-1 opacity-80 group-hover:opacity-100">
              <span>Manage Products</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Drive Deliveries Button */}
          <button
            onClick={() => {
              setActiveTab('orders');
              setOrderSearchFilter('drive');
            }}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer group active:scale-[0.98] ${
              activeTab === 'orders' && orderSearchFilter === 'drive'
                ? 'bg-purple-50/80 border-purple-500 ring-2 ring-purple-500/20 shadow-md'
                : 'bg-white border-slate-200 hover:border-purple-400 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-slate-500 group-hover:text-purple-600 transition-colors">
                Drive Deliveries
              </p>
              <HardDrive className="w-4 h-4 text-purple-500 group-hover:text-purple-600 transition-colors" />
            </div>
            <p className="text-lg sm:text-xl font-black text-purple-600 mt-1">
              {driveDeliveriesCount}
            </p>
            <div className="mt-2 text-[10px] font-extrabold text-purple-600 flex items-center gap-1 opacity-80 group-hover:opacity-100">
              <span>Filter Drive Deliveries</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </div>

        {/* 🔘 TOP HORIZONTAL TAB BUTTONS BAR */}
        <div className="space-y-2">
          
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <LayoutGrid className="w-4 h-4 text-blue-600" />
              <span>Admin Function Menu (16 Buttons)</span>
            </h3>

            {/* Organized Directory Modal / Dropdown Toggle Button */}
            <button
              type="button"
              onClick={() => setShowFunctionDirectory(!showFunctionDirectory)}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            >
              <ListFilter className="w-3.5 h-3.5 text-blue-600" />
              <span>{showFunctionDirectory ? 'Close Directory' : '📋 Full Function Directory List'}</span>
            </button>
          </div>

          {/* Scrollable Horizontal Tab Buttons Bar */}
          <div className="relative flex items-center group/tabbar">
            {/* Left Arrow Button */}
            {canScrollLeft && (
              <button
                type="button"
                onClick={handleScrollLeft}
                className="absolute -left-3 z-20 p-2.5 rounded-full bg-white text-slate-800 shadow-lg hover:bg-slate-50 hover:scale-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-slate-200"
                title="Scroll Left"
              >
                <ChevronLeft className="w-5 h-5 text-slate-700" />
              </button>
            )}

            {/* Scrollable Tab Container */}
            <div
              ref={scrollContainerRef}
              onScroll={checkScroll}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              onWheel={handleWheel}
              className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 px-1 no-scrollbar scrollbar-none touch-pan-x overscroll-contain snap-x snap-mandatory cursor-grab active:cursor-grabbing select-none w-full scroll-smooth"
            >
              {/* Button 1: Products */}
              <button
                type="button"
                onClick={() => selectTab('products')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'products'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md border-blue-500 ring-2 ring-blue-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Products
              </button>

              {/* Button 2: Free Apps Upload */}
              <button
                type="button"
                onClick={() => selectTab('free_apps')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'free_apps'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                App Upload
              </button>

              {/* Button 3: Merchant Control System */}
              <button
                type="button"
                onClick={() => selectTab('merchants')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'merchants'
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-md border-purple-500 ring-2 ring-purple-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Agent
              </button>

              {/* Button 4: Reseller Control System */}
              <button
                type="button"
                onClick={() => selectTab('resellers')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'resellers'
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md border-teal-500 ring-2 ring-teal-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Reseller
              </button>

              {/* Button 5: Orders & Invoices */}
              <button
                type="button"
                onClick={() => {
                  if (isDraggingRef.current) return;
                  setActiveTab('orders');
                  setOrderSearchFilter('');
                }}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'orders'
                    ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md border-sky-500 ring-2 ring-sky-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Orders & Invoices
              </button>

              {/* Button 6: Sell Submissions */}
              <button
                type="button"
                onClick={() => selectTab('sell_submissions')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'sell_submissions'
                    ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-md border-emerald-400 ring-2 ring-emerald-400/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Sell Requests
              </button>

              {/* Button 7: VIP Membership */}
              <button
                type="button"
                onClick={() => selectTab('vip')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'vip'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black shadow-md border-amber-400 ring-2 ring-amber-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                VIP Membership
              </button>

              {/* Button 8: Auto Delivery & SMS Forwarder */}
              <button
                type="button"
                onClick={() => selectTab('sms_forwarder')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'sms_forwarder'
                    ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md border-violet-500 ring-2 ring-violet-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                SMS Forwarder
              </button>

              {/* Button 9: Payment Settings */}
              <button
                type="button"
                onClick={() => selectTab('payment')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'payment'
                    ? 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white shadow-md border-blue-600 ring-2 ring-blue-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Payment Gateways
              </button>

              {/* Button: Pathao Courier API */}
              <button
                type="button"
                onClick={() => selectTab('pathao')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'pathao'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md border-red-500 ring-2 ring-red-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                📦 Courier
              </button>

              {/* Button: Courier Logs */}
              <button
                type="button"
                onClick={() => selectTab('pathao_logs')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'pathao_logs'
                    ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md border-slate-900 ring-2 ring-slate-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                📋 Courier Logs
              </button>

              {/* Button 10: Reviews & Ratings */}
              <button
                type="button"
                onClick={() => selectTab('reviews')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'reviews'
                    ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md border-rose-500 ring-2 ring-rose-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Reviews & Ratings
              </button>

              {/* Button 11: Banners */}
              <button
                type="button"
                onClick={() => selectTab('banners')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'banners'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Hero Banners
              </button>

              {/* Button 12: Category Images */}
              <button
                type="button"
                onClick={() => selectTab('categories')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'categories'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md border-red-500 ring-2 ring-red-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Category Images
              </button>

              {/* Button 13: SEO, Social & Notice */}
              <button
                type="button"
                onClick={() => selectTab('social')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'social'
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md border-blue-500 ring-2 ring-blue-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                SEO & Social
              </button>

              {/* Button 14: Meta & TikTok Pixel */}
              <button
                type="button"
                onClick={() => selectTab('pixel')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'pixel'
                    ? 'bg-gradient-to-r from-purple-700 to-indigo-600 text-white shadow-md border-purple-600 ring-2 ring-purple-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Meta Pixel
              </button>

              {/* Button 15: Coupons */}
              <button
                type="button"
                onClick={() => selectTab('coupons')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'coupons'
                    ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-black shadow-md border-amber-500 ring-2 ring-amber-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Discount Coupons
              </button>

              {/* Button 16: Customer List */}
              <button
                type="button"
                onClick={() => selectTab('customer_list')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'customer_list'
                    ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-md border-blue-600 ring-2 ring-blue-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                Customer List
              </button>

              {/* Button 17: User List */}
              <button
                type="button"
                onClick={() => selectTab('user_list')}
                className={`px-4 py-3 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 cursor-pointer touch-manipulation select-none active:scale-95 ${
                  activeTab === 'user_list'
                    ? 'bg-gradient-to-r from-indigo-700 to-violet-700 text-white shadow-md border-indigo-600 ring-2 ring-indigo-500/20'
                    : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50 shadow-2xs'
                }`}
              >
                User List
              </button>
            </div>

            {/* Right Arrow Button */}
            {canScrollRight && (
              <button
                type="button"
                onClick={handleScrollRight}
                className="absolute -right-3 z-20 p-2.5 rounded-full bg-white text-slate-800 shadow-lg hover:bg-slate-50 hover:scale-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-slate-200"
                title="Scroll Right"
              >
                <ChevronRight className="w-5 h-5 text-slate-700" />
              </button>
            )}
          </div>
        </div>

        {/* 📋 OPTIONAL ORGANIZED FUNCTION DIRECTORY (COLLAPSIBLE MODAL / DROPDOWN PANEL) */}
        {showFunctionDirectory && (
          <div className="bg-white rounded-2xl border-2 border-blue-500/80 p-4 shadow-xl space-y-4 font-bangla animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  সকল এডমিন ফাংশন একনজরে গুছানো তালিকা (১৪ টি পেজ)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowFunctionDirectory(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Box inside Directory */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={directorySearchQuery}
                onChange={(e) => setDirectorySearchQuery(e.target.value)}
                placeholder="ফাংশন বা পেজের নাম সার্চ করুন..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Directory Grid Categorized */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {ADMIN_FUNCTION_DIRECTORY.map((cat, catIdx) => {
                const filteredItems = cat.items.filter((item) => {
                  if (!directorySearchQuery.trim()) return true;
                  const q = directorySearchQuery.toLowerCase().trim();
                  return (
                    item.label.toLowerCase().includes(q) ||
                    item.desc.toLowerCase().includes(q)
                  );
                });

                if (filteredItems.length === 0) return null;

                return (
                  <div key={`cat-${catIdx}`} className="space-y-2 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
                    <p className="text-xs font-black uppercase text-blue-700 tracking-wider flex items-center gap-1.5 border-b border-slate-200/60 pb-1.5">
                      <Zap className="w-3.5 h-3.5 text-blue-600" />
                      <span>{cat.categoryName}</span>
                    </p>

                    <div className="space-y-1.5">
                      {filteredItems.map((item, itemIdx) => {
                        const isSelected = activeTab === item.id;
                        const ItemIcon = item.icon;

                        return (
                          <button
                            key={`dir-item-${item.id}-${itemIdx}`}
                            type="button"
                            onClick={() => selectTab(item.id)}
                            className={`w-full text-left p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-3 border active:scale-[0.98] ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-blue-500/30'
                                : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`p-2 rounded-lg shrink-0 ${
                                  isSelected
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-blue-50 text-blue-600 border border-blue-200'
                                }`}
                              >
                                <ItemIcon className="w-4 h-4" />
                              </div>

                              <div className="min-w-0">
                                <p className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                                  {item.label}
                                </p>
                                <p className={`text-[10px] truncate ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                                  {item.desc}
                                </p>
                              </div>
                            </div>

                            {item.badge !== undefined && (
                              <span className={`text-[9px] px-2 py-0.5 rounded-md shrink-0 border ${item.badgeClass}`}>
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 🌟 FULL WIDTH ACTIVE TAB COMPONENT VIEW */}
        <div className="pt-1">
          {activeTab === 'products' && (
            <AdminProducts products={products} onRefresh={onRefresh} />
          )}

          {activeTab === 'merchants' && (
            <AdminMerchants onRefresh={onRefresh} products={products} orders={orders} />
          )}

          {activeTab === 'resellers' && (
            <AdminResellers onRefresh={onRefresh} products={products} orders={orders} />
          )}

          {activeTab === 'orders' && (
            <AdminOrders
              orders={orders}
              onRefresh={onRefresh}
              initialSearch={orderSearchFilter}
              initialStatusFilter={orderStatusFilter}
            />
          )}

          {activeTab === 'sell_submissions' && (
            <AdminSellSubmissions settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'sms_forwarder' && (
            <AdminSmsForwarder settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'vip' && (
            <AdminVipMembers
              vipMembers={getVipMembers()}
              settings={settings}
              onRefresh={onRefresh}
            />
          )}

          {activeTab === 'payment' && (
            <AdminPaymentSettings settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'reviews' && (
            <AdminReviews products={products} />
          )}

          {activeTab === 'banners' && (
            <AdminBanners banners={banners} products={products} onRefresh={onRefresh} />
          )}

          {activeTab === 'categories' && (
            <AdminCategories settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'social' && (
            <AdminSocialSettings settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'pixel' && (
            <AdminPixelSettings settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'coupons' && (
            <AdminCoupons coupons={getCoupons()} onRefresh={onRefresh} />
          )}

          {activeTab === 'free_apps' && (
            <AdminFreeApps />
          )}

          {activeTab === 'customer_list' && (
            <AdminCustomerList orders={orders} settings={settings} />
          )}

          {activeTab === 'user_list' && (
            <AdminUserList settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'pathao' && (
            <AdminPathaoSettings settings={settings} onRefresh={onRefresh} />
          )}

          {activeTab === 'pathao_logs' && (
            <AdminPathaoLogs settings={settings} onRefresh={onRefresh} />
          )}
        </div>

      </div>
    </div>
  );
};
