'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Create Post page has been disabled.
 * Redirects all users to the homepage.
 */
export default function CreatePostPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
       <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground animate-pulse">Redirecting...</p>
    </div>
  );
}
