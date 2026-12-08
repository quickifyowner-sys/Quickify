import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ProductReview, Product } from '../types';
import { getReviews, STORAGE_CHANGE_EVENT } from '../services/storage';
import { X, Star } from 'lucide-react';

interface CustomerReviewsSectionProps {
  products: Product[];
  onOpenProductDetails?: (product: Product) => void;
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  products,
  onOpenProductDetails,
}) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [activeReview, setActiveReview] = useState<ProductReview | null>(null);

  const loadReviews = () => {
    const loaded = getReviews();
    setReviews(loaded || []);
  };

  useEffect(() => {
    loadReviews();

    const handleStorageChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (!customEvent.detail || customEvent.detail.key?.includes('reviews')) {
        loadReviews();
      }
    };

    window.addEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, handleStorageChange);
  }, []);

  const reviewsWithImages = reviews.filter(
    (r) => r.images && r.images.length > 0 && !r.id?.startsWith('rev-proof-')
  );

  if (reviewsWithImages.length === 0) {
    return null;
  }

  const displayList = reviewsWithImages;

  return (
    <div id="customer-reviews-section" className="mt-14 sm:mt-20 pt-6">
      {/* Centered Section Heading (Matching Exact Digital Guru Product Library Styling) */}
      <div className="flex flex-col items-center justify-center text-center mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight flex items-center justify-center gap-2">
          <span className="bg-gradient-to-r from-red-600 via-red-900 to-black bg-clip-text text-transparent drop-shadow-xs">
            Our Customer Reviews & Proofs
          </span>
        </h2>

        {/* Sleek Slim Animated Red-Golden Loading Line */}
        <div className="relative mt-2.5 sm:mt-3 w-64 sm:w-80 md:w-96 h-[2px] bg-red-100/60 rounded-full overflow-hidden">
          <motion.div
            className="absolute top-0 bottom-0 w-1/3 bg-gradient-to-r from-red-600 via-amber-400 to-yellow-400 rounded-full shadow-xs"
            animate={{
              left: ['-35%', '100%'],
            }}
            transition={{
              repeat: Infinity,
              duration: 1.8,
              ease: 'easeInOut',
            }}
          />
        </div>
      </div>

      {/* Reviews 3:4 Pure Images Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {displayList.map((rev, idx) => {
          const primaryImage = rev.images && rev.images[0] && rev.images[0].trim() ? rev.images[0].trim() : '';
          if (!primaryImage) return null;

          return (
            <div
              key={`cust-rev-proof-${rev.id || idx}-${idx}`}
              onClick={() => setActiveReview(rev)}
              className="group relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/90 hover:border-blue-500/60 shadow-xs hover:shadow-xl hover:shadow-blue-500/15 transition-all duration-300 cursor-zoom-in hover:-translate-y-1.5"
            >
              {/* 3:4 Pure Proof Image with Smooth Zoom */}
              <img
                src={primaryImage}
                alt="Customer Review Proof"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />

              {/* Smooth Glass Sweep on Hover */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />
            </div>
          );
        })}
      </div>

      {/* Lightbox for Customer Proofs */}
      {activeReview && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
          onClick={() => setActiveReview(null)}
        >
          <button
            type="button"
            onClick={() => setActiveReview(null)}
            className="absolute top-4 right-4 bg-slate-800/90 hover:bg-slate-700 text-white p-2.5 rounded-full border border-slate-600 transition-colors cursor-pointer z-50 shadow-lg"
            title="Close Lightbox"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            className="relative max-w-4xl max-h-[92vh] flex flex-col items-center justify-center p-2"
            onClick={(e) => e.stopPropagation()}
          >
            {activeReview.images?.[0]?.trim() && (
              <img
                src={activeReview.images[0]}
                alt="Customer Review Proof"
                referrerPolicy="no-referrer"
                className="max-h-[78vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-700/80"
              />
            )}
            
            <div className="mt-3.5 bg-slate-900/90 text-white text-xs sm:text-sm px-5 py-3 rounded-2xl border border-white/15 backdrop-blur-md flex flex-col sm:flex-row items-center gap-2 sm:gap-4 max-w-xl text-center sm:text-left shadow-xl">
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-white text-sm">{activeReview.userName || 'Verified Customer'}</span>
                <div className="flex items-center text-amber-400">
                  {[...Array(activeReview.rating || 5)].map((_, i) => (
                    <Star key={`star-${i}`} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              {activeReview.comment && (
                <p className="text-slate-300 text-xs line-clamp-2">
                  &ldquo;{activeReview.comment}&rdquo;
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
