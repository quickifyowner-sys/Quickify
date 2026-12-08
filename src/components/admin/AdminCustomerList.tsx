import React, { useState } from 'react';
import { CustomerSheetRecord, SiteSettings } from '../../types';
import {
  getCustomerSheets,
  deleteCustomerSheetRecord,
  deleteCustomerSheetRecords,
  saveCustomerSheets
} from '../../services/storage';
import {
  Search,
  Copy,
  Download,
  FileSpreadsheet,
  CheckCircle,
  MessageCircle,
  Mail,
  Phone,
  Printer,
  Lock,
  Unlock,
  ShieldCheck,
  X,
  Trash2,
  CheckSquare,
  Square
} from 'lucide-react';

interface AdminCustomerListProps {
  settings: SiteSettings;
  onRefresh?: () => void;
}

export const AdminCustomerList: React.FC<AdminCustomerListProps> = ({ settings, onRefresh }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [activeCell, setActiveCell] = useState<string>('A1');

  // Selection state for batch deletion
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rangeInput, setRangeInput] = useState<string>(''); // e.g. "1-5"

  // Admin Password Verification Modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [isAuthenticatedForEdit, setIsAuthenticatedForEdit] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const customerSheets = getCustomerSheets();

  // Filter customers based on search query
  const filteredCustomers = customerSheets.filter((c) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      (c.name && c.name.toLowerCase().includes(query)) ||
      (c.whatsapp && c.whatsapp.toLowerCase().includes(query)) ||
      (c.email && c.email.toLowerCase().includes(query)) ||
      (c.paymentNumber && c.paymentNumber.toLowerCase().includes(query)) ||
      (c.productNames && c.productNames.some(p => p.toLowerCase().includes(query)))
    );
  });

  const verifyAdminPasswordAndExecute = (action: () => void) => {
    if (isAuthenticatedForEdit) {
      action();
    } else {
      setPendingAction(() => action);
      setShowPasswordModal(true);
      setAdminPasswordInput('');
      setPasswordError(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPasswordInput.trim() === settings.adminPin) {
      setIsAuthenticatedForEdit(true);
      setShowPasswordModal(false);
      setPasswordError(false);
      if (pendingAction) {
        pendingAction();
        setPendingAction(null);
      }
    } else {
      setPasswordError(true);
    }
  };

  const handleDeleteSingle = (c: CustomerSheetRecord) => {
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm(`Are you sure you want to delete customer record for "${c.name}"?`)) {
        await deleteCustomerSheetRecord(c.id);
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) {
      alert('Please select at least one customer record.');
      return;
    }
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected customer records?`)) {
        await deleteCustomerSheetRecords(selectedIds);
        setSelectedIds([]);
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteByRange = () => {
    if (!rangeInput.trim()) {
      alert('Please enter a valid range (e.g., 1-5 or 3)');
      return;
    }
    verifyAdminPasswordAndExecute(async () => {
      const text = rangeInput.trim();
      let start = 1;
      let end = filteredCustomers.length;

      if (text.includes('-')) {
        const parts = text.split('-');
        start = parseInt(parts[0], 10) || 1;
        end = parseInt(parts[1], 10) || filteredCustomers.length;
      } else {
        const num = parseInt(text, 10);
        if (!isNaN(num)) {
          start = num;
          end = num;
        }
      }

      const minIdx = Math.min(start, end) - 1;
      const maxIdx = Math.max(start, end) - 1;

      const recordsToDelete = filteredCustomers.slice(
        Math.max(0, minIdx),
        Math.min(filteredCustomers.length, maxIdx + 1)
      );

      if (recordsToDelete.length === 0) {
        alert('No customer records found in this range.');
        return;
      }

      if (window.confirm(`Are you sure you want to delete ${recordsToDelete.length} customer records (range ${start} to ${end})?`)) {
        const ids = recordsToDelete.map(r => r.id);
        await deleteCustomerSheetRecords(ids);
        setRangeInput('');
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteLast10 = () => {
    verifyAdminPasswordAndExecute(async () => {
      const last10 = filteredCustomers.slice(-10);
      if (last10.length === 0) {
        alert('No records available to delete.');
        return;
      }
      if (window.confirm(`Are you sure you want to delete the last ${last10.length} customer records?`)) {
        const ids = last10.map(r => r.id);
        await deleteCustomerSheetRecords(ids);
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteAll = () => {
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm('⚠️ Warning: Are you sure you want to permanently delete ALL customer sheet records?')) {
        const ids = filteredCustomers.map(r => r.id);
        await deleteCustomerSheetRecords(ids);
        setSelectedIds([]);
        if (onRefresh) onRefresh();
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleCopyCustomer = (c: CustomerSheetRecord) => {
    verifyAdminPasswordAndExecute(() => {
      const text = `Name: ${c.name}\nWhatsApp: ${c.whatsapp || c.paymentNumber}\nGmail: ${c.email || 'N/A'}\nTotal Orders (Qty): ${c.totalOrders}\nTotal Spent: ৳${c.totalSpent}\nProducts: ${c.productNames?.join(', ') || 'N/A'}`;
      navigator.clipboard.writeText(text);
      setCopiedId(c.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleCopyAllExcel = () => {
    verifyAdminPasswordAndExecute(() => {
      const headers = 'Name\tWhatsApp / Phone\tGmail Address\tProducts Purchased\tTotal Orders (Qty)\tTotal Spent (BDT)\tLast Active\n';
      const rows = filteredCustomers
        .map((c) => `${c.name}\t${c.whatsapp || c.paymentNumber}\t${c.email || 'N/A'}\t${c.productNames?.join(', ') || 'N/A'}\t${c.totalOrders || 1}\t${c.totalSpent || 0}\t${new Date(c.lastActive || c.createdAt).toLocaleString()}`)
        .join('\n');
      navigator.clipboard.writeText(headers + rows);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 3000);
    });
  };

  const handleDownloadCSV = () => {
    verifyAdminPasswordAndExecute(() => {
      const headers = ['Name', 'WhatsApp / Phone', 'Gmail Address', 'Products Purchased', 'Total Orders (Qty)', 'Total Spent (BDT)', 'Last Active'];
      const rows = filteredCustomers.map((c) => [
        `"${c.name || ''}"`,
        `"${c.whatsapp || c.paymentNumber || ''}"`,
        `"${c.email || ''}"`,
        `"${(c.productNames || []).join(', ').replace(/"/g, '""')}"`,
        c.totalOrders || 1,
        c.totalSpent || 0,
        `"${new Date(c.lastActive || c.createdAt).toLocaleString()}"`
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `quickify_customer_sheets_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Toolbar */}
      <div className="bg-white border border-slate-300 rounded-xl shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <span>Quickify Customer Sheets (Google Sheets View)</span>
            </h2>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              Unique customers with consolidated order details and exact order quantities (Total Orders).
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyAllExcel}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Copy for Excel / Google Sheets"
            >
              <Copy className="w-3.5 h-3.5 text-slate-600" />
              <span>{copiedAll ? 'Copied All!' : 'Copy Table'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCSV}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-white" />
              <span>Download CSV</span>
            </button>
          </div>
        </div>

        {/* Deletion Control Toolbar */}
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-rose-800 flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Delete Options:</span>
            </span>

            <div className="flex items-center gap-1 bg-white border border-rose-300 rounded-lg px-2 py-1">
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="e.g. 1-5 or 3"
                className="w-24 bg-transparent text-xs text-slate-900 focus:outline-none"
                title="e.g. 1-5 or 3"
              />
              <button
                type="button"
                onClick={handleDeleteByRange}
                className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded transition-all cursor-pointer"
              >
                Delete Range
              </button>
            </div>

            <button
              type="button"
              onClick={handleDeleteLast10}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-2xs"
            >
              Delete Last 10
            </button>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-2xs"
              >
                Delete Selected ({selectedIds.length})
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleDeleteAll}
            className="px-3 py-1 bg-red-800 hover:bg-red-900 text-white text-xs font-black rounded-lg transition-all cursor-pointer shadow-xs"
          >
            Delete All
          </button>
        </div>

        {/* Formula Bar Simulation */}
        <div className="flex items-center gap-2 bg-white border border-slate-300 rounded px-2 py-1 text-xs">
          <div className="font-mono font-bold text-slate-700 px-2 py-0.5 bg-slate-100 border border-slate-200 rounded min-w-[36px] text-center">
            {activeCell}
          </div>
          <span className="text-slate-400 font-serif italic font-bold">fx</span>
          <input
            type="text"
            readOnly
            value={`=QUERY(CustomerSheets!A:G, "where A is not null", 1) // Total Filtered: ${filteredCustomers.length} customers | Selected: ${selectedIds.length}`}
            className="w-full bg-transparent text-slate-700 font-mono text-[11px] focus:outline-none"
          />
        </div>

        {/* Filter Toolbar */}
        <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sheet (Name, Phone, Gmail, Product)..."
              className="w-full bg-white border border-slate-300 rounded pl-8 pr-3 py-1 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="text-xs font-bold text-slate-600">
            Total Unique Customers: <span className="text-emerald-700">{filteredCustomers.length}</span>
          </div>
        </div>
      </div>

      {/* Google Sheets Grid View (Authentic Spreadsheet with Column Letters A-H and Row Numbers 1-N) */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto bg-slate-200 p-0.5">
        <table className="w-full border-collapse bg-white text-xs font-mono select-text">
          <thead>
            {/* Top Column Header Letters A, B, C, D, E, F, G, H */}
            <tr className="bg-slate-200 text-slate-700 font-bold text-[11px] text-center select-none sticky top-0 z-20">
              <th className="w-10 p-1.5 bg-slate-300 border border-slate-300 text-slate-600">#</th>
              <th className="w-10 p-1.5 bg-slate-300 border border-slate-300 text-slate-600 text-center">
                <button type="button" onClick={toggleSelectAll} className="cursor-pointer" title="Select All">
                  {selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-700 mx-auto" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-500 mx-auto" />
                  )}
                </button>
              </th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">A</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">B</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">C</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">D</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">E</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">F</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800">G</th>
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800 w-32">H</th>
            </tr>
            {/* Spreadsheet Table Header Row 1 */}
            <tr className="bg-emerald-100 text-emerald-950 font-bold text-xs text-left select-none sticky top-7 z-20 shadow-xs">
              <th className="w-10 p-2 bg-slate-200 border border-slate-300 text-center font-bold text-slate-600">1</th>
              <th className="w-10 p-2 bg-slate-200 border border-slate-300 text-center">Sel</th>
              <th className="p-2.5 border border-slate-300 font-black">Client Name</th>
              <th className="p-2.5 border border-slate-300 font-black">WhatsApp / Phone</th>
              <th className="p-2.5 border border-slate-300 font-black">Gmail Address</th>
              <th className="p-2.5 border border-slate-300 font-black">Products Purchased</th>
              <th className="p-2.5 border border-slate-300 font-black text-center">Total Orders (Qty)</th>
              <th className="p-2.5 border border-slate-300 font-black text-right">Total Spent (BDT)</th>
              <th className="p-2.5 border border-slate-300 font-black">Last Active</th>
              <th className="p-2.5 border border-slate-300 font-black text-center">Actions / Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-900">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-16 text-slate-500 font-sans font-bold bg-white">
                  No consolidated customer records found.
                </td>
              </tr>
            ) : (
              filteredCustomers.map((c, idx) => {
                const rowNum = idx + 2;
                const isSelected = selectedIds.includes(c.id);

                return (
                  <tr
                    key={c.id}
                    onClick={() => setActiveCell(`A${rowNum}`)}
                    className={`transition-colors group bg-white ${
                      isSelected ? 'bg-emerald-50/80' : 'hover:bg-emerald-50/40'
                    }`}
                  >
                    <td className="w-10 p-2 bg-slate-100 border border-slate-300 text-center font-bold text-slate-500 select-none">
                      {rowNum}
                    </td>

                    <td className="w-10 p-2 border border-slate-300 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectOne(c.id);
                        }}
                        className="cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-emerald-700 mx-auto" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 mx-auto" />
                        )}
                      </button>
                    </td>

                    {/* Col A: Name */}
                    <td className="p-2.5 border border-slate-200 font-sans font-bold text-slate-900 truncate max-w-[160px]" title={c.name}>
                      {c.name}
                    </td>

                    {/* Col B: WhatsApp / Phone */}
                    <td className="p-2.5 border border-slate-200 font-mono text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{c.whatsapp || c.paymentNumber || 'N/A'}</span>
                      </div>
                    </td>

                    {/* Col C: Gmail */}
                    <td className="p-2.5 border border-slate-200 font-mono text-slate-700 truncate max-w-[180px]" title={c.email}>
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                        <span>{c.email || 'N/A'}</span>
                      </div>
                    </td>

                    {/* Col D: Products Purchased */}
                    <td className="p-2.5 border border-slate-200 font-sans font-medium text-xs text-slate-800 truncate max-w-[180px]" title={(c.productNames || []).join(', ')}>
                      {(c.productNames || []).join(', ') || 'N/A'}
                    </td>

                    {/* Col E: Total Orders (Quantity) */}
                    <td className="p-2.5 border border-slate-200 text-center font-black text-emerald-700 font-mono text-sm">
                      <span className="px-2 py-0.5 bg-emerald-100 rounded-full">
                        {c.totalOrders || 1}
                      </span>
                    </td>

                    {/* Col F: Total Spent */}
                    <td className="p-2.5 border border-slate-200 text-right font-black text-slate-900 font-mono">
                      ৳ {c.totalSpent?.toLocaleString() || 0}
                    </td>

                    {/* Col G: Last Active */}
                    <td className="p-2.5 border border-slate-200 font-mono text-[11px] text-slate-600">
                      {new Date(c.lastActive || c.createdAt).toLocaleString()}
                    </td>

                    {/* Col H: Actions */}
                    <td className="p-2 border border-slate-200 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {(c.whatsapp || c.paymentNumber) && (
                          <a
                            href={`https://wa.me/${(c.whatsapp || c.paymentNumber).replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded transition-colors cursor-pointer"
                            title="WhatsApp Chat"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCustomer(c);
                          }}
                          className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors cursor-pointer"
                          title="Copy Row Data"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSingle(c);
                          }}
                          className="p-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded transition-colors cursor-pointer"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-mono px-1">
        <span>Showing {filteredCustomers.length} of {customerSheets.length} unique customer records ({selectedIds.length} selected)</span>
        <span>Quickify Secure Consolidated Customer Sheets</span>
      </div>

      {/* Admin Password Verification Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>Admin Authorization</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 font-sans">
              Enter admin password to edit or delete customer sheet records.
            </p>

            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <input
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Enter admin password (PIN)"
                  autoFocus
                  className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 ${
                    passwordError ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-emerald-200'
                  }`}
                />
                {passwordError && (
                  <p className="text-[11px] text-rose-600 font-bold mt-1">Incorrect password! Please try again.</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-md"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
