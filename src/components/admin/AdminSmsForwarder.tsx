import React, { useState, useEffect } from 'react';
import { SiteSettings, SmsTransaction, Order } from '../../types';
import { 
  getSmsTransactions, 
  deleteSmsTransaction, 
  deleteSmsTransactions, 
  addSmsTransaction, 
  saveSettings,
  getOrders,
  updateOrderStatus,
  STORAGE_CHANGE_EVENT 
} from '../../services/storage';
import { 
  Zap, 
  Copy, 
  Check, 
  Smartphone, 
  Key, 
  Send, 
  Trash2, 
  RefreshCw, 
  ShieldCheck, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  MessageSquare,
  HelpCircle,
  ExternalLink,
  Save,
  Radio,
  ArrowUpRight
} from 'lucide-react';

interface AdminSmsForwarderProps {
  settings: SiteSettings;
  onRefresh: () => void;
}

export const AdminSmsForwarder: React.FC<AdminSmsForwarderProps> = ({
  settings,
  onRefresh,
}) => {
  const [autoSmsEnabled, setAutoSmsEnabled] = useState(settings.autoSmsVerificationEnabled ?? true);
  const [autoDeliveryMode, setAutoDeliveryMode] = useState<'smart' | 'strict'>(
    settings.autoDeliveryMode === 'strict' ? 'strict' : 'smart'
  );
  const [apiKey, setApiKey] = useState(settings.smsForwarderApiKey || 'QF-SMS-KEY-8829');
  
  const [smsLogs, setSmsLogs] = useState<SmsTransaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Test SMS form state
  const [testProvider, setTestProvider] = useState<'bKash' | 'Nagad' | 'Rocket' | 'Upay'>('bKash');
  const [testAmount, setTestAmount] = useState<string>('500');
  const [testPhone, setTestPhone] = useState<string>('01712345678');
  const [testTrxId, setTestTrxId] = useState<string>('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResultMsg, setTestResultMsg] = useState<{ success: boolean; text: string } | null>(null);

  // Search filter
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedEndpoint, setSelectedEndpoint] = useState<'/api/webhook' | '/api/sms-forwarder'>('/api/webhook');

  const webhookUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}${selectedEndpoint}` 
    : `https://quickify.com${selectedEndpoint}`;

  const loadData = () => {
    setSmsLogs(getSmsTransactions());
    setOrders(getOrders());
  };

  useEffect(() => {
    loadData();
    window.addEventListener(STORAGE_CHANGE_EVENT, loadData);
    window.addEventListener('storage', loadData);
    return () => {
      window.removeEventListener(STORAGE_CHANGE_EVENT, loadData);
      window.removeEventListener('storage', loadData);
    };
  }, []);

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2500);
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  const handleGenerateNewKey = () => {
    const randomKey = 'DG-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Math.floor(1000 + Math.random() * 9000);
    setApiKey(randomKey);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const updated: SiteSettings = {
        ...settings,
        autoSmsVerificationEnabled: autoSmsEnabled,
        autoDeliveryMode: autoDeliveryMode,
        smsForwarderApiKey: apiKey.trim(),
      };
      await saveSettings(updated);
      onRefresh();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save SMS forwarder settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTestSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingTest(true);
    setTestResultMsg(null);

    const generatedTrx = testTrxId.trim() || ('TEST' + Math.floor(100000 + Math.random() * 900000));
    const amountNum = parseFloat(testAmount) || 500;
    const phoneStr = testPhone.trim() || '01712345678';

    let rawSms = '';
    if (testProvider === 'bKash') {
      rawSms = `You have received Tk ${amountNum.toFixed(2)} from ${phoneStr}. Ref . Fee Tk 0.00. Balance Tk 15,250.00. TrxID ${generatedTrx} at ${new Date().toLocaleDateString('en-GB')}`;
    } else if (testProvider === 'Nagad') {
      rawSms = `Money received. Amount: Tk ${amountNum.toFixed(2)}. Sender: ${phoneStr}. TxnID: ${generatedTrx}. Balance: Tk 18,340.00. Date: ${new Date().toLocaleDateString('en-GB')}`;
    } else if (testProvider === 'Rocket') {
      rawSms = `You have received Tk ${amountNum.toFixed(2)} from ${phoneStr}. TxnId: ${generatedTrx}. Balance: Tk 8,120.00`;
    } else {
      rawSms = `Received Tk ${amountNum.toFixed(2)} from ${phoneStr}. TrxID: ${generatedTrx}`;
    }

    try {
      // 1. Add to local SMS log
      const pendingOrder = (orders || []).find(o => 
        o.status === 'Pending' && 
        o.transactionId && 
        o.transactionId.trim().toUpperCase() === generatedTrx.toUpperCase()
      );

      const added = await addSmsTransaction({
        provider: testProvider,
        rawMessage: rawSms,
        trxId: generatedTrx,
        amount: amountNum,
        senderPhone: phoneStr,
        status: pendingOrder ? 'matched' : 'unmatched',
        matchedOrderId: pendingOrder?.id,
        simSlot: 'SIM 1 (Simulator)'
      });

      // 2. If matching order exists, verify it and auto-deliver
      if (pendingOrder) {
        await updateOrderStatus(pendingOrder.id, 'Verified');
      }

      setTestResultMsg({
        success: true,
        text: pendingOrder 
          ? `সফলভাবে ভেরিফাই হয়েছে! অর্ডার #${pendingOrder.id} (${pendingOrder.productName}) অটোমেটিক ডেলিভারি হয়েছে (TrxID: ${generatedTrx})`
          : `টেস্ট এসএমএস রেকর্ড সেভ হয়েছে! (TrxID: ${generatedTrx}, Amount: ৳${amountNum})`
      });

      setTestTrxId('');
      loadData();
    } catch (err: any) {
      setTestResultMsg({
        success: false,
        text: 'টেস্ট এসএমএস প্রক্রিয়াকরণ ব্যর্থ হয়েছে: ' + (err?.message || 'Unknown error')
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    await deleteSmsTransaction(id);
    loadData();
  };

  const handleClearAllLogs = async () => {
    if (window.confirm('আপনি কি সমস্ত SMS লগ ডিলিট করতে নিশ্চিত?')) {
      await deleteSmsTransactions(smsLogs.map(s => s.id));
      loadData();
    }
  };

  const filteredLogs = smsLogs.filter(s => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (s.trxId && s.trxId.toLowerCase().includes(term)) ||
      (s.provider && s.provider.toLowerCase().includes(term)) ||
      (s.senderPhone && s.senderPhone.toLowerCase().includes(term)) ||
      (s.matchedOrderId && s.matchedOrderId.toLowerCase().includes(term)) ||
      (s.rawMessage && s.rawMessage.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner & Status */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
            <Zap className="w-6 h-6 text-emerald-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-black text-white">
                Auto Delivery & SMS Forwarder Integration
              </h3>
              <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 border ${
                autoSmsEnabled 
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                  : 'bg-slate-700/50 text-slate-400 border-slate-600'
              }`}>
                {autoSmsEnabled ? <CheckCircle className="w-3 h-3 text-emerald-400" /> : <Clock className="w-3 h-3" />}
                <span>{autoSmsEnabled ? 'Auto Delivery Active' : 'Disabled'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              কাস্টমার পেমেন্ট করার পর এসএমএস ফরোয়ার্ডার অ্যাপ থেকে আসা এসএমএসের সাথে TrxID ১০০% ম্যাচ করলেই কেবল অটোমেটিক ভেরিফাই ও প্রোডাক্ট ডেলিভারি হবে। ভুল বা ভূয়া TrxID দিলে ভেরিফাই হবে না, পেন্ডিং থাকবে।
            </p>
          </div>
        </div>

        {/* Master Toggle */}
        <div className="flex items-center gap-3 bg-slate-800/80 p-2 rounded-xl border border-slate-700/80 self-end md:self-auto shrink-0">
          <span className="text-xs font-bold text-slate-200">
            {autoSmsEnabled ? 'সিস্টেম সক্রিয়' : 'সিস্টেম বন্ধ'}
          </span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={autoSmsEnabled}
              onChange={(e) => setAutoSmsEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-600 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>
      </div>

      {/* 2. Webhook & API Key Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Webhook & Secret Key Card */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-indigo-600" />
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Webhook URL & Secret API Key
              </h4>
            </div>
            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-200">
              POST Endpoint
            </span>
          </div>

          {/* Webhook URL Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Payment Webhook URL (আপনার অ্যাপে পেস্ট করুন):
              </label>
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedEndpoint('/api/webhook')}
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded transition-all cursor-pointer ${
                    selectedEndpoint === '/api/webhook' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  /api/webhook
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEndpoint('/api/sms-forwarder')}
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded transition-all cursor-pointer ${
                    selectedEndpoint === '/api/sms-forwarder' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  /api/sms-forwarder
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 font-bold select-all focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleCopyWebhook}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shrink-0 shadow-xs active:scale-95"
              >
                {copiedWebhook ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{copiedWebhook ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              যেকোনো Android SMS Forwarder অ্যাপে এই URL টি Webhook / Server URL হিসেবে সেট করুন। (Method: POST)
            </p>
          </div>

          {/* API Key Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Secret API Key (অথেন্টিকেশন কি):
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 font-bold uppercase tracking-wider focus:bg-white focus:ring-2 focus:ring-indigo-600 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleCopyKey}
                className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shrink-0 shadow-xs active:scale-95"
              >
                {copiedKey ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateNewKey}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold px-2.5 py-2 rounded-xl transition-colors cursor-pointer shrink-0"
                title="Generate Random Key"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              অ্যাপের Header অথবা Query প্যারামিটারে <code className="bg-slate-100 px-1 rounded text-indigo-700">api_key</code> অথবা <code className="bg-slate-100 px-1 rounded text-indigo-700">key</code> হিসেবে এই কী পাঠাতে পারেন।
            </p>
          </div>

          {/* Delivery Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              অটো-ডেলিভারি মোড নির্বাচন করুন (Auto Delivery Mode):
            </label>
            <div className="grid grid-cols-1 gap-2">
              
              <label 
                onClick={() => setAutoDeliveryMode('smart')}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  autoDeliveryMode === 'smart' 
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/30' 
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input 
                  type="radio" 
                  name="deliveryMode" 
                  checked={autoDeliveryMode === 'smart'} 
                  onChange={() => setAutoDeliveryMode('smart')} 
                  className="mt-0.5 text-indigo-600" 
                />
                <div>
                  <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <span>⚡ Real-time SMS Match & Delivery (স্বয়ংক্রিয় এসএমএস যাচাইকরণ)</span>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-1.5 py-0.2 rounded">Active</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    সিস্টেমে সংরক্ষিত বা লাইভ আসা SMS এর TrxID এর সাথে কাস্টমারের দেওয়া TrxID ১০০% মিললেই কেবল সাথে সাথে অর্ডার ভেরিফাই হবে এবং গুগল ড্রাইভ ডেলিভারি আনলক হবে। ভুল বা মনগড়া TrxID দিলে অর্ডার পেন্ডিং থাকবে।
                  </p>
                </div>
              </label>

              <label 
                onClick={() => setAutoDeliveryMode('strict')}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  autoDeliveryMode === 'strict' 
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/30' 
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input 
                  type="radio" 
                  name="deliveryMode" 
                  checked={autoDeliveryMode === 'strict'} 
                  onChange={() => setAutoDeliveryMode('strict')} 
                  className="mt-0.5 text-indigo-600" 
                />
                <div>
                  <div className="text-xs font-black text-slate-900">
                    🛡️ Strict SMS & Amount Matching (কড়া এমাউন্ট ও এসএমএস যাচাইকরণ)
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    এসএমএসের TrxID এবং টাকার পরিমাণ (Amount) উভয়েই হুবহু মিললে তবেই স্বয়ংক্রিয় ডেলিভারি সম্পন্ন হবে।
                  </p>
                </div>
              </label>

            </div>
          </div>

          {/* Save Button */}
          <div className="pt-2 border-t flex items-center justify-between">
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>সেভ হচ্ছে...</span>
                </>
              ) : saveSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>সেটিংস সেভ হয়েছে!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>সেটিংস সেভ করুন</span>
                </>
              )}
            </button>
            {saveSuccess && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> সেটিংস সফলভাবে আপডেট হয়েছে
              </span>
            )}
          </div>
        </div>

        {/* Setup Guide & Test SMS Simulator */}
        <div className="space-y-6">
          
          {/* Setup Instructions Card */}
          <div className="bg-emerald-50/70 border border-emerald-200/90 p-5 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-950 font-black text-xs uppercase tracking-wide">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>SMS Forwarder Android App & cPanel সেটআপ গাইড</span>
              </div>
              <a
                href={webhookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] font-extrabold bg-emerald-600 text-white px-2 py-0.5 rounded hover:bg-emerald-700 transition-colors inline-flex items-center gap-1"
              >
                <span>টেস্ট URL চেক করুন</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
            
            <ol className="text-xs text-emerald-900 space-y-2 list-decimal list-inside leading-relaxed font-medium">
              <li>
                আপনার ফোনে Google Play Store থেকে <b>"SMS Forwarder"</b> (Developer: bogdand) অথবা <b>"LanRen SMS Forwarder"</b> অথবা <b>"MacroDroid"</b> ইনস্টল করুন।
              </li>
              <li>
                অ্যাপে নতুন Filter যোগ করে Target হিসেবে <b>Webhook / URL</b> নির্বাচন করুন।
              </li>
              <li>
                URL বক্সে উপরের <b>Webhook URL</b> (<code className="bg-emerald-100 px-1 py-0.5 rounded font-mono font-bold">{webhookUrl}</code>) পেস্ট করুন এবং Method: <b>POST</b> দিন।
              </li>
              <li>
                Request Header-এ <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono font-bold">x-api-key: {apiKey}</code> অথবা Body-তে JSON ফরম্যাটে <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono font-bold">message</code> পাঠিয়ে দিন।
              </li>
              <li>
                <b>cPanel ব্যবহারকারীদের জন্য:</b> আমাদের সিস্টেমে অটোমেটিক cPanel PHP গেটওয়ে ইন্টিগ্রেট করা আছে যা সরাসরি Firebase Firestore-এর সাথে সিঙ্ক করে। আপনি ব্রাউজারে <a href={webhookUrl} target="_blank" rel="noreferrer" className="underline font-bold">{webhookUrl}</a> ওপেন করে স্ট্যাটাস চেক করতে পারবেন।
              </li>
              <li>
                এখন bKash, Nagad, Rocket থেকে টাকা আসার সাথে সাথে আপনার ওয়েবসাইট স্বয়ংক্রিয়ভাবে কাস্টমারের কাছে ড্রাইভ লিংক ও একাউন্ট ডেলিভারি করে দিবে!
              </li>
            </ol>
          </div>

          {/* Test SMS Simulator */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-black text-slate-900 uppercase">
                  Test SMS Simulation Tool (টেস্ট এসএমএস পাঠান)
                </h4>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Live Simulator
              </span>
            </div>

            <form onSubmit={handleSendTestSms} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Provider:</label>
                  <select
                    value={testProvider}
                    onChange={(e: any) => setTestProvider(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Upay">Upay</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Amount (৳):</label>
                  <input
                    type="number"
                    value={testAmount}
                    onChange={(e) => setTestAmount(e.target.value)}
                    placeholder="500"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Payment Number:</label>
                  <input
                    type="text"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="01712345678"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">TrxID (ঐচ্ছিক):</label>
                  <input
                    type="text"
                    value={testTrxId}
                    onChange={(e) => setTestTrxId(e.target.value.toUpperCase())}
                    placeholder="Auto or 9J8A7B6C"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 uppercase focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {testResultMsg && (
                <div className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  testResultMsg.success 
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' 
                    : 'bg-red-50 text-red-900 border border-red-200'
                }`}>
                  {testResultMsg.success ? <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />}
                  <span>{testResultMsg.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSendingTest}
                className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingTest ? 'প্রসেসিং হচ্ছে...' : 'সিমুলেট টেস্ট এসএমএস পাঠান (Simulate SMS)'}</span>
              </button>
            </form>
          </div>

        </div>

      </div>

      {/* 3. Real-time Forwarded SMS Logs Feed */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <div>
              <h4 className="text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <span>Forwarded SMS Transactions Logs</span>
                <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-0.5 rounded-full font-bold">
                  {smsLogs.length}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500">
                ফরোয়ার্ডার অ্যাপ থেকে আসা সকল পেমেন্ট মেসেজ রিয়েল-টাইম এখানে দেখা যায়।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search TrxID, Phone..."
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-600 w-40 sm:w-56"
            />
            {smsLogs.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllLogs}
                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear All</span>
              </button>
            )}
          </div>
        </div>

        {/* Logs Table / List */}
        {filteredLogs.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs space-y-2">
            <MessageSquare className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-bold text-slate-600">কোনো এসএমএস লগ পাওয়া যায়নি</p>
            <p className="text-[11px] text-slate-400">
              অ্যাপ থেকে নতুন পেমেন্ট এসএমএস আসলেই স্বয়ংক্রিয়ভাবে এখানে তালিকাভুক্ত হবে।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Provider</th>
                  <th className="py-2.5 px-3">TrxID</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Sender Phone</th>
                  <th className="py-2.5 px-3">Status / Order</th>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log, idx) => {
                  const matchedOrder = log.matchedOrderId ? (orders || []).find(o => o.id === log.matchedOrderId) : null;
                  return (
                    <tr key={`${log.id}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3">
                        <span className={`inline-block text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                          log.provider === 'bKash' ? 'bg-pink-100 text-pink-700' :
                          log.provider === 'Nagad' ? 'bg-orange-100 text-orange-700' :
                          log.provider === 'Rocket' ? 'bg-purple-100 text-purple-700' :
                          log.provider === 'Upay' ? 'bg-blue-100 text-blue-700' :
                          log.provider === 'Binance' ? 'bg-amber-100 text-amber-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {log.provider}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-indigo-900">
                        {log.trxId || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3 font-black text-emerald-700">
                        ৳{log.amount?.toLocaleString() || '0'}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {log.senderPhone || 'Unknown'}
                      </td>
                      <td className="py-2.5 px-3">
                        {log.status === 'matched' || log.matchedOrderId ? (
                          <div className="flex items-center gap-1.5 text-emerald-700 font-extrabold text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Matched #{log.matchedOrderId}</span>
                            {matchedOrder && (
                              <span className="text-[10px] text-slate-500 font-normal truncate max-w-[120px]">
                                ({matchedOrder.productName})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500 text-[11px] font-bold">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>Received (Ready)</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-500 font-mono">
                        {log.receivedAt ? new Date(log.receivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Just now'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete SMS Log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
