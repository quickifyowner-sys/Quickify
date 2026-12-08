import React from 'react';
import { X, ArrowRight, BellRing, Phone, ShieldCheck, Sparkles, User, CreditCard } from 'lucide-react';
import { Order } from '../types';

interface OrderToastNotificationProps {
  order: Order | null;
  onDismiss: () => void;
  onViewOrder: (order: Order) => void;
}

export const OrderToastNotification: React.FC<OrderToastNotificationProps> = ({
  order,
  onDismiss,
  onViewOrder,
}) => {
  if (!order) return null;

  return (
    <div className="fixed top-5 right-4 sm:right-7 z-[120] max-w-sm w-[calc(100vw-2rem)] bg-gradient-to-br from-white via-emerald-50/50 to-teal-50/40 text-slate-900 rounded-3xl p-5 shadow-[0_24px_60px_-12px_rgba(16,185,129,0.28),0_10px_25px_-5px_rgba(15,23,42,0.08)] border-2 border-emerald-400/80 ring-4 ring-emerald-500/10 backdrop-blur-md animate-bounce-once animate-fade-in transition-all">
      {/* Top Floating Sparkle Badge */}
      <div className="absolute -top-2.5 -right-2.5 w-7 h-7 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full flex items-center justify-center font-black shadow-md shadow-emerald-500/30 animate-pulse">
        <Sparkles className="w-3.5 h-3.5" />
      </div>

      <div className="flex items-start justify-between gap-3.5">
        {/* Animated Light Premium Glow Icon */}
        <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl flex items-center justify-center font-bold shrink-0 shadow-lg shadow-emerald-500/25 ring-4 ring-emerald-100">
          <BellRing className="w-6 h-6 text-white animate-pulse" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-emerald-300 uppercase tracking-wider flex items-center gap-1 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              নতুন অর্ডার প্রাপ্তি!
            </span>
            <span className="text-[11px] text-emerald-700 font-mono font-black bg-white px-2 py-0.5 rounded-lg border border-emerald-200 shadow-2xs">
              #{order.id}
            </span>
          </div>

          <h4 className="text-sm font-black text-slate-900 truncate mt-2 font-bangla">
            {order.productName}
          </h4>

          {/* Order Meta Card (Light Premium) */}
          <div className="mt-2.5 bg-white/90 border border-emerald-200/80 rounded-2xl p-2.5 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                <span>অর্ডার মূল্য:</span>
              </span>
              <span className="font-black text-emerald-600 text-sm font-mono">
                ৳{order.price.toLocaleString()} BDT
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1 truncate max-w-[130px]">
                <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{order.name}</span>
              </span>
              <div className="flex items-center gap-1 text-slate-700 font-bold">
                <Phone className="w-3 h-3 text-emerald-600" />
                <span className="font-mono text-[11px]">{order.whatsapp}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-3.5">
            <button
              onClick={() => {
                onViewOrder(order);
                onDismiss();
              }}
              className="flex-1 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-600/20 cursor-pointer touch-manipulation active:scale-95"
            >
              <span>অর্ডার দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onDismiss}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold py-2.5 px-3.5 rounded-xl transition-colors cursor-pointer"
            >
              বন্ধ
            </button>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-700 p-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer shrink-0 -mt-1 -mr-1"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
