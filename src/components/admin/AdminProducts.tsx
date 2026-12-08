import React, { useState } from 'react';
import { Product, CATEGORIES, CategoryType, isProductVipEligible, isCategoryUnlockedForVip } from '../../types';
import { addProduct, updateProduct, deleteProduct, deleteProducts, generateBulkProducts } from '../../services/storage';
import { Plus, Edit, Trash2, Eye, EyeOff, Search, Upload, RefreshCw, Check, AlertCircle, CheckSquare, Square, CloudDownload, FileText, Layers, X, Mail, Crown, Crop, Rocket, Flame } from 'lucide-react';
import { ConfirmModal } from '../ConfirmModal';
import { ImageCropperModal } from '../ImageCropperModal';
import { compressImage } from '../../utils/imageCompressor';

interface AdminProductsProps {
  products: Product[];
  onRefresh: () => void;
}

export const AdminProducts: React.FC<AdminProductsProps> = ({ products, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryType>('Course');
  const [price, setPrice] = useState<number | ''>('');
  const [regularPrice, setRegularPrice] = useState<number | ''>('');
  const [resellPrice, setResellPrice] = useState<number | ''>('');
  const [planType, setPlanType] = useState('Monthly Plan');
  const [image, setImage] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [deliveryDetails, setDeliveryDetails] = useState('');
  const [deliveryItemsText, setDeliveryItemsText] = useState('');
  const [itemReuseLimit, setItemReuseLimit] = useState<number>(1);
  const [deliveryTab, setDeliveryTab] = useState<'drive' | 'pdf' | 'both'>('drive');
  const [videoUrl, setVideoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isVipEligible, setIsVipEligible] = useState(true);

  const [notification, setNotification] = useState('');
  const [formError, setFormError] = useState('');
  const [isGeneratingBulk, setIsGeneratingBulk] = useState(false);

  // Modal Delete Confirmations
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDeleteSelectedModal, setShowDeleteSelectedModal] = useState(false);
  const [showBulkGenModal, setShowBulkGenModal] = useState(false);

  // Image Cropper States
  const [showCropperModal, setShowCropperModal] = useState(false);
  const [pendingCropImage, setPendingCropImage] = useState('');

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setCategory('Course');
    setPrice('');
    setRegularPrice('');
    setResellPrice('');
    setPlanType('Monthly Plan');
    setImage('https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80');
    setDriveLink('');
    setDeliveryDetails('');
    setDeliveryItemsText('');
    setItemReuseLimit(1);
    setDeliveryTab('drive');
    setVideoUrl('');
    setDescription('');
    setIsActive(true);
    setIsVipEligible(true);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setPrice(p.price);
    setRegularPrice(p.regularPrice || '');
    setResellPrice(p.resellPrice || '');
    setPlanType(p.planType || (p.category === 'Software' ? 'Monthly Plan' : ''));
    setImage(p.image);
    setDriveLink(p.driveLink || '');
    setDeliveryDetails(p.deliveryDetails || '');
    setDeliveryItemsText(p.deliveryItems && p.deliveryItems.length > 0 ? p.deliveryItems.join('\n') : '');
    setItemReuseLimit(p.itemReuseLimit || 1);
    if (p.deliveryDetails && p.driveLink) {
      setDeliveryTab('both');
    } else if (p.deliveryDetails) {
      setDeliveryTab('pdf');
    } else {
      setDeliveryTab('drive');
    }
    setVideoUrl(p.videoUrl || '');
    setDescription(p.description);
    setIsActive(p.isActive);
    setIsVipEligible(p.category === 'Gadget' ? false : isProductVipEligible(p));
    setFormError('');
    setShowModal(true);
  };

  // Image Upload Handler (Reads file & triggers Image Cropper Modal)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingCropImage(reader.result);
          setShowCropperModal(true);
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const handleCropCurrentImage = () => {
    if (image) {
      setPendingCropImage(image);
      setShowCropperModal(true);
    }
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    setImage(croppedDataUrl);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price || !image) {
      setFormError('Please provide name, price, and image.');
      return;
    }

    const finalPlanType = planType.trim() || (category === 'Software' ? 'Monthly Plan' : undefined);

    // Parse software account delivery queue
    const parsedDeliveryItems = deliveryItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const effectiveDriveLink = parsedDeliveryItems.length > 0 ? parsedDeliveryItems[0] : (driveLink.trim() || undefined);
    const effectiveIsVipEligible = category === 'Gadget' ? false : isVipEligible;

    try {
      if (editingId) {
        await updateProduct(editingId, {
          name,
          category,
          price: Number(price),
          regularPrice: regularPrice ? Number(regularPrice) : undefined,
          resellPrice: resellPrice ? Number(resellPrice) : undefined,
          planType: finalPlanType,
          image,
          driveLink: category !== 'Gadget' ? effectiveDriveLink : undefined,
          deliveryDetails: deliveryDetails.trim() || undefined,
          deliveryItems: parsedDeliveryItems.length > 0 ? parsedDeliveryItems : undefined,
          itemReuseLimit: category === 'Software' ? (Number(itemReuseLimit) || 1) : undefined,
          videoUrl: videoUrl.trim() || undefined,
          description,
          isActive,
          isVipEligible: effectiveIsVipEligible,
        });
        setNotification('Product updated successfully!');
      } else {
        await addProduct({
          name,
          category,
          price: Number(price),
          regularPrice: regularPrice ? Number(regularPrice) : undefined,
          resellPrice: resellPrice ? Number(resellPrice) : undefined,
          planType: finalPlanType,
          image,
          driveLink: category !== 'Gadget' ? effectiveDriveLink : undefined,
          deliveryDetails: deliveryDetails.trim() || undefined,
          deliveryItems: parsedDeliveryItems.length > 0 ? parsedDeliveryItems : undefined,
          itemReuseLimit: category === 'Software' ? (Number(itemReuseLimit) || 1) : undefined,
          videoUrl: videoUrl.trim() || undefined,
          description,
          isActive,
          isVipEligible: effectiveIsVipEligible,
        });
        setNotification('New product added successfully!');
      }

      setShowModal(false);
      onRefresh();
      setTimeout(() => setNotification(''), 3000);
    } catch (err) {
      console.error('Error saving product:', err);
      setFormError('প্রোডাক্ট সেভ করতে সমস্যা হয়েছে। ইমেজের সাইজ ছোট করুন অথবা আবার চেষ্টা করুন।');
    }
  };

  const confirmSingleDelete = () => {
    if (deleteTargetId) {
      deleteProduct(deleteTargetId);
      setSelectedIds((prev) => prev.filter((i) => i !== deleteTargetId));
      setDeleteTargetId(null);
      onRefresh();
      setNotification('Product deleted successfully.');
      setTimeout(() => setNotification(''), 3000);
    }
  };

  const handleToggleActive = (p: Product) => {
    updateProduct(p.id, { isActive: !p.isActive });
    onRefresh();
  };

  const handleToggleBoost = (p: Product) => {
    const nextBoosted = !p.isBoosted;
    const days = p.boostDays || 7;
    const expiresAt = nextBoosted ? new Date(Date.now() + days * 86400000).toISOString() : undefined;

    updateProduct(p.id, {
      isBoosted: nextBoosted,
      boostStatus: nextBoosted ? 'Approved' : 'None',
      boostApprovedAt: nextBoosted ? new Date().toISOString() : undefined,
      boostExpiresAt: expiresAt
    });
    onRefresh();
  };

  const confirmGenerate500Products = () => {
    setIsGeneratingBulk(true);
    setTimeout(() => {
      const total = generateBulkProducts(500);
      setIsGeneratingBulk(false);
      onRefresh();
      setNotification(`Success! Total ${total} products generated in system.`);
      setTimeout(() => setNotification(''), 3000);
    }, 500);
  };

  // Owner / Admin Products Only (Excludes Merchant products)
  const adminOwnerProducts = products.filter((p) => !p.merchantId && !p.isMerchantProduct);

  // Selection Logic
  const filteredProducts = adminOwnerProducts.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const isAllSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const filteredSet = new Set(filteredProducts.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const filteredIds = filteredProducts.map((p) => p.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const confirmDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    deleteProducts(selectedIds);
    setSelectedIds([]);
    setShowDeleteSelectedModal(false);
    onRefresh();
    setNotification(`Successfully deleted ${selectedIds.length} product(s).`);
    setTimeout(() => setNotification(''), 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900">Admin Product Manager ({adminOwnerProducts.length})</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Add Product Button */}
          <button
            onClick={openAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>

          {/* Bulk 500 Products Injector */}
          <button
            onClick={() => setShowBulkGenModal(true)}
            disabled={isGeneratingBulk}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all active:scale-95 shadow-sm cursor-pointer"
            title="System to add 500+ test products"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingBulk ? 'animate-spin' : ''}`} />
            {isGeneratingBulk ? 'Generating...' : '+500 Sample Products'}
          </button>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs p-3 rounded-xl flex items-center gap-2 font-bold">
          <Check className="w-4 h-4 text-emerald-600" /> {notification}
        </div>
      )}

      {/* Filter & Search Bar + Bulk Selection Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by product name or ID..."
              className="w-full bg-white border border-slate-300 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Categories ({adminOwnerProducts.length})</option>
            {CATEGORIES.map((c, idx) => (
              <option key={`prod-cat-opt-${c}-${idx}`} value={c}>
                {c} ({adminOwnerProducts.filter((p) => p.category === c).length})
              </option>
            ))}
          </select>
        </div>

        {/* Bulk Action Controls */}
        <div className="flex flex-wrap items-center justify-between bg-slate-900 text-white p-3 rounded-xl text-xs gap-2">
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
              <span>{isAllSelected ? 'Deselect All' : 'Select All Filtered'}</span>
            </button>
            <span className="text-slate-400 text-[11px]">
              ({selectedIds.length} item{selectedIds.length !== 1 ? 's' : ''} selected)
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
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200 uppercase">
              <tr>
                <th className="p-3 w-10 text-center">
                  <button onClick={toggleSelectAll} className="cursor-pointer">
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="p-3">Image</th>
                <th className="p-3">Product Name</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Drive Link</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredProducts.slice(0, 100).map((p, idx) => {
                const isSelected = selectedIds.includes(p.id);
                return (
                  <tr key={`${p.id}-${idx}`} className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-blue-50/60' : ''}`}>
                    <td className="p-3 text-center">
                      <button onClick={() => toggleSelectOne(p.id)} className="cursor-pointer">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 hover:text-slate-500" />
                        )}
                      </button>
                    </td>
                    <td className="p-3">
                      <img
                        src={p.image?.trim() ? p.image : 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80'}
                        alt={p.name}
                        onClick={() => openEditModal(p)}
                        className="w-10 h-10 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                        title="Click to view details / edit"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                    </td>
                    <td className="p-3 font-bold max-w-xs truncate">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="text-left font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
                        title="Click to view details / edit"
                      >
                        {p.name}
                      </button>
                    </td>
                    <td className="p-3 font-semibold text-slate-600">
                      <div className="flex flex-col gap-1 items-start">
                        <span>{p.category}</span>
                        {isProductVipEligible(p) && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300/80 px-1.5 py-0.5 rounded text-[10px] font-black tracking-wide">
                            <Crown className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                            VIP
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 font-extrabold text-blue-600">
                      <div>৳{p.price}</div>
                      {(p.category === 'Software' || p.planType) && (
                        <span className="inline-block text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 mt-0.5">
                          {p.planType || 'Monthly Plan'}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-slate-500 max-w-[150px] truncate">
                      {p.deliveryItems && p.deliveryItems.length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-300 w-max">
                            <Mail className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{p.deliveryItems.length} Gmails Stock</span>
                          </span>
                          <span className="text-[9px] text-slate-500 font-sans font-medium">
                            Limit: {p.itemReuseLimit || 1} {p.itemReuseLimit === 1 ? 'user' : 'users'}/gmail
                            {(p.currentItemUseCount || 0) > 0 && ` (Used ${p.currentItemUseCount}/${p.itemReuseLimit || 1})`}
                          </span>
                        </div>
                      ) : p.driveLink ? (
                        p.driveLink
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleToggleActive(p)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 cursor-pointer ${
                          p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {p.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        {p.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleBoost(p)}
                          className={`px-2 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer border transition-all ${
                            p.isBoosted
                              ? 'bg-amber-100 text-amber-900 border-amber-300 font-black shadow-2xs'
                              : p.boostStatus === 'Pending'
                              ? 'bg-amber-500 text-white border-amber-600 animate-pulse font-extrabold'
                              : 'bg-slate-50 text-slate-600 hover:bg-amber-50 hover:text-amber-800 border-slate-200'
                          }`}
                          title={p.isBoosted ? 'Boost Active (Click to disable)' : p.boostStatus === 'Pending' ? `Boost Pending (TrxID: ${p.boostPaymentTxnId || 'N/A'}) - Click to approve` : 'Click to Boost product'}
                        >
                          <Rocket className={`w-3.5 h-3.5 ${p.isBoosted ? 'text-amber-600 fill-amber-500' : ''}`} />
                          <span>{p.isBoosted ? '🚀 Boosted' : p.boostStatus === 'Pending' ? 'Approve Boost' : 'Boost'}</span>
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-2 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer border border-blue-200"
                          title="Edit Product Details"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>ডিটেইলস / এডিট</span>
                        </button>
                        <button
                          onClick={() => setDeleteTargetId(p.id)}
                          className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg font-bold cursor-pointer border border-red-200"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-xs">No products found.</div>
          )}
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl relative border border-slate-200 flex flex-col max-h-[92vh] my-auto overflow-hidden">
            {/* Fixed Header */}
            <div className="flex items-center justify-between border-b px-5 py-4 shrink-0 bg-white z-10 shadow-2xs">
              <h3 className="text-lg font-black text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-slate-200 shadow-2xs active:scale-95"
                title="Close / Cancel"
              >
                <X className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Cancel / বন্ধ করুন</span>
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveProduct} className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const newCat = e.target.value as CategoryType;
                      setCategory(newCat);
                      if (newCat === 'Software' || newCat === 'Gadget') {
                        setIsVipEligible(false);
                      } else {
                        setIsVipEligible(isCategoryUnlockedForVip(newCat));
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  >
                    {CATEGORIES.map((c, idx) => (
                      <option key={`prod-cat-opt-2-${c}-${idx}`} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Sales Price (৳) *</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Regular Price (Optional)</label>
                  <input
                    type="number"
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-emerald-700 mb-1">
                    রিসেলিং পাইকারি প্রাইস (৳) (Optional)
                  </label>
                  <input
                    type="number"
                    value={resellPrice}
                    onChange={(e) => setResellPrice(e.target.value ? Number(e.target.value) : '')}
                    placeholder="যেমন: 300 (রিসেলার জোনে শো করবে)"
                    className="w-full bg-emerald-50/50 border border-emerald-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Monthly Plan / Duration Tag */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  প্ল্যান / মেয়াদ
                </label>
                <input
                  type="text"
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value)}
                  placeholder="যেমন: Monthly Plan বা 1 Month"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Direct Image Upload or Image URL with Crop Support */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Product Image Upload or URL *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://... অথবা ডিভাইস থেকে আপলোড করুন"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                  <label className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs">
                    <Upload className="w-3.5 h-3.5" /> Upload & Crop
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
                {image?.trim() && (
                  <div className="flex items-center gap-3 mt-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <img
                      src={image}
                      alt="Product Preview"
                      className="h-16 w-16 object-cover rounded-lg border border-slate-300 shadow-2xs shrink-0"
                    />
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-bold text-slate-700">ইমেজ প্রিভিউ</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCropCurrentImage}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                          title="এই ইমেজটি ক্রপ ও রিসাইজ করুন"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop Image (ক্রপ করুন)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="text-slate-500 hover:text-red-600 text-xs font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          রিমুভ
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Delivery System Mode & Inputs (for digital categories) */}
              {category !== 'Gadget' && (
                <div className="space-y-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 shadow-2xs">
                  {/* Software Category Gmail / Delivery Accounts Queue (১০-১৫ টি জিমেইল ও পাসওয়ার্ড স্টক স্টেশন) */}
                  {category === 'Software' && (
                    <div className="bg-gradient-to-br from-rose-50 to-pink-50 p-3.5 rounded-xl border border-rose-200/90 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-black text-rose-950 flex items-center gap-1.5">
                          <Mail className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>ডেলিভারি স্টেশন (১০-১৫ টি জিমেইল + পাসওয়ার্ড স্টক স্টেশন)</span>
                        </label>
                        <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border shadow-2xs ${
                          deliveryItemsText.split('\n').filter(l => l.trim()).length > 0
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-red-100 text-red-800 border-red-300'
                        }`}>
                          স্টক: {deliveryItemsText.split('\n').filter(l => l.trim()).length} টি একাউন্ট
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 leading-tight font-medium">
                        এখানে ১০ থেকে ১৫ টি জিমেইল ও পাসওয়ার্ড (যেমন: <code className="bg-white/80 px-1 py-0.5 rounded text-rose-800 font-bold">user1@gmail.com | Pass: 123456</code>) প্রতিটি আলাদা লাইনে লিখুন। কাস্টমার অর্ডার করলে অটোমেটিক ১ টি জিমেইল ও পাসওয়ার্ড কাস্টমারের কাছে ডেলিভারি হবে এবং সেটি স্টক থেকে আউট (Queue shift) হয়ে যাবে।
                      </p>

                      <textarea
                        rows={5}
                        value={deliveryItemsText}
                        onChange={(e) => setDeliveryItemsText(e.target.value)}
                        placeholder={`software.account1@gmail.com | Pass: 123456\nsoftware.account2@gmail.com | Pass: mySecret789\nsoftware.account3@gmail.com : Password123\n...\n(প্রতিটি আলাদা লাইনে জিমেইল ও পাসওয়ার্ড এড করুন)`}
                        className="w-full bg-white border border-rose-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500 font-mono leading-relaxed shadow-xs"
                      />

                      {/* Reuse Limit Settings per Gmail */}
                      <div className="bg-white/80 p-3 rounded-xl border border-rose-200/80 space-y-2">
                        <label className="text-xs font-black text-rose-950 block">
                          ১টি জিমেইল/অ্যাকাউন্ট কতজন কাস্টমার পাবে (Account Reuse Limit):
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[1, 2, 3, 5, 10].map((num, idx) => (
                            <button
                              key={`bulk-num-${num}-${idx}`}
                              type="button"
                              onClick={() => setItemReuseLimit(num)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer border ${
                                itemReuseLimit === num
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                  : 'bg-white text-rose-950 border-rose-200 hover:bg-rose-100/50'
                              }`}
                            >
                              {num} জন
                            </button>
                          ))}
                          <div className="flex items-center gap-1 ml-auto">
                            <span className="text-xs text-slate-500 font-bold">কাস্টম:</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={itemReuseLimit}
                              onChange={(e) => setItemReuseLimit(Math.max(1, parseInt(e.target.value) || 1))}
                              className="w-16 bg-white border border-rose-300 rounded-lg px-2 py-1 text-xs font-bold text-center text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 font-medium italic">
                          * পর পর {itemReuseLimit} জন কাস্টমারকে একই জিমেইল দেওয়া হবে, তারপর {itemReuseLimit} জন শেষ হলে অটোমেটিক স্টক থেকে আউট হয়ে পরবর্তী জিমেইলে চলে যাবে।
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Delivery Mode Toggle Buttons */}
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/80 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDeliveryTab('drive')}
                      className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        deliveryTab === 'drive'
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-300/60'
                      }`}
                    >
                      <CloudDownload className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Google Drive Link</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryTab('pdf')}
                      className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        deliveryTab === 'pdf'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-300/60'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Customer PDF Delivery</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryTab('both')}
                      className={`py-2 px-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        deliveryTab === 'both'
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'text-slate-700 hover:bg-slate-300/60'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">উভয় সিষ্টেম (Both)</span>
                    </button>
                  </div>

                  {/* Google Drive Link Input */}
                  {(deliveryTab === 'drive' || deliveryTab === 'both') && (
                    <div className="bg-white p-3 rounded-xl border border-blue-200 shadow-2xs space-y-1">
                      <label className="block text-xs font-extrabold text-slate-800 flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1.5 text-blue-900 font-extrabold">
                          <CloudDownload className="w-4 h-4 text-blue-600 shrink-0" />
                          Google Drive Delivery Link
                        </span>
                        <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">সিস্টেম ১ (Drive)</span>
                      </label>
                      <input
                        type="text"
                        value={driveLink}
                        onChange={(e) => setDriveLink(e.target.value)}
                        placeholder="https://drive.google.com/..."
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                      />
                    </div>
                  )}

                  {/* Customer PDF Delivery Details Input */}
                  {(deliveryTab === 'pdf' || deliveryTab === 'both') && (
                    <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs space-y-1">
                      <label className="block text-xs font-extrabold text-slate-800 flex items-center justify-between mb-1">
                        <span className="flex items-center gap-1.5 text-emerald-900 font-extrabold">
                          <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                          টেক্সট / কাস্টম ডেলিভারি ফাইল ডিটেইলস (Customer PDF Delivery)
                        </span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">সিস্টেম ২ (PDF Auto Generator)</span>
                      </label>
                      <textarea
                        rows={4}
                        value={deliveryDetails}
                        onChange={(e) => setDeliveryDetails(e.target.value)}
                        placeholder={`এখানে এক্সেস টেক্সট, অ্যাকাউন্ট ইউজারনেম/পাসওয়ার্ড, কোড বা ডাউনলোডের নিয়মাবলী লিখুন।\nযেমন:\nUser: customer@example.com\nPass: 123456\nGuide: ১. ওয়েবসাইটে লগইন করুন ২. অ্যাক্টিভেশন কী সাবমিট করুন...`}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-600 font-mono leading-relaxed"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Product Video Details Link */}
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Product Details Video URL
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="যেমন: https://facebook.com/watch?v=..., https://youtu.be/..., https://t.me/..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* VIP Eligibility Switch - Gadget ব্যতীত Software ও অন্য ক্যাটাগরিতে শো করবে */}
              {category !== 'Gadget' && (
                <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/90 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-lg shrink-0">
                      <Crown className="w-4 h-4 fill-amber-400 text-amber-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900">VIP মেম্বারদের অ্যাক্সেস দিন (VIP Access)</span>
                        <span className="text-[10px] font-black text-amber-800 bg-amber-200/90 px-1.5 py-0.5 rounded">VIP</span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {category === 'Software'
                          ? 'সফটওয়্যার প্রোডাক্টটি VIP মেম্বারদের জন্য ফ্রি/আনলকড করতে এটি চালু করুন। বন্ধ থাকলে VIP মেম্বারদের আলাদা কিনতে হবে।'
                          : 'চালু থাকলে প্রোডাক্ট কার্ডে VIP ব্যাজ দেখাবে এবং VIP মেম্বাররা ফ্রি লাইফটাইম আনলক করতে পারবে।'}
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={isVipEligible}
                      onChange={(e) => setIsVipEligible(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <label htmlFor="isActive" className="text-xs font-bold text-slate-700">
                  Keep active in shop
                </label>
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
                  onClick={() => setShowModal(false)}
                  className="bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 py-2 rounded-xl cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Product Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTargetId}
        title="পণ্য ডিলেট নিশ্চিতকরণ"
        message="আপনি কি সত্যি এই প্রোডাক্টটি সম্পূর্ণ মুছে ফেলতে চান?"
        confirmLabel="ডিলেট করুন"
        cancelLabel="বাতিল"
        onConfirm={confirmSingleDelete}
        onClose={() => setDeleteTargetId(null)}
      />

      {/* Delete Selected Products Confirm Modal */}
      <ConfirmModal
        isOpen={showDeleteSelectedModal}
        title="সিলেক্ট করা পণ্যসমূহ ডিলেট"
        message={`আপনি কি সিলেক্ট করা ${selectedIds.length} টি প্রোডাক্ট একসাথে মুছে ফেলতে চান?`}
        confirmLabel={`ডিলেট করুন (${selectedIds.length})`}
        cancelLabel="বাতিল"
        onConfirm={confirmDeleteSelected}
        onClose={() => setShowDeleteSelectedModal(false)}
      />

      {/* Bulk Generate 500 Products Confirm Modal */}
      <ConfirmModal
        isOpen={showBulkGenModal}
        title="স্যাম্পল প্রোডাক্ট যুক্ত করুন"
        message="আপনি কি টেস্ট করার জন্য ৫০০টি স্যাম্পল প্রোডাক্ট যুক্ত করতে চান?"
        confirmLabel="যুক্ত করুন (+500)"
        cancelLabel="বাতিল"
        isDangerous={false}
        onConfirm={confirmGenerate500Products}
        onClose={() => setShowBulkGenModal(false)}
      />

      {/* Image Cropper Modal for Product Image */}
      <ImageCropperModal
        isOpen={showCropperModal}
        imageSrc={pendingCropImage}
        onClose={() => setShowCropperModal(false)}
        onCropComplete={handleCropComplete}
        title="প্রোডাক্ট ইমেজ ক্রপ ও রিসাইজ করুন (Crop Product Image)"
        initialAspectRatio="1:1"
        maxOutputWidth={800}
        maxOutputHeight={800}
      />
    </div>
  );
};
