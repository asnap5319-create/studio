
'use client';
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogTitle, DialogHeader } from "@/components/ui/dialog";
import { useCollection, useDoc, useFirebase, useMemoFirebase, useUser } from "@/firebase";
import { collection, doc, query, orderBy } from "firebase/firestore";
import { MoreVertical, LogOut, BadgeCheck, Loader2, Settings, ShieldCheck, Heart, Clapperboard, Edit2, Youtube, LayoutDashboard, Share2 } from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { signOut } from "firebase/auth";
import { EditProfileSheet } from "@/components/edit-profile";
import { YoutubeConnect } from "@/components/youtube-connect";
import { InstagramConnect } from "@/components/instagram-connect";
import type { UserProfile } from "@/models/user";
import type { Post } from "@/models/post";
import { BottomNav } from "@/components/bottom-nav";
import { PostCard } from "@/components/post-card";
import { ProfileShareSheet } from "@/components/profile-share-sheet";
import Image from "next/image";

const ADMIN_EMAIL = "asnap5319@gmail.com";

export default function ProfilePage() {
    const params = useParams();
    const userId = params?.userId as string;
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    const { firestore, auth } = useFirebase();
    
    const [isEditSheetOpen, setIsEditSheetOpen] = useState(false);
    const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<Post | null>(null);

    const isOwnProfile = user?.uid === userId;
    const isCurrentUserAdmin = user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
    
    const userProfileRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);
    const isProfileAdmin = userProfile?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

    const userPostsQuery = useMemoFirebase(() => 
        (firestore && userId) ? query(collection(firestore, 'users', userId, 'posts'), orderBy('createdAt', 'desc')) : null, 
    [firestore, userId]);

    const { data: posts } = useCollection<Post>(userPostsQuery);

    const handleLogout = async () => {
        await signOut(auth!);
        router.push('/login?auth=true');
    };

    if (isUserLoading || isProfileLoading) return <div className="h-screen flex items-center justify-center bg-background"><Loader2 className="animate-spin text-primary h-10 w-10" /></div>;
    
    return (
        <div className="min-h-screen bg-background text-foreground pb-32 select-none">
            <header className="p-4 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-md z-20 border-b border-border/50">
                <div className="flex items-center gap-2">
                   <h1 className="text-xl font-black tracking-tighter uppercase">{userProfile?.username || 'Profile'}</h1>
                </div>
                <div className="flex items-center gap-2">
                    {isOwnProfile && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="rounded-full bg-secondary/50"><MoreVertical /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-popover text-popover-foreground border-border rounded-2xl min-w-[220px] p-2 shadow-2xl z-[100]">
                                <DropdownMenuItem onSelect={() => setIsEditSheetOpen(true)} className="font-bold p-4 rounded-xl focus:bg-accent cursor-pointer">
                                    <Settings className="mr-3 h-5 w-5 text-primary" /> Edit Profile
                                </DropdownMenuItem>
                                {isCurrentUserAdmin && (
                                    <DropdownMenuItem onSelect={() => router.push('/admin')} className="font-bold p-4 rounded-xl focus:bg-accent cursor-pointer">
                                        <ShieldCheck className="mr-3 h-5 w-5 text-blue-600" /> Admin Panel
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onSelect={handleLogout} className="font-bold p-4 rounded-xl focus:bg-accent cursor-pointer text-destructive">
                                    <LogOut className="mr-3 h-5 w-5" /> Logout
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </header>

            <main className="w-full space-y-8 mt-6">
                <div className="px-4">
                    <div className="flex flex-col items-center text-center gap-4">
                        <div className="relative">
                            <Avatar className="h-24 w-24 border-4 border-secondary shadow-xl">
                                <AvatarImage src={userProfile?.profileImageUrl} className="object-cover" />
                                <AvatarFallback className="text-3xl font-black bg-secondary">{userProfile?.username?.[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            {userProfile?.isMonetized && (
                                <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-1 border-4 border-background shadow-lg">
                                    <DollarSign size={14} className="text-white" />
                                </div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-xl font-black tracking-tighter uppercase flex items-center justify-center gap-2">
                                {userProfile?.username}
                                {isProfileAdmin && <BadgeCheck className="h-5 w-5 text-blue-400" />}
                            </h2>
                            <p className="text-xs text-muted-foreground font-medium max-w-xs mx-auto">{userProfile?.bio || "A.snap Creator🎬"}</p>
                        </div>
                    </div>

                    <div className="mt-6 flex gap-2">
                        {isOwnProfile ? (
                            <>
                                <Button 
                                    onClick={() => router.push(`/profile/${userId}/dashboard`)}
                                    className="flex-1 bg-primary hover:bg-primary/90 text-white h-11 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2 shadow-lg shadow-primary/20"
                                >
                                    <LayoutDashboard size={14} /> Earnings
                                </Button>
                                <Button 
                                    onClick={() => setIsEditSheetOpen(true)}
                                    className="flex-1 bg-secondary/50 hover:bg-secondary border border-white/5 h-11 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2"
                                >
                                    <Edit2 size={14} /> Edit
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button className="flex-1 bg-primary text-white h-11 rounded-xl font-black uppercase text-[10px] tracking-widest">
                                    Follow
                                </Button>
                                <Button onClick={() => setIsShareSheetOpen(true)} variant="outline" className="flex-1 border-white/5 bg-secondary/50 h-11 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2">
                                    <Share2 size={14} /> Share
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Dashboard & Socials */}
                {isOwnProfile && (
                    <div className="px-4 space-y-4">
                        <InstagramConnect userProfile={userProfile} />
                        <YoutubeConnect userProfile={userProfile} />
                    </div>
                )}

                <div className="grid grid-cols-3 border-y border-border/50 py-4">
                    <div className="text-center">
                        <p className="font-black text-lg">{posts?.length || 0}</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">Posts</p>
                    </div>
                    <div className="text-center border-x border-border/50">
                        <p className="font-black text-lg">0</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">Followers</p>
                    </div>
                    <div className="text-center">
                        <p className="font-black text-lg">0</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase">Following</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-0.5 px-0.5">
                    {posts?.map((post) => (
                        <div key={post.id} className="aspect-[9/16] relative bg-secondary cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setSelectedPost(post)}>
                            {post.mediaType === 'video' || post.mediaUrl.includes('/video/upload/') ? (
                                <video src={post.mediaUrl} className="w-full h-full object-cover" muted playsInline />
                            ) : (
                                <Image src={post.mediaUrl} alt="" fill className="object-cover" unoptimized />
                            )}
                            <div className="absolute bottom-2 left-2 flex items-center gap-1">
                                <Heart className="w-3 h-3 text-white fill-white" />
                                <span className="text-[10px] font-black text-white">{post.likeCount || 0}</span>
                            </div>
                        </div>
                    ))}
                    {posts?.length === 0 && (
                        <div className="col-span-3 py-20 flex flex-col items-center justify-center text-muted-foreground gap-3">
                            <Clapperboard className="w-12 h-12 opacity-20" />
                            <p className="text-sm font-bold uppercase opacity-40">No posts yet</p>
                        </div>
                    )}
                </div>
            </main>

            <Dialog open={!!selectedPost} onOpenChange={(open) => !open && setSelectedPost(null)}>
                <DialogContent className="p-0 border-0 bg-black w-full max-w-lg h-screen sm:h-[90vh] flex items-center justify-center">
                    {selectedPost && (
                    <>
                        <DialogHeader className="sr-only"><DialogTitle>Post Preview</DialogTitle></DialogHeader>
                        <PostCard post={selectedPost} isFocused />
                    </>
                    )}
                </DialogContent>
            </Dialog>

            <EditProfileSheet open={isEditSheetOpen} onOpenChange={setIsEditSheetOpen} userProfile={userProfile} />
            
            <Dialog open={isShareSheetOpen} onOpenChange={setIsShareSheetOpen}>
                <DialogContent className="p-0 border-0 bg-background w-full max-w-lg h-[60vh] rounded-t-[3rem] overflow-hidden">
                    <DialogHeader className="sr-only"><DialogTitle>Share Profile</DialogTitle></DialogHeader>
                    {userProfile && (
                        <ProfileShareSheet 
                            targetUserId={userProfile.id} 
                            targetUsername={userProfile.username} 
                            targetProfileImage={userProfile.profileImageUrl} 
                            onClose={() => setIsShareSheetOpen(false)} 
                        />
                    )}
                </DialogContent>
            </Dialog>

            <BottomNav />
        </div>
    );
}

function DollarSign({ size, className }: { size: number, className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <line x1="12" y1="1" x2="12" y2="23"></line>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
        </svg>
    )
}
