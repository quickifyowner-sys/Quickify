import React, { useState } from 'react';
import {
  Crown,
  Search,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  Mail,
  User,
  ShieldCheck,
  Save,
  Edit2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Zap,
  BookOpen,
  Layers,
  FileText
} from 'lucide-react';
import { VipMember, VipMembershipPlan, SiteSettings } from '../../types';
import {
  addOrActivateVipMember,
  updateVipMember,
  deleteVipMember,
  updateVipPlan,
  getVipPlan
} from '../../services/storage';

interface AdminVipMembersProps {
  vipMembers: VipMember[];
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminVipMembers: React.FC<AdminVipMembersProps> = ({
  vipMembers,
  settings,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newMembershipType, setNewMembershipType] = useState<'Yearly' | 'Lifetime'>('Yearly');
  const [newNotes, setNewNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // VIP Plan Settings State
  const initialPlan = getVipPlan(settings);
  const [planTitle, setPlanTitle] = useState(initialPlan.title || '👑 VIP লাইফটাইম মেম্বারশিপ');
  const [planPrice, setPlanPrice] = useState(initialPlan.price || 999);
  const [planRegularPrice, setPlanRegularPrice] = useState(initialPlan.regularPrice || 2999);
  const [planDescription, setPlanDescription] = useState(initialPlan.description || '');
  const [planBenefitsText, setPlanBenefitsText] = useState((initialPlan.benefits || []).join('\n'));
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [planSavedSuccess, setPlanSavedSuccess] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredMembers = vipMembers.filter((m) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.email && m.email.toLowerCase().includes(q)) ||
      (m.name && m.name.toLowerCase().includes(q)) ||
      (m.phone && m.phone.includes(q))
    );
  });

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setIsSubmitting(true);
    try {
      await addOrActivateVipMember({
        email: newEmail.trim(),
        name: newName.trim() || newEmail.trim().split('@')[0],
        phone: newPhone.trim() || undefined,
        membershipType: newMembershipType,
        notes: newNotes.trim() || `Manually added by Admin (${newMembershipType})`
      });

      setNewEmail('');
      setNewName('');
      setNewPhone('');
      setNewNotes('');
      setNewMembershipType('Yearly');
      setShowAddModal(false);
      onRefresh();
    } catch (err) {
      console.error('Error adding VIP member:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (member: VipMember) => {
    const nextStatus = member.status === 'active' ? 'inactive' : 'active';
    await updateVipMember(member.id, { status: nextStatus });
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('আপনি কি নিশ্চিত যে এই VIP মেম্বারকে ডিলিট করতে চান?')) {
      await deleteVipMember(id);
      onRefresh();
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPlan(true);

    const benefits = planBenefitsText
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean);

    const updatedPlan: VipMembershipPlan = {
      title: planTitle.trim(),
      price: Number(planPrice) || 999,
      regularPrice: Number(planRegularPrice) || 2999,
      description: planDescription.trim(),
      benefits: benefits.length > 0 ? benefits : initialPlan.benefits,
      isActive: true,
      badgeText: 'LIFETIME ACCESS'
    };

    try {
      await updateVipPlan(updatedPlan);
      setPlanSavedSuccess(true);
      setTimeout(() => setPlanSavedSuccess(false), 3000);
      onRefresh();
    } catch (err) {
      console.error('Failed to update VIP plan:', err);
    } finally {
      setIsSavingPlan(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* 🌟 PREMIUM LIGHT HEADER BANNER */}
      <div className="bg-gradient-to-r from-amber-100/90 via-yellow-50 to-amber-100/80 rounded-3xl p-6 sm:p-7 text-slate-900 shadow-sm border border-amber-300/80 relative overflow-hidden">
        {/* Soft Golden Watermark */}
        <div className="absolute -right-6 -bottom-6 text-amber-500/10 pointer-events-none">
          <Crown className="w-48 h-48" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/40 px-3 py-1 rounded-full text-xs font-black text-amber-900 uppercase tracking-wider mb-2.5">
              <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
              <span>VIP MEMBERS & LIFETIME UNLOCK SYSTEM</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight font-bangla">
              👑 VIP মেম্বার্স ও লাইফটাইম আনলক সিস্টেম
            </h2>
            <p className="text-xs sm:text-sm font-medium text-slate-700 mt-1 max-w-2xl leading-relaxed font-bangla">
              VIP সদস্যদের জন্য Course, Software ও Resource (এবং eBook) ক্যাটাগরির সমস্ত বর্তমান ও ভবিষ্যৎ ডিজিটাল প্রোডাক্ট স্বয়ংক্রিয়ভাবে আজীবনের জন্য ১০০% ফ্রি আনলকড থাকবে।
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:brightness-105 text-slate-950 font-black text-xs sm:text-sm px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-md border border-amber-300/90 flex items-center gap-2 cursor-pointer active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4 text-slate-950 stroke-[3]" />
              <span className="font-bangla">নতুন VIP মেম্বার যোগ করুন</span>
            </button>
          </div>
        </div>

        {/* Premium Light Metric Cards */}
        <div className="mt-6 pt-4 border-t border-amber-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-3.5 border border-amber-200/80 shadow-2xs">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">মোট VIP মেম্বার</p>
            <p className="text-2xl font-black text-slate-950 mt-0.5">{vipMembers.length}</p>
          </div>
          <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-3.5 border border-emerald-200/80 shadow-2xs">
            <p className="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider">সক্রিয় মেম্বার</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {vipMembers.filter((m) => m.status === 'active').length}
            </p>
          </div>
          <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-3.5 border border-amber-200/80 shadow-2xs">
            <p className="text-[11px] font-extrabold text-amber-800 uppercase tracking-wider">VIP মেম্বারশিপ ফি</p>
            <p className="text-2xl font-black text-red-600 mt-0.5 font-mono">৳ {planPrice}</p>
          </div>
          <div className="bg-white/80 backdrop-blur-xs rounded-2xl p-3.5 border border-purple-200/80 shadow-2xs">
            <p className="text-[11px] font-extrabold text-purple-700 uppercase tracking-wider">আনলকড ক্যাটাগরি</p>
            <p className="text-xs font-black text-slate-900 mt-1 font-bangla">Course, Software, Resource</p>
          </div>
        </div>
      </div>

      {/* Grid Layout: Left = VIP Member List, Right = VIP Plan Pricing Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* VIP Members List (2 Columns) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h3 className="text-base font-bold text-slate-900 font-bangla">
                  সকল VIP মেম্বারদের তালিকা ({filteredMembers.length})
                </h3>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ইমেইল বা নাম দিয়ে খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white font-bangla"
                />
              </div>
            </div>

            {/* Members Table */}
            {filteredMembers.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase tracking-wider font-extrabold text-[10px]">
                      <th className="py-3 px-3.5">নাম ও ইমেইল</th>
                      <th className="py-3 px-3.5">ফোন / WhatsApp</th>
                      <th className="py-3 px-3.5">যুক্ত হওয়ার তারিখ</th>
                      <th className="py-3 px-3.5">স্ট্যাটাস</th>
                      <th className="py-3 px-3.5 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredMembers.map((member, idx) => (
                      <tr key={`${member.id}-${idx}`} className="hover:bg-amber-50/40 transition-colors">
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                            <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            <span>{member.name}</span>
                            <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                              member.membershipType === 'Lifetime'
                                ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                : 'bg-amber-100 text-amber-900 border border-amber-200'
                            }`}>
                              {member.membershipType === 'Lifetime' ? 'লাইফটাইম' : 'বার্ষিক (১ বছর)'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-mono mt-0.5">
                            <span className="truncate max-w-[200px]">{member.email}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(member.email, member.id)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                              title="Copy email"
                            >
                              {copiedId === member.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {member.notes && (
                            <span className="text-[10px] text-slate-400 italic block mt-0.5 font-bangla">
                              {member.notes}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3.5 font-mono text-slate-700 font-bold">
                          {member.phone || '—'}
                        </td>

                        <td className="py-3 px-3.5 text-slate-500 text-[11px]">
                          {member.joinedAt
                            ? new Date(member.joinedAt).toLocaleDateString('bn-BD', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })
                            : '—'}
                        </td>

                        <td className="py-3 px-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(member)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${
                              member.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-2xs'
                                : 'bg-slate-100 text-slate-600 border border-slate-300'
                            }`}
                            title="Click to toggle status"
                          >
                            {member.status === 'active' ? (
                              <>
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-slate-400" />
                                <span>Inactive</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="py-3 px-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(member.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete VIP Member"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-2">
                <Crown className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700 font-bangla">কোনো VIP মেম্বার পাওয়া যায়নি!</p>
                <p className="text-[11px] text-slate-400 font-bangla">
                  উপরে &ldquo;নতুন VIP মেম্বার যোগ করুন&rdquo; বাটনে ক্লিক করে ম্যানুয়ালি যোগ করতে পারেন।
                </p>
              </div>
            )}
          </div>
        </div>

        {/* VIP Membership Pricing & Plan Configuration (1 Column) */}
        <div className="space-y-4">
          <div className="bg-gradient-to-b from-white to-amber-50/30 rounded-3xl border border-amber-200/90 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-amber-100 pb-3">
              <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
              <h3 className="text-base font-bold text-slate-900 font-bangla">
                VIP প্যাকেজ সেটিংস ও মূল্য
              </h3>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-3.5 text-xs font-bangla">
              <div>
                <label className="block text-slate-700 font-bold mb-1">প্যাকেজ টাইটেল:</label>
                <input
                  type="text"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white font-bold text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">অফার প্রাইজ (৳):</label>
                  <input
                    type="number"
                    value={planPrice}
                    onChange={(e) => setPlanPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white font-extrabold text-red-600 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">রেগুলার প্রাইজ (৳):</label>
                  <input
                    type="number"
                    value={planRegularPrice}
                    onChange={(e) => setPlanRegularPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">সংক্ষিপ্ত বিবরণ:</label>
                <textarea
                  rows={2}
                  value={planDescription}
                  onChange={(e) => setPlanDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white leading-relaxed text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  সুবিধাসমূহ (প্রতি লাইনে একটি করে):
                </label>
                <textarea
                  rows={4}
                  value={planBenefitsText}
                  onChange={(e) => setPlanBenefitsText(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white leading-relaxed text-slate-800"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingPlan}
                className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:brightness-105 text-slate-950 font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50 border border-amber-300"
              >
                <Save className="w-4 h-4 text-slate-950" />
                <span>{isSavingPlan ? 'সেভ হচ্ছে...' : 'প্যাকেজ সেটিংস সেভ করুন'}</span>
              </button>

              {planSavedSuccess && (
                <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-center font-bold text-xs flex items-center justify-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>VIP প্যাকেজ সেটিংস সফলভাবে আপডেট হয়েছে!</span>
                </div>
              )}
            </form>
          </div>
        </div>

      </div>

      {/* Manual Add VIP Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200 font-bangla animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h3 className="text-base font-bold text-slate-900">
                  নতুন VIP মেম্বার যোগ করুন
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                বন্ধ
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  কাস্টমারের জিমেইল / ইমেইল (বাধ্যতামূলক):
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">কাস্টমারের নাম:</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Tanvir Ahmed"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">ফোন নম্বর / WhatsApp:</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="017xxxxxxxx"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">মেম্বারশিপ টাইপ:</label>
                <select
                  value={newMembershipType}
                  onChange={(e) => setNewMembershipType(e.target.value as 'Yearly' | 'Lifetime')}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white font-bold text-slate-800"
                >
                  <option value="Yearly">👑 VIP বার্ষিক (Annual - ১ বছর মেয়াদী)</option>
                  <option value="Lifetime">👑 VIP লাইফটাইম (Lifetime - আজীবন মেয়াদী)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">নোট / বিবরণ (ঐচ্ছিক):</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="e.g. Offline Payment / Special VIP"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl cursor-pointer shadow-sm disabled:opacity-50 flex items-center gap-1.5 border border-amber-300"
                >
                  <Crown className="w-4 h-4 fill-slate-950" />
                  <span>{isSubmitting ? 'যোগ হচ্ছে...' : 'VIP যুক্ত করুন'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
