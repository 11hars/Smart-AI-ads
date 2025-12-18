export interface UserProfile {
  shopName: string;
  address: string;
  email: string;
  lastLogin: string;
  adsCreatedToday: number;
}

export type AdTemplateType = 'festival' | 'flash-sale' | 'brand-story' | 'product-launch' | 'grand-opening';

export interface AdTemplate {
  id: AdTemplateType;
  title: string;
  description: string;
  icon: string;
  color: string;
  promptModifier: string;
}

export interface AdDraft {
  templateId: AdTemplateType;
  prompt: string;
  userScript: string; // New field for user-provided script
  language: string;
  refinementQuestions: string[];
  refinementAnswers: Record<string, string>;
  voice: string;
  musicId: string;
  musicSourceType: 'library' | 'upload';
  uploadedMusicBase64?: string;
  duration: number;
  audioSourceType: 'ai' | 'upload';
  uploadedAudioBase64?: string;
  script?: string;
  videoUrl?: string;
  audioUrl?: string; // Voiceover URL/Data
}

export enum Language {
  ENGLISH = 'English',
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  HINDI = 'Hindi',
  JAPANESE = 'Japanese',
  CHINESE = 'Chinese'
}

export interface VoiceOption {
  id: string;
  name: string;
  description: string;
  gender: 'male' | 'female';
}

export interface MusicOption {
  id: string;
  name: string;
  mood: string;
  url: string;
}