import React, { useState, useEffect } from 'react';
import { Order } from '../../types';
import { updateOrderStatus, deleteOrder, deleteOrders, pushOrderToPathaoManually } from '../../services/storage';
import { Copy, Check, Trash2, Search, CheckCircle, Clock, XCircle, FileText, Download, Eye, CheckSquare, Square } from 'lucide-react';
import { generateInvoicePDF } from '../../utils/pdfInvoice';
import { generateDeliveryPDF } from '../../utils/pdfDeliverySheet';
import { InvoiceModal } from '../InvoiceModal';
import { ConfirmModal } from '../ConfirmModal';

interface AdminOrdersProps {
  orders: Order[];
  onRefresh: () => void;
  initialSearch?: string;
  initialStatusFilter?: 'ALL' | 'Verified' | 'Pending' | 'Cancelled';
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({
  orders,
  onRefresh,
  initialSearch = '',
  initialStatusFilter = 'ALL',
}) => {
  const [search, setSearch] = useState(initialSearch);
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'BUY_NOW' | 'ORDER_NOW'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Verified' | 'Pending' | 'Cancelled'>(initialStatusFilter);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingDeliveryId, setDownloadingDeliveryId] = useState<string | null>(null);

  // Modal Delete Confirmations
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showDeleteSelectedModal, setShowDeleteSelectedModal] = useState(false);
  const [pushingPathaoId, setPushingPathaoId] = useState<string | null>(null);

