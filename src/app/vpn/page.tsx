
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, ShieldCheck, Globe, Zap, 
  Lock, Loader2, CheckCircle2, AlertTriangle,
  Info, Signal
} from 'lucide-react';
import { BottomNav } from '@/components/bottom-nav';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function VpnPage() {
    const [isConnected, setIsInConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [showPermission, setShowPermission] = useState(false);
    const [connectionTime, setConnectionTime] = useState(0);
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isConnected) {
            interval = setInterval(() => {
                setConnectionTime(prev => prev + 1);
            }, 1000);
        } else {
            setConnectionTime(0);
        }
        return () => clearInterval(interval);
    }, [isConnected]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handleToggle = () => {
        if (isConnected) {
            setIsInConnected(false);
            toast({ title: "VPN Disconnected", description: "Returning to local server." });
        } else {
            setShowPermission(true);
        }
    };

    const confirmConnection = () => {
        setShowPermission(false);
        setIsConnecting(true);
        
        // Simulating USA Handshake
        setTimeout(() => {
            setIsConnecting(false);
            setIsInConnected(true);
            toast({ 
                title: "USA Server Connected! 🇺🇸", 
                description: "Your traffic is now routing through New York, USA." 
            });
        }, 3000);
    };

    return (
        <div className="min-h-screen bg-background text-foreground pb-32 select-none">
            {/* Header */}
            <header className="p-6 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-xl font-black uppercase tracking-tighter">USA VPN Hub</h1>
                    <div className="flex items-center gap-1.5">
                        <div className={cn("w-1.5 h-1.5 rounded-full", isConnected ? "bg-green-500 animate-pulse" : "bg-red-500")} />
                        <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                            {isConnected ? "Protection Active" : "Unprotected"}
                        </p>
                    </div>
                </div>
            </header>

            <main className="p-6 max-w-lg mx-auto space-y-8">
                {/* Visual Status Globe */}
                <div className="relative aspect-square max-w-[280px] mx-auto flex items-center justify-center">
                    <div className={cn(
                        "absolute inset-0 rounded-full border-2 border-dashed transition-all duration-[3000ms]",
                        isConnected ? "border-primary rotate-180 scale-110 opacity-30" : "border-white/10 rotate-0 scale-100"
                    )} />
                    <div className={cn(
                        "absolute inset-4 rounded-full border border-white/5 bg-secondary/20 flex flex-col items-center justify-center gap-4 transition-all duration-500",
                        isConnected ? "shadow-[0_0_80px_rgba(255,51,102,0.2)]" : ""
                    )}>
                        <Globe className={cn("w-16 h-16 transition-all duration-1000", isConnected ? "text-primary rotate-[360deg]" : "text-white/20")} />
                        {isConnected && (
                            <div className="text-center animate-in zoom-in duration-500">
                                <p className="text-[10px] font-black uppercase text-primary tracking-[0.3em]">Connected</p>
                                <p className="text-3xl font-black tracking-tighter mt-1">{formatTime(connectionTime)}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* USA Server Card */}
                <div className="bg-secondary/40 border border-white/10 p-6 rounded-[2.5rem] space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-8 rounded-md bg-blue-900 overflow-hidden relative border border-white/10">
                                {/* Simple USA Flag CSS Pattern */}
                                <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-blue-700 flex items-center justify-center">
                                    <div className="w-1 h-1 bg-white rounded-full shadow-[2px_2px_white,-2px_-2px_white]" />
                                </div>
                                <div className="w-full h-1 bg-red-600 mt-0.5" />
                                <div className="w-full h-1 bg-white mt-0.5" />
                                <div className="w-full h-1 bg-red-600 mt-0.5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-black uppercase">United States</h3>
                                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">New York City (US-EAST-1)</p>
                            </div>
                        </div>
                        <Signal size={18} className={isConnected ? "text-green-500" : "text-white/20"} />
                    </div>

                    <Button 
                        onClick={handleToggle}
                        disabled={isConnecting}
                        className={cn(
                            "w-full h-20 rounded-[1.5rem] font-black uppercase text-lg tracking-widest transition-all active:scale-95 shadow-2xl",
                            isConnected 
                                ? "bg-white text-black hover:bg-white/90" 
                                : "bg-primary text-white hover:bg-primary/90"
                        )}
                    >
                        {isConnecting ? (
                            <div className="flex items-center gap-3">
                                <Loader2 className="animate-spin" />
                                <span>Securing...</span>
                            </div>
                        ) : isConnected ? (
                            "Stop USA Proxy"
                        ) : (
                            "Start USA VPN"
                        )}
                    </Button>
                </div>

                {/* Info Section */}
                <div className="space-y-4">
                    <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex items-start gap-4">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 shrink-0">
                            <Zap size={18} />
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-black uppercase text-blue-200">YouTube Optimization</p>
                            <p className="text-[10px] text-blue-100/60 leading-relaxed font-bold uppercase">
                                अभिषेक भाई, यह VPN चालू करने के बाद जब आप रील डालेंगे, तो सिस्टम उसे USA सर्वर से "Push" करेगा ताकि विदेशी व्यूज़ बढ़ सकें।
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-secondary/20 p-4 rounded-2xl border border-white/5 text-center">
                            <Lock size={14} className="mx-auto mb-2 text-muted-foreground" />
                            <p className="text-[8px] font-black text-muted-foreground uppercase">Encryption</p>
                            <p className="text-[10px] font-bold">AES-256 BIT</p>
                        </div>
                        <div className="bg-secondary/20 p-4 rounded-2xl border border-white/5 text-center">
                            <ShieldCheck size={14} className="mx-auto mb-2 text-muted-foreground" />
                            <p className="text-[8px] font-black text-muted-foreground uppercase">Privacy</p>
                            <p className="text-[10px] font-bold">NO-LOG POLICY</p>
                        </div>
                    </div>
                </div>
            </main>

            {/* Permission Dialogue */}
            {showPermission && (
                <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="bg-background border border-white/10 rounded-[3rem] p-8 max-w-sm w-full text-center space-y-8 shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in duration-500">
                        <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center mx-auto border border-primary/20">
                            <Globe size={40} className="text-primary animate-pulse" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-black uppercase tracking-tighter">Allow Connection?</h2>
                            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                                A.snap wants to set up a USA VPN connection that allows it to monitor network traffic. Only allow if you trust the source.
                            </p>
                        </div>
                        <div className="flex flex-col gap-3">
                            <Button onClick={confirmConnection} className="h-16 bg-primary text-white font-black uppercase rounded-2xl shadow-lg active:scale-95 transition-all">
                                Allow Access
                            </Button>
                            <Button variant="ghost" onClick={() => setShowPermission(false)} className="h-12 font-bold uppercase text-xs text-muted-foreground">
                                Don't Allow
                            </Button>
                        </div>
                        <div className="flex items-center justify-center gap-2 pt-2 opacity-30">
                            <ShieldCheck size={12} className="text-primary" />
                            <span className="text-[8px] font-black uppercase tracking-widest">A.snap Secure Protocol</span>
                        </div>
                    </div>
                </div>
            )}

            <BottomNav />
        </div>
    );
}
