import React from 'react';

interface GreenVerifyBadgeProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
}

export const GreenVerifyBadge: React.FC<GreenVerifyBadgeProps> = ({
  className = '',
  size = 'md',
  showLabel = false,
  label = 'Green Verified'
}) => {
  const sizeMap = {
    xs: 'w-4 h-4',
    sm: 'w-5 h-5',
    md: 'w-6 h-6',
    lg: 'w-7 h-7'
  };

  const iconDimensions = sizeMap[size] || sizeMap.md;

  return (
    <span
      className={`inline-flex items-center gap-1.5 shrink-0 select-none align-middle overflow-visible ${className}`}
      title="Quickify Official Green Verified Agent"
    >
      <span className={`relative inline-flex items-center justify-center shrink-0 overflow-visible ${iconDimensions}`}>
        {/* Subtle ambient green glow */}
        <span className="absolute inset-0 rounded-full bg-emerald-500/30 blur-[2px] transform scale-125" />

        {/* Premium Metallic Starburst Badge SVG */}
        <svg
          viewBox="0 0 24 26"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_2px_4px_rgba(16,185,129,0.5)] relative z-10 overflow-visible"
        >
          <defs>
            <linearGradient id="greenVerifyBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="45%" stopColor="#059669" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>

            <linearGradient id="greenVerifyBadgeHighlight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          {/* 12-point Metallic Starburst / Crest Seal */}
          <path
            d="M12 1.8L13.9 3.4L16.3 2.7L17.5 4.9L19.9 5.3L20.2 7.7L22.2 9.1L21.7 11.5L23 13.4L21.7 15.3L22.2 17.7L20.2 19.1L19.9 21.5L17.5 21.9L16.3 24.1L13.9 23.4L12 25L10.1 23.4L7.7 24.1L6.5 21.9L4.1 21.5L3.8 19.1L1.8 17.7L2.3 15.3L1 13.4L2.3 11.5L1.8 9.1L3.8 7.7L4.1 5.3L6.5 4.9L7.7 2.7L10.1 3.4L12 1.8Z"
            fill="url(#greenVerifyBadgeGrad)"
            stroke="url(#greenVerifyBadgeHighlight)"
            strokeWidth="0.8"
          />

          {/* Crisp White Bold Checkmark */}
          <path
            d="M7.5 12.8L10.5 15.8L16.5 9.2"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {showLabel && (
        <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-300/80 shadow-2xs font-sans tracking-wide uppercase shrink-0">
          {label}
        </span>
      )}
    </span>
  );
};
