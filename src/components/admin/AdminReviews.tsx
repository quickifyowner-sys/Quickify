import React, { useState, useEffect } from 'react';
import { Product, ProductReview } from '../../types';
import { getReviews, addReview, deleteReview, STORAGE_CHANGE_EVENT } from '../../services/storage';
import { Star, Trash2, Plus, Upload, Image as ImageIcon, Check, UserCheck, MessageSquare, Maximize2, X } from 'lucide-react';
import { ConfirmModal } from '../ConfirmModal';

interface AdminReviewsProps {
  products: Product[];
}

export const AdminReviews: React.FC<AdminReviewsProps> = ({ products }) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states for Admin to add review with 3:4 images
  const [targetProductId, setTargetProductId] = useState<string>(products[0]?.id || '');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isProcessingImages, setIsProcessingImages] = useState(false);

  // Modal Delete Confirmations
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const loadReviews = () => {
    setReviews(getReviews());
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

  // Process files into exact 3:4 aspect ratio (900x1200) canvas
  const handleImageUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const filesToProcess = Array.from(files);
    setIsProcessingImages(true);

    let processedCount = 0;
    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          const img = new Image();
          img.onload = () => {
            const targetWidth = 900;
            const targetHeight = 1200; // Exact 3:4 ratio
            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            
            if (ctx) {
              const targetRatio = 3 / 4; // 0.75
              const imgRatio = img.width / img.height;
              let sWidth = img.width;
              let sHeight = img.height;
              let sx = 0;
              let sy = 0;

              if (imgRatio > targetRatio) {
                // Wider than 3:4 -> crop sides
                sWidth = img.height * targetRatio;
                sx = (img.width - sWidth) / 2;
              } else {
                // Taller than 3:4 -> crop top/bottom
                sHeight = img.width / targetRatio;
                sy = (img.height - sHeight) / 2;
              }

              // Smooth fill
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);
              const compressed3x4DataUrl = canvas.toDataURL('image/jpeg', 0.88);
              setReviewImages((prev) => [...prev, compressed3x4DataUrl]);
            } else {
              setReviewImages((prev) => [...prev, result]);
            }

            processedCount++;
            if (processedCount >= filesToProcess.length) {
              setIsProcessingImages(false);
            }
          };
          img.onerror = () => {
            processedCount++;
            if (processedCount >= filesToProcess.length) {
              setIsProcessingImages(false);
            }
          };
          img.src = result;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewImages.length === 0) return;

    const chosenProductId = targetProductId || products[0]?.id || 'GENERAL';

    // Add review with 3:4 images
    addReview({
      productId: chosenProductId,
      userName: 'Verified Customer',
      rating: 5,
      comment: 'Customer Review Proof',
      images: reviewImages,
      verifiedPurchase: true,
    });

    setReviewImages([]);
    setShowAddModal(false);
    loadReviews();
  };

  const confirmSingleDelete = () => {
    if (deleteTargetId) {
      deleteReview(deleteTargetId);
      setDeleteTargetId(null);
      loadReviews();
    }
  };

  const filteredReviews = selectedProductId === 'ALL'
    ? reviews
    : reviews.filter((r) => r.productId === selectedProductId);

  const getProductName = (productId: string) => {
    const prod = (products || []).find((p) => p.id === productId);
    return prod ? prod.name : 'Unknown Product';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Header & Actions */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" /> Customer Reviews & Ratings ({reviews.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage customer feedback, review images/screenshots, and add official store reviews
          </p>
        </div>

        <button
          onClick={() => {
            if (products.length > 0) setTargetProductId(products[0].id);
            setShowAddModal(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Custom Review
        </button>
      </div>

      {/* Filter by Product */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setSelectedProductId('ALL')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
            selectedProductId === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Products ({reviews.length})
        </button>
        {products.map((p, idx) => {
          const count = reviews.filter((r) => r.productId === p.id).length;
          return (
            <button
              key={`${p.id}-${idx}`}
              onClick={() => setSelectedProductId(p.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                selectedProductId === p.id
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.name.slice(0, 25)}... ({count})
            </button>
          );
        })}
      </div>

      {/* Review Cards Grid */}
      {filteredReviews.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-200">
          <Star className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="font-bold text-slate-700 text-base">No reviews found</h3>
          <p className="text-xs text-slate-400 mt-1">There are no reviews for the selected filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReviews.map((r, idx) => (
            <div
              key={`admin-rev-${r.id || idx}-${idx}`}
              className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs space-y-3 relative group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-black text-sm flex items-center justify-center uppercase shrink-0">
                    {r.userName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{r.userName}</span>
                      {r.verifiedPurchase && (
                        <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold px-1.5 py-0.2 rounded-md">
                          <UserCheck className="w-3 h-3 text-emerald-600" /> Verified
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-blue-600 block line-clamp-1">
                      {getProductName(r.productId)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={`star-${r.id || idx}-${s}`}
                        className={`w-3.5 h-3.5 ${
                          r.rating >= s ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-100'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => setDeleteTargetId(r.id)}
                    className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                    title="Delete Review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Review Comment */}
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                "{r.comment}"
              </p>

              {/* Customer Photos in 3:4 Aspect Ratio */}
              {r.images && r.images.length > 0 && (
                <div className="pt-1">
                  <span className="text-[10px] font-extrabold text-slate-500 mb-1.5 flex items-center gap-1">
                    <ImageIcon className="w-3 h-3 text-blue-600" /> 3:4 Customer Review Proof ({r.images.length}):
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {r.images.filter((img) => img?.trim()).map((img, i) => (
                      <button
                        key={`rev-img-${r.id || 'rev'}-${i}`}
                        type="button"
                        onClick={() => setPreviewImage(img)}
                        className="relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 transition-opacity cursor-zoom-in group/img shadow-2xs"
                      >
                        <img src={img} alt={`Proof ${i}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <Maximize2 className="w-4 h-4 text-white drop-shadow-md" />
                        </div>
                        <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm backdrop-blur-xs">
                          3:4
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[10px] text-slate-400 font-medium pt-1 border-t border-slate-100 flex items-center justify-between">
                <span>ID: {r.id}</span>
                <span>{new Date(r.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Review Modal - Only 3:4 Size Image Upload System */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-500" /> Add New Customer Review
                </h3>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Upload customer review screenshots / proofs in 3:4 aspect ratio
                </p>
              </div>
              <button
                onClick={() => {
                  setReviewImages([]);
                  setShowAddModal(false);
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              {/* Product Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Associated Product</label>
                <select
                  value={targetProductId}
                  onChange={(e) => setTargetProductId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  {products.map((p, idx) => (
                    <option key={`${p.id}-${idx}`} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3:4 Image Upload Zone Only */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border-2 border-dashed border-blue-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600" /> Upload 3:4 Review Images / Screenshots
                  </span>
                  <span className="text-[10px] font-extrabold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                    3:4 Ratio
                  </span>
                </div>

                {/* Dropzone / Upload button */}
                <label className="block relative cursor-pointer group">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files)}
                  />
                  <div className="border-2 border-dashed border-slate-300 group-hover:border-blue-500 bg-white hover:bg-blue-50/40 rounded-xl p-6 text-center transition-all">
                    <div className="w-12 h-16 mx-auto mb-2 border-2 border-blue-400 border-dashed rounded-md flex flex-col items-center justify-center bg-blue-50/60 text-blue-600">
                      <Upload className="w-5 h-5" />
                      <span className="text-[9px] font-extrabold mt-0.5">3:4</span>
                    </div>
                    <p className="text-xs font-bold text-slate-800">
                      Click to upload or drag 3:4 screenshot images
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 font-medium">
                      Images will automatically be cropped & fitted to 3:4 aspect ratio (900×1200)
                    </p>
                    {isProcessingImages && (
                      <p className="text-xs font-bold text-blue-600 mt-2 animate-pulse">
                        Processing 3:4 images...
                      </p>
                    )}
                  </div>
                </label>

                {/* Preview of Uploaded 3:4 Images */}
                {reviewImages.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Uploaded 3:4 Proofs ({reviewImages.length})</span>
                      <button
                        type="button"
                        onClick={() => setReviewImages([])}
                        className="text-red-600 hover:text-red-700 text-[11px] font-bold cursor-pointer"
                      >
                        Remove All
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 max-h-60 overflow-y-auto p-1">
                      {reviewImages.filter((img) => img?.trim()).map((img, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-[3/4] rounded-xl overflow-hidden border-2 border-blue-400 shadow-sm group/item"
                        >
                          <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setReviewImages((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-700 text-white p-1 rounded-full shadow-md cursor-pointer transition-colors"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm backdrop-blur-xs">
                            #{idx + 1} (3:4)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setReviewImages([]);
                    setShowAddModal(false);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewImages.length === 0 || isProcessingImages}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Save 3:4 Customer Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Preview Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-60 bg-black/90 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <button
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 bg-slate-800 text-white p-2 rounded-full cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          {previewImage?.trim() && (
            <img
              src={previewImage}
              alt="Review Preview"
              className="max-h-[85vh] max-w-full object-contain rounded-xl border border-slate-800"
            />
          )}
        </div>
      )}

      {/* Delete Review Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTargetId}
        title="Delete Review Confirmation"
        message="Are you sure you want to delete this customer review permanently?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={confirmSingleDelete}
        onClose={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
