'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { 
  ArrowLeft, Upload, Loader2, Play, 
  Clapperboard, Sparkles, AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

const CLOUD_NAME = "dipz5jsls";
const UPLOAD_PRESET = "video_upload";

export default function CreatePostPage() {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [errorHint, setErrorHint] = useState<string | null>(null);
  
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith('video/')) {
        toast({ variant: 'destructive', title: "Invalid File", description: "Please select a video file." });
        return;
      }
      setFile(selectedFile);
      setVideoPreview(URL.createObjectURL(selectedFile));
      setErrorHint(null);
    }
  };

  /**
   * Simple upload for small files or as emergency fallback
   */
  const uploadSimple = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    
    setUploadStatus("Uploading (Standard Mode)...");
    setUploadProgress(20);
    
    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || `Upload Failed (${response.status})`);
    }

    setUploadProgress(100);
    return await response.json();
  };

  /**
   * Mega-Engine Chunked Upload v12.0
   */
  const uploadLargeFile = async (file: File) => {
    const chunkSize = 10 * 1024 * 1024; // 10MB chunks for better speed
    const totalChunks = Math.ceil(file.size / chunkSize);
    const uniqueUploadId = 'upload_' + Date.now() + Math.random().toString(36).substring(7);

    let resultData = null;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append('upload_preset', UPLOAD_PRESET);
      formData.append('file', chunk);
      
      const contentRange = `bytes ${start}-${end - 1}/${file.size}`;
      
      setUploadStatus(`Uploading Part ${i + 1} of ${totalChunks}...`);
      
      const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          'X-Unique-Upload-Id': uniqueUploadId,
          'Content-Range': contentRange
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        // If chunking is disabled, fallback to simple upload
        if (errorText.includes("action is disabled") || errorText.includes("not enabled")) {
          setUploadStatus("Auto-Switching to Standard Upload...");
          return await uploadSimple(file);
        }
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      if (i === totalChunks - 1) {
        resultData = await response.json();
      }
      
      setUploadProgress(Math.round(((i + 1) / totalChunks) * 100));
    }

    return resultData;
  };

  const handlePost = async () => {
    if (!user || !firestore || !file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setErrorHint(null);
    setUploadStatus('Connecting to Cloud...');

    try {
      let uploadResult = null;
      
      // Use Chunked upload for files > 10MB
      if (file.size > 10 * 1024 * 1024) {
        uploadResult = await uploadLargeFile(file);
      } else {
        uploadResult = await uploadSimple(file);
      }

      if (!uploadResult?.secure_url) throw new Error("Cloud did not return a valid URL.");

      setUploadStatus('Finalizing...');
      
      const postData = {
        userId: user.uid,
        mediaUrl: uploadResult.secure_url,
        caption: caption.trim(),
        hashtags: [],
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        likeCount: 0,
        commentCount: 0,
        viewCount: 0,
        mediaType: 'video'
      };

      await addDoc(collection(firestore, 'users', user.uid, 'posts'), postData);

      toast({ title: "Video Uploaded! 🎬", description: "Aapki reel live ho gayi hai." });
      router.push('/');
    } catch (error: any) {
      console.error("Upload Critical Error:", error);
      const msg = error.message || "";
      
      if (msg.includes("action is disabled")) {
        setErrorHint("Cloudinary Settings में 'Unsigned Chunked Uploads' को ON करें।");
      } else if (msg.includes("size")) {
        setErrorHint("फाइल बहुत बड़ी है। कृपया Cloudinary में लिमिट बढ़ाएं।");
      } else {
        setErrorHint("नेटवर्क की दिक्कत है या Cloudinary सेटिंग्स चेक करें।");
      }

      toast({ 
        variant: 'destructive', 
        title: "Upload Failed", 
        description: "Kuch galti hui hai. Details niche dekhein." 
      });
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 select-none">
      <header className="p-4 bg-background/80 sticky top-0 z-50 flex items-center justify-between border-b border-white/5 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
            <ArrowLeft />
          </Button>
          <h1 className="text-xl font-black uppercase tracking-tighter">Post Reel</h1>
        </div>
        <Button 
          disabled={!file || isUploading} 
          onClick={handlePost}
          className="bg-primary text-white font-black uppercase text-xs px-6 rounded-xl h-10 shadow-lg shadow-primary/20 transition-all active:scale-95"
        >
          {isUploading ? <Loader2 className="animate-spin h-4 w-4" /> : "Post"}
        </Button>
      </header>

      <main className="p-6 max-w-lg mx-auto space-y-8 animate-in fade-in duration-500">
        {errorHint && (
           <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-2xl flex items-start gap-3">
              <AlertCircle className="text-destructive shrink-0" size={18} />
              <div className="space-y-1">
                <p className="text-xs font-black text-destructive uppercase">Required Action:</p>
                <p className="text-[10px] font-bold text-destructive/80 leading-relaxed uppercase">{errorHint}</p>
              </div>
           </div>
        )}

        {!file ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="aspect-[9/16] bg-secondary/30 rounded-[3rem] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-secondary/50 transition-all group"
          >
            <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
               <Upload size={32} />
            </div>
            <div className="text-center space-y-1">
               <p className="font-black uppercase text-sm tracking-widest">Select Video</p>
               <p className="text-[10px] text-muted-foreground uppercase font-bold">Tap to upload your reel</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="aspect-video relative bg-black rounded-[2rem] overflow-hidden shadow-2xl border border-white/5">
                <video src={videoPreview!} className="w-full h-full object-contain" autoPlay muted loop />
                <button 
                  onClick={() => { setFile(null); setVideoPreview(null); setErrorHint(null); }}
                  className="absolute top-4 right-4 bg-black/60 backdrop-blur-md p-2 rounded-full text-white hover:bg-red-500 transition-colors"
                >
                  <ArrowLeft className="rotate-45" size={20} />
                </button>
                <div className="absolute bottom-4 left-6 flex items-center gap-2">
                   <Sparkles className="text-primary h-4 w-4 fill-primary" />
                   <span className="text-[10px] font-black text-white uppercase tracking-widest bg-black/40 px-2 py-1 rounded-md backdrop-blur-sm">Preview</span>
                </div>
            </div>

            <div className="space-y-4 bg-secondary/20 p-6 rounded-[2.5rem] border border-white/5">
                <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Caption</p>
                    <Textarea 
                      placeholder="Write something about your video..." 
                      className="min-h-[120px] bg-background border-white/10 rounded-2xl p-4 resize-none focus:ring-primary font-medium"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                    />
                </div>
            </div>
          </div>
        )}

        {isUploading && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-10 animate-in fade-in duration-300">
             <div className="w-full max-w-sm space-y-8 text-center">
                <div className="relative mx-auto w-32 h-32">
                   <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full animate-pulse" />
                   <div className="relative w-full h-full bg-secondary rounded-[3rem] flex items-center justify-center border border-white/10 shadow-2xl overflow-hidden">
                      <Clapperboard className="w-16 h-16 text-primary animate-bounce" />
                   </div>
                </div>

                <div className="space-y-4">
                   <h2 className="text-2xl font-black uppercase tracking-tighter">Uploading...</h2>
                   <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-1">
                         <span>Progress</span>
                         <span>{uploadProgress}%</span>
                      </div>
                      <Progress value={uploadProgress} className="h-3 bg-white/5" />
                   </div>
                   <p className="text-[10px] text-primary font-black uppercase tracking-widest animate-pulse">
                      {uploadStatus}
                   </p>
                </div>
             </div>
          </div>
        )}

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="video/*" 
          className="hidden" 
        />
      </main>
    </div>
  );
}
