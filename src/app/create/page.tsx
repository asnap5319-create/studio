
'use client';

import { useState, ChangeEvent, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp, doc, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { 
  UploadCloud, Loader2, Type, Palette, 
  ChevronLeft, Volume2, VolumeX
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { UserProfile } from '@/models/user';

const COLORS = [
    { name: 'White', value: '#ffffff' },
    { name: 'Primary', value: 'hsl(var(--primary))' },
    { name: 'Yellow', value: '#fbbf24' },
    { name: 'Cyan', value: '#22d3ee' },
    { name: 'Green', value: '#4ade80' },
    { name: 'Orange', value: '#f97316' }
];

function CreatePostContent() {
  const { firestore } = useFirebase();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [overlayText, setOverlayText] = useState('');
  const [overlayColor, setOverlayColor] = useState('#ffffff');
  const [overlayY, setOverlayY] = useState(50);
  const [overlayX, setOverlayX] = useState(50);
  const [showTextSettings, setShowTextSettings] = useState(false);
  const [isPreviewMuted, setIsPreviewMuted] = useState(false);

  const { data: userProfile } = useDoc<UserProfile>(useMemoFirebase(() => 
    (firestore && user) ? doc(firestore, 'users', user.uid) : null, [firestore, user]));

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Please upload an image or video.' });
        return;
      }
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setMediaType(file.type.startsWith('image/') ? 'image' : 'video');
    }
  };

  const handlePost = async () => {
    if (!user || !mediaFile || !firestore) {
        if (!user) toast({ variant: 'destructive', title: 'Login Required', description: 'Please login to post reels.' });
        return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
        const formData = new FormData();
        formData.append('file', mediaFile);
        formData.append('upload_preset', "video_upload");
        
        const resourceType = mediaFile.type.startsWith('video') ? 'video' : 'image';
        
        // Using a reliable public cloud name for testing if dipz5jsls fails, 
        // but keeping yours as primary.
        const response = await fetch(`https://api.cloudinary.com/v1_1/dipz5jsls/${resourceType}/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message || 'Cloudinary upload failed.');

        setUploadProgress(60);

        const mediaUrl = data.secure_url;
        const collectionRef = collection(firestore, 'users', user.uid, 'posts');

        const expiryDate = new Date();
        expiryDate.setFullYear(expiryDate.getFullYear() + 10);

        await addDoc(collectionRef, {
            userId: user.uid,
            username: userProfile?.username || 'user',
            profileImageUrl: userProfile?.profileImageUrl || '',
            mediaUrl,
            mediaType: resourceType,
            caption: caption.trim() || 'No caption',
            hashtags: caption.match(/#\w+/g) || [],
            createdAt: serverTimestamp(),
            expiresAt: Timestamp.fromDate(expiryDate),
            likeCount: 0,
            commentCount: 0,
            viewCount: 0,
            adImpressions: 0,
            estimatedEarnings: 0,
            overlayText: overlayText.trim() || null,
            overlayColor,
            overlayPosition: overlayY,
            overlayX
        });

        setUploadProgress(100);
        toast({ title: "Reel Live! 🎬", description: "Your reel is now visible to everyone." });
        router.push('/');

    } catch (e: any) {
        console.error("Upload Error:", e);
        toast({ variant: 'destructive', title: 'Upload Failed ❌', description: e.message || "Please check your internet connection." });
    } finally {
        setIsUploading(false);
    }
  };

  if (isUserLoading) return <div className="flex h-screen items-center justify-center bg-black"><Loader2 className="animate-spin text-primary h-10 w-10" /></div>

  return (
    <div className="flex h-screen flex-col bg-black text-white overflow-hidden select-none">
      <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
        {mediaPreview ? (
            <div className="relative w-full h-full">
                {mediaType === 'video' ? (
                    <video src={mediaPreview} className="w-full h-full object-cover" autoPlay loop muted={isPreviewMuted} playsInline />
                ) : (
                    <Image src={mediaPreview} alt="Preview" fill className="object-cover" />
                )}

                {overlayText && (
                    <div 
                        className="absolute px-4 text-center pointer-events-none z-20"
                        style={{ top: `${overlayY}%`, left: `${overlayX}%`, transform: 'translate(-50%, -50%)', color: overlayColor, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
                    >
                        <p className="text-2xl md:text-3xl font-black not-italic uppercase tracking-tighter leading-tight drop-shadow-2xl">{overlayText}</p>
                    </div>
                )}

                <button onClick={() => mediaFile ? setMediaFile(null) : router.back()} className="absolute top-10 left-6 z-50 p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10 flex items-center gap-2">
                  <ChevronLeft className="h-6 w-6" />
                </button>

                <div className="absolute top-10 right-6 flex flex-col gap-4 z-50">
                    <button onClick={() => setShowTextSettings(!showTextSettings)} className={cn("p-3 rounded-full bg-black/30 backdrop-blur-md border border-white/10", showTextSettings && "bg-white text-black")}><Type className="h-6 w-6" /></button>
                    <button onClick={() => setIsPreviewMuted(!isPreviewMuted)} className="p-3 rounded-full bg-black/30 backdrop-blur-md border border-white/10">{isPreviewMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}</button>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6 pb-32 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none">
                    <div className="pointer-events-auto">
                        <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Write a reel caption..." className="bg-transparent border-none text-white placeholder:text-white/60 p-0 h-12 text-lg font-medium focus-visible:ring-0 not-italic" disabled={isUploading} />
                    </div>
                </div>

                <div className="absolute bottom-8 left-0 right-0 px-6 flex items-center justify-end z-50 pointer-events-auto">
                    <button onClick={handlePost} disabled={isUploading} className="bg-primary hover:bg-primary/90 text-white px-10 h-14 rounded-full flex items-center gap-3 shadow-2xl active:scale-95 transition-all font-black uppercase tracking-widest text-sm not-italic">
                        {isUploading ? <Loader2 className="animate-spin h-5 w-5" /> : <span>Share Reel</span>}
                    </button>
                </div>
            </div>
        ) : (
            <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer group bg-gradient-to-br from-neutral-900 to-black">
                <div className="text-center">
                    <div className="w-24 h-24 bg-primary/20 rounded-[2rem] flex items-center justify-center mb-6 mx-auto border border-primary/30">
                        <UploadCloud className="w-12 h-12 text-primary animate-pulse" />
                    </div>
                    <h2 className="text-xl font-black uppercase tracking-[0.2em] not-italic text-primary">New Reel</h2>
                    <p className="text-[10px] text-muted-foreground mt-4 uppercase tracking-[0.4em] opacity-50 not-italic">Upload from Gallery</p>
                </div>
                <input type="file" className="hidden" accept="video/*,image/*" onChange={handleFileChange} disabled={isUploading} />
            </label>
        )}
      </div>

      {showTextSettings && mediaPreview && (
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 z-[100] p-6 bg-black/80 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 animate-in zoom-in duration-300">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary not-italic">Text Overlay</h3>
                    <button onClick={() => setShowTextSettings(false)} className="text-[10px] font-bold uppercase text-white/50 not-italic">Done</button>
                </div>
                <Input placeholder="Type something cool..." value={overlayText} onChange={(e) => setOverlayText(e.target.value)} className="h-14 bg-white/5 border-white/10 rounded-2xl text-center font-bold text-lg not-italic" maxLength={100} />
                {overlayText && (
                    <div className="mt-8 space-y-8">
                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <span className="text-[9px] font-bold uppercase text-white/40 ml-1 not-italic">Vertical Pos</span>
                                <Slider value={[overlayY]} onValueChange={(v) => setOverlayY(v[0])} max={100} step={1} />
                            </div>
                            <div className="space-y-4">
                                <span className="text-[9px] font-bold uppercase text-white/40 ml-1 not-italic">Horizontal Pos</span>
                                <Slider value={[overlayX]} onValueChange={(v) => setOverlayX(v[0])} max={100} step={1} />
                            </div>
                        </div>
                        <div className="space-y-4">
                            <span className="text-[9px] font-bold uppercase text-white/40 ml-1 flex items-center gap-1.5 not-italic"><Palette className="h-3 w-3" /> Color Palette</span>
                            <div className="flex justify-between bg-white/5 p-4 rounded-3xl border border-white/5">
                                {COLORS.map((c) => (
                                    <button key={c.name} onClick={() => setOverlayColor(c.value)} className={cn("w-9 h-9 rounded-full border-2 transition-all transform active:scale-90", overlayColor === c.value ? "border-white scale-110 shadow-lg" : "border-transparent opacity-60")} style={{ backgroundColor: c.value === 'hsl(var(--primary))' ? '#ff3366' : c.value }} />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
          </div>
      )}

      {isUploading && <div className="absolute top-0 left-0 right-0 z-[200]"><Progress value={uploadProgress} className="h-1 bg-white/10" /></div>}
      <BottomNav />
    </div>
  );
}

export default function CreatePostPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
        <CreatePostContent />
    </Suspense>
  );
}
