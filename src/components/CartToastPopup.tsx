import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, ShoppingCart, ArrowRight, X } from 'lucide-react';
import { Product } from '../types';

interface CartToastPopupProps {
  product: Product | null;
  totalCartItems: number;
  isOpen: boolean;
  onClose: () => void;
  onViewCart: () => void;
  onCheckout: () => void;
}

export const CartToastPopup: React.FC<CartToastPopupProps> = ({
  product,
  totalCartItems,
  isOpen,
  onClose,
  onViewCart,
  onCheckout,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(100);
  const duration = 5000; // 5 seconds
  const startTimeRef = useRef<number>(Date.now());
  const elapsedRef = useRef<number>(0);

  // Auto-dismiss countdown timer with pause on hover
  useEffect(() => {
    if (!isOpen || !product) {
      setProgress(100);
      elapsedRef.current = 0;
      return;
    }

    startTimeRef.current = Date.now() - elapsedRef.current;

    const interval = setInterval(() => {
      if (!isHovered) {
        const elapsed = Date.now() - startTimeRef.current;
        elapsedRef.current = elapsed;
        const remainingPercentage = Math.max(0, 100 - (elapsed / duration) * 100);
        setProgress(remainingPercentage);

        if (elapsed >= duration) {
          clearInterval(interval);
          onClose();
        }
      } else {
        // Paused while hovering
        startTimeRef.current = Date.now() - elapsedRef.current;
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isOpen, product, isHovered, onClose]);

  if (!product) return null;

  const productImage = product.image?.trim()
    ? product.image
    : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&q=80';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cart-toast-popup"
          initial={{ opacity: 0, y: 30, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.94 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-[99999] w-[calc(100vw-2rem)] max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden ring-1 ring-slate-900/5 text-slate-800"
        >
          {/* Top Header Row */}
          <div className="flex items-center justify-between px-3.5 pt-3 pb-1 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-xs font-medium font-bangla border border-emerald-200/70">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Selected Products এ যোগ হয়েছে!</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Close popup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Product Details Section */}
          <div className="p-3.5 flex items-center gap-3">
            <img
              src={productImage}
              alt={product.name}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0 shadow-2xs"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=400&q=80';
              }}
            />

            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate font-bangla leading-snug">
                {product.name}
              </h4>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-black text-sm text-blue-600">
                  ৳{product.price.toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-500 font-bangla flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                  <ShoppingCart className="w-3 h-3 text-slate-400" />
                  সিলেক্টেড: <strong className="text-slate-800 font-bold">{totalCartItems}টি</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-3.5 pb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewCart();
              }}
              className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-indigo-300" />
              <span>View Cart</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="flex-1 py-2 px-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-medium tracking-wide flex items-center justify-center gap-1 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <span>Pay Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Auto-dismiss Countdown Progress Bar */}
          <div className="w-full bg-slate-100 h-1 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
