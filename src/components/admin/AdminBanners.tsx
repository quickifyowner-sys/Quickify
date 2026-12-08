import React, { useState, useMemo } from 'react';
import { Banner, Product } from '../../types';
import { addBanner, updateBanner, toggleBannerActive, deleteBanner, deleteBanners } from '../../services/storage';
import { Plus, Trash2, Eye, EyeOff, Upload, Edit, Link as LinkIcon, CheckSquare, Square, AlertCircle, ShoppingBag, Search, X, Check } from 'lucide-react';
import { ConfirmModal } from '../ConfirmModal';
import { compressImage } from '../../utils/imageCompressor';

interface AdminBannersProps {
  banners: Banner[];
  products?: Product[];
  onRefresh: () => void;
}

export const AdminBanners: React.FC<AdminBannersProps> = ({ banners, products = [], onRefresh }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Form states
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [image, setImage] = useState('');
  const [formError, setFormError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [targetMode, setTargetMode] = useState<'product' | 'custom'>('product');
  const [productSearch, setProductSearch] = useState('');

  // Modal Delete Confirmations
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDeleteSelectedModal, setShowDeleteSelectedModal] = useState(false);

  // Filtered products for target selection
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    if (!productSearch.trim()) return products;
    const query = productSearch.toLowerCase().trim();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );
  }, [products, productSearch]);

  // Find currently selected product by link
  const selectedProduct = useMemo(() => {
    if (!link || !products) return null;
    const targetId = link.startsWith('#product-')
      ? link.replace('#product-', '')
      : link.startsWith('product-')
      ? link.replace('product-', '')
      : link;
    return products.find((p) => p.id === targetId) || null;
  }, [link, products]);

  const resetForm = () => {
    setTitle('');
    setLink('');
    setImage('');
    setProductSearch('');
    setTargetMode('product');
    setEditingBanner(null);
    setFormError('');
  };

  const openAddModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  const openEditModal = (b: Banner) => {
    setEditingBanner(b);
    setTitle(b.title || '');
    setLink(b.link || '');
    setImage(b.image || '');
    setProductSearch('');
    setFormError('');
    if (b.link && !b.link.startsWith('#product-') && !products.some((p) => p.id === b.link)) {
      setTargetMode('custom');
    } else {
      setTargetMode('product');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      setFormError('');
      // Compress while preserving exact 820x312 ratio (up to 2x retina 1640x624)
      const compressed = await compressImage(file, 1640, 624, 0.85);
      setImage(compressed);
    } catch (err) {
      console.error('Failed to process banner image:', err);
      // Fallback to reading data URL directly if compression fails
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImage(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) {
      setFormError('Please provide banner image.');
      return;
    }

    const trimmedTitle = title.trim();
    const finalLink = link.trim();

    if (editingBanner) {
      updateBanner({
        ...editingBanner,
        title: trimmedTitle || undefined,
        link: finalLink || undefined,
        image,
      });
      setEditingBanner(null);
    } else {
      addBanner({
        title: trimmedTitle || undefined,
        link: finalLink || undefined,
        image,
        isActive: true,
      });
      setShowAddModal(false);
    }

    resetForm();
    onRefresh();
  };

  const handleToggle = (id: string) => {
    toggleBannerActive(id);
    onRefresh();
  };

  const confirmSingleDelete = () => {
    if (deleteTargetId) {
      deleteBanner(deleteTargetId);
      setSelectedIds((prev) => prev.filter((i) => i !== deleteTargetId));
      setDeleteTargetId(null);
      onRefresh();
    }
  };

  const isAllSelected =
    banners.length > 0 &&
    banners.every((b) => selectedIds.includes(b.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(banners.map((b) => b.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const confirmDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    deleteBanners(selectedIds);
    setSelectedIds([]);
    setShowDeleteSelectedModal(false);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900">Hero Banner Manager ({banners.length})</h2>
          <p className="text-xs text-slate-500">Fixed Size: <span className="font-bold text-slate-700">820 × 312 px</span> (All Devices — Mobile, Tablet & PC)</p>
        </div>

        <button
          onClick={openAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Upload New Banner
        </button>
      </div>

      {/* Bulk Action Controls */}
      <div className="flex items-center justify-between bg-slate-900 text-white p-3 rounded-xl text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSelectAll}
            className="flex items-center gap-1.5 font-bold hover:text-blue-400 transition-colors cursor-pointer"
          >
            {isAllSelected ? (
              <CheckSquare className="w-4 h-4 text-blue-400" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>{isAllSelected ? 'Deselect All' : 'Select All Banners'}</span>
          </button>
          <span className="text-slate-400 text-[11px]">
            ({selectedIds.length} banner{selectedIds.length !== 1 ? 's' : ''} selected)
          </span>
        </div>

        {selectedIds.length > 0 && (
          <button
            onClick={() => setShowDeleteSelectedModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Banners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {banners.map((b, index) => {
          const isSelected = selectedIds.includes(b.id);
          return (
            <div
              key={`${b.id}-${index}`}
              className={`bg-white rounded-2xl border transition-all overflow-hidden shadow-xs flex flex-col justify-between ${
                isSelected ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200'
              }`}
            >
              <div className="relative aspect-[820/312] bg-slate-100">
                <img
                  src={b.image?.trim() ? b.image : 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1400&q=80'}
                  alt={b.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1400&q=80';
                  }}
                />
                
                {/* Select Checkbox Button */}
                <button
                  onClick={() => toggleSelectOne(b.id)}
                  className="absolute top-2 left-2 bg-slate-900/90 text-white p-1 rounded-lg border border-white/20 hover:scale-105 transition-transform cursor-pointer flex items-center gap-1.5 text-[10px] font-bold px-2"
                  title="Select Banner"
                >
                  {isSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-blue-400" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-300" />
                  )}
                  <span>Banner #{index + 1}</span>
                </button>

                <div className="absolute top-2 right-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-sm ${
                      b.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {b.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>
              </div>

            <div className="p-3.5 space-y-2 border-t border-slate-100 bg-slate-50">
              <div>
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">Title:</span>
                <p className="font-bold text-xs text-slate-900 line-clamp-2">
                  {b.title?.trim() ? (
                    b.title
                  ) : (
                    <span className="text-slate-400 italic font-normal">(ঐচ্ছিক টাইটেল ছাড়া - শুধু ইমেজ)</span>
                  )}
                </p>
                {(() => {
                  const targetId = b.link?.startsWith('#product-')
                    ? b.link.replace('#product-', '')
                    : b.link?.startsWith('product-')
                    ? b.link.replace('product-', '')
                    : b.link;
                  const linkedProd = targetId ? products.find((p) => p.id === targetId) : null;

                  if (linkedProd) {
                    return (
                      <div className="mt-1 flex items-center gap-1.5 bg-emerald-50 text-emerald-800 text-[11px] font-bold px-2 py-1 rounded-lg border border-emerald-200/80">
                        <ShoppingBag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">টার্গেট: {linkedProd.name} (৳{linkedProd.price})</span>
                      </div>
                    );
                  }

                  if (b.link) {
                    return (
                      <p className="text-[11px] text-blue-600 font-medium truncate flex items-center gap-1 mt-0.5">
                        <LinkIcon className="w-3 h-3 shrink-0" /> {b.link}
                      </p>
                    );
                  }

                  return (
                    <p className="text-[10px] text-slate-400 font-medium truncate flex items-center gap-1 mt-0.5">
                      <LinkIcon className="w-3 h-3 text-slate-300 shrink-0" /> ডিফল্ট (#products সেকশন)
                    </p>
                  );
                })()}
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200">
                {/* Edit Button */}
                <button
                  onClick={() => openEditModal(b)}
                  className="bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                  title="Edit Title & Link"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </button>

                <div className="flex items-center gap-1.5">
                  {/* Show / Hide Button */}
                  <button
                    onClick={() => handleToggle(b.id)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${
                      b.isActive
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                    title="Show / Hide Toggle"
                  >
                    {b.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {b.isActive ? 'Hide' : 'Show'}
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => setDeleteTargetId(b.id)}
                    className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      </div>

      {banners.length === 0 && (
        <div className="bg-white p-8 rounded-2xl text-center text-slate-400 text-xs border">
          No banners found. Upload a new banner.
        </div>
      )}

      {/* Add or Edit Banner Modal */}
      {(showAddModal || editingBanner) && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl relative border border-slate-200 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-black text-slate-900 border-b pb-2">
              {editingBanner ? 'Edit Hero Banner Title & Settings' : 'Upload New Hero Banner'}
            </h3>

            <form onSubmit={handleSaveBanner} className="space-y-3.5">
              {/* Optional Title Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Banner Title (Optional / ঐচ্ছিক)
                  </label>
                  <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-medium">ঐচ্ছিক</span>
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ব্যানারের টাইটেল দিন (অথবা ফাঁকা রাখুন যদি শুধু ইমেজ চান)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 placeholder:text-slate-400 placeholder:font-normal"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  টাইটেল ফাঁকা রাখলে ব্যানারে কোনো টাইটেল বক্স আসবে না, শুধু ইমেজটি পরিচ্ছন্নভাবে দেখা যাবে।
                </p>
              </div>

              {/* Purchase Now Button Target Link / Product Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                    Purchase Now বাটন টার্গেট (Target Link / Product)
                  </label>
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setTargetMode('product')}
                      className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                        targetMode === 'product'
                          ? 'bg-white text-blue-700 shadow-2xs font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      প্রোডাক্ট লিস্ট ({products.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetMode('custom')}
                      className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                        targetMode === 'custom'
                          ? 'bg-white text-blue-700 shadow-2xs font-extrabold'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      কাস্টম লিংক
                    </button>
                  </div>
                </div>

                {targetMode === 'product' && (
                  <div className="border border-slate-200 rounded-xl p-2.5 bg-slate-50/80 space-y-2">
                    {/* Selected Product Card if any */}
                    {selectedProduct ? (
                      <div className="bg-white border-2 border-emerald-500 rounded-xl p-2.5 flex items-center justify-between gap-2.5 shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={selectedProduct.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=120&q=80'}
                            alt={selectedProduct.name}
                            className="w-11 h-11 object-cover rounded-lg border border-slate-200 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=120&q=80';
                            }}
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block">
                              ✓ নির্বাচিত প্রোডাক্ট
                            </span>
                            <h4 className="text-xs font-black text-slate-900 truncate mt-0.5">
                              {selectedProduct.name}
                            </h4>
                            <p className="text-[11px] font-bold text-blue-600">
                              ৳{selectedProduct.price} <span className="text-[10px] font-medium text-slate-400">({selectedProduct.category})</span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLink('')}
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                          title="প্রোডাক্ট সিলেকশন বাতিল করুন"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-600 font-medium">
                        তালিকা থেকে একটি প্রোডাক্টে ক্লিক করে সিলেক্ট করুন (বা ফাঁকা রাখুন):
                      </p>
                    )}

                    {/* Search Field */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="প্রোডাক্টের নাম বা ক্যাটাগরি দিয়ে সার্চ করুন..."
                        className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                      />
                      {productSearch && (
                        <button
                          type="button"
                          onClick={() => setProductSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Scrollable list of products */}
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100">
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map((p, idx) => {
                          const isThisSelected = link === `#product-${p.id}` || link === p.id;
                          return (
                            <button
                              key={`${p.id}-${idx}`}
                              type="button"
                              onClick={() => setLink(`#product-${p.id}`)}
                              className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all cursor-pointer ${
                                isThisSelected
                                  ? 'bg-blue-50 border border-blue-400 ring-1 ring-blue-300'
                                  : 'bg-white hover:bg-slate-100 border border-slate-200/80'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <img
                                  src={p.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=120&q=80'}
                                  alt={p.name}
                                  className="w-8 h-8 object-cover rounded-md border border-slate-200 shrink-0"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=120&q=80';
                                  }}
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 truncate">{p.name}</p>
                                  <p className="text-[10px] text-slate-500">
                                    <span className="font-bold text-blue-600">৳{p.price}</span> • {p.category}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0 ml-2">
                                {isThisSelected ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                                    <Check className="w-3 h-3" /> সিলেক্টেড
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md hover:bg-blue-600 hover:text-white transition-colors">
                                    সিলেক্ট
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      ) : (
                        <div className="py-4 text-center text-xs text-slate-400">
                          কোনো প্রোডাক্ট পাওয়া যায়নি
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                      <span>টার্গেট ভ্যালু: <code className="text-blue-600 font-mono font-bold">{link || '#products (ডিফল্ট)'}</code></span>
                      {link && (
                        <button
                          type="button"
                          onClick={() => setLink('')}
                          className="text-red-500 hover:underline cursor-pointer font-medium"
                        >
                          ডিফল্টে সেট করুন
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {targetMode === 'custom' && (
                  <div className="border border-slate-200 rounded-xl p-2.5 bg-slate-50/80 space-y-2">
                    <input
                      type="text"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      placeholder="#products অথবা https://..."
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLink('#products')}
                        className="text-[10px] bg-white hover:bg-slate-100 text-slate-700 font-medium px-2 py-1 rounded-md border border-slate-200 cursor-pointer"
                      >
                        #products (প্রোডাক্টস সেকশন)
                      </button>
                      <button
                        type="button"
                        onClick={() => setLink('')}
                        className="text-[10px] bg-white hover:bg-slate-100 text-slate-500 font-medium px-2 py-1 rounded-md border border-slate-200 cursor-pointer"
                      >
                        ফাঁকা রাখুন (Default)
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500">ফাঁকা রাখলে কাস্টমার ক্লিক করলে সরাসরি প্রোডাক্ট সেকশনে স্ক্রোল করবে।</p>
                  </div>
                )}
              </div>

              {/* Banner Image Upload / URL */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Banner Image Upload / URL *
                  </label>
                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                    Fixed Size: 820 × 312 px
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://... অথবা 820×312 px ইমেজ আপলোড করুন"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                  <label className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 transition-colors">
                    <Upload className="w-3.5 h-3.5" /> {isUploading ? 'আপলোড হচ্ছে...' : 'Upload Image'}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={isUploading} />
                  </label>
                </div>
                {image?.trim() && (
                  <div className="mt-2 space-y-2">
                    <div className="w-full aspect-[820/312] rounded-xl overflow-hidden border border-slate-300 shadow-2xs bg-slate-950">
                      <img src={image} alt="Banner Preview" className="w-full h-full object-cover object-center" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-500 font-medium">ব্যানার ইমেজ প্রিভিউ (820 × 312 px)</span>
                      <button
                        type="button"
                        onClick={() => setImage('')}
                        className="text-slate-500 hover:text-red-600 text-xs font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer"
                      >
                        ইমেজ রিমুভ করুন
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded-xl font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetForm();
                  }}
                  className="bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 py-2 rounded-xl cursor-pointer shadow-md"
                >
                  {editingBanner ? 'Save Changes' : 'Upload Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Banner Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTargetId}
        title="ব্যানার ডিলেট নিশ্চিতকরণ"
        message="আপনি কি সত্যি এই ব্যানারটি মুছে ফেলতে চান?"
        confirmLabel="ডিলেট করুন"
        cancelLabel="বাতিল"
        onConfirm={confirmSingleDelete}
        onClose={() => setDeleteTargetId(null)}
      />

      {/* Delete Selected Banners Confirm Modal */}
      <ConfirmModal
        isOpen={showDeleteSelectedModal}
        title="সিলেক্ট করা ব্যানারসমূহ ডিলেট"
        message={`আপনি কি সিলেক্ট করা ${selectedIds.length} টি ব্যানার একসাথে মুছে ফেলতে চান?`}
        confirmLabel={`ডিলেট করুন (${selectedIds.length})`}
        cancelLabel="বাতিল"
        onConfirm={confirmDeleteSelected}
        onClose={() => setShowDeleteSelectedModal(false)}
      />
    </div>
  );
};

