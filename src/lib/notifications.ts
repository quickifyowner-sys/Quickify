// Helper utilities for audio chime and push notifications
import { getSettings } from '../services/storage';

let activeNotificationAudio: HTMLAudioElement | null = null;
let activeNotificationTimeout: NodeJS.Timeout | null = null;

export const stopOrderNotificationSound = () => {
  if (activeNotificationAudio) {
    try {
      activeNotificationAudio.pause();
      activeNotificationAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeNotificationAudio = null;
  }
  if (activeNotificationTimeout) {
    clearTimeout(activeNotificationTimeout);
    activeNotificationTimeout = null;
  }
};

export const playOrderNotificationSound = (
  audioUrl?: string,
  durationSeconds: number = 6,
  enabled: boolean = true
) => {
  if (enabled === false) return;

  // Stop any active notification sound first
  stopOrderNotificationSound();

  const durationMs = Math.max(3000, Math.min(15000, (durationSeconds || 6) * 1000));

  if (audioUrl) {
    try {
      const audio = new Audio(audioUrl);
      audio.loop = true;
      activeNotificationAudio = audio;

      audio.play().then(() => {
        activeNotificationTimeout = setTimeout(() => {
          stopOrderNotificationSound();
        }, durationMs);
      }).catch((err) => {
        console.warn('Custom admin order audio failed or blocked, playing synth chime:', err);
        playSynthChime(durationMs);
      });
      return;
    } catch (err) {
      console.warn('Audio play error:', err);
    }
  }

  playSynthChime(durationMs);
};

const playSynthChime = (durationMs: number) => {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    const startTime = ctx.currentTime;
    const interval = 0.3; // repeat every 300ms
    const totalRepeats = Math.floor(durationMs / 1000 / interval);

    for (let i = 0; i < totalRepeats; i++) {
      const noteFreq = notes[i % notes.length];
      const start = i * interval;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(noteFreq, startTime + start);

      gain.gain.setValueAtTime(0.01, startTime + start);
      gain.gain.linearRampToValueAtTime(0.35, startTime + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + start + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime + start);
      osc.stop(startTime + start + 0.25);
    }
  } catch (err) {
    console.log('Audio chime error or muted:', err);
  }
};

export const requestBrowserNotificationPermission = async (): Promise<boolean> => {
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      try {
        const result = await Notification.requestPermission();
        return result === 'granted';
      } catch (err) {
        console.log('Error requesting notification permission:', err);
      }
    }
  }
  return false;
};

export const sendBrowserNotification = (title: string, body: string, onClickUrl?: string, customIcon?: string) => {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const currentLogo = customIcon || getSettings()?.logoUrl || '/quickify_logo.svg';
      const notif = new Notification(title, {
        body,
        icon: currentLogo,
        badge: currentLogo,
        tag: 'new-order-' + Date.now(),
        requireInteraction: true,
      });

      if (onClickUrl) {
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      }
    } catch (err) {
      console.log('Browser notification launch error:', err);
    }
  }
};
