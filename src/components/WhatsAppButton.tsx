import React from 'react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppButtonProps {
  number: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({ number }) => {
  const activeNumber = (number && number.trim()) ? number.trim() : '8801875772983';
  const cleanNumber = activeNumber.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${cleanNumber}?text=Hello%20Quickify%2C%20I%20have%20a%20question%20about%20a%20product.`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 sm:bottom-5 left-4 sm:left-6 z-[99999] w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white shadow-2xl shadow-[#25D366]/40 border-2 border-white hidden md:flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 group cursor-pointer"
      title="WhatsApp Support"
      aria-label="WhatsApp Support"
    >
      {/* Subtle pulse ring */}
      <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-30 animate-ping pointer-events-none group-hover:opacity-0 transition-opacity" />
      
      {/* Official WhatsApp Icon */}
      <WhatsAppIcon className="w-7 h-7 sm:w-8 sm:h-8 text-white group-hover:rotate-6 transition-transform relative z-10" />

      {/* Hover tooltip for desktop (positioned to the right since button is on the left) */}
      <span className="hidden sm:group-hover:inline-flex absolute left-full ml-3 bg-slate-900 text-white font-bold text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap shadow-lg items-center gap-1 pointer-events-none transition-all">
        <span className="w-2 h-2 bg-slate-900 absolute -left-1 top-1/2 -translate-y-1/2 rotate-45" />
        <span>WhatsApp Support</span>
      </span>
    </a>
  );
};

