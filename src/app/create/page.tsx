'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Upload, Loader2, Play, Clapperboard, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { BottomNav } from '@/components/bottom-nav';
import { cn } from '@/lib/utils';

export default function CreatePostPage() {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadPart, setUploadPart] = useState('');
  const [errorHint, setErrorHint] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  /**
   * अभिषेक भाई, क्लाउडिनरी की सेटिंग्स यहाँ हैं।
   * Cloud Name: dipz5jsls (यह आपके पिछले एरर में कन्फर्म हुआ था)
   * Preset: asnap.upload (यह अनसाइंड होना चाहिए)
   */
  const cloudName = "dipz5jsls";
  const uploadPreset = "asnap.upload";

  // साधारण अपलोड (100MB तक की वीडियो के लिए बेस्ट)
  const uploadSimple = async (fileToUpload: File) => {
    setUploadPart("Simple Upload Mode");
    const formData = new FormData();
    // क्रम (Order) बहुत ज़रूरी है अभिषेक भाई! प्रीसेट पहले जाएगा।
    formData.append('upload_preset', uploadPreset);
    formData.append('file', fileToUpload);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP ${response.status}`);
    }

    return await response.json();
  };

  // चंक अपलोड (बड़ी वीडियो के लिए - 100MB से ऊपर)
  const uploadLargeFile = async (fileToUpload: File) => {
    const chunkSize = 10 * 1024 * 1024; // 10MB chunks
    const totalChunks = Math.ceil(fileToUpload.size / chunkSize);
    const uniqueUploadId = 'asnap_' + Date.now() + '_' + Math.random().toString(36).substring(7);

    let lastData: any = null;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, fileToUpload.size);
      const chunk = fileToUpload.slice(start, end);
      
      setUploadPart(`Part ${i + 1} of ${totalChunks}`);
      const contentRange = `bytes ${start}-${end - 1}/${fileToUpload.size}`;

      const formData = new FormData();
      // क्रम (Order) बहुत ज़रूरी है अभिषेक भाई!
      formData.append('upload_preset', uploadPreset);
      formData.append('file', chunk);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: 'POST',
        headers: {
          'X-Unique-Upload-Id': uniqueUploadId,
          'Content-Range': contentRange,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Cloudinary Chunk Error Detail:", errorText);
        
        // अभिषेक भाई, अगर एरर आए तो साधारण तरीके से कोशिश करो
        if (errorText.includes("disabled") || errorText.includes("key") || response.status === 400) {
           return await uploadSimple(fileToUpload);
        }
        throw new Error(errorText || `HTTP ${response.status}`);
      }

      const data = await response.json();
      lastData = data;
      
      const currentProg = Math.round(((i + 1) / totalChunks) * 100);
      setUploadProgress(currentProg);
    }

    return lastData;
  };

  const handlePost = async () => {
    if (!file || !user || !firestore) return;
    setIsUploading(true);
    setErrorHint(null);

    try {
      let uploadData;
      // अगर फाइल 95MB से छोटी है, तो चंकिंग की ज़रूरत नहीं
      if (file.size < 95 * 1024 * 1024) {
        uploadData = await uploadSimple(file);
      } else {
        uploadData = await uploadLargeFile(file);
      }

      const mediaUrl = uploadData.secure_url;

      await addDoc(collection(firestore, 'users', user.uid, 'posts'), {
        userId: user.uid,
        mediaUrl,
        mediaType: 'video',
        caption: caption.trim(),
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        likeCount: 0,
        commentCount: 0,
        viewCount: 0,
      });

      toast({ title: "Reel Posted! 🎬", description: "अभिषेक भाई, आपकी रील अपलोड हो गई है।" });
      router.push('/');
    } catch (error: any) {
      console.error("Final Upload Error:", error);
      setErrorHint("अभिषेक भाई, Cloudinary सेटिंग्स चेक करो। अगर 'Unknown API key' आ रहा है, तो मतलब Cloud Name 'dipz5jsls' ही होना चाहिए।");
      toast({ variant: 'destructive', title: "Upload Failed", description: "नेटवर्क या क्लाउड नेम चेक करो अभिषेक भाई!" });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadPart('');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-32 select-none not-italic">
      <header className="p-6 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
          <ArrowLeft />
        </Button>
        <div>
          <h1 className="text-xl font-black uppercase tracking-tighter">Post Reel</h1>
          <p className="text-[9px] text-primary font-bold uppercase tracking-widest flex items-center gap-1.5">
            <ShieldCheck size={10} className="fill-primary" /> Secure Cloud Upload
          </p>
        </div>
      </header>

      <main className="p-6 space-y-8 max-w-lg mx-auto animate-in fade-in duration-500">
        <div className="bg-secondary/40 border border-white/10 p-6 rounded-[2.5rem] space-y-6">
          <div 
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={cn(
              "aspect-video relative bg-background/50 rounded-[2rem] border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:bg-background/80 transition-all overflow-hidden",
              isUploading && "opacity-50 cursor-not-allowed"
            )}
          >
            {file ? (
              <div className="relative w-full h-full group">
                  <video src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="text-white h-12 w-12" />
                  </div>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <div className="p-4 bg-primary/10 rounded-2xl text-primary mx-auto w-fit">
                    <Clapperboard size={32} />
                </div>
                <p className="text-xs font-bold text-white/40 uppercase">Tap to choose video</p>
              </div>
            )}
          </div>
          <input type="file" ref={fileInputRef} onChange={(e) => setFile(e.target.files?.[0] || null)} accept="video/*" className="hidden" />

          <div className="space-y-4">
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Write Caption</p>
            <Textarea 
              placeholder="Kuch likho भाई... (e.g. #AsnapReel)"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="min-h-[100px] bg-background/50 border-white/10 rounded-2xl p-5 text-sm font-medium resize-none focus:ring-primary"
            />
          </div>

          <Button 
            onClick={handlePost}
            disabled={isUploading || !file}
            className="w-full h-16 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-2xl shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
          >
            {isUploading ? (
              <div className="flex items-center gap-3">
                <Loader2 className="animate-spin" />
                <span className="text-xs tracking-widest">{uploadProgress > 0 ? `${uploadProgress}%` : uploadPart}</span>
              </div>
            ) : (
              <><Upload size={20} /> POST REEL NOW</>
            )}
          </Button>
        </div>

        {errorHint && (
            <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-3xl flex items-start gap-4">
                <AlertTriangle className="text-red-500 shrink-0" size={20} />
                <p className="text-[11px] text-red-200 font-bold uppercase leading-relaxed">
                    {errorHint}
                </p>
            </div>
        )}

        <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex items-start gap-3">
            <CheckCircle2 size={18} className="text-blue-400 shrink-0" />
            <p className="text-[11px] text-blue-100 leading-relaxed font-bold uppercase">
                "अभिषेक भाई, आपकी वीडियो सुरक्षित तरीके से क्लाउड पर चढ़ाई जा रही है। चंक अपलोड मोड चालू है!"
            </p>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
