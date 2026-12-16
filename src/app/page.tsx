
'use client';

import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy, limit, where } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { Loader2, Clapperboard, Search, X, BadgeCheck } from 'lucide-react';
import type { Post } from '@/models/post';
import type { UserProfile } from '@/models/user';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense, useState, useMemo } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const ADMIN_EMAIL = "asnap5319@gmail.com";

function HomeContent() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);

  // Feed Query: All premium reels
  const feedQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(60)) : null, 
    [firestore]
  );
  const { data: rawPosts, isLoading } = useCollection<Post>(feedQuery);

  // Filter out posts with empty mediaUrl to prevent "No supported sources" error
  const posts = useMemo(() => {
    if (!rawPosts) return [];
    return rawPosts.filter(post => post.mediaUrl && post.mediaUrl.trim() !== '');
  }, [rawPosts]);

  // Search Query
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || searchQuery.length < 1) return null;
    const lowerQuery = searchQuery.toLowerCase().trim();
    return query(
      collectionGroup(firestore, 'users'),
      where('username_lowercase', '>=', lowerQuery),
      where('username_lowercase', '<=', lowerQuery + '\uf8ff'),
      limit(5)
    );
  }, [firestore, searchQuery]);

  const { data: searchResults } = useCollection<UserProfile>(usersQuery);

  if (isLoading && (!posts || posts.length === 0)) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4">
          <Loader2 className="animate-spin text-primary h-10 w-10" />
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse">Syncing Feed...</p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-foreground pb-16 not-italic overflow-hidden flex flex-col">
      {/* Hot Video Header with Search */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/80 to-transparent px-4 py-6">
          <div className="flex justify-between items-center gap-4 max-w-lg mx-auto">
              {!isSearchActive ? (
                <>
                  <h1 className="text-2xl font-black tracking-tighter uppercase text-white italic drop-shadow-md">Hot Video</h1>
                  <button 
                    onClick={() => setIsSearchActive(true)}
                    className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10 hover:bg-black/40 transition-colors"
                  >
                    <Search size={22} />
                  </button>
                </>
              ) : (
                <div className="flex-1 flex items-center gap-2 animate-in slide-in-from-right-4 duration-300">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search users..."
                      className="h-10 pl-10 bg-black/40 backdrop-blur-md border border-white/10 rounded-full text-white focus-visible:ring-1 focus-visible:ring-primary"
                    />
                  </div>
                  <button onClick={() => { setIsSearchActive(false); setSearchQuery(''); }} className="p-1 text-white hover:opacity-70">
                    <X size={20} />
                  </button>
                </div>
              )}
          </div>

          {/* Search Results Overlay */}
          {isSearchActive && searchQuery.length > 0 && searchResults && (
            <div className="absolute top-full left-4 right-4 bg-black/90 backdrop-blur-3xl border border-white/10 p-4 space-y-3 animate-in fade-in duration-200 shadow-2xl max-w-lg mx-auto rounded-3xl mt-2">
               {searchResults.map((u) => (
                 <Link key={u.id} href={`/profile/${u.id}`} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-2xl transition-colors">
                    <Avatar className="h-10 w-10 border border-white/10">
                        <AvatarImage src={u.profileImageUrl} />
                        <AvatarFallback>{u.username?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm text-white">{u.username}</span>
                            {u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && <BadgeCheck className="h-3 w-3 text-blue-400" />}
                        </div>
                        <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">View Profile</span>
                    </div>
                 </Link>
               ))}
               {searchResults.length === 0 && (
                 <p className="text-center text-[10px] text-muted-foreground uppercase font-black py-4 tracking-[0.2em]">No users found अभिषेक भाई</p>
               )}
            </div>
          )}
      </header>

      {/* Main Full-Screen (Long) Feed Scroll */}
      <main className="flex-1 overflow-y-scroll snap-y snap-mandatory scrollbar-hide">
        {posts && posts.length > 0 ? (
          posts.map((post) => (
            <div key={post.id} className="h-full w-full snap-start snap-always relative">
              <PostCard post={post} isFocused={true} />
            </div>
          ))
        ) : !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center px-10 gap-6 opacity-40">
            <Clapperboard className="w-16 h-16 text-muted-foreground" />
            <div className="space-y-2">
                <h3 className="text-xl font-black uppercase tracking-tight text-white">Your Feed is Empty</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest leading-relaxed text-muted-foreground">
                    अभिषेक भाई, रील अपलोड करो! 🎬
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
    <Suspense fallback={<div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4"><Loader2 className="animate-spin text-primary h-10 w-10" /><p className="text-[10px] font-black uppercase text-primary">Loading Hot Video...</p></div>}>
      <HomeContent />
    </Suspense>
  );
}