  const handleManualPathaoPush = async (orderId: string) => {
    setPushingPathaoId(orderId);
    try {
      const res = await pushOrderToPathaoManually(orderId);
      if (res.success) {
        alert('সফলভাবে পাঠাও কুরিয়ারে অর্ডার এন্ট্রি করা হয়েছে!');
      } else {
        alert(`পাঠাও এন্ট্রি ব্যর্থ: ${res.error || 'Unknown error'}`);
      }
      onRefresh();
    } catch (err: any) {
      alert(`এরর: ${err.message || 'Failed to push to Pathao'}`);
    } finally {
      setPushingPathaoId(null);
    }
  };

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  useEffect(() => {
    if (initialStatusFilter !== undefined) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  const handleDownloadPDF = async (order: Order) => {
    setDownloadingId(order.id);
    try {
      await generateInvoicePDF(order);
    } catch (err) {
      console.error(err);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadDeliveryPDF = async (order: Order) => {
    setDownloadingDeliveryId(order.id);
    try {
      await generateDeliveryPDF(order);
    } catch (err) {
      console.error('Delivery PDF error:', err);
    } finally {
      setDownloadingDeliveryId(null);
    }
  };

  const handleCopyInvoice = (order: Order) => {
    let formattedText = '';

    if (order.orderType === 'ORDER_NOW') {
      // Gadget category invoice format
      formattedText = `(Order Details):\nName: ${order.name}\nWhatsApp: ${order.whatsapp}\nAddress: ${order.address || ''}\nThana: ${order.thana || ''}\nDistrict: ${order.district || ''}`;
    } else {
      // Course, Software, eBook, Resource category invoice format
      formattedText = `(BUY NOW Details):\nName: ${order.name}\nWhatsApp: ${order.whatsapp}\nGmail Address: ${order.gmail || ''}`;
    }

    navigator.clipboard.writeText(formattedText);
    setCopiedOrderId(order.id);
    setTimeout(() => setCopiedOrderId(null), 2000);
  };

  const handleStatusChange = async (id: string, status: Order['status']) => {
    await updateOrderStatus(id, status);
    onRefresh();
  };

  const confirmSingleDelete = () => {
    if (deleteTargetId) {
      deleteOrder(deleteTargetId);
      setSelectedIds((prev) => prev.filter((i) => i !== deleteTargetId));
      setDeleteTargetId(null);
      onRefresh();
    }
  };

  const confirmDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    deleteOrders(selectedIds);
    setSelectedIds([]);
    setShowDeleteSelectedModal(false);
    onRefresh();
  };

  const filteredOrders = orders.filter((o) => {
    const searchLower = search.toLowerCase().trim();
    const matchesSearch =
      !searchLower ||
      o.id.toLowerCase().includes(searchLower) ||
      o.name.toLowerCase().includes(searchLower) ||
      o.whatsapp.includes(searchLower) ||
      o.transactionId.toLowerCase().includes(searchLower) ||
      (o.driveLink && o.driveLink.toLowerCase().includes(searchLower)) ||
      (searchLower === 'drive' && !!o.driveLink);
    const matchesType = typeFilter === 'ALL' || o.orderType === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  const isAllSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedIds.includes(o.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      const filteredSet = new Set(filteredOrders.map((o) => o.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const filteredIds = filteredOrders.map((o) => o.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };



  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-black text-slate-900">Orders & Invoices ({orders.length})</h2>
          <p className="text-xs text-slate-500">Customer orders, transaction IDs, and invoice copying panel</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              typeFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            All ({orders.length})
          </button>
          <button
            onClick={() => setTypeFilter('BUY_NOW')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              typeFilter === 'BUY_NOW' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Buy Now ({orders.filter((o) => o.orderType === 'BUY_NOW').length})
          </button>
          <button
            onClick={() => setTypeFilter('ORDER_NOW')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              typeFilter === 'ORDER_NOW' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Order Now (Gadget) ({orders.filter((o) => o.orderType === 'ORDER_NOW').length})
          </button>
        </div>
      </div>

      {/* Order Status Filters Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Status:</span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Statuses ({orders.length})
            </button>

            <button
              onClick={() => setStatusFilter('Verified')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'Verified'
                  ? 'bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-600/30'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Verified ({orders.filter((o) => o.status === 'Verified').length})
            </button>

            <button
              onClick={() => setStatusFilter('Pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'Pending'
                  ? 'bg-amber-500 text-white shadow-xs ring-2 ring-amber-500/30'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Pending ({orders.filter((o) => o.status === 'Pending').length})
            </button>

            <button
              onClick={() => setStatusFilter('Cancelled')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'Cancelled'
                  ? 'bg-red-600 text-white shadow-xs ring-2 ring-red-600/30'
                  : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              Cancelled ({orders.filter((o) => o.status === 'Cancelled').length})
            </button>
          </div>
        </div>

        <div className="text-xs font-bold text-slate-500">
          Showing <span className="text-slate-900 font-extrabold">{filteredOrders.length}</span> of {orders.length} orders
        </div>
      </div>

      {/* Search Input & Bulk Selection Bar */}
      <div className="space-y-3">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, Name, WhatsApp, or Transaction ID..."
            className="w-full bg-white border border-slate-300 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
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
              ({selectedIds.length} order{selectedIds.length !== 1 ? 's' : ''} selected)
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

      {/* Orders Table */}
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
                <th className="p-3">Order ID & Date</th>
                <th className="p-3">Type</th>
                <th className="p-3">Product</th>
                <th className="p-3">Customer Info</th>
                <th className="p-3">Payment & TrxID</th>
                <th className="p-3">Copy Invoice</th>
                <th className="p-3">Pathao Courier</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredOrders.map((o, idx) => {
                const isSelected = selectedIds.includes(o.id);
                return (
                  <tr key={`${o.id}-${idx}`} className={`hover:bg-slate-50 transition-colors ${isSelected ? 'bg-blue-50/60' : ''}`}>
                    <td className="p-3 text-center">
                      <button onClick={() => toggleSelectOne(o.id)} className="cursor-pointer">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 hover:text-slate-500" />
                        )}
                      </button>
                    </td>
                    <td className="p-3 font-mono">
                      <span className="font-bold text-slate-900 block">{o.id}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(o.createdAt).toLocaleString()}
                      </span>
                    </td>

                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        o.orderType === 'ORDER_NOW'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {o.orderType}
                    </span>
                  </td>

                  <td className="p-3 font-bold max-w-xs">
                    <div className="truncate">{o.productName}</div>
                    <div className="text-[10px] text-blue-600 font-extrabold flex items-center gap-1 flex-wrap">
                      <span>৳{o.price}</span>
                      {o.couponCode && (
                        <span className="bg-amber-100 text-amber-950 text-[9px] px-1.5 py-0.5 rounded font-mono font-black uppercase border border-amber-300">
                          কুপন: {o.couponCode} (-৳{o.discountAmount || 0})
                        </span>
                      )}
                    </div>
                    {o.status === 'Verified' && o.driveLink && (
                      <div className="mt-1 bg-emerald-50 border border-emerald-200 rounded-md p-1 font-mono text-[9px] text-emerald-900 truncate" title={o.driveLink}>
                        <span className="font-sans font-bold text-emerald-700">ডেলিভারিকৃত: </span>
                        {o.driveLink}
                      </div>
                    )}
                  </td>

                  <td className="p-3 leading-tight">
                    <div className="font-bold text-slate-900">{o.name}</div>
                    <div className="text-slate-500 font-mono text-[11px]">WA: {o.whatsapp}</div>
                    {o.gmail && <div className="text-slate-500 text-[10px]">{o.gmail}</div>}
                    {o.address && (
                      <div className="text-slate-500 text-[10px]">
                        {o.address}, {o.thana}, {o.district}
                      </div>
                    )}
                  </td>

                  <td className="p-3 leading-tight">
                    <div className="font-extrabold uppercase text-slate-900">{o.paymentMethod}</div>
                    <div className="text-slate-500 text-[10px]">Sender: {o.senderPhone}</div>
                    <div className="font-mono font-bold text-blue-600 text-[11px]">Trx: {o.transactionId}</div>
                  </td>

                  {/* PDF Download & Invoice Actions */}
                  <td className="p-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDownloadPDF(o)}
                          disabled={downloadingId === o.id}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black px-2 py-1 rounded-md flex items-center gap-1 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                          title="Download PDF Invoice"
                        >
                          <Download className="w-3 h-3" />
                          <span>{downloadingId === o.id ? 'PDF...' : 'Invoice'}</span>
                        </button>

                        {o.deliveryDetails && (
                          <button
                            onClick={() => handleDownloadDeliveryPDF(o)}
                            disabled={downloadingDeliveryId === o.id}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black px-2 py-1 rounded-md flex items-center gap-1 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                            title="Download Delivery PDF"
                          >
                            <Download className="w-3 h-3" />
                            <span>{downloadingDeliveryId === o.id ? 'PDF...' : 'Delivery'}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setSelectedInvoiceOrder(o)}
                          className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-extrabold px-2 py-0.5 rounded flex items-center gap-1 transition-all border border-blue-200 cursor-pointer shadow-2xs"
                          title="View Order Details & Invoice"
                        >
                          <Eye className="w-3 h-3 text-blue-600" />
                          <span>ডিটেইলস</span>
                        </button>

                        <button
                          onClick={() => handleCopyInvoice(o)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 transition-colors cursor-pointer"
                          title="Copy Text Invoice Details"
                        >
                          {copiedOrderId === o.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copy</span>
                        </button>
                      </div>
                    </div>
                  </td>

                  {/* Pathao Status / Push Button */}
                  <td className="p-3">
                    {o.pathaoConsignmentId ? (
                      <div className="text-[11px] font-mono space-y-0.5">
                        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                          ✓ পাঠাও ID: {o.pathaoConsignmentId}
                        </span>
                        {o.pathaoTrackingCode && (
                          <div className="text-[10px] text-slate-500 font-mono">Trk: {o.pathaoTrackingCode}</div>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleManualPathaoPush(o.id)}
                        disabled={pushingPathaoId === o.id}
                        className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                      >
                        {pushingPathaoId === o.id ? 'পাঠানো হচ্ছে...' : 'পাঠাও-এ পাঠান'}
                      </button>
                    )}
                  </td>

                  {/* Order Status */}
                  <td className="p-3">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as Order['status'])}
                      className={`text-[10px] font-extrabold px-2 py-1 rounded-lg border focus:outline-hidden ${
                        o.status === 'Verified'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : o.status === 'Pending'
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : 'bg-red-50 text-red-700 border-red-300'
                      }`}
                    >
                      <option value="Verified">Verified (Paid)</option>
                      <option value="Pending">Pending</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </td>

                  <td className="p-3 text-right">
                    <button
                      onClick={() => setDeleteTargetId(o.id)}
                      className="bg-red-50 text-red-600 hover:bg-red-100 p-1.5 rounded-lg cursor-pointer"
                      title="Delete Order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
            </tbody>
          </table>

          {filteredOrders.length === 0 && (
            <div className="p-8 text-center text-slate-400 text-xs">No orders found.</div>
          )}
        </div>
      </div>

      {/* Invoice Modal Preview */}
      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          onClose={() => setSelectedInvoiceOrder(null)}
          onRefresh={onRefresh}
        />
      )}

      {/* Delete Single Order Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTargetId}
        title="অর্ডার ডিলেট নিশ্চিতকরণ"
        message="আপনি কি সত্যি এই অর্ডারটি মুছে ফেলতে চান?"
        confirmLabel="ডিলেট করুন"
        cancelLabel="বাতিল"
        onConfirm={confirmSingleDelete}
        onClose={() => setDeleteTargetId(null)}
      />

      {/* Delete Selected Orders Confirm Modal */}
      <ConfirmModal
        isOpen={showDeleteSelectedModal}
        title="সিলেক্ট করা অর্ডারসমূহ ডিলেট"
        message={`আপনি কি সিলেক্ট করা ${selectedIds.length} টি অর্ডার একসাথে মুছে ফেলতে চান?`}
        confirmLabel={`ডিলেট করুন (${selectedIds.length})`}
        cancelLabel="বাতিল"
        onConfirm={confirmDeleteSelected}
        onClose={() => setShowDeleteSelectedModal(false)}
      />
    </div>
  );
};
