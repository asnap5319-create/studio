"use client";

import { Home, Search, Clapperboard, MessageCircle, CircleUser } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useUser, useDoc, useFirebase, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import type { UserProfile } from "@/models/user";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/discover", label: "Search", icon: Search },
  { href: "/reels", label: "Reels", icon: Clapperboard },
  { href: "/messages", label: "Inbox", icon: MessageCircle },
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
    <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-white/5 bg-background/95 backdrop-blur-xl shadow-[0_-5px_20px_rgba(0,0,0,0.5)]">
      <div className="grid h-16 grid-cols-5 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const isProfile = item.href === "/profile";

          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex flex-col items-center justify-center px-1 hover:bg-white/5 group"
            >
              <div className="relative flex flex-col items-center">
                {isProfile && user && userProfile?.profileImageUrl ? (
                  <div className={cn(
                    "w-6 h-6 rounded-full overflow-hidden border-2 transition-all duration-300",
                    isActive ? "border-primary scale-110 shadow-[0_0_10px_rgba(255,51,102,0.5)]" : "border-transparent opacity-70"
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
                      "transition-all duration-300 w-6 h-6",
                      isActive ? "text-primary scale-110 drop-shadow-[0_0_8px_rgba(255,51,102,0.4)]" : "text-white/50 group-hover:text-white"
                    )}
                  />
                )}
                
                {/* Active Indicator Dot */}
                {isActive && (
                  <div className="absolute -bottom-1.5 w-1 h-1 bg-primary rounded-full animate-in zoom-in duration-300" />
                )}
              </div>
              <span className={cn(
                "text-[7px] font-black uppercase mt-1.5 tracking-widest transition-colors not-italic",
                isActive ? "text-primary opacity-100" : "text-white/20 opacity-0 group-hover:opacity-100"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
