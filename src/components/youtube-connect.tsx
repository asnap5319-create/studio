
'use client';

import { useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Youtube, Loader2, CheckCircle2, AlertCircle, TrendingUp, Users, PlaySquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export function YoutubeConnect({ userProfile }: { userProfile: any }) {
  const { auth, firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = async () => {
    if (!auth || !firestore || !user) return;
    setIsLoading(true);

    const provider = new GoogleAuthProvider();
    // Request YouTube Read-Only Scope
    provider.addScope('https://www.googleapis.com/auth/youtube.readonly');

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;

      if (!token) throw new Error("Failed to get access token");

      // Fetch Real Channel Data from YouTube API
      const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        throw new Error("No YouTube channel found for this account.");
      }

      const channel = data.items[0];
      const stats = channel.statistics;
      const snippet = channel.snippet;

      // Update Firestore with Real Data
      await updateDoc(doc(firestore, 'users', user.uid), {
        youtubeConnected: true,
        youtubeChannelId: channel.id,
        youtubeChannelTitle: snippet.title,
        youtubeStats: {
          subscriberCount: stats.subscriberCount,
          viewCount: stats.viewCount,
          videoCount: stats.videoCount
        },
        updatedAt: serverTimestamp()
      });

      toast({ title: "YouTube Connected! 🎬", description: "Your channel stats are now verified." });
    } catch (error: any) {
      console.error("YouTube Error:", error);
      toast({ 
        variant: 'destructive', 
        title: "Connection Failed", 
        description: error.message || "Could not connect to YouTube." 
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (userProfile?.youtubeConnected) {
    return (
      <div className="bg-red-600/10 border border-red-500/20 p-6 rounded-[2rem] space-y-4 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-red-600 rounded-xl">
                    <Youtube className="text-white h-5 w-5" />
                </div>
                <div>
                    <h4 className="font-black uppercase text-sm flex items-center gap-1.5">
                        {userProfile.youtubeChannelTitle}
                        <CheckCircle2 size={14} className="text-blue-400 fill-blue-400/20" />
                    </h4>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Verified Channel</p>
                </div>
            </div>
            <Button variant="ghost" size="sm" className="text-[8px] font-black uppercase tracking-tighter h-7 opacity-40">Reconnect</Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <Users size={14} className="mx-auto mb-1 text-red-500" />
                <p className="text-xs font-black">{Number(userProfile.youtubeStats?.subscriberCount).toLocaleString()}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Subs</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <TrendingUp size={14} className="mx-auto mb-1 text-green-500" />
                <p className="text-xs font-black">{Number(userProfile.youtubeStats?.viewCount).toLocaleString()}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Views</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <PlaySquare size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-xs font-black">{userProfile.youtubeStats?.videoCount}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Videos</p>
            </div>
        </div>

        <div className="bg-blue-500/5 border border-blue-500/10 p-3 rounded-xl flex items-start gap-2">
            <AlertCircle size={12} className="text-blue-400 shrink-0 mt-0.5" />
            <p className="text-[9px] text-blue-200/60 font-medium leading-relaxed italic">
                "Note: Direct earnings transfer is managed by Google AdSense. We verify stats to reward top creators in A.snap."
            </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-secondary/40 border border-white/10 p-8 rounded-[2.5rem] text-center space-y-6">
        <div className="w-16 h-16 bg-red-600/20 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
            <Youtube className="text-red-600 h-8 w-8" />
        </div>
        <div className="space-y-1">
            <h3 className="text-lg font-black uppercase tracking-tighter">YouTube Sync</h3>
            <p className="text-xs text-muted-foreground font-medium px-4">
                Connect your channel to verify your audience and unlock premium creator badges.
            </p>
        </div>
        <Button 
            onClick={handleConnect}
            disabled={isLoading}
            className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black uppercase rounded-2xl shadow-lg active:scale-95 transition-all"
        >
            {isLoading ? <Loader2 className="animate-spin" /> : "Connect Official Channel"}
        </Button>
        <p className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest">Powered by Google Cloud API</p>
    </div>
  );
}
