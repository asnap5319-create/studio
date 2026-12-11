'use client';

import { useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Instagram, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';

export function InstagramConnect({ userProfile }: { userProfile: any }) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [igUsername, setIgUsername] = useState(userProfile?.instagramUsername || '');

  const handleConnect = async () => {
    if (!firestore || !user || !igUsername.trim()) {
        toast({ variant: 'destructive', title: "Error", description: "कृपया अपना Instagram यूजरनेम लिखें।" });
        return;
    }
    
    setIsLoading(true);

    try {
      const cleanUsername = igUsername.trim().replace('@', '');
      
      // Update Firestore with Instagram connection details
      const userRef = doc(firestore, 'users', user.uid);
      await updateDoc(userRef, {
        instagramConnected: true,
        instagramUsername: cleanUsername,
        isMonetized: true, // Link unlocks earnings
        updatedAt: serverTimestamp()
      });

      toast({ title: "Instagram Linked! 📸", description: "आपका प्रोफाइल अब मॉनेटाइजेशन के लिए तैयार है।" });
    } catch (error: any) {
      console.error("IG Connect Error:", error);
      toast({ variant: 'destructive', title: "Connection Failed", description: "डेटाबेस अपडेट करने में दिक्कत हुई।" });
    } finally {
      setIsLoading(false);
    }
  };

  if (userProfile?.instagramConnected) {
    return (
      <div className="bg-pink-600/10 border border-pink-500/20 p-6 rounded-[2.5rem] space-y-4 animate-in fade-in duration-500">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 rounded-xl">
                    <Instagram className="text-white h-5 w-5" />
                </div>
                <div>
                    <h4 className="font-black uppercase text-sm flex items-center gap-1.5">
                        @{userProfile.instagramUsername}
                        <CheckCircle2 size={14} className="text-blue-400" />
                    </h4>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Verified Profile</p>
                </div>
            </div>
            <span className="text-[8px] font-black uppercase text-pink-500 bg-pink-500/10 px-2 py-1 rounded-md">Linked</span>
        </div>
        <div className="bg-white/5 p-3 rounded-2xl flex items-center justify-between">
           <span className="text-[10px] font-bold text-muted-foreground uppercase">Revenue Tracking</span>
           <span className="text-[10px] font-black text-green-500 uppercase">Active</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-secondary/40 border border-white/10 p-8 rounded-[2.5rem] text-center space-y-6">
        <div className="w-16 h-16 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto shadow-2xl">
            <Instagram className="text-white h-8 w-8" />
        </div>
        <div className="space-y-1">
            <h3 className="text-lg font-black uppercase tracking-tighter">Instagram Connect</h3>
            <p className="text-xs text-muted-foreground font-medium px-4">
                Link your Instagram profile to verify your identity and start earning.
            </p>
        </div>
        
        <div className="space-y-3">
            <Input 
              placeholder="@username" 
              value={igUsername}
              onChange={(e) => setIgUsername(e.target.value)}
              className="h-12 bg-black/20 border-white/10 rounded-xl text-center font-bold"
              disabled={isLoading}
            />
            <Button 
                onClick={handleConnect}
                disabled={isLoading || !igUsername}
                className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-2xl shadow-lg active:scale-95 transition-all"
            >
                {isLoading ? <Loader2 className="animate-spin" /> : "Link My Profile"}
            </Button>
        </div>
    </div>
  );
}
