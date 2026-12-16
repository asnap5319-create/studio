'use client';

import React, { useState, useEffect } from "react";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { FirebaseClientProvider } from "@/firebase/client-provider";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PwaInstallPrompt, Logo } from "@/components/pwa-install-prompt";
import { useFCM } from "@/hooks/use-fcm";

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
        <div className="relative w-24 h-24 rounded-[2.5rem] flex items-center justify-center shadow-2xl overflow-hidden">
            <Logo className="w-full h-full" />
        </div>
        <div className="absolute bottom-16 flex flex-col items-center gap-1.5">
             <p className="text-[10px] font-black uppercase tracking-[0.5em] text-white/30 not-italic">from</p>
             <h2 className="text-xl font-black tracking-tighter text-white drop-shadow-md not-italic uppercase">Hot Video</h2>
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
        <title>Hot Video | Premium short video sharing</title>
        <meta name="description" content="Official platform for short video creators. Watch, share, and earn." />
        <meta name="theme-color" content="#000000" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/svg+xml" href="/logo.svg" />
        <meta name="google-site-verification" content="google-search-console-key-here" />
        <script data-cfasync="false" src="https://bauval.org/14/5d91002dba0b08649da8b83d1867382e"></script>
      </head>
      <body className={cn("min-h-screen bg-black font-sans antialiased overflow-x-hidden text-foreground not-italic")}>
        <FirebaseClientProvider>
          <FCMHandler>
            <SplashScreen />
            {children}
            <PwaInstallPrompt />
          </FCMHandler>
        </FirebaseClientProvider>
        
        <SpeedInsights />
        <Toaster />
      </body>
    </html>
  );
}
