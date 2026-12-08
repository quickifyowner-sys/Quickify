import React, { useState } from 'react';
import { Lock, X, KeyRound } from 'lucide-react';

interface AdminPinModalProps {
  correctPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  correctPin,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === correctPin.trim()) {
      onSuccess();
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl relative border border-slate-200">
        
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 p-1 cursor-pointer touch-manipulation"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-6 h-6" />
          </div>

          <div>
            <h3 className="text-lg font-black text-slate-900">Admin Panel PIN</h3>
            <p className="text-xs text-slate-500 mt-1">
              Enter your admin PIN code to access the Admin Panel.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            <div>
              <input
                type="password"
                required
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError(false);
                }}
                placeholder="Enter PIN (Default: 1234)"
                className="w-full text-center bg-slate-50 border border-slate-300 rounded-xl py-3 text-base font-mono tracking-widest text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {error && (
              <p className="text-xs font-bold text-red-600 bg-red-50 py-1.5 rounded-lg">
                Incorrect PIN! Please try again.
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-md text-xs flex items-center justify-center gap-2 cursor-pointer touch-manipulation active:scale-95"
            >
              <KeyRound className="w-4 h-4" /> Login with PIN
            </button>
          </form>

        </div>

      </div>
    </div>
  );
};
