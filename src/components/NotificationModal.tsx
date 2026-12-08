import React from 'react';
import { X, Bell, BellRing, CheckCheck, Trash2, ArrowRight, Clock, ShoppingBag, PackageCheck, CheckCircle2 } from 'lucide-react';
import { Order, Product, SiteSettings } from '../types';
import { requestBrowserNotificationPermission } from '../lib/notifications';

export interface OrderNotificationItem {
  id: string;
  order?: Order;
  product?: Product;
  title?: string;
  body?: string;
  type?: 'order' | 'product' | 'notice' | 'order_status';
  timestamp: string;
  isRead: boolean;
}

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: OrderNotificationItem[];
  onMarkAllAsRead: () => void;
  onClearNotifications: () => void;
  onSelectOrder?: (order: Order) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenTrackOrder?: (orderId?: string) => void;
  isNotificationPermissionGranted: boolean;
  onRequestPermission: () => void;
  settings?: SiteSettings;
  isAdmin?: boolean;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
  onClearNotifications,
  onSelectOrder,
  onSelectProduct,
  onOpenTrackOrder,
  isNotificationPermissionGranted,
  onRequestPermission,
  settings,
  isAdmin = false,
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] relative border border-slate-200/90 overflow-hidden">
        
        {/* Header - Light Color Premium */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50/80 via-teal-50/40 to-white text-slate-900 flex items-center justify-between border-b border-emerald-200/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl flex items-center justify-center font-bold shadow-md shadow-emerald-500/20 relative">
              <Bell className="w-5 h-5 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse shadow-xs">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900">Notifications & Alerts</h3>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-300">
                  Live Updates
                </span>
              </div>
              <p className="text-xs text-slate-600 font-medium">
                {isAdmin
                  ? 'নতুন প্রোডাক্ট, নোটিশ, অ্যাডমিন অর্ডার ও আপডেট নোটিফিকেশন'
                  : 'নতুন প্রোডাক্ট, নোটিশ এবং অর্ডার আপডেটের নোটিফিকেশন'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Push Notification Controls */}
        <div className="bg-slate-50 p-3 px-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex items-center gap-2">
            {!isNotificationPermissionGranted ? (
              <button
                onClick={onRequestPermission}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer touch-manipulation active:scale-95 transition-all"
              >
                <BellRing className="w-3.5 h-3.5 text-emerald-200" />
                <span>Turn On Push Notification</span>
              </button>
            ) : (
              <span className="bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-3 py-1.5 rounded-xl border border-emerald-300 flex items-center gap-1.5 shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Push Notification Enabled</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllAsRead}
                className="text-slate-700 hover:text-emerald-700 font-bold flex items-center gap-1 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Mark All Read</span>
              </button>
            )}
            {notifications.length > 0 && (
              <button
                onClick={onClearNotifications}
                className="text-red-600 hover:text-red-700 font-bold flex items-center gap-1 cursor-pointer ml-1 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-2xs transition-all"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {/* Notification List Body */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1 divide-y divide-slate-100 bg-slate-50/40">
          {notifications.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200/80 shadow-xs">
                <Bell className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-slate-700">কোন নোটিফিকেশন পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                নতুন প্রোডাক্ট এড, নোটিশ, অর্ডার কিংবা কনফার্মেশন হলে এখানে সরাসরি নোটিফিকেশন আসবে।
              </p>
            </div>
          ) : (
            notifications.map((item, idx) => {
              const type = item.type || (item.order ? 'order' : 'notice');

              const getIcon = () => {
                if (type === 'product') return <ShoppingBag className="w-4 h-4 text-white" />;
                if (type === 'notice') return <Bell className="w-4 h-4 text-white" />;
                if (type === 'order_status') return <PackageCheck className="w-4 h-4 text-white" />;
                return <Bell className="w-4 h-4 text-white" />;
              };

              const getIconBg = () => {
                if (type === 'product') return 'bg-emerald-600 shadow-sm shadow-emerald-500/20';
                if (type === 'notice') return 'bg-amber-500 shadow-sm shadow-amber-500/20';
                if (type === 'order_status') return 'bg-blue-600 shadow-sm shadow-blue-500/20';
                return 'bg-purple-600 shadow-sm shadow-purple-500/20';
              };

              return (
                <div
                  key={`${item.id}-${idx}`}
                  onClick={() => {
                    if (item.product && onSelectProduct) {
                      onSelectProduct(item.product);
                    } else if (type === 'order_status' && onOpenTrackOrder) {
                      onOpenTrackOrder(item.order?.id);
                    } else if (item.order && onSelectOrder) {
                      onSelectOrder(item.order);
                    }
                    onClose();
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    !item.isRead
                      ? 'bg-emerald-50/80 border-emerald-200 hover:bg-emerald-100/70 shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50 shadow-2xs'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${getIconBg()}`}>
                      {getIcon()}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {item.order?.id && (
                          <span className="font-mono text-[11px] font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md border border-emerald-200">
                            #{item.order.id}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h4 className="text-xs font-black text-slate-900 truncate mt-1">
                        {item.title || item.order?.productName || 'নোটিফিকেশন'}
                      </h4>

                      {item.body && (
                        <p className="text-[11px] font-medium text-slate-700 mt-0.5 line-clamp-2">
                          {item.body}
                        </p>
                      )}

                      {item.order && !item.body && (
                        <div className="flex items-center gap-2.5 text-[11px] text-slate-600 mt-1.5 bg-white/80 p-1.5 rounded-lg border border-slate-200/60">
                          <span className="font-black text-emerald-600 font-mono">৳{item.order.price.toLocaleString()}</span>
                          <span className="text-slate-300">•</span>
                          <span className="truncate font-bold text-slate-800">{item.order.name} ({item.order.whatsapp})</span>
                          <span className="text-slate-300">•</span>
                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase">
                            {item.order.paymentMethod}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pt-1">
                    {!item.isRead && (
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
                    )}
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-white border-t border-slate-200/80 text-center shrink-0">
          <p className="text-[11px] text-slate-500 font-medium">
            {isAdmin ? (
              <>Owner Admin Email: <span className="font-bold text-slate-800">quickifyowner@gmail.com</span></>
            ) : (
              <span className="font-bold text-slate-700">Quickify eCommerce Platform</span>
            )}
          </p>
        </div>

      </div>
    </div>
  );
};
