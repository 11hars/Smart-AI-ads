import React from 'react';
import { AdTemplate, VoiceOption, MusicOption } from './types';

export const AD_TEMPLATES: AdTemplate[] = [
  {
    id: 'festival',
    title: 'Festival Special',
    description: 'Warm, celebratory visuals for holidays and events.',
    icon: '✨',
    color: 'bg-amber-100 border-amber-500 text-amber-700',
    promptModifier: 'cinematic lighting, celebratory atmosphere, vibrant colors, festive decorations, slow pans.'
  },
  {
    id: 'flash-sale',
    title: 'Flash Sale',
    description: 'High-energy, dynamic shots to drive urgency.',
    icon: '⚡',
    color: 'bg-red-100 border-red-500 text-red-700',
    promptModifier: 'dynamic camera movement, high contrast, fast-paced transitions, bold lighting, energetic mood.'
  },
  {
    id: 'brand-story',
    title: 'Brand Story',
    description: 'Professional and trust-building cinematic shots.',
    icon: '🏢',
    color: 'bg-blue-100 border-blue-500 text-blue-700',
    promptModifier: 'clean minimalistic aesthetic, soft professional lighting, depth of field, authentic atmosphere.'
  },
  {
    id: 'product-launch',
    title: 'Product Launch',
    description: 'Detailed close-ups highlighting product features.',
    icon: '🎁',
    color: 'bg-emerald-100 border-emerald-500 text-emerald-700',
    promptModifier: 'macro photography style, 360-degree rotation, studio lighting, crisp textures.'
  },
  {
    id: 'grand-opening',
    title: 'Grand Opening',
    description: 'Welcoming shots of a new physical location.',
    icon: '🎈',
    color: 'bg-purple-100 border-purple-500 text-purple-700',
    promptModifier: 'wide angle shots, bright daytime lighting, inviting entrance, ribbon cutting aesthetic.'
  }
];

export const VOICE_OPTIONS: VoiceOption[] = [
  // Male Voices
  { id: 'Fenrir', name: 'Alpha', description: 'Deep & Authoritative', gender: 'male' },
  { id: 'Charon', name: 'Summit', description: 'Bold & Confident', gender: 'male' },
  { id: 'Puck', name: 'Nova', description: 'Youthful & Energetic', gender: 'male' },
  // Female Voices
  { id: 'Kore', name: 'Vantage', description: 'Clear & Professional', gender: 'female' },
  { id: 'Zephyr', name: 'Luna', description: 'Warm & Sophisticated', gender: 'female' },
  { id: 'Aoede', name: 'Aura', description: 'Bright & Friendly', gender: 'female' }
];

export const MUSIC_LIBRARY: MusicOption[] = [
  { id: 'none', name: 'No Music', mood: 'Silent', url: '' },
  { id: 'upbeat', name: 'Summer Vibes', mood: 'Energetic / Happy', url: 'https://cdn.pixabay.com/audio/2022/01/18/audio_d0a13f69d2.mp3' },
  { id: 'corporate', name: 'Modern Success', mood: 'Professional / Clean', url: 'https://cdn.pixabay.com/audio/2022/03/15/audio_7315cc621a.mp3' },
  { id: 'calm', name: 'Lofi Morning', mood: 'Relaxed / Calm', url: 'https://cdn.pixabay.com/audio/2021/11/25/audio_91b123689b.mp3' },
  { id: 'epic', name: 'Cinematic Build', mood: 'Grand / Inspiring', url: 'https://cdn.pixabay.com/audio/2022/10/14/audio_323136d90d.mp3' }
];

export const DURATION_OPTIONS = [15, 30, 60];

export const DAILY_LIMIT = 3;