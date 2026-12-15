'use client';

import { useCollection, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { collection, collectionGroup, query, orderBy, limit, where } from 'firebase/firestore';
import { PostCard } from '@/components/post-card';
import { Loader2, Clapperboard, Search, LogIn, User } from 'lucide-react';
import type { Post } from '@/models/post';
import type { UserProfile } from '@/models/user';
import { BottomNav } from '@/components/bottom-nav';
import { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

function HomeContent() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [displayPosts, setDisplayPosts] = useState<Post[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const hasInitialized = useRef(false);

  // Feed Query: Professional 16:9 videos
  const feedQuery = useMemoFirebase(() => 
    firestore ? query(collectionGroup(firestore, 'posts'), orderBy('createdAt', 'desc'), limit(50)) : null, 
    [firestore]
  );
  const { data: rawPosts, isLoading } = useCollection<Post>(feedQuery);

  // Search Query: Global ID Search
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || searchQuery.length < 1) return null;
    const lowerQuery = searchQuery.toLowerCase().trim();
    return query(
      collection(firestore, 'users'),
      where('username_lowercase', '>=', lowerQuery),
      where('username_lowercase', '<=', lowerQuery + '\uf8ff'),
      limit(5)
    );
  }, [firestore, searchQuery]);
  const { data: searchResults } = useCollection<UserProfile>(usersQuery);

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
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary animate-pulse not-italic">A.snap Hub</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 not-italic">
      {/* Global Header with ID Search */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-xl border-b border-white/5 px-4 py-3 space-y-3">
          <div className="flex justify-between items-center h-10">
              <div className="flex items-center gap-2">
                 <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-black text-white">A</div>
                 <h1 className="text-lg font-black tracking-tighter uppercase hidden sm:block">A.snap Video</h1>
              </div>

              {/* ID Search Bar */}
              <div className="flex-1 max-w-xs mx-4 relative">
                  <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setIsSearchOpen(true)}
                        placeholder="Search ID..." 
                        className="h-9 pl-9 bg-secondary/50 border-none rounded-full text-xs font-bold focus:ring-primary"
                      />
                  </div>
                  
                  {/* Search Results Dropdown */}
                  {isSearchOpen && searchQuery.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-secondary border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 z-[60]">
                          {searchResults && searchResults.length > 0 ? (
                              <div className="divide-y divide-white/5">
                                  {searchResults.map(u => (
                                      <Link 
                                        key={u.id} 
                                        href={`/profile/${u.id}`} 
                                        className="flex items-center gap-3 p-3 hover:bg-white/5 transition-colors"
                                        onClick={() => { setSearchQuery(''); setIsSearchOpen(false); }}
                                      >
                                          <Avatar className="h-8 w-8 border border-white/10">
                                              <AvatarImage src={u.profileImageUrl} className="object-cover" />
                                              <AvatarFallback className="text-[10px]">{u.username?.[0]}</AvatarFallback>
                                          </Avatar>
                                          <div className="flex flex-col">
                                              <p className="text-xs font-black uppercase tracking-tight">@{u.username}</p>
                                              <p className="text-[8px] text-muted-foreground font-bold uppercase">{u.name}</p>
                                          </div>
                                      </Link>
                                  ))}
                              </div>
                          ) : (
                              <div className="p-4 text-center">
                                  <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">ID Not Found</p>
                              </div>
                          )}
                          <button 
                            onClick={() => setIsSearchOpen(false)}
                            className="w-full p-2 bg-black/20 text-[8px] font-black uppercase tracking-widest text-primary border-t border-white/5"
                          >
                            Close Search
                          </button>
                      </div>
                  )}
              </div>

              {!user && (
                <Link href="/login?auth=true">
                  <button className="bg-primary text-white px-4 h-9 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                    Login
                  </button>
                </Link>
              )}
          </div>
      </header>

      {/* Main Feed: 16:9 Landscape Grid */}
      <main className="max-w-3xl mx-auto py-2">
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
                    अभिषेक भाई, पहली Landscape वीडियो डालो और धमाका करो! 🎬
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
