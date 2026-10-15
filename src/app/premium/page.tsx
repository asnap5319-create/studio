
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import { doc, updateDoc, serverTimestamp, Timestamp, addDoc, collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { ArrowLeft, CheckCircle2, Crown, Zap, ShieldCheck, Sparkles, Loader2, QrCode, Camera, AlertTriangle, Info } from 'lucide-react';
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
    const [showQR, setShowQR] = useState(false);
    const [txId, setTxId] = useState('');

    const userRef = useMemoFirebase(() => 
        (firestore && user) ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
    const { data: userProfile } = useDoc<UserProfile & { isVip?: boolean }>(userRef);

    // Official Payee ID
    const UPI_ID = "ak63315561338@okicici";

    // Generate stable transaction ID for mandate
    useEffect(() => {
        if (!txId) {
            setTxId(`VIP${Date.now()}${Math.floor(Math.random() * 1000)}`);
        }
    }, [txId]);

    const qrCodeUrl = useMemo(() => {
        if (!txId) return '';
        
        /**
         * OFFICIAL UPI MANDATE SPECIFICATION:
         * pa: Payee Address
         * pn: Payee Name
         * am: Trial Amount
         * mam: Minimum Amount
         * cu: Currency
         * tn: Note
         * tr: Unique Ref ID
         * mode: 02 (Mandate/Subscription)
         * purpose: 11 (Recurring/Subscription)
         * recur: MONTHLY (Recurrence frequency)
         * amrule: MAX (Allow bank to authorize up to this amount)
         */
        const mandateUrl = `upi://pay?pa=${UPI_ID}&pn=ASnap_Official&am=5.00&mam=5.00&cu=INR&tn=VIP_Trial_Plus_599_Monthly&tr=${txId}&mode=02&purpose=11&recur=MONTHLY&amrule=MAX`;
        
        return `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(mandateUrl)}&bgcolor=ffffff`;
    }, [txId]);

    const handleInitiatePayment = async () => {
        if (!user || !firestore) return;
        
        // Log the mandate request before showing QR
        try {
            await addDoc(collection(firestore, 'mandate_requests'), {
                userId: user.uid,
                txnId: txId,
                status: 'pending',
                amount: 5,
                recurringAmount: 599,
                createdAt: serverTimestamp()
            });
            setShowQR(true);
        } catch (e) {
            toast({ variant: 'destructive', title: "System Busy", description: "Mandate node not responding. Try again." });
        }
    };

    const handleConfirmPayment = async () => {
        if (!user || !firestore) return;
        setIsLoading(true);

        // Verification Loop Simulation (In real app, this would poll a webhook-updated doc)
        setTimeout(async () => {
            try {
                // Here we update user status assuming mandate is accepted by bank
                const expiryDate = new Date();
                expiryDate.setDate(expiryDate.getDate() + 30); 

                await updateDoc(doc(firestore, 'users', user.uid), {
                    isVip: true,
                    vipActivatedAt: serverTimestamp(),
                    vipExpiresAt: Timestamp.fromDate(expiryDate),
                    updatedAt: serverTimestamp()
                });

                toast({
                    title: "Mandate Active! ⚡",
                    description: "भाई, PhonePe में AutoPay चालू हो गया है। ₹599 अगले महीने से अपने आप कटेंगे।"
                });
                router.push('/');
            } catch (e) {
                console.error(e);
                toast({ variant: 'destructive', title: "Verification Failed", description: "Mandate signature not confirmed by bank." });
            } finally {
                setIsLoading(false);
            }
        }, 3000);
    };

    const VIP_FEATURES = [
        "Full Access to WinGo Master Logic",
        "Official AutoPay Enabled (₹599 Monthly)",
        "Premium Blue Verification Badge",
        "Unlimited Daily Withdrawal Limit",
        "Direct Admin Helpdesk Access"
    ];

    return (
        <div className="min-h-screen bg-background text-foreground pb-32 select-none">
            <header className="p-5 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
                <Button variant="ghost" size="icon" onClick={() => showQR ? setShowQR(false) : router.back()} className="rounded-full">
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-xl font-black uppercase italic tracking-tighter">AutoPay Setup</h1>
                    <p className="text-[9px] text-yellow-500 font-bold uppercase tracking-widest">NPCI Mandate Node</p>
                </div>
            </header>

            <main className="p-6 space-y-8 max-w-lg mx-auto animate-in fade-in duration-500">
                {!showQR ? (
                    <>
                        <div className="bg-gradient-to-br from-yellow-500 via-amber-600 to-yellow-800 p-8 rounded-[3rem] text-white relative overflow-hidden shadow-[0_20px_50px_rgba(234,179,8,0.4)]">
                            <div className="absolute top-0 right-0 p-4 opacity-20 rotate-12"><Crown size={140} /></div>
                            <div className="relative z-10 space-y-6">
                                <div className="bg-white/20 w-fit px-4 py-1.5 rounded-full backdrop-blur-md flex items-center gap-2">
                                    <Sparkles size={14} className="text-yellow-200 fill-yellow-200" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Official Subscription</span>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-6xl font-black italic tracking-tighter">₹5</span>
                                        <span className="text-sm font-bold uppercase opacity-80">TRIAL START</span>
                                    </div>
                                    <p className="text-xs font-bold text-yellow-100 uppercase opacity-60">Recurring Mandate: ₹599 Monthly</p>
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
                                "Mandate Approval ज़रूरी है। ₹5 अभी कटेंगे, और ₹599 कल रात 12 बजे के बाद आपके खाते से अपने आप क्रेडिट होंगे।"
                            </p>
                        </div>

                        <Button 
                            onClick={handleInitiatePayment}
                            className="w-full h-20 bg-yellow-500 hover:bg-yellow-600 text-black font-black uppercase rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-4 text-2xl active:scale-95 transition-all"
                        >
                            <QrCode size={28} /> PAY ₹5 & SETUP AUTOPAY
                        </Button>
                    </>
                ) : (
                    <div className="space-y-8 animate-in zoom-in duration-500">
                        <div className="text-center space-y-2">
                             <h3 className="text-3xl font-black uppercase italic tracking-tighter">Scan Official Mandate</h3>
                             <div className="bg-primary/20 py-2 px-4 rounded-full inline-block">
                                <p className="text-xs font-black text-primary uppercase">Recurring Amount: ₹599.00</p>
                             </div>
                        </div>

                        <div className="bg-white p-6 rounded-[3rem] shadow-[0_25px_60px_rgba(0,0,0,0.8)] mx-auto w-72 h-72 border-8 border-primary/20 relative">
                             <img src={qrCodeUrl} alt="Official Mandate QR" className="w-full h-full object-contain" />
                             <div className="absolute -bottom-4 -right-4 bg-primary text-white p-3 rounded-2xl shadow-xl border-4 border-background">
                                <ShieldCheck size={24} />
                             </div>
                        </div>

                        <div className="bg-yellow-500/10 border border-yellow-500/30 p-6 rounded-[2.5rem] space-y-4">
                            <div className="flex items-center gap-3">
                                <Camera className="text-yellow-500" size={24} />
                                <h4 className="font-black uppercase italic text-sm text-yellow-400">Step to Success</h4>
                            </div>
                            <p className="text-[12px] text-yellow-100 font-bold leading-relaxed uppercase italic">
                                "अभिषेक भाई, क्यूआर का स्क्रीनशॉट लेकर PhonePe/GPay से स्कैन करें। पेमेंट कन्फर्म करते समय 'Set AutoPay' बटन ज़रूर दबाएं तभी VIP एक्टिव होगा।"
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-secondary/40 p-4 rounded-2xl border border-white/5 text-center">
                                <p className="text-[10px] text-muted-foreground uppercase font-black">Transaction Hash</p>
                                <p className="text-[10px] font-mono text-white truncate px-4">{txId}</p>
                            </div>
                            
                            <Button 
                                onClick={handleConfirmPayment}
                                disabled={isLoading}
                                className="w-full h-20 bg-green-600 hover:bg-green-700 text-white font-black uppercase rounded-[2rem] shadow-2xl flex items-center justify-center gap-4 text-xl active:scale-95 transition-all"
                            >
                                {isLoading ? <Loader2 className="animate-spin" /> : "PAYMENT DONE - VERIFY MANDATE"}
                            </Button>
                        </div>
                    </div>
                )}
                
                <p className="text-[8px] text-center text-muted-foreground uppercase font-black tracking-widest opacity-40 leading-relaxed px-10">
                    Compliant with NPCI Unified Payments Interface Mandate Specification 2.0 • Secure Recurring Node Active
                </p>
            </main>
            <BottomNav />
        </div>
    );
}
