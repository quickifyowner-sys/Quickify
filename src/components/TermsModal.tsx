import React from 'react';
import { X, FileText, ShieldCheck, CheckCircle2, Lock, HelpCircle } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl text-white w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden transition-all duration-300">
        
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-tight flex items-center gap-2">
                <span>Terms & Conditions</span>
                <span className="text-[11px] font-bold text-slate-400 font-normal">(শর্তাবলী ও নীতিমালা)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Quickify প্ল্যাটফর্ম ব্যবহারের নিয়মাবলী ও শর্তাবলী
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs text-slate-300 leading-relaxed">
          
          <div className="bg-blue-950/40 border border-blue-800/40 rounded-xl p-3.5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-200">
              Quickify বাংলাদেশ প্ল্যাটফর্মে যেকোনো ডিজিটাল প্রোডাক্ট অর্ডার বা কেনাকাটা করার পূর্বে অনুগ্রহ করে নিচের শর্তাবলীগুলো মনোযোগ দিয়ে পড়ুন। অর্ডার সম্পন্ন করার সাথে সাথেই আপনি আমাদের সকল নীতিমালার সাথে সম্মত হয়েছেন বলে বিবেচিত হবেন।
            </p>
          </div>

          {/* Section 1 */}
          <div className="space-y-2">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>১. পেমেন্ট ও অটোমেটিক ডেলিভারি (Payment & Instant Delivery)</span>
            </h4>
            <p className="text-slate-300 pl-6">
              • পেমেন্ট করার পর ট্রানজেকশন আইডি (Transaction ID) দিয়ে অর্ডার সাবমিট করলে দ্রুততম সময়ে ভেরিফাই করে প্রোডাক্টের ডাউনলোড লিংক ডেলিভারি করা হয়।<br />
              • ডিজিটাল ফাইল বা কোর্সের ক্ষেত্রে সরাসরি সাইট ও হোয়াটসঅ্যাপ/ইমেইলের মাধ্যমে এক্সেস পাবেন।
            </p>
          </div>

          {/* Section 2 */}
          <div className="space-y-2">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>২. রিফান্ড ও রিটার্ন পলিসি (Refund & Replacement Policy)</span>
            </h4>
            <p className="text-slate-300 pl-6">
              • ডিজিটাল পণ্য হওয়ার কারণে একবার ডাইনলোড লিংক বা কোর্স এক্সেস প্রদান করা হলে সাধারণ ক্ষেত্রে রিফান্ড প্রযোজ্য নয়।<br />
              • তবে ফাইলে কোনো কারিগরি ত্রুটি থাকলে ২৪ ঘণ্টার মধ্যে হেল্পডেস্কে যোগাযোগ করলে নতুন ফাইল বা সমাধান প্রদান করা হবে।
            </p>
          </div>

          {/* Section 3 */}
          <div className="space-y-2">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>৩. কপিরাইট ও লাইসেন্স নিয়মাবলী (Copyright & License Usage)</span>
            </h4>
            <p className="text-slate-300 pl-6">
              • ক্রয়কৃত ডিজিটাল ফাইল, টুলস বা কোর্স শুধুমাত্র ব্যক্তিগত বা নির্দিষ্ট বাণিজ্যিক ব্যবহারে অনুমোদিত।<br />
              • ফাইল পুনরায় অনুমতি ছাড়া ফ্রি বা পেইড আকারে অন্য কোথাও শেয়ার, পুনর্বিক্রি করা সম্পূর্ণ নিষিদ্ধ ও আইনত দণ্ডনীয়।
            </p>
          </div>

          {/* Section 4 */}
          <div className="space-y-2">
            <h4 className="text-sm font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>৪. কাস্টমার সাপোর্ট ও যোগাযোগ (Customer Support)</span>
            </h4>
            <p className="text-slate-300 pl-6">
              • প্রোডাক্ট সম্পর্কিত যেকোনো সমস্যায় আমাদের অফিশিয়াল হোয়াটসঅ্যাপ সাপোর্ট ও হেল্পলাইন সর্বদা সচল রয়েছে।
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400 text-[11px]">
            © QUICKIFY BANGLADESH • ALL RIGHTS RESERVED
          </span>
          <button
            type="button"
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            বুঝেছি ও সম্মত
          </button>
        </div>

      </div>
    </div>
  );
};
