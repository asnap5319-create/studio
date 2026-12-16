'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { 
  ArrowLeft, Upload, Loader2, Play, 
  Clapperboard, Sparkles 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

export default function CreatePostPage() {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  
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
    }
  };

  const uploadLargeFile = async (file: File) => {
    const cloudName = "dipz5jsls";
    const uploadPreset = "video_upload";
    const chunkSize = 5 * 1024 * 1024; // 5MB chunks
    const totalChunks = Math.ceil(file.size / chunkSize);
    const uniqueUploadId = 'upload_' + Date.now() + Math.random().toString(36).substring(7);

    let resultData = null;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const chunk = file.slice(start, end);

      const formData = new FormData();
      formData.append('upload_preset', uploadPreset);
      formData.append('file', chunk);
      
      const contentRange = `bytes ${start}-${end - 1}/${file.size}`;
      
      let retryCount = 0;
      const maxRetries = 3;
      let success = false;

      while (retryCount < maxRetries && !success) {
        try {
          setUploadStatus(`Uploading Part ${i + 1} of ${totalChunks}...`);
          const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
            method: 'POST',
            body: formData,
            headers: {
              'X-Unique-Upload-Id': uniqueUploadId,
              'Content-Range': contentRange
            }
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || `HTTP ${response.status}`);
          }

          const data = await response.json();
          if (i === totalChunks - 1) {
            resultData = data;
          }
          success = true;
          setUploadProgress(Math.round(((i + 1) / totalChunks) * 100));
        } catch (error: any) {
          retryCount++;
          console.error(`Chunk ${i} attempt ${retryCount} failed:`, error);
          if (retryCount >= maxRetries) throw error;
          await new Promise(r => setTimeout(r, 1000 * retryCount));
        }
      }
    }

    return resultData;
  };

  const handlePost = async () => {
    if (!user || !firestore || !file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus('Preparing...');

    try {
      let mediaUrl = '';
      
      const uploadResult = await uploadLargeFile(file);
      if (!uploadResult?.secure_url) throw new Error("Upload failed. Please check your internet connection.");
      mediaUrl = uploadResult.secure_url;

      setUploadStatus('Finalizing...');
      
      const postData = {
        userId: user.uid,
        mediaUrl,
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

      toast({ title: "Video Uploaded! 🎬", description: "Your reel is now live on the platform." });
      router.push('/');
    } catch (error: any) {
      console.error("Post Error:", error);
      toast({ 
        variant: 'destructive', 
        title: "Upload Failed", 
        description: error.message || "Something went wrong. Please try again." 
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
          <h1 className="text-xl font-black uppercase tracking-tighter">Post Video</h1>
        </div>
        <Button 
          disabled={!file || isUploading} 
          onClick={handlePost}
          className="bg-primary text-white font-black uppercase text-xs px-6 rounded-xl h-10 shadow-lg shadow-primary/20 transition-all active:scale-95"
        >
          {isUploading ? <Loader2 className="animate-spin h-4 w-4" /> : "Share"}
        </Button>
      </header>

      <main className="p-6 max-w-lg mx-auto space-y-8 animate-in fade-in duration-500">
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
            <div className="aspect-video relative bg-black rounded-[2rem] overflow-hidden shadow-2xl border border-white/5 group">
                <video src={videoPreview!} className="w-full h-full object-contain" autoPlay muted loop />
                <button 
                  onClick={() => { setFile(null); setVideoPreview(null); }}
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
                   <h2 className="text-2xl font-black uppercase tracking-tighter italic">Uploading...</h2>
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
