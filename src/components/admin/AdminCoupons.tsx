import React, { useState } from 'react';
import { Coupon } from '../../types';
import { addCoupon, deleteCoupon, updateCoupon } from '../../services/storage';
import { Ticket, Plus, Trash2, CheckCircle, XCircle, Copy, Check, Tag, AlertCircle, Edit, Eye, X, Calendar, BarChart, Save } from 'lucide-react';
import { ConfirmModal } from '../ConfirmModal';

interface AdminCouponsProps {
  coupons: Coupon[];
  onRefresh: () => void;
}

export const AdminCoupons: React.FC<AdminCouponsProps> = ({ coupons, onRefresh }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  // Add Form State
  const [code, setCode] = useState('');
  const [type, setType] = useState<'fixed' | 'percentage'>('fixed');
  const [value, setValue] = useState<number>(50);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(100);
  const [maxDiscount, setMaxDiscount] = useState<number | undefined>(undefined);
  const [isActive, setIsActive] = useState<boolean>(true);

  // Edit Form State
  const [editCode, setEditCode] = useState('');
  const [editType, setEditType] = useState<'fixed' | 'percentage'>('fixed');
  const [editValue, setEditValue] = useState<number>(50);
  const [editMinOrder, setEditMinOrder] = useState<number>(0);
  const [editMaxDiscount, setEditMaxDiscount] = useState<number | undefined>(undefined);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [editFormError, setEditFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingCouponId, setDeletingCouponId] = useState<string | null>(null);

  const handleCopyCode = (couponCode: string) => {
    navigator.clipboard.writeText(couponCode);
    setCopiedCode(couponCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleOpenEditModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setEditCode(coupon.code);
    setEditType(coupon.type);
    setEditValue(coupon.value);
    setEditMinOrder(coupon.minOrderAmount || 0);
    setEditMaxDiscount(coupon.maxDiscount);
    setEditIsActive(coupon.isActive);
    setEditFormError('');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const formattedCode = code.trim().toUpperCase();
    if (!formattedCode) {
      setFormError('Please enter the coupon code.');
      return;
    }

    if (value <= 0) {
      setFormError('Discount amount must be greater than 0.');
      return;
    }

    // Check duplicate code
    if (coupons.some(c => c.code === formattedCode)) {
      setFormError('This coupon code already exists!');
      return;
    }

    setIsSubmitting(true);
    try {
      await addCoupon({
        code: formattedCode,
        type,
        value,
        minOrderAmount: minOrderAmount > 0 ? minOrderAmount : undefined,
        maxDiscount: type === 'percentage' && maxDiscount && maxDiscount > 0 ? maxDiscount : undefined,
        isActive,
      });

      // Reset form
      setCode('');
      setValue(50);
      setMinOrderAmount(100);
      setMaxDiscount(undefined);
      setIsActive(true);
      setShowAddForm(false);
      setIsSubmitting(false);
      onRefresh();
    } catch (err) {
      console.error('Failed to create coupon:', err);
      setFormError('Failed to create coupon. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleUpdateCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;
    setEditFormError('');

    const formattedCode = editCode.trim().toUpperCase();
    if (!formattedCode) {
      setEditFormError('Please enter the coupon code.');
      return;
    }

    if (editValue <= 0) {
      setEditFormError('Discount amount must be greater than 0.');
      return;
    }

    // Check duplicate code if changed
    if (coupons.some(c => c.id !== editingCoupon.id && c.code === formattedCode)) {
      setEditFormError('This coupon code already exists in another coupon!');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateCoupon(editingCoupon.id, {
        code: formattedCode,
        type: editType,
        value: editValue,
        minOrderAmount: editMinOrder > 0 ? editMinOrder : undefined,
        maxDiscount: editType === 'percentage' && editMaxDiscount && editMaxDiscount > 0 ? editMaxDiscount : undefined,
        isActive: editIsActive,
      });

      setIsSubmitting(false);
      setEditingCoupon(null);
      onRefresh();
    } catch (err) {
      console.error('Failed to update coupon:', err);
      setEditFormError('Failed to update coupon. Please try again.');
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: Coupon) => {
    try {
      await updateCoupon(coupon.id, { isActive: !coupon.isActive });
      onRefresh();
    } catch (err) {
      console.error('Failed to toggle coupon status:', err);
    }
  };

  const handleDeleteCoupon = (couponId: string) => {
    setDeletingCouponId(couponId);
  };

  const confirmSingleDeleteCoupon = async () => {
    if (deletingCouponId) {
      try {
        await deleteCoupon(deletingCouponId);
        if (editingCoupon?.id === deletingCouponId) {
          setEditingCoupon(null);
        }
        setDeletingCouponId(null);
        onRefresh();
      } catch (err) {
        console.error('Failed to delete coupon:', err);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-200 shadow-xs">
            <Ticket className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              Discount Coupon Management
            </h2>
            <p className="text-xs text-slate-500">
              Create promo codes for customers to receive discounts during checkout.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          <span>{showAddForm ? 'Close Form' : 'Add New Coupon'}</span>
        </button>
      </div>

      {/* Add New Coupon Form Modal/Card */}
      {showAddForm && (
        <form onSubmit={handleCreateCoupon} className="bg-amber-50/60 border border-amber-200 p-5 rounded-2xl shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-amber-200 pb-3">
            <h3 className="text-sm font-black text-amber-950 flex items-center gap-2">
              <Tag className="w-4 h-4 text-amber-600" />
              <span>Fill in new coupon details:</span>
            </h3>
            <span className="bg-amber-200/60 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
              Real-time Firestore
            </span>
          </div>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-600 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Coupon Code */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                Coupon Code: *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. SAVE100, PROMO20"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-black uppercase text-slate-900 tracking-wider focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            {/* Discount Type */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                Discount Type: *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'fixed' | 'percentage')}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              >
                <option value="fixed">Fixed BDT Amount (Fixed ৳)</option>
                <option value="percentage">Percentage Off (Percentage %)</option>
              </select>
            </div>

            {/* Discount Value */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                Discount Value: *
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  required
                  className="w-full pl-3.5 pr-8 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
                <span className="absolute right-3 top-2.5 text-xs font-black text-slate-500">
                  {type === 'fixed' ? '৳' : '%'}
                </span>
              </div>
            </div>

            {/* Min Order Amount */}
            <div>
              <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                Minimum Order (Min Order ৳):
              </label>
              <input
                type="number"
                min="0"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                placeholder="0"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            {/* Max Discount Cap (Only for percentage) */}
            {type === 'percentage' && (
              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                  Maximum Discount Cap (Max Cap ৳):
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxDiscount || ''}
                  onChange={(e) => setMaxDiscount(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 200 (Optional)"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>
            )}

            {/* Status Toggle */}
            <div className="flex items-center gap-3 pt-6">
              <label className="text-xs font-extrabold text-slate-700 uppercase cursor-pointer flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded-md focus:ring-amber-500 cursor-pointer"
                />
                <span>Keep active immediately (Active)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-2"
            >
              {isSubmitting ? 'Saving...' : 'Publish Coupon'}
            </button>
          </div>
        </form>
      )}

      {/* Coupons List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.length === 0 ? (
          <div className="col-span-full bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
            <Ticket className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-black text-slate-700">No coupon codes found</h3>
            <p className="text-xs text-slate-500">
              Click the "Add New Coupon" button above to create your first discount coupon.
            </p>
          </div>
        ) : (
          coupons.map((coupon, idx) => (
            <div
              key={`${coupon.id}-${idx}`}
              className={`bg-white rounded-2xl border p-4.5 space-y-3.5 transition-all shadow-sm hover:shadow-md relative overflow-hidden ${
                coupon.isActive ? 'border-amber-200' : 'border-slate-200 bg-slate-50/50 opacity-75'
              }`}
            >
              {/* Header: Code Badge + Active Switch */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="bg-slate-900 text-amber-400 font-black text-sm tracking-wider px-3 py-1 rounded-xl shadow-xs border border-amber-400/30 font-mono">
                    {coupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(coupon.code)}
                    title="Copy Code"
                    className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedCode === coupon.code ? (
                      <Check className="w-4 h-4 text-emerald-600 animate-bounce" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(coupon)}
                    className={`text-[10px] font-black px-2.5 py-1 rounded-full border transition-all cursor-pointer flex items-center gap-1 ${
                      coupon.isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                  >
                    {coupon.isActive ? (
                      <>
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3 text-slate-500" />
                        <span>Inactive</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(coupon.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete Coupon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Coupon Info Details */}
              <div className="bg-amber-50/50 border border-amber-100 p-3 rounded-xl space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">Discount:</span>
                  <span className="font-black text-amber-950">
                    {coupon.type === 'fixed' ? `৳${coupon.value} Off` : `${coupon.value}% Off`}
                  </span>
                </div>

                {coupon.minOrderAmount ? (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Min Order:</span>
                    <span className="font-black text-slate-800">৳{coupon.minOrderAmount}</span>
                  </div>
                ) : null}

                {coupon.type === 'percentage' && coupon.maxDiscount ? (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-bold">Max Discount Cap:</span>
                    <span className="font-black text-slate-800">৳{coupon.maxDiscount}</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between border-t border-amber-200/60 pt-1.5 mt-1">
                  <span className="text-slate-500 font-bold">Times Used:</span>
                  <span className="font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                    {coupon.usedCount || 0} times
                  </span>
                </div>
              </div>

              {/* Action Bar: Details & Edit Button */}
              <div className="pt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(coupon)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95 w-full justify-center"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Details / Edit</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Edit / Details Coupon Modal */}
      {editingCoupon && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-sm sm:text-base">
                  Coupon Details & Edit ({editingCoupon.code})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleUpdateCouponSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Quick Info Summary */}
              <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">Coupon ID:</span>
                  <span className="font-mono text-slate-700 font-extrabold">{editingCoupon.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">Created Date:</span>
                  <span className="text-slate-800 font-bold font-mono">
                    {editingCoupon.createdAt ? new Date(editingCoupon.createdAt).toLocaleString() : 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold">Usage Count:</span>
                  <span className="font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-mono">
                    Used {editingCoupon.usedCount || 0} times
                  </span>
                </div>
              </div>

              {editFormError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editFormError}</span>
                </div>
              )}

              {/* Form Input Fields */}
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                    Coupon Code: *
                  </label>
                  <input
                    type="text"
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-black uppercase text-slate-900 tracking-wider focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                      Discount Type: *
                    </label>
                    <select
                      value={editType}
                      onChange={(e) => setEditType(e.target.value as 'fixed' | 'percentage')}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                    >
                      <option value="fixed">Fixed BDT Amount (Fixed ৳)</option>
                      <option value="percentage">Percentage (Percentage %)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                      Discount Value: *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        value={editValue}
                        onChange={(e) => setEditValue(Number(e.target.value))}
                        required
                        className="w-full pl-3.5 pr-8 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                      />
                      <span className="absolute right-3 top-2.5 text-xs font-black text-slate-500">
                        {editType === 'fixed' ? '৳' : '%'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                      Minimum Order (Min Order ৳):
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={editMinOrder}
                      onChange={(e) => setEditMinOrder(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                    />
                  </div>

                  {editType === 'percentage' && (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                        Maximum Discount Cap (Max Cap ৳):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editMaxDiscount || ''}
                        onChange={(e) => setEditMaxDiscount(e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="Optional"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <label className="text-xs font-extrabold text-slate-700 uppercase cursor-pointer flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editIsActive}
                      onChange={(e) => setEditIsActive(e.target.checked)}
                      className="w-4 h-4 text-amber-600 rounded-md focus:ring-amber-500 cursor-pointer"
                    />
                    <span>Keep coupon active (Is Active)</span>
                  </label>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleDeleteCoupon(editingCoupon.id)}
                  className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 border border-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCoupon(null)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Updating...' : 'Save Changes'}</span>
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deletingCouponId}
        title="Delete Coupon"
        message="Are you sure you want to delete this coupon code? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDangerous={true}
        onConfirm={confirmSingleDeleteCoupon}
        onClose={() => setDeletingCouponId(null)}
      />

    </div>
  );
};
