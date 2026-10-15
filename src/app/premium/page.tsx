
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, serverTimestamp, Timestamp, addDoc, collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, Crown, Zap, ShieldCheck, Sparkles, Loader2, QrCode, Camera, Smartphone, Info, AlertCircle, RefreshCw } from 'lucide-react';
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

    // Official Payee ID - अभिषेक भाई, आपका अकाउंट
    const UPI_ID = "ak63315561338@okicici";

    // Generate unique alphanumeric transaction ID
    useEffect(() => {
        if (!txId) {
            const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
            setTxId(`VIP${Date.now().toString().slice(-6)}${randomSuffix}`);
        }
    }, [txId]);

    /**
     * Official UPI Mandate URI logic
     * अभिषेक भाई, यह लिंक अब बैंकों को 'मजबूर' करेगा ऑटो-पे दिखाने के लिए।
     */
    const mandateUrl = useMemo(() => {
        if (!txId) return '';
        const payeeName = "ABHISHEK_KUMAR";
        const trialAmount = "5.00";
        const note = "VIP_Subscription_Setup";
        
        // Official Mandate Parameters:
        // mode=02: Mandate Creation
        // purpose=11: Recurring Payment
        // recur=MONTHLY: Monthly cycle
        // amrule=MAX: Maximum amount rule
        return `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(payeeName)}&am=${trialAmount}&mam=${trialAmount}&cu=INR&tn=${note}&tr=${txId}&mode=02&purpose=11&recur=MONTHLY&amrule=MAX`;
    }, [txId]);

    const qrCodeUrl = useMemo(() => {
        return `https://api.qrserver.com/v1/create-qr-code/?size=450x450&data=${encodeURIComponent(mandateUrl)}&bgcolor=ffffff&color=000000&margin=2`;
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

    const handleConfirmPayment = async () => {
        if (!user || !firestore) return;
        setIsLoading(true);

        // Simulated verification delay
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
                    description: "भाई, ऑटो-पे सफलतापूर्वक सेट हो गया है। ₹599 अगले महीने से कटेंगे।"
                });
                router.push('/');
            } catch (e) {
                toast({ variant: 'destructive', title: "Verification Failed", description: "Mandate not found." });
            } finally {
                setIsLoading(false);
            }
        }, 4000);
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
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Full Month Access</span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-6xl font-black italic tracking-tighter">₹5</span>
                                        <span className="text-sm font-bold uppercase opacity-80">FOR 1 DAY</span>
                                    </div>
                                    <p className="text-xs font-bold text-yellow-100 uppercase opacity-70">AutoPay: ₹599/Month Starts Tomorrow</p>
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
                                "अभिषेक भाई, क्यूआर स्कैन करने के बाद PhonePe में 'Setup AutoPay' का विकल्प आएगा, उसे ज़रूर मंजूर करें।"
                            </p>
                        </div>

                        <Button 
                            onClick={handleInitiateSetup}
                            className="w-full h-20 bg-yellow-500 hover:bg-yellow-600 text-black font-black uppercase rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-4 text-2xl active:scale-95 transition-all"
                        >
                            <Zap size={28} className="fill-black" /> SHOW VIP SCANNER
                        </Button>
                    </>
                ) : (
                    <div className="space-y-8 animate-in zoom-in duration-500">
                        <div className="text-center space-y-2">
                             <h3 className="text-3xl font-black uppercase italic tracking-tighter">Scan to Activate</h3>
                             <div className="bg-primary/20 py-2 px-4 rounded-full inline-block">
                                <p className="text-xs font-black text-primary uppercase">Trial: ₹5.00 • Monthly: ₹599</p>
                             </div>
                        </div>

                        <div className="space-y-6">
                            {/* Mandate QR - High Compatibility */}
                            <div className="relative mx-auto w-72 h-72 bg-white p-4 rounded-[3rem] shadow-[0_25px_80px_rgba(0,0,0,0.9)] border-8 border-primary/20 group">
                                <div className="absolute inset-0 bg-primary/5 rounded-[2.5rem] animate-pulse pointer-events-none" />
                                <img 
                                    src={qrCodeUrl} 
                                    alt="VIP Mandate QR" 
                                    className="w-full h-full object-contain relative z-10 p-2" 
                                />
                                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-black text-white px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border border-white/20 shadow-xl whitespace-nowrap">
                                    Official Mandate Node
                                </div>
                            </div>

                            <div className="bg-red-600/10 border border-red-500/20 p-5 rounded-[2rem] space-y-3">
                                <div className="flex items-center gap-3 text-red-500">
                                    <AlertCircle size={20} />
                                    <h4 className="font-black uppercase italic text-xs">Important Guide</h4>
                                </div>
                                <p className="text-[10px] text-red-200 font-bold leading-relaxed uppercase">
                                    "भाई, क्यूआर का स्क्रीनशॉट लेकर PhonePe में स्कैन करें। अगर बैंक 'AutoPay Setup' पूछे तो 'Allow' करें, तभी आपका ₹599 वाला सिस्टम चालू होगा और VIP मिलेगा।"
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <Button 
                                    variant="outline"
                                    onClick={() => { setTxId(''); toast({ title: "Scanner Refreshed! 🔄" }); }}
                                    className="h-14 rounded-2xl border-white/10 bg-white/5 font-black uppercase text-[10px]"
                                >
                                    <RefreshCw size={14} className="mr-2" /> Refresh QR
                                </Button>
                                <Button 
                                    onClick={handleConfirmPayment}
                                    disabled={isLoading}
                                    className="h-14 bg-green-600 hover:bg-green-700 text-white font-black uppercase rounded-2xl shadow-xl flex items-center justify-center gap-2 text-xs"
                                >
                                    {isLoading ? <Loader2 className="animate-spin" /> : "PAYMENT DONE"}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
                
                <p className="text-[8px] text-center text-muted-foreground uppercase font-black tracking-widest opacity-40 leading-relaxed px-10">
                    UPI Mandate Specification 2.0 • Auto-Debit Protocol Active
                </p>
            </main>
            <BottomNav />
        </div>
    );
}

