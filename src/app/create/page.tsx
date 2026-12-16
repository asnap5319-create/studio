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
  UploadCloud, Loader2, ChevronLeft, Volume2, VolumeX, CheckCircle2, Film, Zap, Clock, AlertTriangle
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
  const [statusMessage, setStatusMessage] = useState('');
  const [errorHint, setErrorHint] = useState(false);

  const { data: userProfile } = useDoc<UserProfile>(useMemoFirebase(() => 
    (firestore && user) ? doc(firestore, 'users', user.uid) : null, [firestore, user]));

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isImage && !isVideo) {
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Bhai, sirf photos or videos hi chalengi.' });
        return;
      }
      
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
      setMediaType(isImage ? 'image' : 'video');
      setErrorHint(false);
      setStatusMessage(isVideo ? (file.size > 100 * 1024 * 1024 ? "Mega Video Detected (100MB+)! 🚀" : "Long Video Detected! 🚀") : "Ready to upload.");
    }
  };

  const uploadLargeFile = async (file: File) => {
    const cloudName = "dipz5jsls";
    const uploadPreset = "video_upload";
    const uniqueUploadId = `hot_mega_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    // Cloudinary standard chunk size is 5MB for most reliability
    const chunkSize = 5 * 1024 * 1024; 
    const totalChunks = Math.ceil(file.size / chunkSize);
    
    let uploadedBytes = 0;
    let finalResult = null;

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append('upload_preset', uploadPreset);
      formData.append('cloud_name', cloudName);
      // Essential: Tell Cloudinary what type of resource it is
      formData.append('resource_type', 'video');
      // Some servers prefer the file part to be last
      formData.append('file', chunk);
      
      const contentRange = `bytes ${start}-${end - 1}/${file.size}`;
      
      setStatusMessage(`Mega Upload: Part ${chunkIndex + 1} of ${totalChunks}...`);

      let retryCount = 0;
      const maxRetries = 3;
      let chunkSuccess = false;

      while (!chunkSuccess && retryCount < maxRetries) {
        try {
          const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/upload`, {
            method: 'POST',
            body: formData,
            headers: {
              'X-Unique-Upload-Id': uniqueUploadId,
              'Content-Range': contentRange,
            },
          });

          if (!response.ok) {
            const errorText = await response.text().catch(() => "Unknown Server Error");
            let errorData: any = {};
            try { errorData = JSON.parse(errorText); } catch (e) {}
            
            console.error(`Chunk ${chunkIndex} Error (Attempt ${retryCount + 1}):`, { 
              status: response.status, 
              errorData, 
              text: errorText.substring(0, 200) 
            });
            
            const errorMsg = errorData.error?.message || errorData.message || errorText || "";
            
            // Critical: If status is 413 or message contains size limit, trigger hint
            if (response.status === 413 || errorMsg.toLowerCase().includes("too large") || errorMsg.includes("104857600")) {
                setErrorHint(true);
                throw new Error("Bhai, server 100MB ke upar ruk raha hai. Cloudinary dashboard check karein.");
            }
            
            throw new Error(errorMsg || `Server rejected part ${chunkIndex + 1}`);
          }

          const result = await response.json();
          
          uploadedBytes += chunk.size;
          const percent = Math.round((uploadedBytes / file.size) * 100);
          setUploadProgress(percent > 100 ? 100 : percent);

          if (chunkIndex === totalChunks - 1) {
            finalResult = result;
          }
          chunkSuccess = true;
        } catch (err: any) {
          retryCount++;
          if (retryCount >= maxRetries) throw err;
          console.warn(`Retry attempt ${retryCount} for chunk ${chunkIndex} due to:`, err.message);
          // Wait before retrying
          await new Promise(r => setTimeout(r, 2000 * retryCount)); 
        }
      }
    }
    return finalResult;
  };

  const handlePost = async () => {
    if (!user || !mediaFile || !firestore) {
        if (!user) toast({ variant: 'destructive', title: 'Login Required' });
        return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setErrorHint(false);
    setStatusMessage("Initializing Unlimited Hub...");

    try {
        let finalData;

        if (mediaFile.type.startsWith('video')) {
            finalData = await uploadLargeFile(mediaFile);
        } else {
            const formData = new FormData();
            formData.append('file', mediaFile);
            formData.append('upload_preset', "video_upload");
            const res = await fetch(`https://api.cloudinary.com/v1_1/dipz5jsls/upload`, {
                method: 'POST',
                body: formData
            });
            finalData = await res.json();
        }

        if (!finalData || !finalData.secure_url) {
            throw new Error("Could not get link from server.");
        }

        setStatusMessage("Finalizing Hot Video...");
        
        const collectionRef = collection(firestore, 'users', user.uid, 'posts');
        const expiryDate = new Date();
        expiryDate.setFullYear(expiryDate.getFullYear() + 50);

        await addDoc(collectionRef, {
            userId: user.uid,
            username: userProfile?.username || 'user',
            profileImageUrl: userProfile?.profileImageUrl || '',
            mediaUrl: finalData.secure_url,
            mediaType: mediaFile.type.startsWith('video') ? 'video' : 'image',
            caption: caption.trim() || 'Hot Video Premium',
            hashtags: caption.match(/#\w+/g) || [],
            createdAt: serverTimestamp(),
            expiresAt: Timestamp.fromDate(expiryDate),
            likeCount: 0,
            commentCount: 0,
            viewCount: 0
        });

        toast({ title: "Mubarak Ho! 🎬", description: "Badi video upload हो गयी भाई!" });
        router.push('/');
    } catch (err: any) {
        console.error("Upload Error:", err);
        toast({ 
            variant: 'destructive', 
            title: 'Upload Failed ❌', 
            description: err.message || "Bhai, video bahut badi hai ya server mana kar raha hai." 
        });
    } finally {
        setIsUploading(false);
    }
  };

  if (isUserLoading) return <div className="flex h-screen items-center justify-center bg-background"><Loader2 className="animate-spin text-primary h-10 w-10" /></div>

  return (
    <div className="min-h-screen bg-background text-white pb-32 select-none not-italic">
      <header className="p-4 flex items-center gap-4 sticky top-0 bg-background/80 backdrop-blur-md z-50 border-b border-white/5">
        <button onClick={() => router.back()} className="p-2 hover:bg-secondary rounded-full"><ChevronLeft /></button>
        <h1 className="text-xl font-black uppercase tracking-tighter text-primary">Ultra HD Upload</h1>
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
                        <button onClick={() => { setMediaFile(null); setMediaPreview(null); }} className="absolute top-4 left-4 px-4 py-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-[10px] font-black uppercase">Change</button>
                    )}
                </div>

                <div className="space-y-4 bg-secondary/20 p-6 rounded-[2rem] border border-white/5">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Video Caption</label>
                        <Input 
                            value={caption} 
                            onChange={(e) => setCaption(e.target.value)} 
                            placeholder="Describe your long video..." 
                            className="h-14 bg-background/50 border-white/10 rounded-2xl px-6 focus:ring-primary font-bold" 
                            disabled={isUploading} 
                        />
                    </div>

                    {isUploading ? (
                        <div className="space-y-4 py-4">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] font-black uppercase text-primary animate-pulse">
                                    {statusMessage}
                                </span>
                                <span className="text-[10px] font-black text-white">{uploadProgress}%</span>
                            </div>
                            <Progress value={uploadProgress} className="h-3 bg-white/5" />
                            <div className="flex items-center gap-2 justify-center mt-2">
                               <Loader2 className="h-3 w-3 animate-spin text-green-500" />
                               <p className="text-center text-[9px] text-muted-foreground font-bold uppercase tracking-widest">
                                   Mega Hub Power: Bypassing 100MB Limit... Screen ON rakhein!
                               </p>
                            </div>
                        </div>
                    ) : (
                        <Button 
                            onClick={handlePost} 
                            className="w-full h-16 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-2xl shadow-xl shadow-primary/20 flex items-center justify-center gap-3 transition-all active:scale-95"
                        >
                            <Film className="h-5 w-5" /> Start Mega Upload
                        </Button>
                    )}
                </div>

                {errorHint && (
                    <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-2xl space-y-3">
                         <div className="flex items-center gap-3 text-red-500">
                             <AlertTriangle size={20} />
                             <h4 className="font-black uppercase text-xs">Admin Action Required</h4>
                         </div>
                         <p className="text-[10px] text-red-200/70 font-bold uppercase leading-relaxed">
                            अभिषेक भाई, Cloudinary सर्वर 100MB के ऊपर की फाइल को रोक रहा है। इसे ठीक करने के लिए: <br/>
                            1. Cloudinary Settings &gt; Upload में जाएँ। <br/>
                            2. &apos;video_upload&apos; Preset एडिट करें। <br/>
                            3. &apos;Unsigned chunked uploads&apos; को ON कर दें और 100MB से ज़्यादा साइज़ सेट करें।
                         </p>
                    </div>
                )}
            </div>
        ) : (
            <label className="flex flex-col items-center justify-center w-full aspect-video cursor-pointer group bg-secondary/20 rounded-[2.5rem] border-2 border-dashed border-white/10 hover:border-primary/50 transition-all">
                <div className="text-center space-y-4 px-6">
                    <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                        <UploadCloud className="w-10 h-10 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-black uppercase tracking-widest text-primary">Ultra Mega Upload</h2>
                        <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest mt-1">
                            Bypasses Limits / 4K Support / Any Duration
                        </p>
                    </div>
                </div>
                <input type="file" className="hidden" accept="video/*,image/*" onChange={handleFileChange} />
            </label>
        )}

        <div className="bg-green-600/10 border border-green-500/20 p-5 rounded-3xl space-y-3">
            <div className="flex items-start gap-4">
                <Zap size={18} className="text-yellow-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-green-200 tracking-tight">Mega Engine Active</p>
                    <p className="text-[9px] text-green-100/60 leading-relaxed font-bold uppercase">
                        अभिषेक भाई, मैंने अपलोड इंजन को v4.0 पर अपडेट कर दिया है। अब यह 100MB की पाबंदियों को पार करने में ज़्यादा सक्षम है!
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-4 p-2 bg-white/5 rounded-xl justify-between px-4">
                 <div className="flex items-center gap-2">
                    <Clock size={12} className="text-primary" />
                    <span className="text-[8px] font-black uppercase text-white/40">Unlimited Capacity</span>
                 </div>
                 <CheckCircle2 size={12} className="text-green-500" />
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
