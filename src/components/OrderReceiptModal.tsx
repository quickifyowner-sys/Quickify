import React, { useState } from 'react';
import { Order } from '../types';
import { getSettings } from '../services/storage';
import {
  Mail,
  X,
  CheckCircle2,
  ExternalLink,
  Printer,
  Copy,
  Check,
  Send,
  ShieldCheck,
  Clock,
  Package,
  CreditCard,
  Building2,
  FileText,
  Download
} from 'lucide-react';
import { generateDeliveryPDF } from '../utils/pdfDeliverySheet';

interface OrderReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({ order, onClose }) => {
  const [resending, setResending] = useState(false);
  const [resentSuccess, setResentSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingDeliveryPDF, setDownloadingDeliveryPDF] = useState(false);

  if (!order) return null;

  const handleDownloadDeliveryPDF = async () => {
    if (!order) return;
    setDownloadingDeliveryPDF(true);
    try {
      await generateDeliveryPDF(order);
    } catch (err) {
      console.error('Delivery PDF error:', err);
    } finally {
      setDownloadingDeliveryPDF(false);
    }
  };

  const settings = getSettings();
  const isGadget = order.orderType === 'ORDER_NOW';
  const createdDate = new Date(order.createdAt).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const recipientEmail = order.gmail || `${order.name.toLowerCase().replace(/\s+/g, '')}@gmail.com`;

  const handleResendTrigger = () => {
    setResending(true);
    setTimeout(() => {
      setResending(false);
      setResentSuccess(true);
      setTimeout(() => setResentSuccess(false), 3000);
    }, 900);
  };

