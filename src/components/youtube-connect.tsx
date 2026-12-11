'use client';

import { useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Youtube, Loader2, CheckCircle2, AlertCircle, TrendingUp, Users, PlaySquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function YoutubeConnect({ userProfile }: { userProfile: any }) {
  const { auth, firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = async () => {
    if (!auth || !firestore || !user) {
        toast({ variant: 'destructive', title: "Auth Error", description: "Please login again." });
        return;
    }
    setIsLoading(true);

    const provider = new GoogleAuthProvider();
    // Request YouTube Read-Only Scope - Essentials for verification
    provider.addScope('https://www.googleapis.com/auth/youtube.readonly');

    try {
      // 1. Authenticate with Google
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;

      if (!token) throw new Error("Could not retrieve access token from Google.");

      // 2. Fetch Channel Data from Google YouTube API
      // Note: This requires the YouTube Data API v3 to be enabled in Google Cloud Console
      const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        throw new Error("No YouTube channel found associated with this Google account.");
      }

      const channel = data.items[0];
      const stats = channel.statistics;
      const snippet = channel.snippet;

      // 3. Save real verified data to Firestore
      const userRef = doc(firestore, 'users', user.uid);
      await updateDoc(userRef, {
        youtubeConnected: true,
        youtubeChannelId: channel.id,
        youtubeChannelTitle: snippet.title,
        youtubeStats: {
          subscriberCount: stats.subscriberCount || "0",
          viewCount: stats.viewCount || "0",
          videoCount: stats.videoCount || "0"
        },
        isMonetized: true, // Auto-enable monetization on connection
        updatedAt: serverTimestamp()
      });

      toast({ title: "YouTube Success! 🎬", description: "आपका चैनल सफलतापूर्वक जुड़ गया है।" });
    } catch (error: any) {
      console.error("YouTube Sync Error:", error);
      let errorMsg = "YouTube कनेक्ट करने में दिक्कत हुई।";
      if (error.code === 'auth/popup-closed-by-user') errorMsg = "आपने लॉगिन विंडो बंद कर दी थी।";
      
      toast({ 
        variant: 'destructive', 
        title: "Connection Failed", 
        description: error.message || errorMsg 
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
                        {userProfile.youtubeChannelTitle || "Verified Channel"}
                        <CheckCircle2 size={14} className="text-blue-400 fill-blue-400/20" />
                    </h4>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">A.snap Partner</p>
                </div>
            </div>
            <span className="text-[8px] font-black uppercase text-red-500 bg-red-500/10 px-2 py-1 rounded-md">Linked</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <Users size={14} className="mx-auto mb-1 text-red-500" />
                <p className="text-xs font-black">{Number(userProfile.youtubeStats?.subscriberCount || 0).toLocaleString()}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Subs</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <TrendingUp size={14} className="mx-auto mb-1 text-green-500" />
                <p className="text-xs font-black">{Number(userProfile.youtubeStats?.viewCount || 0).toLocaleString()}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Views</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <PlaySquare size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-xs font-black">{userProfile.youtubeStats?.videoCount || 0}</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Videos</p>
            </div>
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
                Connect your channel to unlock A.snap rewards and earnings.
            </p>
        </div>
        <Button 
            onClick={handleConnect}
            disabled={isLoading}
            className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black uppercase rounded-2xl shadow-lg active:scale-95 transition-all"
        >
            {isLoading ? <Loader2 className="animate-spin" /> : "Link My Channel"}
        </Button>
    </div>
  );
}
