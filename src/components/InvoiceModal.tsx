import React, { useState, useEffect } from 'react';
import { Order } from '../types';
import { getSettings, getOrders, updateOrderStatus } from '../services/storage';
import { generateInvoicePDF } from '../utils/pdfInvoice';
import { generateDeliveryPDF } from '../utils/pdfDeliverySheet';
import { Download, Printer, X, ShieldCheck, Tag, Copy, Check, FileText, ExternalLink, AlertCircle } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
  onRefresh?: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose, onRefresh }) => {
  const [downloading, setDownloading] = useState(false);
  const [downloadingDeliveryPDF, setDownloadingDeliveryPDF] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<Order['status']>(order?.status || 'Pending');
  const [assignedDriveLink, setAssignedDriveLink] = useState<string | undefined>(order?.driveLink);
  const [assignedDeliveryDetails, setAssignedDeliveryDetails] = useState<string | undefined>(order?.deliveryDetails);

  useEffect(() => {
    if (order) {
      setCurrentStatus(order.status);
      setAssignedDriveLink(order.driveLink);
      setAssignedDeliveryDetails(order.deliveryDetails);
    }
  }, [order]);

  if (!order) return null;

  const handleDownloadDeliveryPDF = async () => {
    if (!order) return;
    setDownloadingDeliveryPDF(true);
    try {
      await generateDeliveryPDF(order);
    } catch (err) {
      console.error('Delivery PDF failed:', err);
    } finally {
      setDownloadingDeliveryPDF(false);
    }
  };

  const currentUserJson = localStorage.getItem('digitalguru_user');
  let isOwnerAdmin = false;
  try {
    const userObj = currentUserJson ? JSON.parse(currentUserJson) : null;
    if (userObj?.email && userObj.email.trim().toLowerCase() === 'quickifyowner@gmail.com') {
      isOwnerAdmin = true;
    }
  } catch {}

  const settings = getSettings();
  const isGadget = order.orderType === 'ORDER_NOW';
  const createdDate = new Date(order.createdAt).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      await generateInvoicePDF(order, settings);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const summary = `(অর্ডার ডিটেইলস / Invoice #${order.id})\nপ্রোডাক্ট: ${order.productName}\nPrice: ৳${order.price}\nকাস্টমার: ${order.name}\nহোয়াটসঅ্যাপ: ${order.whatsapp}\nপেমেন্ট মেথড: ${order.paymentMethod.toUpperCase()}\nসেন্ডার নম্বর: ${order.senderPhone}\nTransaction ID: ${order.transactionId}\nস্ট্যাটাস: ${currentStatus}`;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyDriveLink = () => {
    if (assignedDriveLink) {
      navigator.clipboard.writeText(assignedDriveLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleStatusUpdate = async (newStatus: Order['status']) => {
    setCurrentStatus(newStatus);
    await updateOrderStatus(order.id, newStatus);
    const updated = getOrders().find(o => o.id === order.id);
    if (updated) {
      setAssignedDriveLink(updated.driveLink);
      setAssignedDeliveryDetails(updated.deliveryDetails);
    }
    if (onRefresh) onRefresh();
  };

  const cleanWhatsApp = order.whatsapp.replace(/\D/g, '');
  const waUrl = `https://wa.me/88${cleanWhatsApp}?text=${encodeURIComponent(
    `হ্যালো ${order.name}, Quickify Store-এ আপনার অর্ডার #${order.id} সম্পর্কে কথা বলতে চাচ্ছি।`
  )}`;

  const originalPriceCalculated = order.originalPrice || (order.price + (order.discountAmount || 0));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in print:p-0 print:static print:bg-white">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl relative border border-slate-200 print:shadow-none print:border-none print:max-w-none print:w-full print:max-h-none">
        
        {/* Top Action Bar */}
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <span className="font-extrabold text-xs sm:text-sm">অর্ডার ডিটেইলস & ইনভয়েস (Order #{order.id})</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{downloading ? 'PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer hidden sm:flex"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div className="p-4 sm:p-6 space-y-5 text-slate-900 overflow-y-auto flex-1 print:overflow-visible">
          
          {/* Invoice Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start border-b border-slate-200 pb-4 gap-3">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
                alt={`${settings.websiteName || 'Store'} Logo`}
                className="w-12 h-12 rounded-full object-cover border border-slate-200 bg-white shadow-xs shrink-0"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                }}
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-blue-600 tracking-tight uppercase">
                  {settings.websiteName || 'DIGITAL SHOP'}
                </h1>
                <p className="text-xs text-slate-500 font-medium mt-0.5">অফিশিয়াল সেলস ক্যাশ মেমো & রসিদ</p>
              </div>
            </div>

            <div className="sm:text-right">
              <span className="bg-blue-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider inline-block mb-1">
                INVOICE RECEIPT
              </span>
              <div className="font-mono font-bold text-slate-900 text-base">#{order.id}</div>
              <div className="text-xs text-slate-500">{createdDate}</div>
            </div>
          </div>

          {/* Quick Status Bar for Admin inside Details View */}
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 print:hidden">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-700">অর্ডার স্ট্যাটাস (Order Status):</span>
              <span className={`inline-flex items-center gap-1 text-xs font-black px-2.5 py-1 rounded-full ${
                currentStatus === 'Verified'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : currentStatus === 'Pending'
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-red-100 text-red-800 border border-red-300'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                {currentStatus === 'Verified' ? 'VERIFIED (PAID)' : currentStatus === 'Pending' ? 'PENDING' : 'CANCELLED'}
              </span>
            </div>

            {isOwnerAdmin && (
              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('Verified')}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    currentStatus === 'Verified' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  Verified
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('Pending')}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    currentStatus === 'Pending' ? 'bg-amber-500 text-white shadow-xs' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                  }`}
                >
                  Pending
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate('Cancelled')}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    currentStatus === 'Cancelled' ? 'bg-red-600 text-white shadow-xs' : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Customer & Payment Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">কাস্টমার ডিটেইলস (Customer Details):</div>
              <div className="font-black text-sm text-slate-900">{order.name}</div>
              <div className="text-slate-700 flex items-center justify-between gap-2">
                <span><strong>WhatsApp:</strong> {order.whatsapp}</span>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-[10px] px-2 py-0.5 rounded flex items-center gap-1 shrink-0 print:hidden shadow-xs"
                >
                  <WhatsAppIcon className="w-3 h-3 text-white" /> Chat
                </a>
              </div>
              {order.gmail && <div className="text-slate-700"><strong>Gmail:</strong> {order.gmail}</div>}
              {isGadget && order.address && (
                <div className="text-slate-700 mt-1">
                  <strong>ঠিকানা:</strong> {order.address}, {order.thana}, {order.district}
                </div>
              )}
              {order.orderType && (
                <div className="pt-1">
                  <span className="bg-slate-200 text-slate-800 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase">
                    Order Type: {order.orderType}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">পেমেন্ট ডিটেইলস (Payment Details):</div>
              <div className="text-slate-700">
                <strong>গেটওয়ে:</strong> <span className="font-black text-blue-600 uppercase">{order.paymentMethod}</span>
              </div>
              <div className="text-slate-700"><strong>সেন্ডার মোবাইল:</strong> {order.senderPhone}</div>
              <div className="text-slate-700">
                <strong>Transaction ID:</strong> <span className="font-mono font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">{order.transactionId}</span>
              </div>
            </div>
          </div>

          {/* Drive Link & Delivery Details Box */}
          {(assignedDriveLink || assignedDeliveryDetails) && (
            <div className="space-y-2.5">
              {assignedDriveLink && (
                <div className="bg-purple-50 border border-purple-200 p-3.5 rounded-xl space-y-2">
                  <div className="text-xs font-black text-purple-950 flex items-center justify-between">
                    <span>{assignedDriveLink.startsWith('http') ? 'Google Drive লিঙ্ক / এক্সেস লিঙ্ক:' : 'অ্যাকাউন্ট ও পাসওয়ার্ড ডিটেইলস (Account Credentials):'}</span>
                    <div className="flex items-center gap-2 print:hidden">
                      <button
                        type="button"
                        onClick={handleCopyDriveLink}
                        className="text-[11px] font-extrabold text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedLink ? 'Copied' : assignedDriveLink.startsWith('http') ? 'Copy Link' : 'Copy Credentials'}</span>
                      </button>
                      {assignedDriveLink.startsWith('http') && (
                        <a
                          href={assignedDriveLink}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-[11px] px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-2xs"
                        >
                          <span>Open Drive</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="font-mono text-xs text-purple-900 bg-white p-2.5 rounded-lg border border-purple-200 break-all select-all font-bold">
                    {assignedDriveLink}
                  </div>
                </div>
              )}

              {assignedDeliveryDetails && (
                <div className="bg-slate-900 border border-slate-700 text-white p-3.5 rounded-xl space-y-2">
                  <div className="text-xs font-black text-emerald-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-emerald-400" /> কাস্টম ডেলিভারি ফাইল ডিটেইলস (PDF Content):
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadDeliveryPDF}
                      disabled={downloadingDeliveryPDF}
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-[11px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs transition-all cursor-pointer disabled:opacity-50 print:hidden"
                    >
                      <Download className="w-3 h-3" />
                      <span>{downloadingDeliveryPDF ? 'PDF...' : 'ডেলিভারি PDF'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-xs text-slate-200 bg-slate-950 p-2.5 rounded-lg border border-slate-800 leading-relaxed whitespace-pre-wrap break-words">
                    {assignedDeliveryDetails}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Order Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-900 text-white font-black uppercase text-[11px]">
                <tr>
                  <th className="p-3">Product Name</th>
                  <th className="p-3 text-center">Category</th>
                  <th className="p-3 text-center">Type</th>
                  <th className="p-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="p-3.5 font-bold text-slate-900">
                    <div>{order.productName}</div>
                    {order.couponCode && (
                      <div className="text-[10px] font-extrabold text-amber-600 mt-0.5 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        <span>কুপন কোড প্রয়োগ করা হয়েছে: {order.couponCode}</span>
                      </div>
                    )}
                  </td>
                  <td className="p-3.5 text-center text-slate-600 font-medium">{order.productCategory}</td>
                  <td className="p-3.5 text-center text-slate-600 font-medium">
                    {isGadget ? 'Physical Gadget' : 'Digital Product'}
                  </td>
                  <td className="p-3.5 text-right font-black text-blue-600 text-sm">৳ {order.price.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Amount Calculation Summary */}
          <div className="flex justify-end">
            <div className="w-full sm:w-80 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
              {order.discountAmount ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>মূল দাম (Original Price):</span>
                    <span className="font-semibold line-through text-slate-400">৳ {originalPriceCalculated.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-amber-700 font-bold bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-amber-600" />
                      <span>কুপন ডিসকাউন্ট ({order.couponCode}):</span>
                    </span>
                    <span>-৳ {order.discountAmount.toLocaleString()}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold">৳ {order.price.toLocaleString()}</span>
                </div>
              )}
              
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>ডেলিভারি চার্জ:</span>
                <span>FREE</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>সর্বমোট পরিশোধিত মূল্য (Total Paid):</span>
                <span className="text-blue-600 text-base">৳ {order.price.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Footer Seals & Copy Action */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="text-[11px] text-slate-500">
              Thank you for ordering with {settings.websiteName || 'Quickify'}!<br />
              অর্ডার সংক্রান্ত অনুসন্ধানের জন্য WhatsApp: {settings.socialLinks?.whatsapp || '01875772983'}
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleCopySummary}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Summary'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

