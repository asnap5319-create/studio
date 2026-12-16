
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
  SkipBack, SkipForward, Minimize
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
  onDelete?: () => void;
}

const ADMIN_EMAIL = "asnap5319@gmail.com";

export function PostCard({ post, isFocused = false, onDelete }: PostCardProps) {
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
  const [showControls, setShowControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isVideo = useMemo(() => {
    if (post.mediaType === 'video') return true;
    return post.mediaUrl.includes('/video/upload/') || post.mediaUrl.match(/\.(mp4|mov|webm|mkv|avi|ogg)$/i) !== null;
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
    
    // Auto-play when focused
    if (isFocused) {
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                video.play().catch(() => {});
                setIsPlaying(true);
            } else {
                video.pause();
                setIsPlaying(false);
            }
        }, { threshold: 0.8 });
        observer.observe(video);
        return () => observer.disconnect();
    }

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
    };
  }, [isFocused]);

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
    e.stopPropagation();
    const time = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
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
        toast({ title: "Video Deleted! 🗑️", description: "Aapki video hata di gayi hai." });
        onDelete?.();
    } catch (err) {
        console.error("Delete Error:", err);
        toast({ variant: 'destructive', title: "Delete Failed" });
    } finally {
        setIsDeleting(false);
        setIsDeleteDialogOpen(false);
    }
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="h-full w-full bg-black relative select-none not-italic animate-in fade-in duration-500 overflow-hidden">
      {/* The Main Long Video Container */}
      <div 
        ref={containerRef}
        className="absolute inset-0 z-0 bg-black flex items-center justify-center cursor-pointer"
        onClick={() => {
            setShowControls(!showControls);
            // Hide controls after 3 seconds of inactivity
            if (!showControls) setTimeout(() => setShowControls(false), 3000);
        }}
      >
        {isVideo ? (
            <video 
              ref={videoRef} 
              src={post.mediaUrl} 
              className="h-full w-full object-contain" 
              playsInline preload="metadata"
              muted={isMuted}
              onWaiting={() => setIsBuffering(true)} 
              onPlaying={() => { setIsBuffering(false); setIsPlaying(true); }}
              onPause={() => setIsPlaying(false)}
              controls={false}
              loop
            />
        ) : (
            <img src={post.mediaUrl} alt="" className="h-full w-full object-contain" />
        )}

        {/* Buffering Overlay */}
        {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <Loader2 className="w-12 h-12 text-primary animate-spin" />
            </div>
        )}

        {/* Center Play/Pause Indicator */}
        {!isPlaying && !isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-black/40 p-6 rounded-full backdrop-blur-sm border border-white/10 scale-110">
                    <Play size={48} className="text-white fill-white ml-2" />
                </div>
            </div>
        )}
      </div>

      {/* Side Action Buttons (Insta Style) */}
      <div className="absolute bottom-32 right-4 z-30 flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-1.5">
             <button onClick={handleLikeToggle} className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10 active:scale-150 transition-all">
                <Heart className={cn("h-7 w-7", isLiked ? "fill-primary text-primary" : "text-white")} />
             </button>
             <span className="text-[10px] font-black text-white drop-shadow-md">{localLikeCount}</span>
          </div>

          <div className="flex flex-col items-center gap-1.5">
             <Sheet open={isCommentSheetOpen} onOpenChange={setIsCommentSheetOpen}>
                <SheetTrigger asChild>
                    <button className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10 active:scale-125 transition-all">
                        <MessageCircle className="h-7 w-7 text-white" />
                    </button>
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[70vh] p-0 rounded-t-[3rem] bg-background border-none z-[1100]">
                    <SheetHeader className="sr-only"><SheetTitle>Comments</SheetTitle></SheetHeader>
                    <CommentSection postId={post.id} postOwnerId={post.userId} />
                </SheetContent>
             </Sheet>
             <span className="text-[10px] font-black text-white drop-shadow-md">{post.commentCount}</span>
          </div>

          <button 
            onClick={() => { navigator.clipboard.writeText(`https://asnap.vercel.app/profile/${post.userId}`); toast({ title: "Link Copied! 🔗" }); }} 
            className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10 active:scale-110 transition-transform"
          >
            <Share2 className="h-6 w-6 text-white" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10 active:scale-110 transition-transform">
                    <MoreVertical size={24} className="text-white" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-secondary text-white border-white/5 rounded-2xl min-w-[180px] z-[1001] shadow-2xl">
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

      {/* Bottom Info Overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 pt-20 bg-gradient-to-t from-black via-black/40 to-transparent">
          <div className="max-w-lg mx-auto space-y-4">
              <Link href={`/profile/${post.userId}`} className="flex items-center gap-3 w-fit">
                <Avatar className="h-10 w-10 border-2 border-white/20 shadow-xl">
                    <AvatarImage src={author?.profileImageUrl} className="object-cover" />
                    <AvatarFallback className="font-black bg-secondary uppercase text-[10px]">{author?.username?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <div className="flex items-center gap-1.5">
                        <p className="font-black text-sm text-white drop-shadow-md">@{author?.username}</p>
                        {isProfileAdmin && <BadgeCheck className="h-3.5 w-3.5 text-blue-400" />}
                    </div>
                    <p className="text-[9px] text-white/60 font-black uppercase tracking-widest">A.snap Premium</p>
                </div>
              </Link>

              <div className="space-y-1 max-w-[85%]">
                 <p className="text-sm font-medium text-white drop-shadow-md leading-relaxed line-clamp-3">
                    {post.caption}
                 </p>
                 <div className="flex items-center gap-2">
                    <div className="bg-white/10 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/5 flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-[9px] font-black uppercase text-white/80">{post.viewCount || 0} Views</span>
                    </div>
                 </div>
              </div>

              {/* Minimal Seek Bar */}
              <div className="pt-2">
                  <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                      <div className="h-full bg-primary transition-all duration-100 ease-linear" style={{ width: `${progressPercent}%` }} />
                  </div>
              </div>
          </div>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-secondary border-white/5 rounded-[2.5rem] p-8 z-[1200]">
            <AlertDialogHeader>
                <AlertDialogTitle className="text-center text-xl font-black uppercase tracking-tighter text-white">Delete Video?</AlertDialogTitle>
            </AlertDialogHeader>
            <div className="py-4 text-center">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
                    Bhai, kya aap waqai ise hatana chahte hain?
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
