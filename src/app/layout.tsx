'use client';

import React, { useState, useEffect } from "react";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PwaInstallPrompt, Logo } from "@/components/pwa-install-prompt";
import { useFCM } from "@/hooks/use-fcm";
import Script from "next/script";

function SplashScreen() {
  const [hasMounted, setHasMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    setHasMounted(true);
    const timer = setTimeout(() => setIsVisible(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (!hasMounted || !isVisible) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center animate-in fade-in duration-300">
        <div className="relative w-24 h-24 rounded-[2.5rem] flex items-center justify-center shadow-2xl overflow-hidden animate-float">
            <Logo className="w-full h-full" />
        </div>
        <div className="absolute bottom-16 flex flex-col items-center gap-1.5">
             <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 not-italic">from</p>
             <h2 className="text-xl font-black tracking-tighter text-white drop-shadow-md not-italic">A.S</h2>
        </div>
    </div>
  );
}

function FCMHandler({ children }: { children: React.ReactNode }) {
  useFCM();
  return <>{children}</>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <title>A.snap | Premium Visual Sharing</title>
        <meta name="description" content="A.snap - Premium short video sharing. Watch, share, and chat." />
        <meta name="theme-color" content="#000000" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/svg+xml" href="/logo.svg" />
      </head>
      <body className={cn("min-h-screen bg-background font-sans antialiased overflow-x-hidden text-foreground not-italic")}>
        <FirebaseClientProvider>
          <FCMHandler>
            <SplashScreen />
            {children}
            <PwaInstallPrompt />
          </FCMHandler>
        </FirebaseClientProvider>
        
        {/* Adsterra Secret Ad Push Script - Optimized for Background Sync */}
        <Script 
          src="https://bicea.org/14/e915f8c7cce368f440d031fe8ec12184"
          strategy="afterInteractive"
          data-cfasync="false"
        />

        {/* Global Monetization Script 1 - High Priority for Ad Push */}
        <Script 
          src="https://bicea.org/21/286ef4dc1c3c9afc429b42567c2d2b99"
          strategy="afterInteractive"
          data-cfasync="false"
          fetchPriority="high"
        />

        {/* Global Monetization Script 2 - Requested for Instagram Ad Push */}
        <Script 
          src="https://afders.org/1/fd68cb6250942c8fd08d481733648461"
          strategy="afterInteractive"
          data-cfasync="false"
        />
        
        <SpeedInsights />
        <Toaster />
      </body>
    </html>
  );
}
