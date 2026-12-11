
'use server';

/**
 * @fileOverview AI Photo Speak Flow
 * Converts user text into speech (TTS) to accompany a photo.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import wav from 'wav';

const PhotoSpeakInputSchema = z.object({
  text: z.string().describe('The text the photo should say.'),
  voiceName: z.enum(['Algenib', 'Puck', 'Charon', 'Fenrir']).default('Algenib'),
});

const PhotoSpeakOutputSchema = z.object({
  audioUrl: z.string().describe('The generated audio as a data URI.'),
});

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs = [] as any[];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const photoSpeakFlow = ai.defineFlow(
  {
    name: 'photoSpeakFlow',
    inputSchema: PhotoSpeakInputSchema,
    outputSchema: PhotoSpeakOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: input.voiceName },
          },
        },
      },
      prompt: input.text,
    });

    if (!media) {
      throw new Error('AI failed to generate audio.');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      audioUrl: 'data:audio/wav;base64,' + wavBase64,
    };
  }
);

export async function generatePhotoVoice(input: z.infer<typeof PhotoSpeakInputSchema>) {
  return photoSpeakFlow(input);
}
