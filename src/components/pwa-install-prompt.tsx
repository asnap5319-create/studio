
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Download, X, Sparkles } from 'lucide-react';

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff3366" />
          <stop offset="100%" stopColor="#ff6b6b" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="128" fill="url(#logoGradient)" />
      <path 
        d="M150 400 L256 100 L362 400 M210 320 L302 320" 
        stroke="white" 
        stroke-width="60" 
        fill="none" 
        stroke-linecap="round" 
        stroke-linejoin="round"
      />
      <circle cx="390" cy="120" r="40" fill="white" />
    </svg>
  );
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const isStandalone = typeof window !== 'undefined' && 
        (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone);
      if (!isStandalone) {
        setTimeout(() => setIsVisible(true), 5000);
      }
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-[100] animate-in slide-in-from-bottom-10 duration-700 max-w-lg mx-auto">
      <div className="bg-background/95 border border-white/10 p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 shrink-0">
             <Logo className="w-full h-full" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white uppercase italic">Install A.snap</h4>
            <p className="text-[10px] text-muted-foreground uppercase font-bold">Premium Video Feed</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <Button onClick={() => deferredPrompt?.prompt()} className="h-10 bg-primary text-white font-black uppercase text-[10px] rounded-xl">
                Install
            </Button>
            <button onClick={() => setIsVisible(false)} className="p-1 text-muted-foreground"><X size={20} /></button>
        </div>
      </div>
    </div>
  );
}
