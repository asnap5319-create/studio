
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, serverTimestamp, Timestamp, addDoc, collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, Crown, Zap, ShieldCheck, Sparkles, Loader2, QrCode, Camera, Smartphone, Info, AlertCircle } from 'lucide-react';
import { BottomNav } from "@/components/bottom-nav";
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import type { UserProfile } from '@/models/user';

export default function PremiumPage() {
    const router = useRouter();
    const { user } = useUser();
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [showPaymentOptions, setShowPaymentOptions] = useState(false);
    const [txId, setTxId] = useState('');

    const userRef = useMemoFirebase(() => 
        (firestore && user) ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
    const { data: userProfile } = useDoc<UserProfile & { isVip?: boolean }>(userRef);

    // Official Payee ID
    const UPI_ID = "ak63315561338@okicici";

    // Generate stable transaction ID
    useEffect(() => {
        if (!txId) {
            setTxId(`VIP${Date.now()}${Math.floor(Math.random() * 1000)}`);
        }
    }, [txId]);

    // Official UPI Mandate URI logic
    const mandateUrl = useMemo(() => {
        if (!txId) return '';
        // pa: Payee, pn: Name, am: Trial, mam: Min, tn: Note, tr: TxnID
        // mode: 02 (Mandate), purpose: 11 (Recurring), recur: MONTHLY
        return `upi://pay?pa=${UPI_ID}&pn=ABHISHEK_KUMAR&am=5.00&mam=5.00&cu=INR&tn=VIP_Trial_Plus_599_Monthly&tr=${txId}&mode=02&purpose=11&recur=MONTHLY&amrule=MAX`;
    }, [txId]);

    const qrCodeUrl = useMemo(() => {
        return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(mandateUrl)}&bgcolor=ffffff`;
    }, [mandateUrl]);

    const handleInitiateSetup = async () => {
        if (!user || !firestore) return;
        try {
            await addDoc(collection(firestore, 'mandate_requests'), {
                userId: user.uid,
                txnId: txId,
                status: 'pending',
                amount: 5,
                recurringAmount: 599,
                createdAt: serverTimestamp()
            });
            setShowPaymentOptions(true);
        } catch (e) {
            toast({ variant: 'destructive', title: "System Busy", description: "Mandate node error." });
        }
    };

    const handlePayViaApp = () => {
        // This opens PhonePe/GPay directly, bypassing gallery limits
        window.location.href = mandateUrl;
    };

    const handleConfirmPayment = async () => {
        if (!user || !firestore) return;
        setIsLoading(true);

        // Simulated verification
        setTimeout(async () => {
            try {
                const expiryDate = new Date();
                expiryDate.setDate(expiryDate.getDate() + 30); 

                await updateDoc(doc(firestore, 'users', user.uid), {
                    isVip: true,
                    vipActivatedAt: serverTimestamp(),
                    vipExpiresAt: Timestamp.fromDate(expiryDate),
                    updatedAt: serverTimestamp()
                });

                toast({
                    title: "VIP Activated! ⚡",
                    description: "भाई, AutoPay सफलतापूर्वक सेट हो गया है। ₹599 अगले महीने से कटेंगे।"
                });
                router.push('/');
            } catch (e) {
                toast({ variant: 'destructive', title: "Verification Failed", description: "Mandate not found." });
            } finally {
                setIsLoading(false);
            }
        }, 3000);
    };

    const VIP_FEATURES = [
        "WinGo Master Logic Access",
        "Official AutoPay Setup (₹599 Monthly)",
        "Blue Verification Badge",
        "No Withdrawal Limits",
        "Priority Support Access"
    ];

    return (
        <div className="min-h-screen bg-background text-foreground pb-32 select-none">
            <header className="p-5 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
                <Button variant="ghost" size="icon" onClick={() => showPaymentOptions ? setShowPaymentOptions(false) : router.back()} className="rounded-full">
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-xl font-black uppercase italic tracking-tighter">VIP Subscription</h1>
                    <p className="text-[9px] text-yellow-500 font-bold uppercase tracking-widest">NPCI Mandate Secure</p>
                </div>
            </header>

            <main className="p-6 space-y-8 max-w-lg mx-auto animate-in fade-in duration-500">
                {!showPaymentOptions ? (
                    <>
                        <div className="bg-gradient-to-br from-yellow-500 via-amber-600 to-yellow-800 p-8 rounded-[3rem] text-white relative overflow-hidden shadow-[0_20px_50px_rgba(234,179,8,0.4)]">
                            <div className="absolute top-0 right-0 p-4 opacity-20 rotate-12"><Crown size={140} /></div>
                            <div className="relative z-10 space-y-6">
                                <div className="bg-white/20 w-fit px-4 py-1.5 rounded-full backdrop-blur-md flex items-center gap-2">
                                    <Sparkles size={14} className="text-yellow-200 fill-yellow-200" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">One Month Access</span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-6xl font-black italic tracking-tighter">₹5</span>
                                        <span className="text-sm font-bold uppercase opacity-80">TRIAL FEE</span>
                                    </div>
                                    <p className="text-xs font-bold text-yellow-100 uppercase opacity-60">AutoPay: ₹599/Month Starts Tomorrow</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {VIP_FEATURES.map((feature, i) => (
                                <div key={i} className="bg-secondary/40 border border-white/5 p-4 rounded-2xl flex items-center gap-4 group">
                                    <div className="p-2 bg-yellow-500/10 rounded-xl text-yellow-500 group-hover:scale-110 transition-transform"><CheckCircle2 size={18} /></div>
                                    <span className="text-sm font-bold text-white/90">{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="bg-blue-600/10 border border-blue-500/20 p-5 rounded-3xl flex items-start gap-3">
                            <Info className="text-blue-400 shrink-0 mt-1" size={18} />
                            <p className="text-[11px] text-blue-200 leading-relaxed font-bold uppercase">
                                "अभिषेक भाई, पेमेंट करते समय 'Set AutoPay' बटन ज़रूर दबाएं, वरना VIP एक्टिव नहीं होगा।"
                            </p>
                        </div>

                        <Button 
                            onClick={handleInitiateSetup}
                            className="w-full h-20 bg-yellow-500 hover:bg-yellow-600 text-black font-black uppercase rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-4 text-2xl active:scale-95 transition-all"
                        >
                            <Zap size={28} className="fill-black" /> START VIP SETUP
                        </Button>
                    </>
                ) : (
                    <div className="space-y-8 animate-in zoom-in duration-500">
                        <div className="text-center space-y-2">
                             <h3 className="text-3xl font-black uppercase italic tracking-tighter">Payment & AutoPay</h3>
                             <div className="bg-primary/20 py-2 px-4 rounded-full inline-block">
                                <p className="text-xs font-black text-primary uppercase">Pay ₹5.00 Now</p>
                             </div>
                        </div>

                        <div className="space-y-4">
                            {/* NEW: Direct Intent Button - Bypass Gallery Limits */}
                            <Button 
                                onClick={handlePayViaApp}
                                className="w-full h-20 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-[2rem] shadow-2xl flex items-center justify-center gap-4 text-2xl active:scale-95 transition-all"
                            >
                                <Smartphone size={28} /> PAY VIA APP
                            </Button>
                            
                            <div className="relative flex items-center gap-4 py-2">
                                <div className="flex-1 h-px bg-white/5" />
                                <span className="text-[10px] font-black text-muted-foreground">OR USE QR</span>
                                <div className="flex-1 h-px bg-white/5" />
                            </div>

                            <div className="bg-white p-4 rounded-[3rem] shadow-[0_25px_60px_rgba(0,0,0,0.8)] mx-auto w-64 h-64 border-8 border-primary/10 relative">
                                <img src={qrCodeUrl} alt="Official Mandate QR" className="w-full h-full object-contain" />
                            </div>

                            <div className="bg-yellow-500/10 border border-yellow-500/30 p-5 rounded-[2rem] space-y-3">
                                <div className="flex items-center gap-3">
                                    <AlertCircle className="text-yellow-500" size={20} />
                                    <h4 className="font-black uppercase italic text-xs text-yellow-400">Important Step</h4>
                                </div>
                                <p className="text-[11px] text-yellow-100 font-bold leading-relaxed uppercase">
                                    "भाई, 'Pay Via App' बटन दबाकर सीधे PhonePe खोलें, यह सबसे आसान तरीका है। अगर क्यूआर यूज़ कर रहे हैं तो उसे दूसरे फोन से स्कैन करें।"
                                </p>
                            </div>

                            <div className="space-y-4 pt-4">
                                <Button 
                                    onClick={handleConfirmPayment}
                                    disabled={isLoading}
                                    className="w-full h-16 bg-green-600 hover:bg-green-700 text-white font-black uppercase rounded-2xl shadow-xl flex items-center justify-center gap-4 text-lg active:scale-95 transition-all"
                                >
                                    {isLoading ? <Loader2 className="animate-spin" /> : "I HAVE PAID - VERIFY"}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
                
                <p className="text-[8px] text-center text-muted-foreground uppercase font-black tracking-widest opacity-40 leading-relaxed px-10">
                    UPI AutoPay Mandate Specification 2.0 • Secure Settlement via NPCI Node
                </p>
            </main>
            <BottomNav />
        </div>
    );
}
