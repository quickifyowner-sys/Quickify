import React, { useState, useMemo, useEffect } from 'react';
import { Order, Product } from '../types';
import { getOrders, getProducts, getSettings } from '../services/storage';
import {
  Search,
  PackageCheck,
  Clock,
  CheckCircle2,
  XCircle,
  X,
  ExternalLink,
  CloudDownload,
  Copy,
  Check,
  Download,
  FileText,
  ShoppingBag,
  Tag,
  Mail,
  PhoneCall,
  CreditCard,
  Hash,
  Smartphone,
  Truck
} from 'lucide-react';
import { generateInvoicePDF } from '../utils/pdfInvoice';
import { generateDeliveryPDF } from '../utils/pdfDeliverySheet';
import { InvoiceModal } from './InvoiceModal';
import { OrderReceiptModal } from './OrderReceiptModal';
import { PathaoTimelineModal } from './PathaoTimelineModal';

type SearchMode = 'all' | 'phone' | 'trx' | 'orderId';

interface TrackOrderModalProps {
  initialQuery?: string;
  onClose: () => void;
}

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({ initialQuery = '', onClose }) => {
  const [query, setQuery] = useState(initialQuery);
  const [searchMode, setSearchMode] = useState<SearchMode>('all');
  const [searched, setSearched] = useState(false);
  const [foundOrders, setFoundOrders] = useState<Order[]>([]);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [selectedTimelineOrder, setSelectedTimelineOrder] = useState<Order | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingDeliveryId, setDownloadingDeliveryId] = useState<string | null>(null);

  // Map products to lookup images and current info
  const productsMap = useMemo(() => {
    const products = getProducts();
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, []);

  const handleDownloadPDF = async (order: Order) => {
    setDownloadingId(order.id);
    try {
      await generateInvoicePDF(order);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadDeliveryPDF = async (order: Order) => {
    setDownloadingDeliveryId(order.id);
    try {
      await generateDeliveryPDF(order);
    } catch (err) {
      console.error('Delivery PDF failed:', err);
    } finally {
      setDownloadingDeliveryId(null);
    }
  };

  const normalizePhone = (num?: string): string => {
    if (!num) return '';
    return num.replace(/\D/g, '').replace(/^880/, '0');
  };

  const performSearch = (searchTerm: string, mode: SearchMode = searchMode) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setFoundOrders([]);
      setSearched(false);
      return;
    }

    const allOrders = getOrders();
    const cleanQuery = trimmed.toLowerCase();
    const cleanDigits = trimmed.replace(/\D/g, '').replace(/^880/, '0');
    const cleanId = trimmed.replace(/^#/, '').toLowerCase();

    let initialMatches: Order[] = [];

    if (mode === 'phone') {
      // Strictly Search by Payment Sender Phone or WhatsApp Phone
      initialMatches = allOrders.filter((o) => {
        const senderNorm = normalizePhone(o.senderPhone);
        const waNorm = normalizePhone(o.whatsapp);
        return (
          (senderNorm && (senderNorm.includes(cleanDigits) || senderNorm === cleanDigits)) ||
          (waNorm && (waNorm.includes(cleanDigits) || waNorm === cleanDigits)) ||
          (o.senderPhone && o.senderPhone.toLowerCase().includes(cleanQuery)) ||
          (o.whatsapp && o.whatsapp.toLowerCase().includes(cleanQuery))
        );
      });
    } else if (mode === 'trx') {
      // Strictly Search by Transaction ID (TrxID)
      initialMatches = allOrders.filter(
        (o) => o.transactionId && o.transactionId.toLowerCase().includes(cleanQuery)
      );
    } else if (mode === 'orderId') {
      // Strictly Search by Order ID
      initialMatches = allOrders.filter(
        (o) => o.id.toLowerCase().includes(cleanId) || o.id.toLowerCase().includes(cleanQuery)
      );
    } else {
      // Auto-Detect / Search across all 3 key identifiers: Payment Sender Phone, TrxID, Order ID (+ Email)
      initialMatches = allOrders.filter((o) => {
        const senderNorm = normalizePhone(o.senderPhone);
        const waNorm = normalizePhone(o.whatsapp);

        const matchPhone =
          (cleanDigits.length >= 4 && (
            (senderNorm && senderNorm.includes(cleanDigits)) ||
            (waNorm && waNorm.includes(cleanDigits))
          )) ||
          (o.senderPhone && o.senderPhone.toLowerCase().includes(cleanQuery)) ||
          (o.whatsapp && o.whatsapp.toLowerCase().includes(cleanQuery));

        const matchTrx = o.transactionId && o.transactionId.toLowerCase().includes(cleanQuery);
        const matchId = o.id.toLowerCase().includes(cleanId) || o.id.toLowerCase().includes(cleanQuery);
        const matchGmail = o.gmail && o.gmail.toLowerCase().includes(cleanQuery);

        return matchPhone || matchTrx || matchId || matchGmail;
      });
    }

    if (initialMatches.length > 0) {
      // Gather customer identifiers to bundle all products purchased by this user
      const matchSenderPhones = new Set(initialMatches.map((o) => normalizePhone(o.senderPhone)).filter(Boolean));
      const matchWhatsapps = new Set(initialMatches.map((o) => normalizePhone(o.whatsapp)).filter(Boolean));
      const matchGmails = new Set(initialMatches.map((o) => o.gmail?.toLowerCase()).filter(Boolean));

      const customerOrders = allOrders.filter((o) => {
        const sNorm = normalizePhone(o.senderPhone);
        const wNorm = normalizePhone(o.whatsapp);

        return (
          (sNorm && matchSenderPhones.has(sNorm)) ||
          (wNorm && matchWhatsapps.has(wNorm)) ||
          (o.gmail && matchGmails.has(o.gmail.toLowerCase())) ||
          initialMatches.some((m) => m.id === o.id)
        );
      });

      // Sort newest first
      customerOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setFoundOrders(customerOrders);
    } else {
      setFoundOrders([]);
    }

    setSearched(true);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query, searchMode);
  };

  const handleModeChange = (newMode: SearchMode) => {
    setSearchMode(newMode);
    if (query.trim()) {
      performSearch(query, newMode);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery, 'all');
    }
  }, [initialQuery]);

  const handleCopy = (text: string, id: string, isLink: boolean = true) => {
    navigator.clipboard.writeText(text);
    if (isLink) {
      setCopiedLink(id);
      setTimeout(() => setCopiedLink(null), 2000);
    } else {
      setCopiedField(id);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  // Calculate summary stats
  const totalSpent = foundOrders.reduce((sum, o) => sum + o.price, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl relative border border-slate-200">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-4 sm:p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3 sm:gap-4">
            <img
              src={getSettings()?.logoUrl?.trim() ? getSettings().logoUrl : '/quickify_logo.svg'}
              alt={`${getSettings()?.websiteName || 'Store'} Logo`}
              className="w-12 h-12 rounded-full object-cover bg-white shadow-lg border-2 border-white/30 shrink-0"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/quickify_logo.svg';
              }}
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-lg sm:text-xl text-white tracking-tight">
                  Track Order - {getSettings()?.websiteName || 'Quickify'}
                </h3>
                <span className="bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1">
                  Live Tracking
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Track by <strong>Your Payment Number</strong>, <strong>Transaction ID</strong>, or <strong>Order ID</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto bg-slate-50/50">
          
          {/* Quick Identifier Tabs */}
          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => handleModeChange('all')}
              className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                searchMode === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Auto Search</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('phone')}
              className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                searchMode === 'phone'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5 text-emerald-500" />
              <span>Your Payment Number</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('trx')}
              className={`flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                searchMode === 'trx'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 text-purple-500" />
              <span>Transaction ID</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('orderId')}
              className={`flex-1 min-w-[110px] py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                searchMode === 'orderId'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Hash className="w-3.5 h-3.5 text-amber-500" />
              <span>Order ID</span>
            </button>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    searchMode === 'phone'
                      ? 'Enter Your Payment Number (e.g. 01875772983)...'
                      : searchMode === 'trx'
                      ? 'Enter Transaction ID (e.g. 9J28KLSX7)...'
                      : searchMode === 'orderId'
                      ? 'Enter Order ID (e.g. #ORD-1234 or 1234)...'
                      : 'Your Payment Number / Transaction ID / Order ID...'
                  }
                  className="w-full bg-white border-2 border-slate-200 focus:border-blue-600 rounded-2xl py-3 pl-10 pr-10 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-hidden shadow-xs transition-all placeholder:text-slate-400"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFoundOrders([]);
                      setSearched(false);
                    }}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-black px-5 sm:px-6 py-3 rounded-2xl transition-all shadow-md shadow-blue-600/20 active:scale-95 shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Search className="w-4 h-4" />
                <span>Track</span>
              </button>
            </div>

            {/* Quick helper pills */}
            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 font-medium pt-1 px-1">
              <span className="text-slate-400 font-bold">Try searching with:</span>
              <button
                type="button"
                onClick={() => setSearchMode('phone')}
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                Your Payment Number
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('trx')}
                className="bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <CreditCard className="w-3 h-3 text-purple-600" />
                Transaction ID
              </button>
              <button
                type="button"
                onClick={() => setSearchMode('orderId')}
                className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1"
              >
                <Hash className="w-3 h-3 text-amber-600" />
                Order ID
              </button>
            </div>
          </form>

          {/* Results Area */}
          {searched && (
            <div className="space-y-4 pt-2">
              {foundOrders.length > 0 ? (
                <>
                  {/* Customer Order Summary Header */}
                  <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md shadow-blue-600/15">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white shrink-0 border border-white/30">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs text-blue-100 font-medium">Found Orders for Customer</div>
                        <div className="text-sm sm:text-base font-black">
                          Total Products: <span className="text-amber-300">{foundOrders.length} Items</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white/15 backdrop-blur-xs border border-white/30 px-3.5 py-1.5 rounded-xl text-right">
                      <div className="text-[10px] text-blue-100 uppercase tracking-wider font-bold">Total Spent</div>
                      <div className="font-black text-amber-300 text-sm sm:text-base">
                        ৳ {totalSpent.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* List of Ordered Products */}
                  <div className="space-y-3.5">
                    {foundOrders.map((order, idx) => {
                      const matchedProduct = productsMap.get(order.productId);
                      const productImage =
                        (order.productImage && order.productImage.trim()) ||
                        (matchedProduct?.image && matchedProduct.image.trim()) ||
                        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&q=80';

                      const formattedDate = new Date(order.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={`${order.id}-${idx}`}
                          className="bg-white border-2 border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs hover:border-blue-400 transition-all"
                        >
                          {/* Order Header: ID, Date, Status */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1 bg-slate-100 text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Order:</span>
                                <span className="font-mono font-black text-xs">#{order.id}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(order.id, `id-${order.id}`, false)}
                                  className="text-slate-400 hover:text-slate-700 ml-1 p-0.5 rounded cursor-pointer"
                                  title="Copy Order ID"
                                >
                                  {copiedField === `id-${order.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>

                              <span className="text-[11px] text-slate-400 font-medium">{formattedDate}</span>
                            </div>

                            {/* Status Badge */}
                            <span
                              className={`px-3 py-1 rounded-xl text-[11px] font-black flex items-center gap-1.5 shadow-2xs ${
                                order.status === 'Verified'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : order.status === 'Cancelled'
                                  ? 'bg-red-100 text-red-800 border border-red-300'
                                  : 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                              }`}
                            >
                              {order.status === 'Verified' ? (
                                <>
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Verified & Ready
                                </>
                              ) : order.status === 'Cancelled' ? (
                                <>
                                  <XCircle className="w-4 h-4 text-red-600" /> Cancelled
                                </>
                              ) : (
                                <>
                                  <Clock className="w-4 h-4 text-amber-600" /> Pending Verification
                                </>
                              )}
                            </span>
                          </div>

                          {/* Tracking Credentials Grid: Payment Number, TrxID, Payment Method */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
                            {/* Payment Number */}
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                                <PhoneCall className="w-3 h-3 text-emerald-600" /> Your Payment Number
                              </span>
                              <div className="font-bold text-slate-900 flex items-center justify-between">
                                <span className="font-mono">{order.senderPhone || order.whatsapp || 'N/A'}</span>
                                {order.senderPhone && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(order.senderPhone, `phone-${order.id}`, false)}
                                    className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                                    title="Copy Phone"
                                  >
                                    {copiedField === `phone-${order.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Transaction ID */}
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                                <CreditCard className="w-3 h-3 text-purple-600" /> Transaction ID
                              </span>
                              <div className="font-bold text-slate-900 flex items-center justify-between">
                                <span className="font-mono text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                                  {order.transactionId || 'N/A'}
                                </span>
                                {order.transactionId && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(order.transactionId, `trx-${order.id}`, false)}
                                    className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                                    title="Copy Transaction ID"
                                  >
                                    {copiedField === `trx-${order.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Payment Method */}
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                                <Tag className="w-3 h-3 text-blue-600" /> Payment Method
                              </span>
                              <div className="font-extrabold text-slate-800 uppercase flex items-center gap-1.5">
                                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-200">
                                  {order.paymentMethod || 'Manual'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Product Info Block with Thumbnail */}
                          <div className="flex gap-3 sm:gap-4 items-center">
                            <img
                              src={productImage}
                              alt={order.productName}
                              className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-2xl border border-slate-200 shadow-2xs shrink-0 bg-slate-100"
                            />

                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-md border border-blue-200/80 uppercase">
                                  <Tag className="w-2.5 h-2.5" />
                                  {order.productCategory}
                                </span>
                                {order.orderType === 'ORDER_NOW' ? (
                                  <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                    Physical Gadget
                                  </span>
                                ) : (
                                  <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                    Digital Access
                                  </span>
                                )}
                              </div>

                              <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2">
                                {order.productName}
                              </h4>

                              <div className="flex items-center justify-between pt-0.5">
                                <span className="font-black text-blue-600 text-sm sm:text-base">
                                  ৳ {order.price.toLocaleString()}
                                </span>
                                {order.whatsapp && (
                                  <span className="text-[11px] text-slate-500 font-medium">
                                    WhatsApp: <strong className="text-slate-700">{order.whatsapp}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Pathao Courier Tracking Timeline Button */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <Truck className="w-4 h-4 text-red-600" />
                              <span>পাঠাও কুরিয়ার ট্র্যাকিং:</span>
                              <strong className="text-slate-800 font-mono">
                                {order.pathaoConsignmentId ? `#${order.pathaoConsignmentId}` : 'প্রসেসিং'}
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedTimelineOrder(order)}
                              className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>কুরিয়ার টাইমলাইন (Timeline)</span>
                            </button>
                          </div>

                          {/* Drive Link & Delivery Details Box (Instant Access for Verified Orders) */}
                          {order.status === 'Verified' && (order.driveLink || order.deliveryDetails) ? (
                            <div className="space-y-2.5 pt-1">
                              {order.driveLink && (
                                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  <div className="space-y-1 overflow-hidden">
                                    <span className="text-emerald-950 font-extrabold text-xs flex items-center gap-1.5">
                                      <CloudDownload className="w-4 h-4 text-emerald-600 shrink-0" />
                                      {order.driveLink.startsWith('http') ? 'Google Drive / Download Access:' : 'অ্যাকাউন্ট আইডি ও পাসওয়ার্ড:'}
                                    </span>
                                    <div className="font-mono text-xs text-slate-900 bg-white p-2 rounded-xl border border-emerald-200 break-all select-all font-bold">
                                      {order.driveLink}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                    {order.driveLink.startsWith('http') && (
                                      <a
                                        href={order.driveLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" /> Open Access Link
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(order.driveLink!, order.id, true)}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer transition-colors flex items-center gap-1 shadow-xs"
                                      title="Copy Details"
                                    >
                                      {copiedLink === order.id ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 text-white" />
                                          <span>Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" />
                                          <span>Copy</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>
                              )}

                              {order.deliveryDetails && (
                                <div className="bg-slate-900 border border-slate-800 text-white p-3.5 rounded-2xl space-y-2.5 shadow-md">
                                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                                    <span className="text-emerald-400 font-extrabold text-xs flex items-center gap-1.5">
                                      <FileText className="w-4 h-4 text-emerald-400 shrink-0" /> টেক্সট / এক্সেস ডেলিভারি ডিটেইলস:
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadDeliveryPDF(order)}
                                      disabled={downloadingDeliveryId === order.id}
                                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>{downloadingDeliveryId === order.id ? 'PDF...' : 'ডেলিভারি PDF'}</span>
                                    </button>
                                  </div>
                                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                                    {order.deliveryDetails}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : order.orderType !== 'ORDER_NOW' && order.status === 'Pending' ? (
                            <div className="bg-amber-50 border border-amber-200/80 p-3 rounded-2xl text-xs text-amber-900 flex items-center gap-2.5">
                              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>অ্যাডমিন পেমেন্ট ভেরিফাই করার পরই তাৎক্ষণিকভাবে এখানে আপনার ডিজিটাল ডাউনলোড এবং অ্যাক্সেস লিংক পাওয়া যাবে।</span>
                            </div>
                          ) : null}

                          {/* Invoice & Receipt Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setSelectedReceiptOrder(order)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5 text-emerald-100" />
                              <span>Email Receipt</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDownloadPDF(order)}
                              disabled={downloadingId === order.id}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{downloadingId === order.id ? 'Generating...' : 'Download PDF'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceOrder(order)}
                              className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-600" />
                              <span>View Invoice</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="text-center py-10 text-slate-500 bg-white rounded-3xl border-2 border-dashed border-slate-200 p-6 sm:p-8 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-2xs">
                    <Search className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-extrabold text-slate-800 text-base">কোনো অর্ডার পাওয়া যায়নি!</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      অনুগ্রহ করে আপনার <strong>Your Payment Number</strong> (পেমেন্ট নম্বর), <strong>Transaction ID</strong> অথবা <strong>Order ID</strong> সঠিকভাবে লিখে আবার অনুসন্ধান করুন।
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-mono font-bold">
                      📱 01875772983
                    </span>
                    <span className="text-[11px] bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg font-mono font-bold">
                      💳 Transaction ID: 9J28KLSX7
                    </span>
                    <span className="text-[11px] bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg font-mono font-bold">
                      🧾 #ORD-1234
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Initial Search Guide (When not searched yet) */}
          {!searched && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3.5 text-slate-700">
              <div className="text-xs font-black uppercase text-slate-400 tracking-wider">
                How to track your order:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xs">
                    1
                  </div>
                  <h5 className="font-extrabold text-xs text-emerald-950">Your Payment Number</h5>
                  <p className="text-[11px] text-emerald-800/80 leading-relaxed">
                    যে বিকাশ/নগদ/রকেট মোবাইল নম্বর থেকে পেমেন্ট সেন্ড করেছেন সেই নম্বরটি দিয়ে খুঁজুন।
                  </p>
                </div>

                <div className="bg-purple-50/70 border border-purple-200/80 rounded-xl p-3 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-black text-xs">
                    2
                  </div>
                  <h5 className="font-extrabold text-xs text-purple-950">Transaction ID</h5>
                  <p className="text-[11px] text-purple-800/80 leading-relaxed">
                    পেমেন্টের পর প্রাপ্ত Transaction ID (যেমন: 9J28KLSX7) ইনপুট দিয়ে তাৎক্ষণিক স্ট্যাটাস চেক করুন।
                  </p>
                </div>

                <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-3 space-y-1.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-black text-xs">
                    3
                  </div>
                  <h5 className="font-extrabold text-xs text-blue-950">Order ID</h5>
                  <p className="text-[11px] text-blue-800/80 leading-relaxed">
                    অর্ডার কনফার্মেশন রিসিটে প্রাপ্ত Order Tracking ID (যেমন: ORD-8291) দিয়ে ট্র্যাক করুন।
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Email Order Receipt Modal Preview */}
      {selectedReceiptOrder && (
        <OrderReceiptModal order={selectedReceiptOrder} onClose={() => setSelectedReceiptOrder(null)} />
      )}

      {/* Invoice Modal Preview */}
      {selectedInvoiceOrder && (
        <InvoiceModal order={selectedInvoiceOrder} onClose={() => setSelectedInvoiceOrder(null)} />
      )}

      {/* Pathao Courier Timeline Modal */}
      {selectedTimelineOrder && (
        <PathaoTimelineModal order={selectedTimelineOrder} onClose={() => setSelectedTimelineOrder(null)} />
      )}
    </div>
  );
};

