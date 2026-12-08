import React from 'react';
import { CartItem, Product } from '../types';
import { X, ShoppingBag, Plus, Minus, Trash2, ArrowRight, ShieldCheck, ShoppingCart, AlertTriangle } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  warningMessage?: string | null;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: (items: CartItem[]) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  warningMessage,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}) => {
  if (!isOpen) return null;

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const gadgetItems = cartItems.filter((i) => i.product.category === 'Gadget');
  const digitalItems = cartItems.filter((i) => i.product.category !== 'Gadget');

  const hasGadget = gadgetItems.length > 0;
  const hasDigital = digitalItems.length > 0;
  const hasConflict = hasGadget && hasDigital;

  const digitalTotal = digitalItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const gadgetTotal = gadgetItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fade-in">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Content */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between border-l border-slate-200">
          
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <ShoppingCart className="w-6 h-6 text-indigo-400" />
                {totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                    {totalItems}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  Selected Products
                </h2>
                <p className="text-xs text-slate-400 font-medium">
                  {totalItems > 0 ? `মোট ${totalItems}টি প্রোডাক্ট সিলেক্ট করা হয়েছে` : 'কোনো প্রোডাক্ট সিলেক্ট করা নেই'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              type="button"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              title="Close Selected Products"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Warning Banner if Conflict or Triggered */}
          {(hasConflict || warningMessage) && (
            <div className="p-3 bg-amber-50 border-b border-amber-200 flex items-start gap-2 text-xs font-bold text-amber-900 leading-snug">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p>{warningMessage || 'গ্যাজেট (ক্যাশ অন ডেলিভারি) এবং ডিজিটাল প্রোডাক্ট (কোর্স/সফ্টওয়্যার/ইবুক/রিসোর্স) ডেলিভারি প্রসেস আলাদা হওয়ায় গ্যাজেট ক্যাটাগরি আলাদা অর্ডার করতে হবে।'}</p>
              </div>
            </div>
          )}

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 divide-y divide-slate-100">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 shadow-inner">
                  <ShoppingBag className="w-10 h-10" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-black text-slate-800">কোনো প্রোডাক্ট সিলেক্ট করা নেই!</h3>
                  <p className="text-xs text-slate-500 max-w-xs">
                    পছন্দের প্রোডাক্টটি সিলেক্ট করুন এবং সহজেই অর্ডার সম্পন্ন করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" /> কেনাকাটা চালিয়ে যান
                </button>
              </div>
            ) : (
              cartItems.map((item, idx) => (
                <div key={`${item.product.id}-${idx}`} className="pt-3.5 first:pt-0 flex items-center gap-3 group">
                  {/* Product Image */}
                  <img
                    src={item.product.image?.trim() ? item.product.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                    alt={item.product.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover bg-slate-50 border border-slate-200 shrink-0 shadow-2xs"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                        item.product.category === 'Gadget'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      }`}>
                        {item.product.category}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate" title={item.product.name}>
                      {item.product.name}
                    </h4>

                    {/* Unit Price */}
                    <div className="text-xs font-black text-blue-700">
                      ৳ {item.product.price.toLocaleString()}
                    </div>

                    {/* Quantity Stepper & Remove */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center border border-slate-300 rounded-lg bg-slate-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, -1)}
                          className="p-1 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Decrease"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-black text-slate-900 min-w-[24px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, 1)}
                          className="p-1 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                          title="Increase"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Item Total & Trash */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900">
                          ৳ {(item.product.price * item.quantity).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer */}
          {cartItems.length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
              {/* Summary Rows */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>মোট আইটেম:</span>
                  <span className="font-bold text-slate-900">{totalItems} টি</span>
                </div>
                <div className="flex justify-between items-baseline text-slate-900 border-t border-slate-200 pt-2">
                  <span className="text-sm font-extrabold">সর্বমোট মূল্য (Total):</span>
                  <span className="text-lg font-black text-blue-700">
                    ৳ {totalPrice.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Checkout Buttons Logic */}
              {hasConflict ? (
                <div className="space-y-2.5 pt-1">
                  <div className="text-[11px] font-bold text-amber-900 bg-amber-50 p-2.5 rounded-xl border border-amber-200/80 leading-relaxed">
                    💡 গ্যাজেট ও ডিজিটাল প্রোডাক্টের ডেলিভারি প্রসেস আলাদা। তাই কার্টের প্রোডাক্টগুলো ক্যাটাগরি অনুযায়ী আলাদা অর্ডার করুন:
                  </div>

                  {/* Digital Items (Buy Now) */}
                  {hasDigital && (
                    <button
                      type="button"
                      onClick={() => onProceedToCheckout(digitalItems)}
                      className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-black text-xs sm:text-sm py-3 px-3.5 rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-between transition-all cursor-pointer active:scale-98 border border-emerald-500/50"
                    >
                      <span>Buy Now (ডিজিটাল: ৳ {digitalTotal.toLocaleString()})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {/* Gadget Items (Order Now) */}
                  {hasGadget && (
                    <button
                      type="button"
                      onClick={() => onProceedToCheckout(gadgetItems)}
                      className="w-full bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:brightness-110 text-white font-black text-xs sm:text-sm py-3 px-3.5 rounded-xl shadow-lg shadow-rose-600/25 flex items-center justify-between transition-all cursor-pointer active:scale-98 border border-rose-500/50"
                    >
                      <span>Order Now (গ্যাজেট: ৳ {gadgetTotal.toLocaleString()})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : hasGadget ? (
                <button
                  type="button"
                  onClick={() => onProceedToCheckout(cartItems)}
                  className="w-full bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:brightness-110 text-white font-black text-sm py-3.5 px-4 rounded-xl shadow-lg shadow-rose-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 border border-rose-500/50"
                >
                  <span>Order Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onProceedToCheckout(cartItems)}
                  className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:brightness-110 text-white font-black text-sm py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98 border border-emerald-500/50"
                >
                  <span>Buy Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {/* Clear Cart Button */}
              <div className="flex justify-between items-center text-xs pt-1">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> কার্ট খালি করুন
                </button>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> ১০০% নিরাপদ পেমেন্ট
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
