import React, { useState } from 'react';
import { UserRecord, SiteSettings } from '../../types';
import {
  getLoggedInUsers,
  deleteUserRecord,
  deleteUserRecords,
  updateUserRecord
} from '../../services/storage';
import {
  Search,
  Copy,
  Download,
  Users,
  Mail,
  Lock,
  X,
  Trash2,
  CheckSquare,
  Square,
  Pencil,
  Phone,
  Key,
  ShieldCheck,
  Eye,
  EyeOff
} from 'lucide-react';

interface AdminUserListProps {
  settings: SiteSettings;
  onRefresh?: () => void;
}

export const AdminUserList: React.FC<AdminUserListProps> = ({ settings, onRefresh }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [activeCell, setActiveCell] = useState<string>('A1');

  // Selection state for batch deletion
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

  const toggleShowPassword = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Edit Modal State
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');

  // Admin Password Verification Modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [isAuthenticatedForEdit, setIsAuthenticatedForEdit] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const users = getLoggedInUsers();

  const filteredUsers = users.filter((u) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      (u.name && u.name.toLowerCase().includes(query)) ||
      (u.email && u.email.toLowerCase().includes(query)) ||
      (u.phone && u.phone.toLowerCase().includes(query)) ||
      (u.authMethod && u.authMethod.toLowerCase().includes(query))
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

  const handleOpenEdit = (u: UserRecord) => {
    verifyAdminPasswordAndExecute(() => {
      setEditingUser(u);
      setEditName(u.name || '');
      setEditEmail(u.email || '');
      setEditPhone(u.phone || '');
      setEditPassword(u.password || '');
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const updated: UserRecord = {
      ...editingUser,
      name: editName.trim() || editingUser.name,
      email: editEmail.trim() || editingUser.email,
      phone: editPhone.trim(),
      password: editPassword.trim(),
    };

    updateUserRecord(updated);
    setEditingUser(null);
    if (onRefresh) onRefresh();
  };

  const handleDeleteSingle = (u: UserRecord) => {
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm(`Are you sure you want to delete user record for "${u.email}"?`)) {
        deleteUserRecord(u.id);
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) {
      alert('Please select at least one user record.');
      return;
    }
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm(`Are you sure you want to delete ${selectedIds.length} selected user records?`)) {
        deleteUserRecords(selectedIds);
        setSelectedIds([]);
        if (onRefresh) onRefresh();
      }
    });
  };

  const handleDeleteAll = () => {
    verifyAdminPasswordAndExecute(async () => {
      if (window.confirm('⚠️ Warning: Are you sure you want to permanently delete ALL user login records?')) {
        const ids = filteredUsers.map(u => u.id);
        deleteUserRecords(ids);
        setSelectedIds([]);
        if (onRefresh) onRefresh();
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredUsers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredUsers.map((u) => u.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleCopyUser = (u: UserRecord) => {
    verifyAdminPasswordAndExecute(() => {
      const text = `Name: ${u.name}\nGmail: ${u.email}\nPhone: ${u.phone || 'N/A'}\nPassword: ${u.password || 'N/A'}\nLogin Time: ${new Date(u.loginTime).toLocaleString()}\nAuth Method: ${u.authMethod || 'Google'}`;
      navigator.clipboard.writeText(text);
      setCopiedId(u.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleCopyAllExcel = () => {
    verifyAdminPasswordAndExecute(() => {
      const headers = 'Name\tGmail Address\tPhone Number\tPassword\tAuth Method\tLogin Time\tLast Active\n';
      const rows = filteredUsers
        .map((u) => `${u.name}\t${u.email}\t${u.phone || ''}\t${u.password || ''}\t${u.authMethod || 'Google'}\t${new Date(u.loginTime).toLocaleString()}\t${new Date(u.lastActive).toLocaleString()}`)
        .join('\n');
      navigator.clipboard.writeText(headers + rows);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 3000);
    });
  };

  const handleDownloadCSV = () => {
    verifyAdminPasswordAndExecute(() => {
      const headers = ['Name', 'Gmail Address', 'Phone Number', 'Password', 'Auth Method', 'Login Time', 'Last Active'];
      const rows = filteredUsers.map((u) => [
        `"${u.name || ''}"`,
        `"${u.email || ''}"`,
        `"${u.phone || ''}"`,
        `"${u.password || ''}"`,
        `"${u.authMethod || 'Google'}"`,
        `"${new Date(u.loginTime).toLocaleString()}"`,
        `"${new Date(u.lastActive).toLocaleString()}"`
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `quickify_user_list_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Top Header & Toolbar */}
      <div className="bg-white border border-slate-300 rounded-xl shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>Registered User List (Gmail & Credentials Sheet)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              List of all registered customers with Gmail, name, phone, and password details. Owner Admin can edit any details.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyAllExcel}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-slate-600" />
              <span>{copiedAll ? 'Copied All!' : 'Copy Table'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCSV}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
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
              <span>Management Options:</span>
            </span>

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
            Delete All Users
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
            value={`=QUERY(UserList!A:G, "where A is not null", 1) // Total Filtered: ${filteredUsers.length} users | Selected: ${selectedIds.length}`}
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
              placeholder="Search user (Name, Gmail, Phone)..."
              className="w-full bg-white border border-slate-300 rounded pl-8 pr-3 py-1 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="text-xs font-bold text-slate-600">
            Total Users: <span className="text-indigo-700">{filteredUsers.length}</span>
          </div>
        </div>
      </div>

      {/* Google Sheets Grid View */}
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto bg-slate-200 p-0.5">
        <table className="w-full border-collapse bg-white text-xs font-mono select-text">
          <thead>
            <tr className="bg-slate-200 text-slate-700 font-bold text-[11px] text-center select-none sticky top-0 z-20">
              <th className="w-10 p-1.5 bg-slate-300 border border-slate-300 text-slate-600">#</th>
              <th className="w-10 p-1.5 bg-slate-300 border border-slate-300 text-slate-600 text-center">
                <button type="button" onClick={toggleSelectAll} className="cursor-pointer" title="Select All">
                  {selectedIds.length === filteredUsers.length && filteredUsers.length > 0 ? (
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-700 mx-auto" />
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
              <th className="p-2 border border-slate-300 bg-slate-100 font-black text-slate-800 w-28">H</th>
            </tr>
            <tr className="bg-indigo-100 text-indigo-950 font-bold text-xs text-left select-none sticky top-7 z-20 shadow-xs">
              <th className="w-10 p-2 bg-slate-200 border border-slate-300 text-center font-bold text-slate-600">1</th>
              <th className="w-10 p-2 bg-slate-200 border border-slate-300 text-center">Sel</th>
              <th className="p-2.5 border border-slate-300 font-black">User Name (নাম)</th>
              <th className="p-2.5 border border-slate-300 font-black">Gmail Address (জিমেইল)</th>
              <th className="p-2.5 border border-slate-300 font-black">Phone Number (নাম্বার)</th>
              <th className="p-2.5 border border-slate-300 font-black">Password (পাসওয়ার্ড)</th>
              <th className="p-2.5 border border-slate-300 font-black">Auth</th>
              <th className="p-2.5 border border-slate-300 font-black">Login Time</th>
              <th className="p-2.5 border border-slate-300 font-black">Last Active</th>
              <th className="p-2.5 border border-slate-300 font-black text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-900">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-16 text-slate-500 font-sans font-bold bg-white">
                  No registered user records found.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u, idx) => {
                const rowNum = idx + 2;
                const isSelected = selectedIds.includes(u.id);

                return (
                  <tr
                    key={u.id}
                    onClick={() => setActiveCell(`A${rowNum}`)}
                    className={`transition-colors group bg-white ${
                      isSelected ? 'bg-indigo-50/80' : 'hover:bg-indigo-50/40'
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
                          toggleSelectOne(u.id);
                        }}
                        className="cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-700 mx-auto" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 mx-auto" />
                        )}
                      </button>
                    </td>

                    {/* Col A: Name */}
                    <td className="p-2.5 border border-slate-200 font-sans font-bold text-slate-900 truncate max-w-[150px]" title={u.name}>
                      {u.name}
                    </td>

                    {/* Col B: Email */}
                    <td className="p-2.5 border border-slate-200 font-mono text-slate-800 truncate max-w-[180px]" title={u.email}>
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                        <span>{u.email}</span>
                      </div>
                    </td>

                    {/* Col C: Phone */}
                    <td className="p-2.5 border border-slate-200 font-mono text-slate-800 truncate max-w-[130px]" title={u.phone || ''}>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{u.phone || <span className="text-slate-400 italic">No phone</span>}</span>
                      </div>
                    </td>

                    {/* Col D: Password */}
                    <td className="p-2.5 border border-slate-200 font-mono text-slate-800 truncate max-w-[150px]">
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 truncate">
                          <Key className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="truncate">
                            {u.password ? (showPasswords[u.id] ? u.password : '••••••••') : <span className="text-slate-400 italic">No password</span>}
                          </span>
                        </div>
                        {u.password && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleShowPassword(u.id);
                            }}
                            className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer shrink-0"
                            title={showPasswords[u.id] ? "Hide Password" : "Show Password"}
                          >
                            {showPasswords[u.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Col E: Auth Method */}
                    <td className="p-2.5 border border-slate-200 font-bold text-indigo-700">
                      <span className="px-2 py-0.5 bg-indigo-50 rounded border border-indigo-200 text-[11px]">
                        {u.authMethod || 'Google'}
                      </span>
                    </td>

                    {/* Col F: Login Time */}
                    <td className="p-2.5 border border-slate-200 font-mono text-[11px] text-slate-600">
                      {new Date(u.loginTime).toLocaleString()}
                    </td>

                    {/* Col G: Last Active */}
                    <td className="p-2.5 border border-slate-200 font-mono text-[11px] text-slate-600">
                      {new Date(u.lastActive).toLocaleString()}
                    </td>

                    {/* Col H: Actions */}
                    <td className="p-2 border border-slate-200 text-center">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            verifyAdminPasswordAndExecute(() => {
                              if (u.resetOtp) {
                                alert(`🔐 Active Password Reset OTP for ${u.email}:\n\n${u.resetOtp}\n\n(Share this 6-digit code with the customer)`);
                              } else {
                                alert(`No pending password reset OTP request for ${u.email}.`);
                              }
                            });
                          }}
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-all cursor-pointer ${
                            u.resetOtp ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-black animate-pulse' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                          }`}
                          title="OTP Unlock"
                        >
                          {u.resetOtp ? 'OTP Unlock' : 'OTP'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEdit(u);
                          }}
                          className="p-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded transition-colors cursor-pointer"
                          title="Edit User Details"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyUser(u);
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
                            handleDeleteSingle(u);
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
        <span>Showing {filteredUsers.length} of {users.length} users ({selectedIds.length} selected)</span>
        <span>Quickify Secure User List Sheet</span>
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 font-sans animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <span>Edit User Details (ইউজার এডিট প্যানেল)</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name (নাম):</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Enter name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Gmail Address (জিমেইল):</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="user@gmail.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number (নাম্বার):</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="017xxxxxxxx"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password (পাসওয়ার্ড):</label>
                <input
                  type="text"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Enter password"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Password Verification Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 font-sans">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-600" />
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

            <p className="text-xs text-slate-600">
              Enter admin PIN to edit or delete user records.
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
                    passwordError ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-indigo-200'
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
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-md"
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
