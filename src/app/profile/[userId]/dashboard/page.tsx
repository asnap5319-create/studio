
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirebase, useUser, useMemoFirebase, useCollection } from '@/firebase';
import { doc, query, collection, orderBy, limit, updateDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  ArrowLeft, Wallet, TrendingUp, PlaySquare, 
  BadgeCheck, DollarSign, Info, History, Send
} from 'lucide-react';
import type { UserProfile } from '@/models/user';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function EarningsDashboard() {
  const { userId } = useParams();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();

  const [upiId, setUpiId] = useState('');
  const [isUpdatingUpi, setIsUpdatingUpi] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId as string) : null, [firestore, userId]);
  const { data: profile } = useDoc<UserProfile>(userRef);

  const postsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'users', userId as string, 'posts'), orderBy('createdAt', 'desc')) : null, 
    [firestore, userId]
  );
  const { data: userPosts } = useCollection<Post>(postsQuery);

  // Stats Calculation: $1 per 1k views
  const totalViews = useMemo(() => {
    if (!userPosts) return 0;
    return userPosts.reduce((acc, post) => acc + (post.viewCount || 0), 0);
  }, [userPosts]);

  const totalCalculatedUsd = (totalViews / 1000) * 1;
  const currentBalanceUsd = Math.max(0, totalCalculatedUsd - (profile?.withdrawnAmountUsd || 0));

  const handleUpdateUpi = async () => {
    if (!firestore || !user || !upiId.includes('@')) {
        toast({ variant: 'destructive', title: "Invalid UPI ID", description: "Bhai, sahi UPI ID dalo (e.g. name@apl)." });
        return;
    }
    setIsUpdatingUpi(true);
    try {
        await updateDoc(doc(firestore, 'users', user.uid), {
            upiId: upiId.trim(),
            updatedAt: serverTimestamp()
        });
        toast({ title: "UPI ID Saved! ✅" });
    } catch (e) {
        toast({ variant: 'destructive', title: "Update Failed" });
    } finally {
        setIsUpdatingUpi(false);
    }
  };

  const handleWithdraw = async () => {
    if (currentBalanceUsd < 5) {
        toast({ variant: 'destructive', title: "Low Balance ❌", description: "Bhai, kam se kam $5 hone chahiye nikalne ke liye." });
        return;
    }
    if (!profile?.upiId) {
        toast({ variant: 'destructive', title: "UPI Missing", description: "Phele apni UPI ID niche save karo bhai." });
        return;
    }

    setIsWithdrawing(true);
    try {
        // Log payout request
        await addDoc(collection(firestore, 'payout_requests'), {
            userId: user?.uid,
            username: profile.username,
            amountUsd: currentBalanceUsd,
            upiId: profile.upiId,
            status: 'pending',
            createdAt: serverTimestamp()
        });

        // Update withdrawn amount
        await updateDoc(doc(firestore, 'users', user?.uid!), {
            withdrawnAmountUsd: (profile.withdrawnAmountUsd || 0) + currentBalanceUsd,
            updatedAt: serverTimestamp()
        });

        toast({ title: "Request Sent! 💸", description: "Aapka payout request admin ke paas chala gaya hai." });
    } catch (e) {
        toast({ variant: 'destructive', title: "Withdraw Failed" });
    } finally {
        setIsWithdrawing(false);
    }
  };

  if (user?.uid !== userId) {
    return <div className="h-screen flex items-center justify-center p-10 text-center">
      <p className="font-black uppercase text-sm">Security Error: This dashboard is private.</p>
    </div>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-32 not-italic">
      <header className="p-6 bg-background/80 sticky top-0 z-50 flex items-center justify-between border-b border-white/5 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-black uppercase tracking-tighter">Earnings</h1>
        </div>
        <div className="bg-green-500/20 px-3 py-1 rounded-full border border-green-500/30 flex items-center gap-1.5">
           <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
           <span className="text-[9px] font-black uppercase text-green-400">Sync Active</span>
        </div>
      </header>

      <main className="p-6 space-y-8 max-w-lg mx-auto">
        {/* Main Wallet Card */}
        <div className="bg-primary p-8 rounded-[3rem] text-white shadow-[0_20px_50px_rgba(255,51,102,0.4)] relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:rotate-12 transition-transform">
                <Wallet size={120} />
            </div>
            <div className="relative z-10 space-y-6">
                <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-80">Available Balance</p>
                    <h2 className="text-5xl font-black tracking-tighter">${currentBalanceUsd.toFixed(2)}</h2>
                    <p className="text-[9px] font-bold uppercase opacity-60">Rates: $1 per 1,000 Views</p>
                </div>
                <div className="flex flex-col gap-3">
                    <Button 
                        onClick={handleWithdraw}
                        disabled={isWithdrawing || currentBalanceUsd < 5}
                        className="bg-white text-primary hover:bg-white/90 rounded-2xl h-14 px-8 font-black uppercase text-xs shadow-xl disabled:opacity-50"
                    >
                        {isWithdrawing ? "Processing..." : currentBalanceUsd < 5 ? `Min $5 Required` : "Withdraw to UPI"}
                    </Button>
                    <p className="text-center text-[8px] font-bold uppercase tracking-widest opacity-70">Payouts take 24-48 hours to process</p>
                </div>
            </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-secondary/40 border border-white/5 p-6 rounded-[2.5rem] space-y-3">
                <div className="p-2 bg-blue-500/20 rounded-xl w-fit text-blue-400">
                    <PlaySquare size={18} />
                </div>
                <div>
                    <p className="text-2xl font-black">{totalViews.toLocaleString()}</p>
                    <p className="text-[8px] text-muted-foreground font-black uppercase tracking-widest">Total Views</p>
                </div>
            </div>
            <div className="bg-secondary/40 border border-white/5 p-6 rounded-[2.5rem] space-y-3">
                <div className="p-2 bg-yellow-500/20 rounded-xl w-fit text-yellow-400">
                    <History size={18} />
                </div>
                <div>
                    <p className="text-2xl font-black">${(profile?.withdrawnAmountUsd || 0).toFixed(2)}</p>
                    <p className="text-[8px] text-muted-foreground font-black uppercase tracking-widest">Total Paid</p>
                </div>
            </div>
        </div>

        {/* UPI ID Setup */}
        <div className="space-y-4 bg-secondary/20 p-6 rounded-[2.5rem] border border-white/5">
            <div className="space-y-1">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-primary ml-1">Payment Method</h3>
                <p className="text-[9px] text-muted-foreground uppercase font-bold ml-1">Enter your UPI ID to receive funds</p>
            </div>
            <div className="flex gap-2">
                <Input 
                    placeholder="example@upi"
                    value={upiId || profile?.upiId || ''}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="h-12 bg-background border-white/10 rounded-xl px-4 font-bold"
                />
                <Button 
                    onClick={handleUpdateUpi}
                    disabled={isUpdatingUpi}
                    className="h-12 bg-secondary text-white border border-white/10 rounded-xl px-6 font-black uppercase text-[10px]"
                >
                    {isUpdatingUpi ? "Wait" : "Save"}
                </Button>
            </div>
            {profile?.upiId && (
                <div className="flex items-center gap-2 text-green-500 bg-green-500/10 p-2 rounded-lg justify-center">
                    <BadgeCheck size={14} />
                    <span className="text-[10px] font-black uppercase">Verified: {profile.upiId}</span>
                </div>
            )}
        </div>

        {/* Performance Guide */}
        <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-[2.5rem] flex items-start gap-4">
            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 shrink-0"><Info size={18} /></div>
            <div className="space-y-1">
                <p className="text-xs font-black uppercase text-blue-200">How to Earn?</p>
                <p className="text-[10px] text-blue-100/60 leading-relaxed font-bold uppercase">
                    Upload 16:9 videos. When your total views cross 1,000, your first dollar is earned. Reach $5 to unlock the withdrawal button!
                </p>
            </div>
        </div>

        <p className="text-center text-[9px] text-muted-foreground font-bold uppercase tracking-[0.3em] py-8">
            © A.snap Payout Protocol v1.0
        </p>
      </main>
      <BottomNav />
    </div>
  );
}
