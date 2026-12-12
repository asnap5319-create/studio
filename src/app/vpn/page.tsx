
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VpnPage() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/');
    }, [router]);

    return (
        <div className="flex h-screen items-center justify-center bg-background">
            <p className="font-black uppercase text-[10px] tracking-widest text-muted-foreground animate-pulse">Redirecting...</p>
        </div>
    );
}
