import React, { useEffect } from 'react';
import { useUIStore } from '../store/ui.store';

// Sonidos generados con Web Audio API (sin archivos externos)
const playTone = (freq: number, type: OscillatorType, duration: number) => {
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
};

export const ScanSound: React.FC = () => {
  const { scanSound, clearScanSound } = useUIStore();

  useEffect(() => {
    if (!scanSound) return;

    switch (scanSound) {
      case 'success':
        playTone(880, 'sine', 0.15);
        setTimeout(() => playTone(1100, 'sine', 0.2), 100);
        break;
      case 'error':
        playTone(200, 'sawtooth', 0.3);
        setTimeout(() => playTone(150, 'sawtooth', 0.3), 150);
        break;
      case 'warning':
        playTone(600, 'square', 0.2);
        setTimeout(() => playTone(500, 'square', 0.2), 150);
        break;
    }

    const timer = setTimeout(clearScanSound, 500);
    return () => clearTimeout(timer);
  }, [scanSound, clearScanSound]);

  return null;
};
