'use client';

import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { Loader2, Clapperboard, MessageSquare } from 'lucide-react';
import type { Post } from '@/models/post';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense } from 'react';
import Link from 'next/link';

function HomeContent() {
  const { firestore } = useFirebase();
  const { user } = useUser();

  // Feed Query: All premium reels
  const feedQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(50)) : null, 
    [firestore]
  );
  const { data: posts, isLoading } = useCollection<Post>(feedQuery);

  if (isLoading && (!posts || posts.length === 0)) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
          <Loader2 className="animate-spin text-primary h-10 w-10" />
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse">Syncing Feed...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 not-italic">
      {/* Instagram Style Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-xl border-b border-white/5 px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-black tracking-tighter uppercase italic">A.snap</h1>
          
          <div className="flex items-center gap-4">
              <Link href="/messages" className="relative p-2 bg-secondary/50 rounded-full hover:bg-secondary transition-colors">
                  <MessageSquare size={22} className="text-white" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-background flex items-center justify-center">
                      <span className="text-[8px] font-black text-white">!</span>
                  </div>
              </Link>
              
              {!user && (
                <Link href="/login?auth=true">
                  <button className="bg-primary text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                    Login
                  </button>
                </Link>
              )}
          </div>
      </header>

      {/* Main Feed Scroll */}
      <main className="max-w-lg mx-auto py-4 space-y-4">
        {posts && posts.length > 0 ? (
          posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))
        ) : !isLoading && (
          <div className="py-32 flex flex-col items-center justify-center text-center px-10 gap-6 opacity-40">
            <Clapperboard className="w-16 h-16 text-muted-foreground" />
            <div className="space-y-2">
                <h3 className="text-xl font-black uppercase tracking-tight">Your Feed is Empty</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest leading-relaxed">
                    Follow creators to see their reels here! 🎬
                </p>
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
