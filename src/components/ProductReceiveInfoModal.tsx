import React, { useState } from 'react';
import { Product, SiteSettings } from '../types';
import { X, ShoppingBag, User, Mail, MessageSquare, ShieldCheck } from 'lucide-react';

interface ProductReceiveInfoModalProps {
  product: Product | null;
  settings: SiteSettings;
  currentUserEmail?: string | null;
  onClose: () => void;
  onProceedToCheckout: (product: Product, customerInfo: { name: string; whatsapp: string; gmail?: string }) => void;
}

export const ProductReceiveInfoModal: React.FC<ProductReceiveInfoModalProps> = ({
  product,
  settings,
  currentUserEmail,
  onClose,
  onProceedToCheckout,
}) => {
  if (!product) return null;

  const isUserLoggedIn = Boolean(currentUserEmail && currentUserEmail.trim());

  const [name, setName] = useState('');
  const [gmail, setGmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }
    if (!isUserLoggedIn && (!gmail.trim() || !gmail.includes('@'))) {
      setErrorMessage('Please enter a valid Gmail address.');
      return;
    }
    if (!whatsapp.trim()) {
      setErrorMessage('Please enter your WhatsApp number.');
      return;
    }

    onProceedToCheckout(product, {
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      gmail: isUserLoggedIn ? (currentUserEmail || undefined) : gmail.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in font-sans">
      <div className="bg-white rounded-[32px] max-w-lg w-full overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] relative border border-slate-100">
        
        {/* Premium Light Header */}
        <div className="bg-gradient-to-r from-slate-50 via-white to-sky-50/40 text-slate-900 px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <img
                src={settings.logoUrl?.trim() ? settings.logoUrl : '/quickify_logo.svg'}
                alt="Official Logo"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl object-cover bg-white p-0.5 border border-slate-200/80 shadow-xs shrink-0"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/quickify_logo.svg';
                }}
              />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                <ShieldCheck className="w-2.5 h-2.5 text-white" />
              </span>
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg tracking-tight text-slate-900">
                Your Product Receive Info
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4.5 max-h-[82vh] overflow-y-auto bg-white">
          
          {/* Product Summary Card */}
          <div className="bg-slate-50/80 border border-slate-100 rounded-2xl p-3.5 sm:p-4 flex items-center gap-4 shadow-2xs">
            {product.image?.trim() ? (
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-white border border-slate-200/60 shrink-0 shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-7 h-7 text-sky-600" />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <span className="inline-block bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide border border-blue-100/60">
                {product.category}
              </span>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                {product.name}
              </h4>
              <p className="text-base sm:text-lg font-black text-rose-600 font-mono tracking-tight">
                ৳ {product.price.toLocaleString()}
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200/80 text-rose-700 rounded-2xl text-xs font-semibold animate-shake flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. Your Name Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-600" />
              <span>Your Name <span className="text-red-500">*</span></span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-4 py-3 bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-hidden focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-400 shadow-2xs transition-all"
              required
            />
          </div>

          {/* 2. Gmail Address Input (Hidden if logged in with Gmail) */}
          {!isUserLoggedIn && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-rose-600" />
                <span>Gmail Address <span className="text-red-500">*</span></span>
              </label>
              <input
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value)}
                placeholder="Enter your gmail address"
                className="w-full px-4 py-3 bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-hidden focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 placeholder:text-slate-400 shadow-2xs transition-all"
                required
              />
            </div>
          )}

          {/* 3. Your WhatsApp Number (3rd position) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Your WhatsApp Number <span className="text-red-500">*</span></span>
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Enter your WhatsApp number e.g. 018XXXXXXXX"
              className="w-full px-4 py-3 bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-hidden focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 placeholder:text-slate-400 font-mono shadow-2xs transition-all"
              required
            />
          </div>

          {/* Submit Button */}
          <div className="pt-3">
            <button
              type="submit"
              className="w-full h-13 sm:h-14 bg-gradient-to-r from-[#D3003F] via-[#e61a53] to-[#b30033] hover:brightness-110 active:scale-98 text-white font-bold text-sm sm:text-base rounded-2xl shadow-xl shadow-rose-600/25 flex items-center justify-center cursor-pointer transition-all border border-rose-400/50"
            >
              <span>Select Payment Method</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
