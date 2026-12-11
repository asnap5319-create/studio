
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirebase, useUser, useMemoFirebase, useCollection } from '@/firebase';
import { doc, query, collection, orderBy, limit } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, Wallet, TrendingUp, Users, PlaySquare, 
  ChevronRight, BadgeCheck, DollarSign, PieChart, Info,
  History, Download
} from 'lucide-react';
import type { UserProfile } from '@/models/user';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

export default function EarningsDashboard() {
  const { userId } = useParams();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();

  const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId as string) : null, [firestore, userId]);
  const { data: profile } = useDoc<UserProfile>(userRef);

  const postsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'users', userId as string, 'posts'), orderBy('createdAt', 'desc'), limit(5)) : null, 
    [firestore, userId]
  );
  const { data: recentPosts } = useCollection<Post>(postsQuery);

  if (user?.uid !== userId) {
    return <div className="h-screen flex items-center justify-center p-10 text-center">
      <p className="font-black uppercase text-sm">Security Error: This dashboard is private.</p>
    </div>;
  }

  const earnings = profile?.totalEarnings || 0;
  const impressions = profile?.adImpressions || 0;
  const followers = 0; // Mock until follower system is fully active

  return (
    <div className="min-h-screen bg-background text-foreground pb-32">
      <header className="p-6 bg-background/80 sticky top-0 z-50 flex items-center justify-between border-b border-white/5 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-black uppercase tracking-tighter">Earnings</h1>
        </div>
        <div className="bg-green-500/20 px-3 py-1 rounded-full border border-green-500/30 flex items-center gap-1.5">
           <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
           <span className="text-[9px] font-black uppercase text-green-400">Live</span>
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
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-80">Total Revenue</p>
                    <h2 className="text-5xl font-black tracking-tighter">₹{earnings.toFixed(2)}</h2>
                </div>
                <div className="flex gap-3">
                    <Button className="bg-white text-primary hover:bg-white/90 rounded-2xl h-14 px-8 font-black uppercase text-xs shadow-xl flex-1">
                        Withdraw
                    </Button>
                    <Button variant="outline" className="border-white/20 hover:bg-white/10 rounded-2xl h-14 w-14 p-0">
                        <History size={20} />
                    </Button>
                </div>
            </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-secondary/40 border border-white/5 p-6 rounded-[2.5rem] space-y-3">
                <div className="p-2 bg-blue-500/20 rounded-xl w-fit text-blue-400">
                    <PieChart size={18} />
                </div>
                <div>
                    <p className="text-2xl font-black">{impressions}</p>
                    <p className="text-[8px] text-muted-foreground font-black uppercase tracking-widest">Ad Impressions</p>
                </div>
            </div>
            <div className="bg-secondary/40 border border-white/5 p-6 rounded-[2.5rem] space-y-3">
                <div className="p-2 bg-yellow-500/20 rounded-xl w-fit text-yellow-400">
                    <TrendingUp size={18} />
                </div>
                <div>
                    <p className="text-2xl font-black">₹0.00</p>
                    <p className="text-[8px] text-muted-foreground font-black uppercase tracking-widest">Pending Payout</p>
                </div>
            </div>
        </div>

        {/* Integration Status */}
        <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Connected Networks</h3>
            <div className="space-y-3">
                <div className="flex items-center justify-between p-5 bg-secondary/20 rounded-3xl border border-white/5">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-orange-500/20 rounded-xl text-orange-500"><DollarSign size={20} /></div>
                        <div>
                            <p className="text-sm font-black uppercase">Adsterra Smart</p>
                            <p className="text-[9px] font-bold text-muted-foreground">CPC/CPM Integrated</p>
                        </div>
                    </div>
                    <CheckCircle2 size={20} className="text-green-500" />
                </div>
                <div className="flex items-center justify-between p-5 bg-secondary/20 rounded-3xl border border-white/5">
                    <div className="flex items-center gap-4">
                        <div className={cn("p-2 rounded-xl", profile?.instagramConnected ? "bg-pink-500/20 text-pink-500" : "bg-white/5 text-muted-foreground")}>
                            <Instagram size={20} />
                        </div>
                        <div>
                            <p className="text-sm font-black uppercase">Instagram Reels</p>
                            <p className="text-[9px] font-bold text-muted-foreground">{profile?.instagramConnected ? 'Verified Bonus' : 'Not Linked'}</p>
                        </div>
                    </div>
                    {profile?.instagramConnected ? <CheckCircle2 size={20} className="text-green-500" /> : <ChevronRight size={20} className="text-white/20" />}
                </div>
            </div>
        </div>

        {/* Performance Guide */}
        <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-[2.5rem] flex items-start gap-4">
            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 shrink-0"><Info size={18} /></div>
            <div className="space-y-1">
                <p className="text-xs font-black uppercase text-blue-200">Pro Tip</p>
                <p className="text-[10px] text-blue-100/60 leading-relaxed font-bold uppercase">
                    Upload high quality reels with hashtags to increase view count. Every 1000 views increases your revenue significantly.
                </p>
            </div>
        </div>

        {/* Export Data */}
        <Button variant="ghost" className="w-full h-14 rounded-2xl border border-white/5 font-black uppercase text-[10px] tracking-widest gap-2">
            <Download size={14} /> Export Tax Statement
        </Button>
      </main>
      <BottomNav />
    </div>
  );
}
