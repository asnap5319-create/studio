
'use client';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useFirebase, useUser } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/pwa-install-prompt";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(true);
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const showAuth = searchParams.get('auth') === 'true';

  useEffect(() => {
    if (!isUserLoading) {
      if (user) {
        router.replace('/');
      } else if (!showAuth) {
        // If the URL doesn't specifically ask for auth, don't show login
        router.replace('/');
      } else {
        // Show the login page only if specifically requested
        setIsRedirecting(false);
      }
    }
  }, [user, isUserLoading, router, showAuth]);

  const handleGoogleLogin = async () => {
    if (!auth || !firestore) return;
    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const googleUser = result.user;
      
      const userDocRef = doc(firestore, "users", googleUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      const username = googleUser.email?.split('@')[0] || `user_${googleUser.uid.slice(0, 5)}`;
      
      await setDoc(userDocRef, {
        id: googleUser.uid,
        name: googleUser.displayName || (userDoc.exists() ? userDoc.data().name : username),
        username: userDoc.exists() ? userDoc.data().username : username,
        username_lowercase: userDoc.exists() ? userDoc.data().username_lowercase : username.toLowerCase(),
        email: googleUser.email,
        profileImageUrl: googleUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${googleUser.uid}`,
        updatedAt: serverTimestamp(),
        ...(!userDoc.exists() ? {
          createdAt: serverTimestamp(),
          bio: "A.snap Creator 🎬",
        } : {})
      }, { merge: true });
      
      toast({ title: "Welcome Back! 👋", description: "Logged in successfully." });
      router.push('/');
    } catch (error: any) {
      console.error("Google login error:", error);
      toast({ title: "Login Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoggingIn(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
      toast({ title: "Welcome Back! 👋", description: "Logged in successfully." });
      router.push('/');
    } catch (error: any) {
      console.error("Error signing in: ", error);
      toast({ title: "Login Failed", description: "Invalid email or password.", variant: "destructive" });
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (isUserLoading || isRedirecting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black">
        <Loader2 className="animate-spin h-12 w-12 text-primary" />
        <p className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] text-primary/50 animate-pulse not-italic">Synchronizing...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
      {/* Back to Home Button */}
      <button 
        onClick={() => router.push('/')}
        className="absolute top-10 left-6 flex items-center gap-2 text-muted-foreground hover:text-white transition-colors group"
      >
        <div className="p-2 bg-white/5 rounded-full group-hover:bg-white/10">
          <ArrowLeft size={20} />
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest not-italic">Watch Reels</span>
      </button>

      <div className="w-full max-sm:max-w-sm space-y-12 text-center py-8">
        <div className="space-y-4 flex flex-col items-center">
            <div className="w-24 h-24 rounded-[2.5rem] shadow-2xl overflow-hidden mb-4">
                <Logo className="w-full h-full" />
            </div>
            <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tighter uppercase not-italic">A.snap</h1>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.3em] not-italic">Premium Video Sharing</p>
            </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 px-2">
            <div className="space-y-3">
                <Input 
                  type="email" 
                  placeholder="Email Address" 
                  className="h-14 text-base bg-secondary/40 border-white/5 rounded-2xl text-foreground focus:ring-primary px-6 not-italic" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoggingIn || isGoogleLoading}
                />
                <div className="space-y-2">
                  <Input 
                    type="password" 
                    placeholder="Password" 
                    className="h-14 text-base bg-secondary/40 border-white/5 rounded-2xl text-foreground focus:ring-primary px-6 not-italic" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoggingIn || isGoogleLoading}
                  />
                  <div className="text-right px-2">
                    <Link href="/forgot-password" className="text-[10px] font-black uppercase text-muted-foreground hover:text-primary transition-colors not-italic">
                      Forgot Password?
                    </Link>
                  </div>
                </div>
            </div>

            <Button type="submit" className="w-full h-16 text-lg font-black uppercase rounded-full bg-primary text-white shadow-lg active:scale-95 transition-all not-italic" disabled={isLoggingIn || isGoogleLoading}>
              {isLoggingIn ? <Loader2 className="animate-spin" /> : "Login"}
            </Button>
        </form>

        <div className="px-2 space-y-6">
            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/5"></span>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-background px-4 text-muted-foreground font-bold tracking-[0.3em] not-italic">New to A.snap?</span>
              </div>
            </div>

            <div className="flex flex-col gap-4">
                <Link href="/signup">
                   <button className="w-full border-2 border-primary h-16 rounded-full text-primary font-black uppercase text-lg shadow-lg active:scale-95 transition-all bg-primary/5 not-italic">
                      Create Account
                   </button>
                </Link>

                <Button 
                    variant="outline" 
                    className="w-full h-16 text-base font-bold rounded-full border-white/10 bg-secondary/20 hover:bg-secondary/40 transition-all flex items-center justify-center gap-3 not-italic"
                    onClick={handleGoogleLogin}
                    disabled={isGoogleLoading || isLoggingIn}
                >
                    {!isGoogleLoading ? (
                      <>
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                          <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                          <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Continue with Google
                      </>
                    ) : <Loader2 className="animate-spin" />}
                </Button>
            </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
