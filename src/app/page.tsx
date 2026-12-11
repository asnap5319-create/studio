'use client';

import { useCollection, useFirebase, useMemoFirebase } from '@/firebase';
import { collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { NativeAdCard } from '@/components/native-ad-card';
import { Loader2, Clapperboard, Sparkles } from 'lucide-react';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense, useState, useEffect, useRef } from 'react';

function HomeContent() {
  const { firestore } = useFirebase();
  const [displayPosts, setDisplayPosts] = useState<Post[]>([]);
  const hasInitialized = useRef(false);

  // Fetch the latest 50 posts
  const reelsQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(50)) : null, 
    [firestore]
  );

  const { data: rawPosts, isLoading } = useCollection<Post>(reelsQuery);

  useEffect(() => {
    if (rawPosts && rawPosts.length > 0) {
      if (!hasInitialized.current) {
        const posts = [...rawPosts];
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
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse">A.snap Feed</p>
            <p className="text-[8px] font-bold text-white/30 uppercase tracking-widest">Loading Premium Content...</p>
          </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-black overflow-hidden relative">
      {/* Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-50 p-6 pt-10 flex justify-center items-center pointer-events-none">
          <div className="flex items-center gap-2 bg-black/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
             <Sparkles size={12} className="text-primary fill-primary" />
             <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Following</span>
             <div className="w-1 h-1 bg-white/30 rounded-full mx-1" />
             <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">For You</span>
          </div>
      </div>

      <div className="h-full w-full snap-y snap-mandatory overflow-y-scroll scrollbar-hide">
        {displayPosts.length > 0 ? (
          displayPosts.map((post, index) => (
            <div key={post.id} className="h-full w-full snap-start snap-always">
              {/* Separate Post Snap Point */}
              <div className="h-full w-full">
                <PostCard post={post} />
              </div>
              
              {/* Insert Ad separately so it has its own snap point */}
              {(index + 1) % 4 === 0 && (
                <div key={`ad-${index}`} className="h-screen w-full snap-start snap-always bg-black">
                   <NativeAdCard />
                </div>
              )}
            </div>
          ))
        ) : !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-10 gap-6">
            <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center border border-white/10">
                <Clapperboard className="w-12 h-12 text-muted-foreground opacity-20" />
            </div>
            <div className="space-y-2">
                <h3 className="text-xl font-black uppercase italic text-white/40 tracking-tight">Feed is Empty</h3>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest max-w-[200px] mx-auto leading-relaxed">
                    अभिषेक भाई, अपनी पहली वीडियो अपलोड करो और जलवा दिखाओ! 🎬
                </p>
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
