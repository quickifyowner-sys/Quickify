import React from 'react';
import { PaymentMethod } from '../types';

interface PaymentLogoProps {
  method: PaymentMethod;
  logoUrl?: string;
  name?: string;
  className?: string;
}

export const PaymentLogo: React.FC<PaymentLogoProps> = ({ method, logoUrl, name, className = "h-7 object-contain" }) => {
  // If a custom logo image URL/Base64 exists, render the image
  if (logoUrl && logoUrl.trim() !== '') {
    return (
      <div className={`inline-flex items-center justify-center overflow-hidden rounded ${className}`}>
        <img
          src={logoUrl}
          alt={`${name || method} logo`}
          className="max-h-full max-w-full object-contain"
          onError={(e) => {
            // Hide image on error so it falls back gracefully
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      </div>
    );
  }

  // Default official brand logos
  switch (method) {
    case 'bkash':
      return (
        <div className={`inline-flex items-center justify-center bg-[#e2136e] text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            bKash
          </span>
        </div>
      );
    case 'nagad':
      return (
        <div className={`inline-flex items-center justify-center bg-[#f7921e] text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z" />
            </svg>
            NAGAD
          </span>
        </div>
      );
    case 'rocket':
      return (
        <div className={`inline-flex items-center justify-center bg-[#8c3494] text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            🚀 Rocket
          </span>
        </div>
      );
    case 'upay':
      return (
        <div className={`inline-flex items-center justify-center bg-[#005ba6] text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            ⚡ Upay
          </span>
        </div>
      );
    case 'binance':
      return (
        <div className={`inline-flex items-center justify-center bg-[#F0B90B] text-slate-950 font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-slate-950 font-black flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
              <path d="M12 2l3.2 3.2-3.2 3.2-3.2-3.2L12 2zm-6.4 6.4L8.8 11.6 5.6 14.8 2.4 11.6l3.2-3.2zm12.8 0l3.2 3.2-3.2 3.2-3.2-3.2 3.2-3.2zM12 8.4l3.2 3.2-3.2 3.2-3.2-3.2L12 8.4zm0 6.4l3.2 3.2-3.2 3.2-3.2-3.2L12 14.8z" />
            </svg>
            Binance
          </span>
        </div>
      );
    case 'bank':
      return (
        <div className={`inline-flex items-center justify-center bg-emerald-800 text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            🏛️ {name || 'Bank Transfer'}
          </span>
        </div>
      );
    default: {
      const isBankLike = (name || method).toLowerCase().includes('bank') || (name || '').includes('ব্যাংক');
      return (
        <div className={`inline-flex items-center justify-center ${isBankLike ? 'bg-emerald-800' : 'bg-indigo-600'} text-white font-black px-2.5 py-1 rounded-md text-xs tracking-wide shadow-xs ${className}`}>
          <span className="text-white font-black flex items-center gap-1">
            {isBankLike ? '🏛️' : '💳'} {name || method}
          </span>
        </div>
      );
    }
  }
};

