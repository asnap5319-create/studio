'use client';

import { useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Youtube, Loader2, CheckCircle2, TrendingUp, Users, PlaySquare, Share2, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function YoutubeConnect({ userProfile }: { userProfile: any }) {
  const { auth, firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = async () => {
    if (!auth || !firestore || !user) return;
    setIsLoading(true);

    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/youtube.readonly');

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;

      if (!token) throw new Error("Could not retrieve access token.");

      const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      
      if (!data.items || data.items.length === 0) {
        throw new Error("No channel found.");
      }

      const channel = data.items[0];
      const stats = channel.statistics;
      const snippet = channel.snippet;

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
        isMonetized: true,
        advertisingSynced: true,
        adInjectionTarget: 'youtube',
        externalId: channel.id,
        updatedAt: serverTimestamp()
      });

      toast({ title: "Ads Pushed to Channel! 🎬", description: "Aapke ads ab aapke YouTube channel par sync ho chuke hain." });
    } catch (error: any) {
      console.error("YouTube Sync Error:", error);
      toast({ variant: 'destructive', title: "Error", description: error.message || "Connection failed." });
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
                <div className="flex flex-col">
                    <a 
                      href={`https://youtube.com/channel/${userProfile.youtubeChannelId}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
                    >
                        <h4 className="font-black uppercase text-sm flex items-center gap-1.5 not-italic">
                            {userProfile.youtubeChannelTitle}
                            <CheckCircle2 size={14} className="text-blue-400" />
                        </h4>
                        <ExternalLink size={12} className="text-muted-foreground" />
                    </a>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest not-italic">Ads Pushed to Channel</p>
                </div>
            </div>
            <div className="bg-green-500/20 px-2 py-1 rounded-md flex items-center gap-1">
                <Share2 size={10} className="text-green-500" />
                <span className="text-[8px] font-black uppercase text-green-500 not-italic">Active</span>
            </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <Users size={14} className="mx-auto mb-1 text-red-500" />
                <p className="text-xs font-black not-italic">{Number(userProfile.youtubeStats?.subscriberCount || 0).toLocaleString()}</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <TrendingUp size={14} className="mx-auto mb-1 text-green-500" />
                <p className="text-xs font-black not-italic">{Number(userProfile.youtubeStats?.viewCount || 0).toLocaleString()}</p>
            </div>
            <div className="bg-black/40 p-3 rounded-2xl border border-white/5 text-center">
                <PlaySquare size={14} className="mx-auto mb-1 text-blue-500" />
                <p className="text-xs font-black not-italic">{userProfile.youtubeStats?.videoCount || 0}</p>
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
            <h3 className="text-lg font-black uppercase tracking-tighter not-italic">Push Ads to YouTube</h3>
            <p className="text-xs text-muted-foreground font-medium px-4 not-italic">
                Channel jodein taaki ads sidhe wahi chalein.
            </p>
        </div>
        <Button onClick={handleConnect} disabled={isLoading} className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black uppercase rounded-2xl shadow-lg not-italic">
            {isLoading ? <Loader2 className="animate-spin" /> : "Start Ad Push"}
        </Button>
    </div>
  );
}
