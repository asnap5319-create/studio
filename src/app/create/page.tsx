'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { 
  ArrowLeft, Upload, Loader2, 
  Clapperboard, Sparkles, AlertCircle, CheckCircle2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

/**
 * Cloudinary Configuration v17.0
 * Cloud Name: asnap
 * Preset: asnap.upload
 * API Key: 6fFmTngupEviwJvxhbonPG-o7LY
 */
const CLOUD_NAME = "asnap"; 
const UPLOAD_PRESET = "asnap.upload";
const API_KEY = "6fFmTngupEviwJvxhbonPG-o7LY";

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
        toast({ variant: 'destructive', title: "Invalid File", description: "Bhai, video file select karo." });
        return;
      }
      setFile(selectedFile);
      setVideoPreview(URL.createObjectURL(selectedFile));
      setErrorHint(null);
      setUploadProgress(0);
    }
  };

  /**
   * Simple Upload (For files under 15MB)
   */
  const uploadSimple = async (fileToUpload: File) => {
    const formData = new FormData();
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('api_key', API_KEY); // Satisfy 'Unknown API key' check
    formData.append('file', fileToUpload); // Always last
    
    setUploadStatus("Uploading...");
    
    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`, {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || `HTTP ${response.status}`);
    }

    setUploadProgress(100);
    return result;
  };

  /**
   * Mega-Engine Chunked Upload v17.0
   * Uses provided API Key to authorize large uploads.
   */
  const uploadLargeFile = async (fileToUpload: File) => {
    const chunkSize = 10 * 1024 * 1024; // 10MB Chunks
    const totalChunks = Math.ceil(fileToUpload.size / chunkSize);
    const uniqueUploadId = 'asnap_' + Date.now() + Math.random().toString(36).substring(7);

    let resultData = null;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, fileToUpload.size);
      const chunk = fileToUpload.slice(start, end);

      const formData = new FormData();
      formData.append('upload_preset', UPLOAD_PRESET);
      formData.append('api_key', API_KEY); // Critical: Identify account for chunking
      formData.append('file', chunk); // Chunk must be the last field
      
      const contentRange = `bytes ${start}-${end - 1}/${fileToUpload.size}`;
      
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
        console.error("Cloudinary Chunk Error Detail:", errorText);

        // Auto-retry with simple upload if chunking fails for small-ish large files
        if (errorText.includes("key") || errorText.includes("API") || response.status === 400) {
          setUploadStatus("Trying alternative route...");
          return await uploadSimple(fileToUpload);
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
    setUploadStatus('Connecting to Cloudinary...');

    try {
      let uploadResult = null;
      
      // Use Chunked upload for files > 15MB
      if (file.size > 15 * 1024 * 1024) {
        uploadResult = await uploadLargeFile(file);
      } else {
        uploadResult = await uploadSimple(file);
      }

      if (!uploadResult?.secure_url) throw new Error("Cloud synchronization failed.");

      setUploadStatus('Publishing...');
      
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

      toast({ title: "Live ho gaya! 🎬", description: "Reel successfully uploaded." });
      router.push('/');
    } catch (error: any) {
      console.error("Upload Logic Error:", error);
      const msg = error.message || "";
      
      if (msg.includes("key") || msg.includes("API")) {
        setErrorHint("Cloudinary API Key '6fFmTngupEviwJvxhbonPG-o7LY' verify karein. Unsigned preset me bhi ye zaroori ho sakta hai.");
      } else if (msg.includes("preset")) {
        setErrorHint("Upload Preset 'asnap.upload' dashboard mein check karein अभिषेक भाई।");
      } else {
        setErrorHint("Network issue ya Cloudinary settings check karein अभिषेक भाई।");
      }

      toast({ 
        variant: 'destructive', 
        title: "Post Failed", 
        description: "Upload engine error. Check red box below." 
      });
    } finally {
      setIsUploading(false);
      setUploadStatus('');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 select-none not-italic">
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
           <div className="bg-destructive/10 border border-destructive/20 p-5 rounded-2xl flex items-start gap-4">
              <AlertCircle className="text-destructive shrink-0" size={24} />
              <div className="space-y-1">
                <p className="text-xs font-black text-destructive uppercase">Upload Security Note:</p>
                <p className="text-[10px] font-bold text-destructive/90 leading-relaxed uppercase">{errorHint}</p>
              </div>
           </div>
        )}

        {!file ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="aspect-[9/16] bg-secondary/30 rounded-[3rem] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-secondary/50 transition-all"
          >
            <div className="w-20 h-20 bg-primary/10 rounded-[2.5rem] flex items-center justify-center text-primary">
               <Upload size={32} />
            </div>
            <div className="text-center space-y-1">
               <p className="font-black uppercase text-sm tracking-widest">Select Video</p>
               <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Tap to pick from gallery</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="aspect-video relative bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/5">
                <video src={videoPreview!} className="w-full h-full object-contain" autoPlay muted loop />
                <button 
                  onClick={() => { setFile(null); setVideoPreview(null); setErrorHint(null); }}
                  className="absolute top-4 right-4 bg-black/60 backdrop-blur-md p-2 rounded-full text-white hover:bg-red-500 transition-all"
                >
                  <ArrowLeft className="rotate-45" size={20} />
                </button>
                <div className="absolute bottom-6 left-8 flex items-center gap-2">
                   <Sparkles className="text-primary h-4 w-4 fill-primary" />
                   <span className="text-[10px] font-black text-white uppercase tracking-widest bg-black/40 px-3 py-1 rounded-full border border-white/10">Preview</span>
                </div>
            </div>

            <div className="space-y-4 bg-secondary/20 p-6 rounded-[2.5rem] border border-white/5">
                <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Caption</p>
                    <Textarea 
                      placeholder="Tell something about this video..." 
                      className="min-h-[120px] bg-background/50 border-white/10 rounded-2xl p-5 resize-none focus:ring-primary font-bold text-sm"
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                    />
                </div>
            </div>
          </div>
        )}

        <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-[2rem] flex items-start gap-4">
            <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 shrink-0"><CheckCircle2 size={18} /></div>
            <p className="text-[10px] text-blue-100/60 leading-relaxed font-bold uppercase tracking-tight">
                "अभिषेक भाई, आपकी वीडियो अब छोटे-छोटे हिस्सों (Chunks) में सुरक्षित तरीके से अपलोड होगी!"
            </p>
        </div>

        {isUploading && (
          <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-10 animate-in fade-in duration-300">
             <div className="w-full max-w-sm space-y-10 text-center">
                <div className="relative mx-auto w-32 h-32">
                   <div className="absolute inset-0 bg-primary/30 blur-3xl rounded-full animate-pulse" />
                   <div className="relative w-full h-full bg-secondary rounded-[3rem] flex items-center justify-center border border-white/10 shadow-2xl overflow-hidden">
                      <Clapperboard className="w-16 h-16 text-primary animate-bounce" />
                   </div>
                </div>

                <div className="space-y-6">
                   <div className="space-y-2">
                      <h2 className="text-3xl font-black uppercase tracking-tighter">Uploading...</h2>
                      <p className="text-[10px] text-primary font-black uppercase tracking-[0.3em] animate-pulse">
                         {uploadStatus}
                      </p>
                   </div>
                   
                   <div className="space-y-3">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">
                         <span>Progress</span>
                         <span>{uploadProgress}%</span>
                      </div>
                      <Progress value={uploadProgress} className="h-4 bg-white/5 rounded-full" />
                   </div>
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
