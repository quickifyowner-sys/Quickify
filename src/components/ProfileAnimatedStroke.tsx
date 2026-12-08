import React from 'react';

interface ProfileAvatarStrokeProps {
  color?: string;
  glowColor?: string;
  strokeWidth?: number;
  showTrack?: boolean;
  className?: string;
}

/**
 * 🌟 Razor-thin Golden Full Circuit Animated Stroke for Profile Avatar
 * যেই জায়গা থেকে শুরু হবে সেই জায়গায় এসে শেষ হবে (Full 360° Circuit Loop)
 * Prestigious metallic golden color (#F59E0B / Gold gradient) with crisp precision.
 */
export const ProfileAvatarStroke: React.FC<ProfileAvatarStrokeProps> = ({
  color = '#F59E0B',
  glowColor = 'rgba(245, 158, 11, 0.55)',
  strokeWidth = 0.4,
  showTrack = false,
  className = '',
}) => {
  const isGolden = color === '#F59E0B' || color === 'gold' || color === 'golden';
  const effectiveStroke = isGolden ? 'url(#profileAvatarGoldGradient)' : color;

  return (
    <svg
      viewBox="0 0 100 100"
      className={`absolute -inset-[0.5px] w-[calc(100%+1px)] h-[calc(100%+1px)] pointer-events-none rounded-full z-20 overflow-visible -rotate-90 origin-center ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="profileAvatarGoldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="35%" stopColor="#FCD34D" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Optional subtle hairline background track */}
      {showTrack && (
        <circle
          cx="50"
          cy="50"
          r="49"
          fill="none"
          stroke={effectiveStroke}
          strokeWidth={0.2}
          strokeOpacity={0.2}
        />
      )}
      {/* Razor-thin Golden Circuit Stroke: Starts at top, draws around, finishes at exact start point */}
      <circle
        cx="50"
        cy="50"
        r="49"
        pathLength={100}
        fill="none"
        stroke={effectiveStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        style={{
          strokeDasharray: '100 100',
          animation: 'profileStrokeFullCircuit 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite',
          filter: `drop-shadow(0 0 0.5px ${glowColor})`,
        }}
      />
    </svg>
  );
};

interface ProfileBoxStrokeProps {
  color?: string;
  glowColor?: string;
  strokeWidth?: number;
  rx?: number;
  className?: string;
}

/**
 * 🌟 Ultra-thin Continuous Single Animated Stroke for Profile Box / Pill Button (সব সময় এনিমেটেড)
 * Runs continuously 24/7 without stopping or pausing.
 * Extremely thin (0.8px) hairline stroke.
 */
export const ProfileBoxStroke: React.FC<ProfileBoxStrokeProps> = ({
  color = '#2563eb',
  glowColor = 'rgba(37, 99, 235, 0.4)',
  strokeWidth = 0.8,
  rx = 11,
  className = '',
}) => {
  return (
    <svg
      className={`absolute inset-0 w-full h-full pointer-events-none rounded-[inherit] z-10 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <rect
        x="0.5"
        y="0.5"
        width="calc(100% - 1px)"
        height="calc(100% - 1px)"
        rx={rx}
        pathLength={100}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        style={{
          strokeDasharray: '36 64',
          animation: 'profileStrokeContinuousSpin 2.4s linear infinite',
          filter: `drop-shadow(0 0 0.8px ${glowColor})`,
        }}
      />
    </svg>
  );
};
