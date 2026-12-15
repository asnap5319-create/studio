'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import type { Post } from '@/models/post';
import type { UserProfile } from '@/models/user';
import { useDoc, useFirebase, useMemoFirebase, useUser } from '@/firebase';
import { doc, updateDoc, increment, writeBatch, serverTimestamp, collection, deleteDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Heart, MessageCircle, BadgeCheck, Loader2, MoreVertical, Trash2, Volume2, VolumeX, Ban, Share2 } from 'lucide-react';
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
let globalMuted = true; 

export function PostCard({ post }: PostCardProps) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const viewCounted = useRef(false);

  const [isInView, setIsInView] = useState(false);
  const [isMuted, setIsMuted] = useState(globalMuted); 
  const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [localLikeCount, setLocalLikeCount] = useState(post.likeCount || 0);

  const isVideo = useMemo(() => {
    if (post.mediaType === 'video') return true;
    return post.mediaUrl.includes('/video/upload/') || post.mediaUrl.match(/\.(mp4|mov|webm|ogg)$/i) !== null;
  }, [post.mediaType, post.mediaUrl]);

  const isOwnPost = user?.uid === post.userId;
  const authorRef = useMemoFirebase(() => (firestore) ? doc(firestore, 'users', post.userId) : null, [firestore, post.userId]);
  const { data: author } = useDoc<UserProfile>(authorRef);
  const isProfileAdmin = author?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const likeRef = useMemoFirebase(() => (firestore && user?.uid) ? doc(firestore, 'users', post.userId, 'posts', post.id, 'likes', user.uid) : null, [firestore, user, post.id, post.userId]);
  const { data: likeData } = useDoc(likeRef);
  const isLiked = !!likeData;

  useEffect(() => { setLocalLikeCount(post.likeCount || 0); }, [post.likeCount]);

  const toggleMute = () => {
    if (!isVideo) return;
    const video = videoRef.current;
    if (!video) return;
    const newMuteState = !isMuted;
    globalMuted = newMuteState;
    video.muted = newMuteState;
    setIsMuted(newMuteState);
  };

  const handleLikeToggle = async () => {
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

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        setIsInView(entry.isIntersecting);
      });
    }, { threshold: 0.6 });
    
    if (cardRef.current) observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, []);

  const trackViewOnly = useCallback(async () => {
    if (!firestore || viewCounted.current) return;
    viewCounted.current = true;
    try {
        const postRef = doc(firestore, 'users', post.userId, 'posts', post.id);
        await updateDoc(postRef, { viewCount: increment(1) });
    } catch (err) {
        console.warn("View Tracking Failed.");
    }
  }, [firestore, post.userId, post.id]);

  useEffect(() => {
    if (!firestore || !post || !isVideo) return;
    const video = videoRef.current;
    if (!video) return;

    if (isInView) {
        video.muted = globalMuted;
        setIsMuted(globalMuted);
        video.play().then(() => trackViewOnly()).catch(() => {
            video.muted = true;
            video.play().catch(() => {});
        });
    } else {
        video.pause();
    }
  }, [isInView, firestore, post, isVideo, trackViewOnly]);

  return (
    <div ref={cardRef} className="w-full bg-background border-b border-white/5 pb-4 mb-4 select-none not-italic">
      {/* Header: User Info */}
      <div className="flex items-center justify-between p-4">
        {author && (
            <Link href={`/profile/${author.id}`} className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-white/10">
                <AvatarImage src={author.profileImageUrl} className="object-cover" />
                <AvatarFallback className="font-black bg-secondary">{author.username?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-1">
                    <p className="font-bold text-sm text-white">{author.username}</p>
                    {isProfileAdmin && <BadgeCheck className="h-4 w-4 text-blue-400" />}
                </div>
                <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">Creator</p>
              </div>
            </Link>
        )}
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="p-2 text-muted-foreground hover:text-white transition-colors"><MoreVertical size={20} /></button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-secondary text-white border-white/5 rounded-2xl min-w-[180px]">
                {(isOwnPost || user?.email === ADMIN_EMAIL) && (
                    <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="text-destructive font-black p-3 rounded-xl cursor-pointer">
                        <Trash2 className="h-4 w-4 mr-2" /> Delete Video
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => toast({ title: "Reported" })} className="font-bold p-3 rounded-xl cursor-pointer">
                    <Ban className="h-4 w-4 mr-2" /> Report
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Video/Image Container (16:9) */}
      <div className="relative w-full aspect-video bg-black overflow-hidden group">
        {isVideo ? (
            <video 
              ref={videoRef} 
              src={post.mediaUrl} 
              className="w-full h-full object-contain" 
              loop playsInline muted={isMuted} preload="metadata"
              onWaiting={() => setIsBuffering(true)} 
              onPlaying={() => setIsBuffering(false)}
            />
        ) : (
            <img src={post.mediaUrl} alt="" className="w-full h-full object-contain" onLoad={() => setIsBuffering(false)} />
        )}
        
        {isBuffering && (
            <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin opacity-50" />
            </div>
        )}

        {isVideo && (
            <button 
                onClick={(e) => { e.stopPropagation(); toggleMute(); }}
                className="absolute bottom-3 right-3 p-2 bg-black/40 backdrop-blur-md rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
        )}
      </div>

      {/* Actions & Stats */}
      <div className="px-4 py-4 space-y-3">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
                <button onClick={handleLikeToggle} className="flex items-center gap-2 text-white transition-all active:scale-110">
                    <Heart className={cn("h-6 w-6", isLiked ? "fill-primary text-primary" : "text-white")} />
                    <span className="text-xs font-bold">{localLikeCount}</span>
                </button>

                <Sheet open={isCommentSheetOpen} onOpenChange={setIsCommentSheetOpen}>
                    <SheetTrigger asChild>
                        <button className="flex items-center gap-2 text-white">
                            <MessageCircle className="h-6 w-6" />
                            <span className="text-xs font-bold">{post.commentCount}</span>
                        </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="h-[75vh] p-0 rounded-t-[2.5rem] bg-background border-none">
                        <SheetHeader className="sr-only"><SheetTitle>Comments</SheetTitle></SheetHeader>
                        <CommentSection postId={post.id} postOwnerId={post.userId} />
                    </SheetContent>
                </Sheet>

                <button onClick={() => toast({ title: "Sharing Soon!" })} className="text-white">
                    <Share2 className="h-6 w-6" />
                </button>
            </div>
            <div className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
                {post.viewCount || 0} Views
            </div>
        </div>

        <div className="space-y-1">
            <p className="text-sm font-medium text-white/90 line-clamp-2 leading-relaxed">
                <span className="font-bold mr-2">{author?.username}</span>
                {post.caption}
            </p>
        </div>
      </div>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="bg-secondary border-white/5 rounded-[2rem]">
            <AlertDialogHeader><AlertDialogTitle className="text-center uppercase font-black tracking-tight">Delete Video?</AlertDialogTitle></AlertDialogHeader>
            <AlertDialogFooter className="flex-col gap-2 mt-6">
                <AlertDialogAction onClick={async () => { if(firestore) { await deleteDoc(doc(firestore, 'users', post.userId, 'posts', post.id)); window.location.reload(); } }} className="bg-destructive hover:bg-destructive/90 rounded-xl h-12 font-black uppercase text-xs">Confirm Delete</AlertDialogAction>
                <AlertDialogCancel className="rounded-xl h-12 font-black uppercase text-xs bg-white/5 border-none">Cancel</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