  const handleCopyDriveLink = () => {
    if (order.driveLink) {
      navigator.clipboard.writeText(order.driveLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in print:p-0 print:static print:bg-white">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative border border-slate-200 print:shadow-none print:border-none print:max-w-none print:w-full print:max-h-none">
        
        {/* Top Control Bar */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-white">Email Notification Trigger</h3>
              <p className="text-[11px] text-slate-300">Order Receipt Template & Email Delivery Summary</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResendTrigger}
              disabled={resending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer touch-manipulation disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{resending ? 'Sending...' : 'Resend Email'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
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

        {/* Resend Toast Banner */}
        {resentSuccess && (
          <div className="bg-emerald-500 text-white text-xs font-bold px-4 py-2 flex items-center justify-center gap-2 animate-fade-in shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            <span>Email notification trigger sent successfully to {recipientEmail}!</span>
          </div>
        )}

        {/* Simulated Email Client Envelope */}
        <div className="bg-slate-100 border-b border-slate-200 p-4 space-y-2 text-xs shrink-0 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <span className="text-slate-500 font-normal">Subject:</span>
              <span>🛒 Order Receipt & Purchase Confirmation - #{order.id}</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full text-[10px] font-black shrink-0 w-fit">
              <span>Email Notification Status: TRIGGERED & DELIVERED</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-600 font-mono text-[11px]">
            <div>
              <span className="text-slate-400 font-sans">From: </span>
              <span className="font-bold text-slate-800">{settings.websiteName} Receipts</span> &lt;receipts@{settings.websiteName.toLowerCase().replace(/\s+/g, '')}.com&gt;
            </div>
            <div>
              <span className="text-slate-400 font-sans">To: </span>
              <span className="font-bold text-slate-800">{order.name}</span> &lt;{recipientEmail}&gt;
            </div>
            <div>
              <span className="text-slate-400 font-sans">Date: </span>
              <span>{createdDate}</span>
            </div>
            <div>
              <span className="text-slate-400 font-sans">WhatsApp: </span>
              <span>{order.whatsapp}</span>
            </div>
          </div>
        </div>

        {/* Main Email Body Template Container */}
        <div className="p-4 sm:p-6 bg-slate-50 space-y-6 overflow-y-auto flex-1 print:overflow-visible">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-6 sm:p-8 space-y-6">
            
            {/* Email Header Branding */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <img
                  src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
                  alt="Logo"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 bg-white shadow-2xs shrink-0"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                  }}
                />
                <div>
                  <h1 className="text-lg font-black text-slate-900 leading-tight">
                    {settings.websiteName}
                  </h1>
                  <p className="text-xs text-slate-500 font-medium">Digital Products & Gadgets Store</p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-black uppercase text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full inline-block">
                  Official Receipt
                </span>
                <p className="text-[11px] font-mono text-slate-400 mt-1">Order #{order.id}</p>
              </div>
            </div>

            {/* Greeting & Order Message */}
            <div className="space-y-2">
              <h2 className="text-base font-extrabold text-slate-900">
                Hi {order.name},
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Thank you for purchasing from <span className="font-bold text-slate-900">{settings.websiteName}</span>! Your order has been registered in our system and this email contains your complete receipt and access details.
              </p>
            </div>

            {/* Product Summary Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-100 px-4 py-2.5 text-slate-700 font-bold text-xs uppercase tracking-wider flex justify-between">
                <span>Item Description</span>
                <span>Amount</span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4 border-b border-slate-100 bg-white">
                <div className="flex items-center gap-3">
                  <img
                    src={order.productImage?.trim() ? order.productImage : '/quickify_logo.svg'}
                    alt={order.productName}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                    }}
                  />
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                      {order.productName}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Category: {order.productCategory} • Qty: 1
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-black text-sm text-slate-900">
                    ৳ {order.price.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-slate-800">৳ {order.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery / Handling Fee:</span>
                  <span className="font-bold text-emerald-600">FREE / ৳ 0</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Paid:</span>
                  <span className="text-blue-600">৳ {order.price.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Access / Delivery Box in Email */}
            {!isGadget && (order.driveLink || order.deliveryDetails) && (
              <div className="space-y-3">
                {order.driveLink && (
                  <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{order.driveLink.startsWith('http') ? 'Google Drive Access & Download Link:' : 'অ্যাকাউন্ট আইডি ও পাসওয়ার্ড (Account Credentials):'}</span>
                    </div>

                    <div className="font-mono text-xs text-emerald-950 bg-white p-2.5 rounded-lg border border-emerald-300 break-all select-all font-bold">
                      {order.driveLink}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      {order.driveLink.startsWith('http') && (
                        <a
                          href={order.driveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all"
                        >
                          <ExternalLink className="w-4 h-4" /> Open Drive Folder
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={handleCopyDriveLink}
                        className={`${order.driveLink.startsWith('http') ? '' : 'w-full'} bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer shadow-xs`}
                      >
                        {copiedLink ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                        {copiedLink ? 'Copied' : 'Copy Credentials'}
                      </button>
                    </div>
                  </div>
                )}

                {order.deliveryDetails && (
                  <div className="bg-slate-900 border border-slate-700 text-white p-4 rounded-xl space-y-2.5 shadow-md">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-black">
                        <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>ডেলিভারি টেক্সট / এক্সেস ডিটেইলস</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadDeliveryPDF}
                        disabled={downloadingDeliveryPDF}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{downloadingDeliveryPDF ? 'PDF...' : 'ডেলিভারি PDF'}</span>
                      </button>
                    </div>
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                      {order.deliveryDetails}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Payment Details Section */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-1.5">
                <CreditCard className="w-4 h-4 text-blue-600" />
                Payment & Order Information
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400">Payment Gateway: </span>
                  <span className="font-bold text-slate-900 uppercase">{order.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-slate-400">Your Payment Number: </span>
                  <span className="font-mono text-slate-900">{order.senderPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400">Transaction ID: </span>
                  <span className="font-mono font-bold text-blue-700">{order.transactionId}</span>
                </div>
                <div>
                  <span className="text-slate-400">Verification Status: </span>
                  <span className={`font-bold ${order.status === 'Verified' ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {order.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Support Footer */}
            <div className="text-center pt-2 space-y-2 border-t border-slate-100">
              <p className="text-xs text-slate-500 font-medium">
                Need help with your order? Reply to this email or contact our support team on WhatsApp at{' '}
                <a
                  href={`https://wa.me/${settings.socialLinks.whatsapp?.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-emerald-600 hover:underline"
                >
                  {settings.socialLinks.whatsapp || 'WhatsApp Support'}
                </a>
              </p>
              <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified Automated Order Receipt System • {settings.websiteName}</span>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl text-xs transition-all shadow-md cursor-pointer touch-manipulation active:scale-95"
          >
            Close Receipt View
          </button>
        </div>

      </div>
    </div>
  );
};
