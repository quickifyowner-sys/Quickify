import React, { useState } from 'react';
import { SiteSettings, PathaoLogEntry } from '../../types';
import { saveSettings } from '../../services/storage';
import { Package, CheckCircle2, XCircle, Clock, Trash2, Search, ExternalLink, Code } from 'lucide-react';

interface AdminPathaoLogsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminPathaoLogs: React.FC<AdminPathaoLogsProps> = ({
  settings,
  onRefresh,
}) => {
  const logs: PathaoLogEntry[] = settings.pathaoLogs || [];
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'success' | 'failed'>('ALL');
  const [selectedLog, setSelectedLog] = useState<PathaoLogEntry | null>(null);

  const filteredLogs = logs.filter((log) => {
    if (filterStatus !== 'ALL' && log.status !== filterStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      log.orderId.toLowerCase().includes(q) ||
      log.customerName.toLowerCase().includes(q) ||
      log.phone.toLowerCase().includes(q) ||
      (log.consignmentId && log.consignmentId.toLowerCase().includes(q)) ||
      (log.errorMessage && log.errorMessage.toLowerCase().includes(q))
    );
  });

  const handleClearLogs = () => {
    if (window.confirm('আপনি কি নিশ্চিতভাবে সমস্ত পাঠাও কুরিয়ার লগ মুছে ফেলতে চান?')) {
      saveSettings({
        ...settings,
        pathaoLogs: []
      });
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold shadow-sm">
            <Package className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Courier Logs & History</h2>
            <p className="text-xs text-slate-500 font-medium">পাঠাও কুরিয়ারে এন্ট্রি হওয়া পার্সেলগুলোর সফল ও ব্যর্থ হিস্ট্রি এবং এপিআই রেসপন্স লগ।</p>
          </div>
        </div>

        {logs.length > 0 && (
          <button
            type="button"
            onClick={handleClearLogs}
            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>সব লগ মুছে ফেলুন</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFilterStatus('ALL')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterStatus === 'ALL'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            সব লগ ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('success')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              filterStatus === 'success'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>সফল ({logs.filter(l => l.status === 'success').length})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('failed')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              filterStatus === 'failed'
                ? 'bg-red-600 text-white shadow-sm'
                : 'bg-red-50 hover:bg-red-100 text-red-800 border border-red-200'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>ব্যর্থ ({logs.filter(l => l.status === 'failed').length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অর্ডার আইডি, নাম বা ফোন দিয়ে খুঁজুন..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Logs Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700">কোনো কুরিয়ার এন্ট্রি লগ পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400">Gadget ক্যাটাগরির প্রোডাক্ট অর্ডার করা হলে এখানে স্বয়ংক্রিয়ভাবে লগ জমা হবে।</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase text-slate-600 tracking-wider">
                  <th className="p-3.5 sm:px-5">স্ট্যাটাস</th>
                  <th className="p-3.5 sm:px-5">অর্ডার ও কাস্টমার</th>
                  <th className="p-3.5 sm:px-5">টাকা (BDT)</th>
                  <th className="p-3.5 sm:px-5">কনসাইনমেন্ট / ট্র্যাকিং</th>
                  <th className="p-3.5 sm:px-5">তারিখ ও সময়</th>
                  <th className="p-3.5 sm:px-5 text-right">এপিআই লগ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-800">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 sm:px-5">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> সফল
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-800" title={log.errorMessage}>
                          <XCircle className="w-3 h-3 text-red-600" /> ব্যর্থ
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 sm:px-5">
                      <div className="font-bold text-slate-900">{log.customerName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{log.phone} • <span className="text-blue-600 font-bold">#{log.orderId}</span></div>
                    </td>
                    <td className="p-3.5 sm:px-5 font-bold font-mono text-slate-900">
                      ৳{log.amount}
                    </td>
                    <td className="p-3.5 sm:px-5">
                      {log.status === 'success' ? (
                        <div className="font-mono text-xs text-slate-900">
                          <div>ID: <span className="font-bold text-blue-600">{log.consignmentId || 'N/A'}</span></div>
                          {log.trackingCode && <div className="text-[11px] text-slate-500">Trk: {log.trackingCode}</div>}
                        </div>
                      ) : (
                        <div className="text-red-600 text-[11px] max-w-xs truncate" title={log.errorMessage}>
                          {log.errorMessage || 'Unknown error'}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 sm:px-5 text-slate-500 text-[11px]">
                      {new Date(log.createdAt).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td className="p-3.5 sm:px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Code className="w-3.5 h-3.5" />
                        <span>ভিউ লগ</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View API Request & Response Payload JSON */}
      {selectedLog && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">API Response & Request Log</h3>
                <p className="text-xs text-slate-500">Order ID: <span className="font-bold text-blue-600">#{selectedLog.orderId}</span> ({selectedLog.customerName})</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">Status & Error Details:</label>
                <div className={`p-3 rounded-xl text-xs font-bold ${selectedLog.status === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                  {selectedLog.status === 'success' ? `সফলভাবে পার্সেল এন্ট্রি হয়েছে। Consignment ID: ${selectedLog.consignmentId}` : `ব্যর্থ হয়েছে: ${selectedLog.errorMessage}`}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">Request Payload (Sent to Pathao):</label>
                <pre className="bg-slate-900 text-emerald-400 p-3.5 rounded-xl text-[11px] font-mono overflow-x-auto max-h-40">
                  {JSON.stringify(selectedLog.requestPayload, null, 2)}
                </pre>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 mb-1">API Response Payload (Received from Pathao):</label>
                <pre className="bg-slate-900 text-sky-400 p-3.5 rounded-xl text-[11px] font-mono overflow-x-auto max-h-48">
                  {JSON.stringify(selectedLog.responsePayload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
