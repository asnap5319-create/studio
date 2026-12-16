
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
  Trash2, Play, Pause, Share2, AlertCircle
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(false);

  const isVideo = useMemo(() => {
    if (!post.mediaUrl) return false;
    if (post.mediaType === 'video') return true;
    return post.mediaUrl.includes('/video/upload/') || post.mediaUrl.match(/\.(mp4|mov|webm|mkv|avi|ogg)$/i) !== null;
  }, [post.mediaType, post.mediaUrl]);

  const isOwnPost = user?.uid === post.userId;
  const authorRef = useMemoFirebase(() => (firestore) ? doc(firestore, 'users', post.userId) : null, [firestore, post.userId]);
  const { data: author } = useDoc<UserProfile>(authorRef);
  const isProfileAdmin = author?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const likeRef = useMemoFirebase(() => (firestore && user?.uid) ? doc(firestore, 'users', post.userId, 'posts', post.id, 'likes', user.uid) : null, [firestore, user, post.id, post.userId]);
  const { data: likeData } = useDoc(likeRef);
  const isLiked = !!likeData;

  useEffect(() => { setLocalLikeCount(post.likeCount || 0); }, [post.likeCount]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;

    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleDurationChange = () => setDuration(video.duration);
    const handleError = () => {
        console.warn("Video failed to load:", post.mediaUrl);
        setHasError(true);
    };
    
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('error', handleError);
    
    if (isFocused) {
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !hasError) {
                video.play().catch(() => {});
                setIsPlaying(true);
                trackView();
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
      video.removeEventListener('error', handleError);
    };
  }, [isFocused, isVideo, hasError, post.mediaUrl]);

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isVideo || !videoRef.current || hasError) return;
    
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
    
    setShowControls(true);
    setTimeout(() => setShowControls(false), 2000);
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
    if (!firestore || !post.id || !post.userId) return;
    try {
        const postRef = doc(firestore, 'users', post.userId, 'posts', post.id);
        await updateDoc(postRef, { viewCount: increment(1) });
    } catch (err) {
        // Silently fail view tracking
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
        toast({ title: "Video Deleted! 🗑️", description: "अभिषेक भाई, आपकी वीडियो हट गई है।" });
        onDelete?.();
    } catch (err) {
        toast({ variant: 'destructive', title: "Delete Failed" });
    } finally {
        setIsDeleting(false);
        setIsDeleteDialogOpen(false);
    }
  };

  // Skip rendering if no media URL
  if (!post.mediaUrl) return null;

  return (
    <div className="h-full w-full bg-black relative select-none not-italic overflow-hidden">
      {/* Video Content */}
      <div 
        className="absolute inset-0 z-0 bg-black flex items-center justify-center cursor-pointer"
        onClick={togglePlay}
      >
        {hasError ? (
            <div className="flex flex-col items-center gap-4 text-muted-foreground">
                <AlertCircle size={48} className="opacity-20" />
                <p className="text-[10px] font-black uppercase tracking-widest opacity-40">Source Error अभिषेक भाई</p>
            </div>
        ) : isVideo ? (
            <video 
              ref={videoRef} 
              src={post.mediaUrl} 
              className="h-full w-full object-contain" 
              playsInline 
              muted={false}
              onWaiting={() => setIsBuffering(true)} 
              onPlaying={() => setIsBuffering(false)}
              loop
            />
        ) : (
            <img src={post.mediaUrl} alt="" className="h-full w-full object-contain" />
        )}

        {/* Play/Pause/Buffering HUD */}
        {!hasError && (
            <div className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300",
                (showControls || !isPlaying || isBuffering) ? "opacity-100" : "opacity-0"
            )}>
                {isBuffering ? (
                    <Loader2 className="w-16 h-16 text-white animate-spin" />
                ) : !isPlaying ? (
                    <div className="bg-black/40 p-6 rounded-full backdrop-blur-sm border border-white/10 scale-125">
                        <Play size={48} className="text-white fill-white ml-2" />
                    </div>
                ) : showControls ? (
                    <div className="bg-black/40 p-6 rounded-full backdrop-blur-sm border border-white/10 scale-125">
                        <Pause size={48} className="text-white fill-white" />
                    </div>
                ) : null}
            </div>
        )}
      </div>

      {/* Side Actions */}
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
            onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(`https://asnap.vercel.app/profile/${post.userId}`); toast({ title: "Link Copied! 🔗" }); }} 
            className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10"
          >
            <Share2 className="h-6 w-6 text-white" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button onClick={(e) => e.stopPropagation()} className="p-3 bg-black/20 backdrop-blur-md rounded-full border border-white/10">
                    <MoreVertical size={24} className="text-white" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-secondary text-white border-white/5 rounded-2xl min-w-[180px] z-[1001] shadow-2xl">
                {isOwnPost && (
                    <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-destructive font-black p-3 rounded-xl cursor-pointer">
                        <Trash2 className="h-4 w-4 mr-2" /> Delete Video
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => toast({ title: "Reported! ✅" })} className="font-bold p-3 rounded-xl cursor-pointer">
                    <BadgeCheck className="h-4 w-4 mr-2" /> Report
                </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
      </div>

      {/* Bottom Info & YouTube Style Seek Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 pt-20 bg-gradient-to-t from-black via-black/60 to-transparent">
          <div className="max-w-lg mx-auto space-y-4">
              <Link href={`/profile/${post.userId}`} className="flex items-center gap-3 w-fit" onClick={(e) => e.stopPropagation()}>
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
                 <p className="text-sm font-medium text-white drop-shadow-md leading-relaxed line-clamp-2">
                    {post.caption}
                 </p>
                 <div className="bg-white/10 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/5 w-fit flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[9px] font-black uppercase text-white/80">{post.viewCount || 0} Views</span>
                 </div>
              </div>

              {/* YouTube Style Red Seek Bar */}
              <div className="pt-2 flex items-center gap-3">
                  <span className="text-[9px] font-bold text-white/80 tabular-nums">
                      {Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}
                  </span>
                  <div className="relative flex-1 group/bar">
                      <input 
                        type="range" 
                        min="0" 
                        max={duration || 100} 
                        value={currentTime}
                        onChange={handleSeek}
                        onClick={(e) => e.stopPropagation()}
                        className="video-seek-bar w-full cursor-pointer accent-primary"
                        disabled={hasError}
                      />
                  </div>
                  <span className="text-[9px] font-bold text-white/40 tabular-nums">
                      {Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}
                  </span>
              </div>
          </div>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-secondary border-white/5 rounded-[2.5rem] p-8 z-[1200]">
            <AlertDialogHeader><AlertDialogTitle className="text-center text-xl font-black uppercase text-white">Delete Video?</AlertDialogTitle></AlertDialogHeader>
            <div className="py-4 text-center">
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
                    अभिषेक भाई, क्या आप वाकई इसे हटाना चाहते हैं?
                </p>
            </div>
            <AlertDialogFooter className="flex-col sm:flex-col gap-3 mt-4">
                <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90 rounded-2xl h-14 font-black uppercase text-xs">
                    {isDeleting ? "Deleting..." : "Confirm Delete"}
                </AlertDialogAction>
                <AlertDialogCancel className="rounded-2xl h-14 font-black uppercase text-xs bg-white/5 border-none">Cancel</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
