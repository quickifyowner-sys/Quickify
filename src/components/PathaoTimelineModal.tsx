import React, { useState, useEffect } from 'react';
import { Order } from '../types';
import { X, Truck, CheckCircle2, Clock, MapPin, Package, ExternalLink, RefreshCw } from 'lucide-react';

interface PathaoTimelineModalProps {
  order: Order;
  onClose: () => void;
}

export const PathaoTimelineModal: React.FC<PathaoTimelineModalProps> = ({ order, onClose }) => {
  const steps = [
    { key: 'Accepted', label: 'Accepted', desc: 'Pickup requested from store.' },
    { key: 'Picked', label: 'Picked', desc: 'Parcel picked up by delivery rider.' },
    { key: 'In Transit', label: 'In Transit', desc: 'In transit to sorting hub.' },
    { key: 'Ready for Delivery', label: 'Ready for Delivery', desc: 'Assigned to delivery hub rider.' },
    { key: 'Delivered', label: 'Delivered', desc: 'Successfully delivered to recipient.' },
  ];

  const currentStatus = order.pathaoStatus || 'Accepted';
  const currentIndex = steps.findIndex(s => s.key.toLowerCase() === currentStatus.toLowerCase()) >= 0 
    ? steps.findIndex(s => s.key.toLowerCase() === currentStatus.toLowerCase()) 
    : 0;

  return (
    <div className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center font-black shadow-md">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight">Pathao Courier Timeline</h3>
              <p className="text-xs text-red-100 font-mono">
                {order.pathaoConsignmentId ? `Consignment ID: #${order.pathaoConsignmentId}` : `Order ID: #${order.id}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6 max-h-[75vh] overflow-y-auto bg-slate-50/50">
          {/* Order Brief */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between text-xs shadow-2xs">
            <div>
              <div className="font-extrabold text-slate-900">{order.productName}</div>
              <div className="text-slate-500 text-[11px]">প্রাপক: <strong className="text-slate-700">{order.name}</strong> ({order.whatsapp || order.senderPhone})</div>
            </div>
            <div className="text-right font-black text-red-600 font-mono">
              ৳{order.price}
            </div>
          </div>

          {/* Timeline UI */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <span>📦 Live Delivery Timeline</span>
              <span className="ml-auto bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded">
                {order.pathaoStatus || 'Accepted'}
              </span>
            </h4>

            {/* Progress Bar Header */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 overflow-x-auto gap-2">
                {steps.map((st, idx) => (
                  <div key={st.key} className={`flex flex-col items-center shrink-0 ${idx <= currentIndex ? 'text-red-600 font-black' : 'text-slate-400'}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mb-1 shadow-2xs ${
                      idx <= currentIndex ? 'bg-red-600 text-white' : 'bg-white border border-slate-300 text-slate-400'
                    }`}>
                      {idx <= currentIndex ? '✓' : idx + 1}
                    </div>
                    <span className="text-[10px] whitespace-nowrap">{st.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Detailed Vertical Timeline */}
            <div className="space-y-3 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {steps.map((st, idx) => {
                const isCompleted = idx <= currentIndex;
                const isCurrent = idx === currentIndex;
                return (
                  <div key={st.key} className="relative flex items-start gap-3 pl-8">
                    <span className={`absolute left-1.5 top-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      isCompleted ? 'bg-emerald-600 text-white shadow-xs' : 'bg-white border-2 border-slate-300 text-slate-400'
                    }`}>
                      {isCompleted ? '✓' : ''}
                    </span>
                    <div className={`bg-white p-3.5 rounded-2xl border w-full shadow-2xs ${
                      isCurrent ? 'border-red-500 ring-2 ring-red-500/10 bg-red-50/20' : 'border-slate-200'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-xs text-slate-900">{st.label}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {isCompleted ? new Date(order.createdAt).toLocaleDateString() : 'Pending'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{st.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
