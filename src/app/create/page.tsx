'use client';

import { useState, ChangeEvent, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp, doc, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { 
  UploadCloud, Loader2, ChevronLeft, Volume2, VolumeX, AlertCircle
} from 'lucide-react';
import Image from 'next/image';
import type { UserProfile } from '@/models/user';
import { BottomNav } from '@/components/bottom-nav';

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
      // Warn if video is potentially too large (e.g. > 100MB)
      if (file.size > 100 * 1024 * 1024) {
         toast({ 
           title: "Large File Detected 📁", 
           description: "Bhai, 100MB se badi file hai. Upload hone me thoda waqt lagega, sabr rakhein!" 
         });
      }
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setMediaType(file.type.startsWith('image/') ? 'image' : 'video');
    }
  };

  const handlePost = () => {
    if (!user || !mediaFile || !firestore) {
        if (!user) toast({ variant: 'destructive', title: 'Login Required' });
        return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', mediaFile);
    formData.append('upload_preset', "video_upload");
    
    const resourceType = mediaFile.type.startsWith('video') ? 'video' : 'image';
    const cloudName = "dipz5jsls";

    // Using XMLHttpRequest for REAL progress tracking
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`);

    xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
        }
    };

    xhr.onload = async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                const data = JSON.parse(xhr.responseText);
                
                const collectionRef = collection(firestore, 'users', user.uid, 'posts');
                const expiryDate = new Date();
                expiryDate.setFullYear(expiryDate.getFullYear() + 20);

                await addDoc(collectionRef, {
                    userId: user.uid,
                    username: userProfile?.username || 'user',
                    profileImageUrl: userProfile?.profileImageUrl || '',
                    mediaUrl: data.secure_url,
                    mediaType: resourceType,
                    caption: caption.trim() || 'No caption',
                    hashtags: caption.match(/#\w+/g) || [],
                    createdAt: serverTimestamp(),
                    expiresAt: Timestamp.fromDate(expiryDate),
                    likeCount: 0,
                    commentCount: 0,
                    viewCount: 0
                });

                toast({ title: "Video Published! 🎬", description: "अभिषेक भाई, वीडियो अब दुनिया देख सकती है!" });
                router.push('/');
            } catch (err: any) {
                console.error("Firestore Save Error:", err);
                toast({ variant: 'destructive', title: 'Database Error', description: "Video upload ho gayi par save nahi ho saki." });
                setIsUploading(false);
            }
        } else {
            let errorMsg = "Bhai, upload fail ho gaya.";
            try {
                const errorData = JSON.parse(xhr.responseText);
                errorMsg = errorData.error?.message || errorMsg;
            } catch (e) {}
            
            toast({ 
                variant: 'destructive', 
                title: 'Upload Failed ❌', 
                description: errorMsg + " (File size check karein)"
            });
            setIsUploading(false);
        }
    };

    xhr.onerror = () => {
        toast({ variant: 'destructive', title: 'Network Error', description: "Check your internet connection, bhai." });
        setIsUploading(false);
    };

    xhr.send(formData);
  };

  if (isUserLoading) return <div className="flex h-screen items-center justify-center bg-background"><Loader2 className="animate-spin text-primary h-10 w-10" /></div>

  return (
    <div className="min-h-screen bg-background text-white pb-32 select-none not-italic">
      <header className="p-4 flex items-center gap-4 sticky top-0 bg-background/80 backdrop-blur-md z-50 border-b border-white/5">
        <button onClick={() => router.back()} className="p-2 hover:bg-secondary rounded-full"><ChevronLeft /></button>
        <h1 className="text-xl font-black uppercase tracking-tighter">New Post</h1>
      </header>

      <main className="p-4 max-w-2xl mx-auto space-y-6">
        {mediaPreview ? (
            <div className="space-y-6 animate-in fade-in duration-500">
                <div className="relative w-full aspect-video bg-black rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                    {mediaType === 'video' ? (
                        <video src={mediaPreview} className="w-full h-full object-contain" autoPlay loop muted={isPreviewMuted} playsInline />
                    ) : (
                        <Image src={mediaPreview} alt="Preview" fill className="object-contain" />
                    )}
                    <button onClick={() => setIsPreviewMuted(!isPreviewMuted)} className="absolute bottom-4 right-4 p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10">
                        {isPreviewMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    </button>
                    {!isUploading && (
                        <button onClick={() => { setMediaFile(null); setMediaPreview(null); }} className="absolute top-4 left-4 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-[10px] font-black uppercase">Change File</button>
                    )}
                </div>

                <div className="space-y-4 bg-secondary/20 p-6 rounded-[2rem] border border-white/5">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Video Caption</label>
                        <Input 
                            value={caption} 
                            onChange={(e) => setCaption(e.target.value)} 
                            placeholder="Describe your video..." 
                            className="h-14 bg-background/50 border-white/10 rounded-2xl px-6 focus:ring-primary" 
                            disabled={isUploading} 
                        />
                    </div>

                    {isUploading ? (
                        <div className="space-y-4 py-4">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] font-black uppercase text-primary animate-pulse">Uploading Video...</span>
                                <span className="text-[10px] font-black text-white">{uploadProgress}%</span>
                            </div>
                            <Progress value={uploadProgress} className="h-3 bg-white/5" />
                            <p className="text-center text-[9px] text-muted-foreground font-bold uppercase tracking-widest">
                                Bhai, 3 minute ki video hai, thoda time lagega. Screen band mat karna! ⏳
                            </p>
                        </div>
                    ) : (
                        <Button 
                            onClick={handlePost} 
                            className="w-full h-16 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all active:scale-95"
                        >
                            Publish Video
                        </Button>
                    )}
                </div>
            </div>
        ) : (
            <label className="flex flex-col items-center justify-center w-full aspect-video cursor-pointer group bg-secondary/20 rounded-[2.5rem] border-2 border-dashed border-white/10 hover:border-primary/50 transition-all">
                <div className="text-center space-y-4">
                    <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                        <UploadCloud className="w-10 h-10 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-black uppercase tracking-widest text-primary">Upload 3-Min+ Video</h2>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mt-1 px-10">
                            Professional 16:9 Landscape Video Support Active
                        </p>
                    </div>
                </div>
                <input type="file" className="hidden" accept="video/*,image/*" onChange={handleFileChange} />
            </label>
        )}

        <div className="bg-blue-600/10 border border-blue-500/20 p-5 rounded-3xl flex items-start gap-4">
            <AlertCircle size={18} className="text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
                <p className="text-[10px] font-black uppercase text-blue-200 tracking-tight">Pro Tip for Abhishek Bhai</p>
                <p className="text-[9px] text-blue-100/60 leading-relaxed font-bold uppercase">
                    3 minute ki HD video badi hoti hai. Upload hote waqt "Progress Bar" dekhte rahein aur internet fast rakhein.
                </p>
            </div>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

export default function CreatePostPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-background flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>}>
        <CreatePostContent />
    </Suspense>
  );
}
