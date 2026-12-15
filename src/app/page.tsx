
'use client';

import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { Loader2, Clapperboard, Sparkles, LogIn, Wand2 } from 'lucide-react';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';

function HomeContent() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [displayPosts, setDisplayPosts] = useState<Post[]>([]);
  const hasInitialized = useRef(false);

  const reelsQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(60)) : null, 
    [firestore]
  );

  const { data: rawPosts, isLoading } = useCollection<Post>(reelsQuery);

  useEffect(() => {
    if (rawPosts && rawPosts.length > 0) {
      if (!hasInitialized.current) {
        const posts = [...rawPosts];
        // Shuffle for variety
        for (let i = posts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [posts[i], posts[j]] = [posts[j], posts[i]];
        }
        setDisplayPosts(posts);
        hasInitialized.current = true;
      } else {
        setDisplayPosts(prev => prev.map(dp => {
          const updated = rawPosts.find(rp => rp.id === dp.id);
          return updated ? { ...dp, ...updated } : dp;
        }));
      }
    }
  }, [rawPosts]);

  if (isLoading && displayPosts.length === 0) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
            <Loader2 className="animate-spin text-primary h-12 w-12 relative z-10" />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse not-italic">A.snap Feed</p>
            <p className="text-[8px] font-bold text-white/30 uppercase tracking-widest not-italic">Loading Premium Content...</p>
          </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden relative">
      {/* Premium Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-50 px-6 pt-12 pb-10 flex justify-between items-center pointer-events-none bg-gradient-to-b from-black/60 to-transparent">
          <div className="flex items-center gap-4 bg-black/30 backdrop-blur-xl px-5 py-2 rounded-full border border-white/10 pointer-events-auto shadow-2xl">
             <div className="flex items-center gap-2">
                <Sparkles size={12} className="text-primary fill-primary" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60 hover:text-white transition-colors cursor-pointer not-italic">Following</span>
             </div>
             <div className="w-[1px] h-3 bg-white/20 mx-1" />
             <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary cursor-pointer not-italic">For You</span>
          </div>

          <div className="flex items-center gap-3 pointer-events-auto">
              <Link href="/ai-magic">
                <button className="bg-white/10 backdrop-blur-md p-2.5 rounded-full border border-white/10 text-white hover:bg-white/20 transition-all active:scale-90">
                  <Wand2 size={18} className="text-yellow-400" />
                </button>
              </Link>
              {!user && (
                <Link href="/login?auth=true">
                  <button className="bg-primary hover:bg-primary/90 text-white pl-4 pr-5 h-10 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 active:scale-95 transition-all flex items-center gap-2 not-italic">
                    <LogIn size={14} />
                    Login
                  </button>
                </Link>
              )}
          </div>
      </div>

      <div className="h-full w-full snap-y snap-mandatory overflow-y-scroll scrollbar-hide">
        {displayPosts.length > 0 ? (
          displayPosts.map((post) => (
            <div key={post.id} className="h-full w-full snap-start snap-always">
              <PostCard post={post} />
            </div>
          ))
        ) : !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-10 gap-6">
            <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center border border-white/10">
                <Clapperboard className="w-12 h-12 text-muted-foreground opacity-20" />
            </div>
            <div className="space-y-2">
                <h3 className="text-xl font-black uppercase text-white/40 tracking-tight not-italic">Feed is Empty</h3>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest max-w-[200px] mx-auto leading-relaxed not-italic">
                    अभिषेक भाई, अपनी पहली वीडियो अपलोड करो और जलवा दिखाओ! 🎬
                </p>
                <Link href="/create" className="block mt-4">
                  <button className="bg-primary text-white px-8 py-3 rounded-2xl font-black uppercase text-xs shadow-lg active:scale-95 transition-all not-italic">
                    Upload Now
                  </button>
                </Link>
            </div>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
      <HomeContent />
    </Suspense>
  );
}
