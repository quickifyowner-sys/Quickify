import React, { useState } from 'react';
import { SiteSettings } from '../../types';
import { saveSettings } from '../../services/storage';
import { Save, Check, Package, ShieldCheck, Zap } from 'lucide-react';

interface AdminPathaoSettingsProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminPathaoSettings: React.FC<AdminPathaoSettingsProps> = ({
  settings,
  onRefresh,
}) => {
  const [pathaoEnabled, setPathaoEnabled] = useState(settings.pathaoSettings?.enabled ?? false);
  const [pathaoClientId, setPathaoClientId] = useState(settings.pathaoSettings?.clientId || '');
  const [pathaoClientSecret, setPathaoClientSecret] = useState(settings.pathaoSettings?.clientSecret || '');
  const [pathaoUsername, setPathaoUsername] = useState(settings.pathaoSettings?.username || '');
  const [pathaoPassword, setPathaoPassword] = useState(settings.pathaoSettings?.password || '');
  const [pathaoStoreId, setPathaoStoreId] = useState(settings.pathaoSettings?.storeId || '');
  const [pathaoEnvironment, setPathaoEnvironment] = useState<'sandbox' | 'production'>(settings.pathaoSettings?.environment || 'production');
  const [pathaoWebhookSecret, setPathaoWebhookSecret] = useState(settings.pathaoSettings?.webhookSecret || 'f3992ecc-59da-4cbe-a049-a13da2018d51');
  const [pathaoTestResult, setPathaoTestResult] = useState<string | null>(null);
  const [isTestingPathao, setIsTestingPathao] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleTestPathaoConnection = async () => {
    setIsTestingPathao(true);
    setPathaoTestResult(null);
    try {
      const resp = await fetch('/api/pathao/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          credentials: {
            clientId: pathaoClientId,
            clientSecret: pathaoClientSecret,
            username: pathaoUsername,
            password: pathaoPassword,
            environment: pathaoEnvironment
          }
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.success) {
        setPathaoTestResult(`✅ সফল! পাঠাও কানেকশন ঠিক আছে। আপনার স্টোর সংখ্যা: ${Array.isArray(data.stores) ? data.stores.length : 0}`);
      } else {
        setPathaoTestResult(`❌ ব্যর্থ: ${data.error || 'ভুল ক্রেডেনশিয়াল বা তথ্য প্রদান করা হয়েছে।'}`);
      }
    } catch (err: any) {
      setPathaoTestResult(`❌ এরর: ${err.message || 'কানেকশন ব্যর্থ হয়েছে।'}`);
    } finally {
      setIsTestingPathao(false);
    }
  };

  const handleSavePathaoSettings = () => {
    const updated: SiteSettings = {
      ...settings,
      pathaoSettings: {
        enabled: pathaoEnabled,
        clientId: pathaoClientId,
        clientSecret: pathaoClientSecret,
        username: pathaoUsername,
        password: pathaoPassword,
        storeId: pathaoStoreId,
        environment: pathaoEnvironment,
        webhookSecret: pathaoWebhookSecret,
      }
    };
    saveSettings(updated);
    onRefresh();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center font-bold shadow-sm">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Courier API</h2>
            <p className="text-xs text-slate-500 font-medium">আপনার পাঠাও মার্চেন্ট অ্যাকাউন্টের মাধ্যমে অটোমেটিক পার্সেল এন্ট্রি সিস্টেম ম্যানেজ করুন।</p>
          </div>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b pb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-red-600" />
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              অটোমেটিক কুরিয়ার এন্ট্রি কনফিগারেশন
            </h3>
          </div>
          <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
            <input
              type="checkbox"
              checked={pathaoEnabled}
              onChange={(e) => setPathaoEnabled(e.target.checked)}
              className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
            />
            <span className="text-xs font-bold text-slate-800">
              {pathaoEnabled ? 'পাঠাও অটো-এন্ট্রি চালু আছে' : 'পাঠাও অটো-এন্ট্রি বন্ধ'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              পাঠাও ক্লায়েন্ট আইডি (Pathao Client ID):
            </label>
            <input
              type="text"
              value={pathaoClientId}
              onChange={(e) => setPathaoClientId(e.target.value)}
              placeholder="আপনার পাঠাও ক্লায়েন্ট আইডি লিখুন"
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              পাঠাও ক্লায়েন্ট সিক্রেট (Pathao Client Secret):
            </label>
            <input
              type="password"
              value={pathaoClientSecret}
              onChange={(e) => setPathaoClientSecret(e.target.value)}
              placeholder="আপনার পাঠাও ক্লায়েন্ট সিক্রেট লিখুন"
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              মার্চেন্ট ইউজারনেম / ইমেইল (Merchant Username / Email):
            </label>
            <input
              type="text"
              value={pathaoUsername}
              onChange={(e) => setPathaoUsername(e.target.value)}
              placeholder="merchant@email.com বা ইউজারনেম"
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              মার্চেন্ট পাসওয়ার্ড (Merchant Password):
            </label>
            <input
              type="password"
              value={pathaoPassword}
              onChange={(e) => setPathaoPassword(e.target.value)}
              placeholder="পাঠাও মার্চেন্ট অ্যাকাউন্টের পাসওয়ার্ড"
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              পিকআপ স্টোর আইডি (Store ID):
            </label>
            <input
              type="text"
              value={pathaoStoreId}
              onChange={(e) => setPathaoStoreId(e.target.value)}
              placeholder="যেমন: 12345 (পাঠাও প্যানেল থেকে প্রাপ্ত)"
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
              সার্ভার এনভায়রনমেন্ট (Environment):
            </label>
            <select
              value={pathaoEnvironment}
              onChange={(e: any) => setPathaoEnvironment(e.target.value)}
              className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-red-500"
            >
              <option value="production">Production (মূল লাইভ সার্ভার)</option>
              <option value="sandbox">Sandbox (টেস্টিং সার্ভার)</option>
            </select>
          </div>
        </div>

        {pathaoTestResult && (
          <div className={`p-3.5 rounded-xl text-xs font-bold ${pathaoTestResult.startsWith('✅') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
            {pathaoTestResult}
          </div>
        )}

        {/* Webhook Callback URL Card */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
          <label className="block text-xs font-black text-slate-900 flex items-center gap-1.5">
            <span>🔗 Pathao Webhook Callback URL (পাঠাও কলারব্যাক ইউআরএল):</span>
          </label>
          <p className="text-[11px] text-slate-500 font-medium">
            পাঠাও মার্চেন্ট প্যানেলে (যেমনটি আপনার স্ক্রিনশটে দেখা যাচ্ছে) এই ইউআরএলটি <strong className="text-slate-800">Callback URL</strong> বক্সে পেস্ট করুন।
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={`${typeof window !== 'undefined' ? window.location.origin : ''}/api/pathao/webhook`}
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-800 select-all"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/api/pathao/webhook`);
                alert('Callback URL কপি করা হয়েছে!');
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0 cursor-pointer"
            >
              কপি করুন
            </button>
          </div>
        </div>

        {/* Webhook Secret Card */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
          <label className="block text-xs font-black text-slate-900 flex items-center gap-1.5">
            <span>🔑 Pathao Webhook Secret (ওয়েবহুক সিক্রেট):</span>
          </label>
          <p className="text-[11px] text-slate-500 font-medium">
            পাঠাও প্যানেলের <strong className="text-slate-800">Secret</strong> বক্সে যে কোড বা সিক্রেট দিয়েছেন (যেমনটি স্ক্রিনশটে দেখা যাচ্ছে), সেটি এখানে লিখে সেভ করুন।
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={pathaoWebhookSecret}
              onChange={(e) => setPathaoWebhookSecret(e.target.value)}
              placeholder="যেমন: f3992ecc-59da-4cbe-a049-a13da2018d51"
              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-red-500"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(pathaoWebhookSecret);
                alert('Webhook Secret কপি করা হয়েছে!');
              }}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0 cursor-pointer"
            >
              কপি করুন
            </button>
          </div>
        </div>

        <div className="pt-4 border-t flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleTestPathaoConnection}
            disabled={isTestingPathao}
            className="bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-bold text-xs px-4.5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isTestingPathao ? 'যাচাই করা হচ্ছে...' : '🔌 কানেকশন টেস্ট করুন'}
          </button>

          <button
            type="button"
            onClick={handleSavePathaoSettings}
            className="bg-red-600 hover:bg-red-700 active:scale-95 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>পাঠাও সেটিংস সফলভাবে সেভ হয়েছে!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>পাঠাও সেটিংস সেভ করুন</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
