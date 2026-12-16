"use client";

import { Home, PlusSquare, CircleUser } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useUser, useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import type { UserProfile } from "@/models/user";

/**
 * अभिषेक भाई, अब नीचे सिर्फ वही 3 ऑप्शन हैं जो आपने माँगे थे:
 * 1. Home
 * 2. Video Upload (Create)
 * 3. Profile
 */
const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/create", label: "Create", icon: PlusSquare },
  { href: "/profile", label: "Profile", icon: CircleUser },
];

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const { firestore } = useFirebase();

  const userRef = useMemoFirebase(() => 
    (firestore && user) ? doc(firestore, 'users', user.uid) : null, 
    [firestore, user]
  );
  
  const { data: userProfile } = useDoc<UserProfile>(userRef);

  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-white/5 bg-black/95 backdrop-blur-xl shadow-[0_-5px_20px_rgba(0,0,0,0.8)]">
      <div className="grid h-16 grid-cols-3 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const isProfile = item.href === "/profile";

          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex flex-col items-center justify-center px-1 hover:bg-white/5 group transition-all"
            >
              <div className="relative flex flex-col items-center">
                {isProfile && user && userProfile?.profileImageUrl ? (
                  <div className={cn(
                    "w-7 h-7 rounded-full overflow-hidden border-2 transition-all duration-300",
                    isActive ? "border-primary scale-110 shadow-[0_0_12px_rgba(255,51,102,0.6)]" : "border-transparent opacity-60"
                  )}>
                      <Avatar className="w-full h-full">
                          <AvatarImage src={userProfile.profileImageUrl} className="object-cover" />
                          <AvatarFallback className="bg-secondary">
                             <item.icon className="w-4 h-4 text-muted-foreground" />
                          </AvatarFallback>
                      </Avatar>
                  </div>
                ) : (
                  <item.icon
                    className={cn(
                      "transition-all duration-300 w-7 h-7",
                      isActive ? "text-primary scale-110 drop-shadow-[0_0_10px_rgba(255,51,102,0.5)]" : "text-white/40 group-hover:text-white"
                    )}
                  />
                )}
                
                {isActive && (
                  <div className="absolute -bottom-2 w-1.5 h-1.5 bg-primary rounded-full animate-in zoom-in duration-300" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
