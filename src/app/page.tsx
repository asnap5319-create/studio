'use client';

import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { Loader2, Clapperboard, Sparkles, LogIn } from 'lucide-react';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';

function HomeContent() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [displayPosts, setDisplayPosts] = useState<Post[]>([]);
  const hasInitialized = useRef(false);

  const feedQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(50)) : null, 
    [firestore]
  );

  const { data: rawPosts, isLoading } = useCollection<Post>(feedQuery);

  useEffect(() => {
    if (rawPosts && rawPosts.length > 0) {
      if (!hasInitialized.current) {
        setDisplayPosts([...rawPosts]);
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
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
          <Loader2 className="animate-spin text-primary h-10 w-10" />
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse">A.snap Hub</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">
      {/* Premium Header */}
      <header className="sticky top-0 z-50 px-4 h-16 flex justify-between items-center bg-background/80 backdrop-blur-xl border-b border-white/5">
          <div className="flex items-center gap-2">
             <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-black text-white italic">A</div>
             <h1 className="text-lg font-black tracking-tighter uppercase">A.snap Feed</h1>
          </div>

          <div className="flex items-center gap-3">
              {!user && (
                <Link href="/login?auth=true">
                  <button className="bg-primary hover:bg-primary/90 text-white px-5 h-9 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center gap-2">
                    <LogIn size={14} /> Login
                  </button>
                </Link>
              )}
          </div>
      </header>

      <main className="max-w-2xl mx-auto py-2">
        {displayPosts.length > 0 ? (
          displayPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))
        ) : !isLoading && (
          <div className="py-32 flex flex-col items-center justify-center text-center px-10 gap-6">
            <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center border border-white/10">
                <Clapperboard className="w-10 h-10 text-muted-foreground opacity-20" />
            </div>
            <div className="space-y-4">
                <h3 className="text-xl font-black uppercase text-white/40 tracking-tight">Feed is Empty</h3>
                <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest max-w-[200px] mx-auto leading-relaxed">
                    अभिषेक भाई, पहली वीडियो अपलोड करो और जलवा दिखाओ! 🎬
                </p>
                <Link href="/create">
                  <button className="bg-primary text-white px-8 h-12 rounded-2xl font-black uppercase text-xs shadow-lg active:scale-95 transition-all">
                    Upload Video
                  </button>
                </Link>
            </div>
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
      <HomeContent />
    </Suspense>
  );
}
