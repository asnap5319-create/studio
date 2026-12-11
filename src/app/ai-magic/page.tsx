
'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Sparkles, Wand2, Upload, Loader2, Play, Music, Mic, Image as ImageIcon, Volume2 } from 'lucide-react';
import { generatePhotoVoice } from '@/ai/flows/photo-speak-flow';
import { BottomNav } from '@/components/bottom-nav';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

export default function AiMagicPage() {
    const [text, setText] = useState('');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const router = useRouter();

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleGenerate = async () => {
        if (!text.trim()) {
            toast({ variant: 'destructive', title: "Kchh likho bhai!", description: "AI ko batao ki photo ko kya bolna hai." });
            return;
        }

        setIsGenerating(true);
        setAudioUrl(null);

        try {
            const result = await generatePhotoVoice({ text: text.trim() });
            setAudioUrl(result.audioUrl);
            toast({ title: "Voice Magic Done! ✨", description: "Aapki photo ki awaaz taiyar hai." });
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: "Error", description: "Awaaz banane me dikkat hui bhai." });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground pb-32 select-none">
            <header className="p-5 bg-background/80 sticky top-0 z-50 flex items-center gap-4 border-b border-white/5 backdrop-blur-xl">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded-full">
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-xl font-black uppercase italic tracking-tighter">AI Magic</h1>
                    <p className="text-[9px] text-primary font-bold uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles size={10} className="fill-primary" /> Talking Photo Lab
                    </p>
                </div>
            </header>

            <main className="p-6 space-y-8 max-w-lg mx-auto animate-in fade-in duration-500">
                <div className="bg-secondary/40 border border-white/10 p-6 rounded-[2.5rem] space-y-6">
                    <div className="space-y-4">
                        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Step 1: Upload Photo</p>
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="aspect-[4/5] relative bg-background/50 rounded-[2rem] border-2 border-dashed border-white/10 flex flex-col items-center justify-center cursor-pointer hover:bg-background/80 transition-all overflow-hidden"
                        >
                            {imagePreview ? (
                                <Image src={imagePreview} alt="Preview" fill className="object-cover" />
                            ) : (
                                <div className="text-center space-y-3">
                                    <div className="p-4 bg-primary/10 rounded-2xl text-primary mx-auto w-fit">
                                        <ImageIcon size={32} />
                                    </div>
                                    <p className="text-xs font-bold text-white/40 uppercase">Tap to choose photo</p>
                                </div>
                            )}
                        </div>
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                    </div>

                    <div className="space-y-4">
                        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Step 2: What should it say?</p>
                        <Textarea 
                            placeholder="Yahan likhein... (e.g. Namaste dosto, kaise hain aap log?)"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="min-h-[120px] bg-background/50 border-white/10 rounded-2xl p-5 text-sm font-medium resize-none focus:ring-primary"
                        />
                    </div>

                    <Button 
                        onClick={handleGenerate}
                        disabled={isGenerating || !imagePreview}
                        className="w-full h-16 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-2xl shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
                    >
                        {isGenerating ? (
                            <><Loader2 className="animate-spin" /> GENERATING...</>
                        ) : (
                            <><Wand2 size={24} /> MAKE IT SPEAK</>
                        )}
                    </Button>
                </div>

                {audioUrl && (
                    <div className="bg-green-500/10 border border-green-500/20 p-6 rounded-[2rem] space-y-4 animate-in zoom-in duration-300">
                        <div className="flex items-center gap-3 text-green-500">
                            <Volume2 size={24} />
                            <h4 className="font-black uppercase italic text-sm">AI Voice Ready!</h4>
                        </div>
                        <audio controls className="w-full h-12 invert">
                            <source src={audioUrl} type="audio/wav" />
                        </audio>
                        <p className="text-[10px] text-green-200/60 font-bold uppercase text-center">
                            "Bhai, ye awaaz aap apni video editing me use kar sakte hain!"
                        </p>
                    </div>
                )}

                <div className="bg-blue-600/10 border border-blue-500/20 p-6 rounded-3xl flex items-start gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                        <Mic size={18} />
                    </div>
                    <p className="text-[11px] text-blue-100 leading-relaxed font-bold uppercase italic">
                        "अभिषेक भाई, आप यहाँ रामायण की कोई चौपाई लिख सकते हैं और भगवान की फोटो डालकर उनकी दिव्य आवाज़ बनवा सकते हैं!"
                    </p>
                </div>
            </main>
            <BottomNav />
        </div>
    );
}
