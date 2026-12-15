'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import type { Post } from '@/models/post';
import type { UserProfile } from '@/models/user';
import { useDoc, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { doc, updateDoc, increment, writeBatch, serverTimestamp, collection, deleteDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { 
  Heart, MessageCircle, BadgeCheck, Loader2, MoreVertical, 
  Trash2, Maximize, Play, Pause, Share2, Volume2, VolumeX,
  SkipBack, SkipForward, Settings, Cast, Captions
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CommentSection } from './comment-section';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from '@/components/ui/alert-dialog';

interface PostCardProps {
  post: Post;
  isFocused?: boolean;
}

const ADMIN_EMAIL = "asnap5319@gmail.com";

export function PostCard({ post, isFocused = false }: PostCardProps) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);

  const isVideo = useMemo(() => {
    if (post.mediaType === 'video') return true;
    return post.mediaUrl.includes('/video/upload/') || post.mediaUrl.match(/\.(mp4|mov|webm|ogg)$/i) !== null;
  }, [post.mediaType, post.mediaUrl]);

  const isOwnPost = user?.uid === post.userId;
  const authorRef = useMemoFirebase(() => (firestore) ? doc(firestore, 'users', post.userId) : null, [firestore, post.userId]);
  const { data: author } = useDoc<UserProfile>(authorRef);
  const isProfileAdmin = author?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const isCurrentUserAdmin = user?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const likeRef = useMemoFirebase(() => (firestore && user?.uid) ? doc(firestore, 'users', post.userId, 'posts', post.id, 'likes', user.uid) : null, [firestore, user, post.id, post.userId]);
  const { data: likeData } = useDoc(likeRef);
  const isLiked = !!likeData;

  useEffect(() => { setLocalLikeCount(post.likeCount || 0); }, [post.likeCount]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleDurationChange = () => setDuration(video.duration);
    
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    
    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
    };
  }, []);

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isVideo || !videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
      trackView();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const skipTime = (amount: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      videoRef.current.currentTime += amount;
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFullScreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    if (container.requestFullscreen) {
      container.requestFullscreen();
    } else if ((container as any).webkitRequestFullscreen) {
      (container as any).webkitRequestFullscreen();
    }

    if (window.screen.orientation && (window.screen.orientation as any).lock) {
      (window.screen.orientation as any).lock('landscape').catch(() => {});
    }
  };

  const trackView = async () => {
    if (!firestore) return;
    try {
        const postRef = doc(firestore, 'users', post.userId, 'posts', post.id);
        await updateDoc(postRef, { viewCount: increment(1) });
    } catch (err) {
        console.warn("View Tracking Failed.");
    }
  };

  const handleLikeToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) { router.push('/login?auth=true'); return; }
    if (!firestore || isLiking) return;
    
    const shouldLike = !isLiked;
    setIsLiking(true);
    // Optimistic UI update
    setLocalLikeCount(prev => shouldLike ? prev + 1 : Math.max(0, prev - 1));

    try {
      const batch = writeBatch(firestore);
      const postRef = doc(firestore, 'users', post.userId, 'posts', post.id);
      const likeDocRef = doc(firestore, 'users', post.userId, 'posts', post.id, 'likes', user.uid);
      
      if (!shouldLike) {
        batch.update(postRef, { likeCount: increment(-1) });
        batch.delete(likeDocRef);
      } else {
        batch.update(postRef, { likeCount: increment(1) });
        batch.set(likeDocRef, { userId: user.uid, createdAt: serverTimestamp() });
        
        if (post.userId !== user.uid) {
            const notifRef = doc(collection(firestore, 'users', post.userId, 'notifications'));
            batch.set(notifRef, {
                type: 'like',
                senderId: user.uid,
                recipientId: post.userId,
                postId: post.id,
                read: false,
                createdAt: serverTimestamp()
            });
        }
      }
      await batch.commit(); 
    } catch (e) { 
        console.error("Like Error:", e);
        // Rollback on error
        setLocalLikeCount(prev => shouldLike ? Math.max(0, prev - 1) : prev + 1); 
    } finally { 
        setIsLiking(false); 
    }
  };

  const handleDelete = async () => {
    if (!firestore || isDeleting) return;
    setIsDeleting(true);
    try {
        await deleteDoc(doc(firestore, 'users', post.userId, 'posts', post.id));
        toast({ title: "Video Deleted! 🗑️", description: "Aapki video safaltapurvak hata di gayi hai." });
    } catch (err) {
        console.error("Delete Error:", err);
        toast({ variant: 'destructive', title: "Delete Failed", description: "Video delete karne me dikkat hui." });
    } finally {
        setIsDeleting(false);
        setIsDeleteDialogOpen(false);
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={cn(
      "w-full bg-background border-b border-white/5 pb-6 select-none not-italic animate-in fade-in duration-500",
      isFocused ? "max-w-4xl mx-auto" : "mb-2"
    )}>
      {/* Header: User Info */}
      <div className="flex items-center justify-between p-4">
        {author && (
            <Link href={`/profile/${author.id}`} className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-white/10 shadow-lg">
                <AvatarImage src={author.profileImageUrl} className="object-cover" />
                <AvatarFallback className="font-black bg-secondary uppercase">{author.username?.[0]}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-1">
                    <p className="font-bold text-sm text-white">@{author.username}</p>
                    {isProfileAdmin && <BadgeCheck className="h-3.5 w-3.5 text-blue-400" />}
                </div>
                <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">A.snap Video Pro</p>
              </div>
            </Link>
        )}
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="p-2 text-muted-foreground hover:text-white transition-colors"><MoreVertical size={20} /></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-secondary text-white border-white/5 rounded-2xl min-w-[180px] z-50 shadow-2xl">
                {(isOwnPost || isCurrentUserAdmin) && (
                    <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-destructive font-black p-3 rounded-xl cursor-pointer">
                        <Trash2 className="h-4 w-4 mr-2" /> Delete Video
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => toast({ title: "Video Reported! ✅" })} className="font-bold p-3 rounded-xl cursor-pointer">
                    <BadgeCheck className="h-4 w-4 mr-2" /> Report
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Video Container (Strict 16:9 Landscape) */}
      <div 
        ref={containerRef}
        className={cn(
          "relative w-full aspect-video bg-black overflow-hidden group cursor-pointer shadow-2xl transition-all duration-300",
          isFocused && "rounded-2xl"
        )}
        onClick={() => setShowControls(!showControls)}
      >
        {isVideo ? (
            <video 
              ref={videoRef} 
              src={post.mediaUrl} 
              className="w-full h-full object-contain" 
              playsInline preload="metadata"
              muted={isMuted}
              onWaiting={() => setIsBuffering(true)} 
              onPlaying={() => { setIsBuffering(false); setIsPlaying(true); }}
              onPause={() => setIsPlaying(false)}
              controls={false}
              loop
            />
        ) : (
            <img src={post.mediaUrl} alt="" className="w-full h-full object-contain" />
        )}
        
        {/* YouTube Style Overlay Controls */}
        <div className={cn(
            "absolute inset-0 flex flex-col justify-between transition-opacity duration-300 bg-black/50 z-20",
            showControls || !isPlaying ? "opacity-100" : "opacity-0"
        )}>
            {/* Top Bar: Title & System Icons */}
            <div className="p-4 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex-1 pr-10">
                   <h3 className="text-sm font-bold text-white truncate max-w-[250px]">{post.caption}</h3>
                   <p className="text-[10px] text-white/60 font-medium">@{author?.username}</p>
                </div>
                <div className="flex items-center gap-4">
                    <Cast size={20} className="text-white opacity-80" />
                    <Captions size={20} className="text-white opacity-80" />
                    <Settings size={20} className="text-white opacity-80" />
                </div>
            </div>

            {/* Center: Play/Pause and Skip Buttons */}
            <div className="flex items-center justify-center gap-10 md:gap-20">
                <button onClick={(e) => skipTime(-10, e)} className="p-2 text-white hover:scale-110 transition-transform flex flex-col items-center gap-1">
                    <SkipBack size={32} className="fill-white" />
                    <span className="text-[10px] font-black">-10s</span>
                </button>
                
                <button onClick={togglePlay} className="bg-white/10 p-5 rounded-full backdrop-blur-md border border-white/20 scale-125 active:scale-90 transition-transform">
                    {isBuffering ? (
                        <Loader2 className="w-10 h-10 text-white animate-spin" />
                    ) : (
                        isPlaying ? <Pause size={48} className="text-white fill-white" /> : <Play size={48} className="text-white fill-white ml-1.5" />
                    )}
                </button>

                <button onClick={(e) => skipTime(10, e)} className="p-2 text-white hover:scale-110 transition-transform flex flex-col items-center gap-1">
                    <SkipForward size={32} className="fill-white" />
                    <span className="text-[10px] font-black">+10s</span>
                </button>
            </div>

            {/* Bottom: Pro Seek Bar & Time */}
            <div className="p-4 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col gap-2">
                <div className="flex items-center justify-between text-white text-[11px] font-bold px-1">
                    <div className="flex items-center gap-2">
                        <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
                        <div className="w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
                        <span className="text-[9px] uppercase tracking-widest opacity-80">Live Landscape</span>
                    </div>
                    <div className="flex items-center gap-4">
                         <button onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }} className="hover:scale-110 transition-transform">
                            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                        </button>
                        <button onClick={handleFullScreen} className="hover:scale-110 transition-transform">
                            <Maximize size={20} />
                        </button>
                    </div>
                </div>
                
                {/* Red YouTube Seek Bar */}
                <div className="relative h-4 flex items-center group/seek">
                    <input 
                        type="range" 
                        min="0" 
                        max={duration || 0} 
                        value={currentTime} 
                        onChange={handleSeek}
                        onClick={(e) => e.stopPropagation()}
                        className="video-seek-bar z-30"
                    />
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-red-600 rounded-full z-20 pointer-events-none" style={{ width: `${progressPercent}%` }} />
                </div>
            </div>
        </div>
      </div>

      {/* Actions & Stats */}
      <div className={cn("px-4 py-4 space-y-4", isFocused && "bg-secondary/10 rounded-b-2xl")}>
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
                <button onClick={handleLikeToggle} className="flex items-center gap-2 group transition-all active:scale-125">
                    <div className={cn("p-2 rounded-full transition-colors", isLiked ? "bg-primary/10" : "bg-white/5")}>
                        <Heart className={cn("h-6 w-6 transition-all", isLiked ? "fill-primary text-primary" : "text-white")} />
                    </div>
                    <span className={cn("text-xs font-black", isLiked ? "text-primary" : "text-white")}>{localLikeCount}</span>
                </button>

                <Sheet open={isCommentSheetOpen} onOpenChange={setIsCommentSheetOpen}>
                    <SheetTrigger asChild>
                        <button className="flex items-center gap-2">
                            <div className="p-2 bg-white/5 rounded-full">
                                <MessageCircle className="h-6 w-6 text-white" />
                            </div>
                            <span className="text-xs font-black text-white">{post.commentCount}</span>
                        </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="h-[75vh] p-0 rounded-t-[3rem] bg-background border-none z-[100]">
                        <SheetHeader className="sr-only"><SheetTitle>Comments</SheetTitle></SheetHeader>
                        <CommentSection postId={post.id} postOwnerId={post.userId} />
                    </SheetContent>
                </Sheet>

                <button onClick={() => { navigator.clipboard.writeText(`https://asnap.vercel.app/profile/${post.userId}`); toast({ title: "Professional Link Copied! 🔗" }); }} className="p-2 bg-white/5 rounded-full active:scale-110 transition-transform">
                    <Share2 className="h-5 w-5 text-white" />
                </button>
            </div>
            <div className="bg-secondary/50 px-3 py-1.5 rounded-full border border-white/5">
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
                    {post.viewCount || 0} Views
                </p>
            </div>
        </div>

        <div className="space-y-1.5 bg-secondary/20 p-4 rounded-2xl border border-white/5">
            <p className="text-sm font-medium text-white/90 leading-relaxed">
                <span className="font-black text-primary mr-2 uppercase">@{author?.username}</span>
                {post.caption}
            </p>
            <div className="flex flex-wrap gap-2 mt-2">
                {post.hashtags?.map((tag, i) => (
                    <span key={i} className="text-[10px] font-black text-blue-400 uppercase tracking-tighter">#{tag.replace('#','')}</span>
                ))}
            </div>
        </div>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-secondary border-white/5 rounded-[2.5rem] p-8">
            <AlertDialogHeader>
                <AlertDialogTitle className="text-center text-xl font-black uppercase tracking-tighter text-white">Delete Video?</AlertDialogTitle>
            </AlertDialogHeader>
            <div className="py-4 text-center">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
                    This action cannot be undone. Your video will be permanently removed from A.snap.
                </p>
            </div>
            <AlertDialogFooter className="flex-col sm:flex-col gap-3 mt-4">
                <AlertDialogAction 
                    onClick={handleDelete} 
                    disabled={isDeleting}
                    className="bg-destructive hover:bg-destructive/90 rounded-2xl h-14 font-black uppercase text-xs shadow-lg shadow-destructive/20"
                >
                    {isDeleting ? "Deleting..." : "Confirm Delete"}
                </AlertDialogAction>
                <AlertDialogCancel className="rounded-2xl h-14 font-black uppercase text-xs bg-white/5 border-none hover:bg-white/10">Cancel</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
