import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Music, Play } from 'lucide-react';

interface WelcomeMusicPlayerProps {
  audioUrl?: string;
  enabled?: boolean;
  embedded?: boolean;
  isHomePage?: boolean;
}

const DEFAULT_WELCOME_AUDIO = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';
const WELCOME_AUDIO_VOLUME = 0.3; // Always play at 30% volume

// Shared singleton audio state to prevent audio duplication or restarting across components
let globalAudio: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;
let globalIsPlaying = false;
let globalIsMuted = false;

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

/**
 * Instantly stop/pause the welcome tune when navigating away to another page or opening a modal
 */
export function stopWelcomeMusic() {
  if (globalAudio) {
    try {
      globalAudio.pause();
    } catch {
      // ignore
    }
  }
  globalIsPlaying = false;
  globalIsMuted = true;
  notify();
}

export function pauseWelcomeMusic() {
  stopWelcomeMusic();
}

export const WelcomeMusicPlayer: React.FC<WelcomeMusicPlayerProps> = ({
  audioUrl,
  enabled = true,
  embedded = false,
  isHomePage = true,
}) => {
  const [isPlaying, setIsPlaying] = useState(globalIsPlaying);
  const [isMuted, setIsMuted] = useState(globalIsMuted);

  const activeAudioUrl = (audioUrl && audioUrl.trim()) ? audioUrl.trim() : DEFAULT_WELCOME_AUDIO;
  const isAudioEnabled = enabled !== false;

  useEffect(() => {
    const handleChange = () => {
      setIsPlaying(globalIsPlaying);
      setIsMuted(globalIsMuted);
    };
    listeners.add(handleChange);
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  // Initialize or update audio playback
  useEffect(() => {
    if (!isAudioEnabled) {
      if (globalAudio) {
        globalAudio.pause();
        globalAudio = null;
        currentAudioUrl = null;
      }
      globalIsPlaying = false;
      notify();
      return;
    }

    if (!isHomePage) {
      // If not on homepage, immediately pause audio
      if (globalAudio && !globalAudio.paused) {
        globalAudio.pause();
      }
      globalIsPlaying = false;
      globalIsMuted = true;
      notify();
      return;
    }

    if (!globalAudio || currentAudioUrl !== activeAudioUrl) {
      if (globalAudio) {
        globalAudio.pause();
      }
      const audio = new Audio(activeAudioUrl);
      globalAudio = audio;
      currentAudioUrl = activeAudioUrl;
      audio.loop = true;
      audio.muted = false;
      audio.volume = WELCOME_AUDIO_VOLUME;

      const startAudio = () => {
        if (!globalAudio) return;
        globalAudio
          .play()
          .then(() => {
            globalIsPlaying = true;
            globalIsMuted = false;
            notify();
          })
          .catch((err) => {
            console.warn('Welcome audio autoplay waiting for user interaction:', err);
            globalIsPlaying = false;
            notify();

            // Explicit user gesture listeners (click, touch, key down) to start audio on interaction
            const handleInteraction = () => {
              if (globalAudio) {
                globalAudio.muted = false;
                globalAudio.volume = WELCOME_AUDIO_VOLUME;
                globalAudio
                  .play()
                  .then(() => {
                    globalIsPlaying = true;
                    globalIsMuted = false;
                    notify();
                    cleanup();
                  })
                  .catch(() => {});
              }
            };

            const cleanup = () => {
              window.removeEventListener('click', handleInteraction);
              window.removeEventListener('touchstart', handleInteraction);
              window.removeEventListener('pointerdown', handleInteraction);
              window.removeEventListener('keydown', handleInteraction);
            };

            window.addEventListener('click', handleInteraction, { passive: true });
            window.addEventListener('touchstart', handleInteraction, { passive: true });
            window.addEventListener('pointerdown', handleInteraction, { passive: true });
            window.addEventListener('keydown', handleInteraction, { passive: true });
          });
      };

      startAudio();
    }
  }, [activeAudioUrl, isAudioEnabled, isHomePage]);

  // Immediately stop welcome tune if user leaves the page or navigates to another page/modal
  useEffect(() => {
    if (!isHomePage) {
      if (globalAudio) {
        try {
          globalAudio.pause();
        } catch {
          // ignore
        }
      }
      globalIsPlaying = false;
      globalIsMuted = true;
      notify();
    }
  }, [isHomePage]);

  // Pause audio when browser tab is switched or page is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && globalAudio && !globalAudio.paused) {
        globalAudio.pause();
        globalIsPlaying = false;
        globalIsMuted = true;
        notify();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const togglePlayMute = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }

    if (!globalAudio) {
      const audio = new Audio(activeAudioUrl);
      globalAudio = audio;
      currentAudioUrl = activeAudioUrl;
      audio.loop = true;
      audio.muted = false;
      audio.volume = WELCOME_AUDIO_VOLUME;
    }

    if (globalIsPlaying && !globalIsMuted) {
      globalAudio.pause();
      globalIsPlaying = false;
      globalIsMuted = true;
    } else {
      globalAudio.muted = false;
      globalAudio.volume = WELCOME_AUDIO_VOLUME;
      globalAudio
        .play()
        .then(() => {
          globalIsPlaying = true;
          globalIsMuted = false;
          notify();
        })
        .catch((err) => {
          console.warn('Manual playback play failed:', err);
        });
    }
    notify();
  };

  if (!isAudioEnabled) return null;

  if (embedded) {
    return (
      <button
        onClick={togglePlayMute}
        type="button"
        className={`w-full min-h-[54px] bg-blue-950/70 hover:bg-blue-900/90 border border-blue-700/60 p-2.5 rounded-2xl flex items-center gap-2.5 text-white transition-all duration-300 shadow-md group hover:-translate-y-0.5 cursor-pointer text-left overflow-hidden select-none ${
          isPlaying && !isMuted
            ? 'hover:border-emerald-400 hover:shadow-emerald-500/20'
            : 'hover:border-amber-400 hover:shadow-amber-500/20'
        }`}
        title={isPlaying && !isMuted ? 'মিউজিক বন্ধ করতে ক্লিক করুন' : 'মিউজিক চালু করতে ক্লিক করুন'}
      >
        {/* Icon Container matching Social Media cards */}
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-md transition-transform duration-300 group-hover:scale-110 border ${
            isPlaying && !isMuted
              ? 'bg-gradient-to-tr from-emerald-600 via-[#25D366] to-teal-400 text-white shadow-emerald-600/30 border-emerald-400/30'
              : 'bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 text-slate-950 shadow-amber-600/30 border-amber-300/40'
          }`}
        >
          {isPlaying && !isMuted ? (
            <Volume2 className="w-4 h-4 text-white animate-pulse" />
          ) : (
            <Play className="w-4 h-4 text-slate-950 fill-current ml-0.5" />
          )}
        </div>

        {/* Text Details */}
        <div className="flex flex-col min-w-0">
          <span
            className={`font-extrabold text-[12px] transition-colors truncate ${
              isPlaying && !isMuted ? 'text-emerald-300' : 'text-white group-hover:text-amber-300'
            }`}
          >
            Welcome Tune
          </span>
          <span className="text-[9px] font-medium text-blue-200/80 truncate">
            {isPlaying && !isMuted ? 'সাউন্ড চালু আছে (৩০%)' : 'ওয়েলকাম টিউন চালু করুন'}
          </span>
        </div>

        {/* Live Equalizer or Sparkle Indicator on right */}
        {isPlaying && !isMuted ? (
          <div className="flex items-end gap-0.5 h-3.5 ml-auto pl-1 shrink-0">
            <span className="w-0.5 bg-emerald-400 rounded-full h-full animate-[bounce_1s_infinite_100ms]" />
            <span className="w-0.5 bg-emerald-400 rounded-full h-2/3 animate-[bounce_1s_infinite_300ms]" />
            <span className="w-0.5 bg-emerald-400 rounded-full h-full animate-[bounce_1s_infinite_200ms]" />
          </div>
        ) : (
          <Music className="w-3.5 h-3.5 ml-auto text-amber-300 group-hover:rotate-12 transition-transform shrink-0" />
        )}
      </button>
    );
  }

  // Hide floating music pop-up button completely
  return null;
};

