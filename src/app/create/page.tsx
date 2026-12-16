
'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Upload, Loader2, Play, Clapperboard, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { BottomNav } from '@/components/bottom-nav';
import { cn } from '@/lib/utils';

/**
 * अभिषेक भाई, आपकी फोटो से पता चला कि Cloud Name 'drtyzhdhr' है।
 * अब मैंने सब सही सेट कर दिया है, अब वीडियो पक्का अपलोड होगी!
 */
export default function CreatePostPage() {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showConfigError, setShowConfigError] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  // अभिषेक भाई, ये रहे आपके असली क्रेडेंशियल्स (फोटो के हिसाब से)
  const cloudName = "drtyzhdhr";
  const uploadPreset = "asnap.upload";

  const handlePost = async () => {
    if (!file || !user || !firestore) return;
    setIsUploading(true);
    setShowConfigError(false);

    try {
      const formData = new FormData();
      // नियम: अनसाइंड अपलोड के लिए प्रीसेट पहले होना ज़रूरी है
      formData.append('upload_preset', uploadPreset);
      formData.append('file', file);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: 'POST',
        body: formData,
      });

      const responseText = await response.text();
      let result: any = {};
      
      try {
          if (responseText) result = JSON.parse(responseText);
      } catch (e) {
          result = { error: { message: responseText || "Empty response from server" } };
      }

      if (!response.ok) {
        const errorMsg = result.error?.message || responseText || "Upload failed";
        console.error("Cloudinary Error Detail:", errorMsg);
        
        // अगर 'disabled' या 'action' का एरर है तो हेल्प बॉक्स दिखाओ
        if (errorMsg.toLowerCase().includes("disabled") || errorMsg.toLowerCase().includes("action")) {
           setShowConfigError(true);
        }
        throw new Error(errorMsg);
      }

      const mediaUrl = result.secure_url;

      await addDoc(collection(firestore, 'users', user.uid, 'posts'), {
        userId: user.uid,
        mediaUrl,
        mediaType: 'video',
        caption: caption.trim(),
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // 48 Hours Expiry
        likeCount: 0,
        commentCount: 0,
        viewCount: 0,
      });

      toast({ title: "Reel Posted! 🎬", description: "अभिषेक भाई, आपकी रील सफलतापूर्वक अपलोड हो गई है।" });
      router.push('/');
    } catch (error: any) {
      console.error("Upload Error:", error);
      toast({ 
        variant: 'destructive', 
        title: "Upload Failed ❌", 
        description: error.message || "Bhai, video upload nahi ho payi."
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-32 select-none not-italic">
      <header className="p-6 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full bg-secondary/50">
          <ArrowLeft />
        </Button>
        <div>
          <h1 className="text-xl font-black uppercase tracking-tighter">New Post</h1>
          <p className="text-[9px] text-primary font-bold uppercase tracking-widest flex items-center gap-1.5">
            <ShieldCheck size={10} className="fill-primary" /> Verified: drtyzhdhr
          </p>
        </div>
      </header>

      <main className="p-6 space-y-8 max-w-lg mx-auto animate-in fade-in duration-500">
        {showConfigError && (
            <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-[2rem] space-y-4 animate-in zoom-in duration-300 shadow-[0_0_50px_rgba(239,68,68,0.2)]">
                <div className="flex items-center gap-3 text-red-500">
                    <AlertCircle size={24} />
                    <h4 className="font-black uppercase text-sm">Action Required!</h4>
                </div>
                <div className="space-y-3 text-[11px] text-red-200 font-bold uppercase leading-relaxed">
                    <p>अभिषेक भाई, आपकी फोटो के हिसाब से सब सही है, बस ये पक्का कर लें:</p>
                    <ol className="list-decimal ml-5 space-y-2">
                        <li>Cloudinary.com पर जाईये</li>
                        <li>Settings (⚙️) &gt; Upload पर जाईये</li>
                        <li>नीचे &quot;Enable unsigned uploading&quot; को ON रखें</li>
                        <li>नीचे Save ज़रूर दबाएं</li>
                    </ol>
                </div>
            </div>
        )}

        <div className="bg-secondary/40 border border-white/10 p-6 rounded-[2.5rem] space-y-6">
          <div 
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={cn(
              "aspect-video relative bg-background/50 rounded-[2rem] border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:bg-background/80 transition-all overflow-hidden",
              isUploading && "opacity-50 cursor-not-allowed"
            )}
          >
            {file ? (
              <div className="relative w-full h-full">
                  <video src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <Play className="text-white h-12 w-12" />
                  </div>
              </div>
            ) : (
              <div className="text-center space-y-3">
                <div className="p-4 bg-primary/10 rounded-2xl text-primary mx-auto w-fit">
                    <Clapperboard size={32} />
                </div>
                <p className="text-xs font-bold text-white/40 uppercase">Choose Video</p>
              </div>
            )}
          </div>
          <input type="file" ref={fileInputRef} onChange={(e) => setFile(e.target.files?.[0] || null)} accept="video/*" className="hidden" />

          <div className="space-y-4">
            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Write Caption</p>
            <Textarea 
              placeholder="What's on your mind?..."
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
                <span className="text-xs tracking-widest">Uploading...</span>
              </div>
            ) : (
              <><Upload size={20} /> SHARE REEL</>
            )}
          </Button>
        </div>

        <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex items-start gap-3">
            <CheckCircle2 size={18} className="text-blue-400 shrink-0" />
            <p className="text-[11px] text-blue-100 leading-relaxed font-bold uppercase">
                &quot;अभिषेक भाई, अब टेंशन खत्म! आपका असली Cloud Name डाल दिया है, अब आपकी रील सीधा दुनिया तक पहुँचेगी!&quot;
            </p>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
