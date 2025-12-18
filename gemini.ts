import { GoogleGenAI, Modality, Type, GenerateContentResponse } from "@google/genai";
import { AdTemplateType, Language } from "../types";

// Helper to decode Base64 for audio
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Audio decoding helper for raw PCM data returned by the Gemini API
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const geminiService = {
  decodeBase64,
  decodeAudioData,

  async getRefinementQuestions(prompt: string, template: AdTemplateType) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The user wants to create a ${template} video ad. Context: "${prompt}". 
      Ask 2 highly relevant follow-up questions to help generate a better cinematic visual plan. 
      Respond ONLY in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["questions"]
        }
      }
    });
    
    try {
      return JSON.parse(response.text).questions as string[];
    } catch (e) {
      return ["What is the main item you want to feature?", "What is the key call to action?"];
    }
  },

  async generateAdStrategy(
    prompt: string, 
    answers: Record<string, string>, 
    template: AdTemplateType, 
    language: string,
    shopName: string,
    address: string,
    duration: number,
    musicMood: string,
    userScript?: string // New parameter
  ) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Create a professional advertisement strategy for ${shopName} located at ${address}.
      Type: ${template}.
      Target Duration: ${duration} seconds.
      Music Mood: ${musicMood}.
      Visual Narrative Description: ${prompt}.
      User Specifics: ${JSON.stringify(answers)}.
      Target Language: ${language}.
      ${userScript ? `FIXED SCRIPT (MUST USE THIS TEXT FOR AUDIO): "${userScript}"` : ''}
      
      Generate:
      1. A highly detailed visual prompt for a video generation model (Veo) that describes the scene WITHOUT text overlays. The visual pacing should match the ${musicMood} mood and align with the provided narrative and script.
      2. If userScript was provided, return it as the script. Otherwise, generate a punchy ${duration} second script.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            script: { type: Type.STRING, description: "Voiceover script" },
            visualPrompt: { type: Type.STRING, description: "Detailed prompt for video generation" }
          },
          required: ["script", "visualPrompt"]
        }
      }
    });

    return JSON.parse(response.text) as { script: string; visualPrompt: string };
  },

  async generateAudio(text: string, voiceName: string) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio;
  },

  async generateVideo(visualPrompt: string) {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: visualPrompt,
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
  }
};