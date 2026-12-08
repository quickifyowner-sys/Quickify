import React, { useState, useEffect } from 'react';
import { Order } from '../types';
import { 
  CheckCircle2, 
  CloudDownload, 
  ExternalLink, 
  Copy, 
  Check, 
  X, 
  ShieldCheck, 
  Download, 
  FileText, 
  Mail, 
  Zap,
  RefreshCw,
  Clock,
  KeyRound,
  CheckCircle
} from 'lucide-react';
import { generateInvoicePDF } from '../utils/pdfInvoice';
import { generateDeliveryPDF } from '../utils/pdfDeliverySheet';
import { InvoiceModal } from './InvoiceModal';
import { OrderReceiptModal } from './OrderReceiptModal';
import { getOrders, recheckOrderVerification, STORAGE_CHANGE_EVENT } from '../services/storage';

interface OrderSuccessModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({ order: initialOrder, onClose }) => {
  const [currentOrder, setCurrentOrder] = useState<Order | null>(initialOrder);
  const [copied, setCopied] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadingDeliveryPDF, setDownloadingDeliveryPDF] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [isRechecking, setIsRechecking] = useState(false);

  // Sync state if initialOrder changes
  useEffect(() => {
    setCurrentOrder(initialOrder);
  }, [initialOrder]);

  // Real-time listener for order verification status update
  useEffect(() => {
    if (!currentOrder) return;

    const handleUpdate = () => {
      const allOrders = getOrders();
      const updated = allOrders.find(o => o.id === currentOrder.id);
      if (updated) {
        setCurrentOrder(updated);
      }
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    // If pending, poll every 2.5s for 30s to catch incoming SMS webhook match
    let interval: NodeJS.Timeout | null = null;
    if (currentOrder.status === 'Pending') {
      let pollCount = 0;
      interval = setInterval(async () => {
        pollCount++;
        if (pollCount > 15) {
          if (interval) clearInterval(interval);
          return;
        }
        try {
          const verifiedOrder = await recheckOrderVerification(currentOrder.id);
          if (verifiedOrder && verifiedOrder.status === 'Verified') {
            setCurrentOrder(verifiedOrder);
            if (interval) clearInterval(interval);
          }
        } catch (e) {
          // ignore
        }
      }, 2500);
    }

    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      if (interval) clearInterval(interval);
    };
  }, [currentOrder?.id, currentOrder?.status]);

  if (!currentOrder) return null;

  const isGadget = currentOrder.orderType === 'ORDER_NOW';
  const isVerified = currentOrder.status === 'Verified';

  const handleManualRecheck = async () => {
    setIsRechecking(true);
    try {
      const verified = await recheckOrderVerification(currentOrder.id);
      if (verified) {
        setCurrentOrder(verified);
      }
    } catch (err) {
      console.error('Recheck failed:', err);
    } finally {
      setIsRechecking(false);
    }
  };

  const handleDownloadDeliveryPDF = async () => {
    if (!currentOrder) return;
    setDownloadingDeliveryPDF(true);
    try {
      await generateDeliveryPDF(currentOrder);
    } catch (err) {
      console.error('Delivery PDF failed:', err);
    } finally {
      setDownloadingDeliveryPDF(false);
    }
  };

  const handleCopyDriveLink = () => {
    if (currentOrder.driveLink) {
      navigator.clipboard.writeText(currentOrder.driveLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyCredentials = () => {
    if (currentOrder.deliveryDetails) {
      navigator.clipboard.writeText(currentOrder.deliveryDetails);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      await generateInvoicePDF(currentOrder);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative border border-slate-200">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-sky-50 via-cyan-50 to-blue-50 text-slate-900 border-b border-slate-200 p-6 text-center relative shrink-0 transition-colors">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 bg-gradient-to-br from-rose-500 via-red-600 to-pink-600 text-white shadow-lg shadow-red-500/30 border-red-300 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-xs border">
            {isVerified ? (
              <CheckCircle2 className="w-10 h-10 text-white animate-bounce drop-shadow-md" />
            ) : (
              <CloudDownload className="w-9 h-9 text-white animate-bounce" />
            )}
          </div>

          <h3 className="text-xl sm:text-2xl font-black">
            {isGadget
              ? 'Order Placed Successfully!'
              : isVerified
              ? 'Payment Verified & Product Delivered!'
              : 'Auto-Delivery Processing!'}
          </h3>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Order Tracking ID: <span className="font-mono font-bold text-sky-900 bg-sky-100 border border-sky-300 px-2 py-0.5 rounded">{currentOrder.id}</span>
          </p>
        </div>

        {/* Modal Content Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          


          {/* ======================================================== */}
          {/* 1. DIGITAL PRODUCT VERIFIED & AUTO-DELIVERED ACTION BOX */}
          {/* ======================================================== */}
          {!isGadget && isVerified && (
            <div className="space-y-3.5 animate-fade-in">
              
              {/* Google Drive Link Box */}
              {currentOrder.driveLink && (
                <div className="bg-gradient-to-b from-emerald-50 to-teal-50 border-2 border-emerald-400 p-4 sm:p-5 rounded-2xl text-center space-y-3 shadow-md">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-900 text-xs font-black uppercase tracking-wider">
                    <CloudDownload className="w-4 h-4 text-emerald-600" />
                    <span>{currentOrder.driveLink.startsWith('http') ? 'Google Drive Access Link (গুগল ড্রাইভ লিংক):' : 'Account Credentials / Access Info:'}</span>
                  </div>

                  <div className="font-mono text-xs sm:text-sm text-emerald-950 bg-white p-3.5 rounded-xl border border-emerald-300 break-all select-all font-bold shadow-xs">
                    {currentOrder.driveLink}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                    {currentOrder.driveLink.startsWith('http') && (
                      <a
                        href={currentOrder.driveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" /> Open Drive Access
                      </a>
                    )}

                    <button
                      onClick={handleCopyDriveLink}
                      className={`${currentOrder.driveLink.startsWith('http') ? '' : 'w-full'} bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs`}
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied to Clipboard' : 'Copy Drive Link'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Custom Text & PDF Delivery Box */}
              {currentOrder.deliveryDetails && (
                <div className="bg-slate-900 border border-slate-700 text-white p-4 sm:p-5 rounded-2xl space-y-3 shadow-xl">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-black uppercase">
                      <KeyRound className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>ডেলিভারি ফাইল ও লগইন ডিটেইলস (Access & Instructions)</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadDeliveryPDF}
                      disabled={downloadingDeliveryPDF}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingDeliveryPDF ? 'PDF তৈরি হচ্ছে...' : 'ডেলিভারি PDF ডাউনলোড'}</span>
                    </button>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 font-mono text-xs text-slate-200 leading-relaxed whitespace-pre-wrap break-words selection:bg-emerald-500 selection:text-slate-950">
                    {currentOrder.deliveryDetails}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleCopyCredentials}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey ? 'কপি হয়েছে!' : 'সম্পূর্ণ ডিটেইলস কপি করুন'}</span>
                    </button>
                    <span className="text-[10px] text-slate-400">💡 তথ্যগুলো সেভ করে রাখুন</span>
                  </div>
                </div>
              )}
            </div>
          )}



          {/* Gadget Order Info */}
          {isGadget && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-blue-900 text-xs leading-relaxed space-y-1.5">
              <p className="font-bold">
                🚚 Your gadget delivery order has been received.
              </p>
              <p className="text-slate-600">
                Our team will reach out to your WhatsApp number (<b>{currentOrder.whatsapp}</b>) shortly.
              </p>
            </div>
          )}

          {/* Order Summary Details */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h4 className="font-bold text-slate-800">
                Order Summary
              </h4>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {isVerified ? <CheckCircle className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3 text-amber-600" />}
                <span>{currentOrder.status}</span>
              </span>
            </div>
            
            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Product Name:</span>
              <span className="font-bold text-slate-900 text-right">{currentOrder.productName}</span>
            </div>

            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Category:</span>
              <span className="font-semibold text-slate-800">{currentOrder.productCategory}</span>
            </div>

            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Price:</span>
              <span className="font-extrabold text-red-600">৳ {currentOrder.price.toLocaleString()}</span>
            </div>

            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">Customer Name:</span>
              <span className="font-semibold text-slate-800">{currentOrder.name}</span>
            </div>

            <div className="flex justify-between py-0.5">
              <span className="text-slate-500">WhatsApp:</span>
              <span className="font-semibold text-slate-800">{currentOrder.whatsapp}</span>
            </div>

            {!isGadget && currentOrder.gmail && (
              <div className="flex justify-between py-0.5">
                <span className="text-slate-500">Gmail:</span>
                <span className="font-semibold text-slate-800">{currentOrder.gmail}</span>
              </div>
            )}

            {isGadget && (
              <>
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-500">Address:</span>
                  <span className="font-semibold text-slate-800">{currentOrder.address}</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-500">City / District:</span>
                  <span className="font-semibold text-slate-800">{currentOrder.thana}, {currentOrder.district}</span>
                </div>
              </>
            )}

            <div className="flex justify-between py-0.5 pt-1 border-t border-slate-200">
              <span className="text-slate-500">Payment Method:</span>
              <span className="font-bold text-slate-900 uppercase">{currentOrder.paymentMethod} {currentOrder.transactionId ? `(ID: ${currentOrder.transactionId})` : ''}</span>
            </div>
          </div>

          {/* PDF Invoice Download & View Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Mail className="w-4 h-4 text-emerald-100" />
              <span>Email Receipt</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Downloading...' : 'PDF Invoice'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInvoiceModal(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Full Invoice</span>
            </button>
          </div>

          {/* Close Modal Button */}
          <div>
            <button
              onClick={onClose}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Close & Back to Shop
            </button>
          </div>

        </div>

      </div>

      {/* Email Order Receipt Modal */}
      {showReceiptModal && (
        <OrderReceiptModal order={currentOrder} onClose={() => setShowReceiptModal(false)} />
      )}

      {/* Full Detailed Invoice Modal */}
      {showInvoiceModal && (
        <InvoiceModal order={currentOrder} onClose={() => setShowInvoiceModal(false)} />
      )}
    </div>
  );
};
