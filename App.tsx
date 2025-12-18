import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, AdTemplateType, AdDraft, Language, VoiceOption, MusicOption } from './types';
import { AD_TEMPLATES, DAILY_LIMIT, VOICE_OPTIONS, MUSIC_LIBRARY, DURATION_OPTIONS } from './constants';
import { geminiService } from './services/gemini';

// --- Sub-components ---

const Logo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const bulbSize = size === 'lg' ? 'w-24 h-24' : size === 'md' ? 'w-10 h-10' : 'w-6 h-6';
  const textClass = size === 'lg' ? 'text-5xl mt-4' : size === 'md' ? 'text-2xl' : 'text-sm';
  const subTextClass = size === 'lg' ? 'text-sm mt-1' : 'hidden';

  return (
    <div className="flex flex-col items-center">
      <div className={`${bulbSize} flex items-center justify-center relative`}>
        <svg viewBox="0 0 24 24" className="w-full h-full text-white" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 18h6m-3-15c-3.866 0-7 3.134-7 7 0 2.21.942 4.187 2.43 5.568l1.07 1.432c.323.432.5.96.5 1.5V19h6v-1.5c0-.54.177-1.068.5-1.5l1.07-1.432C20.058 14.187 21 12.21 21 10c0-3.866-3.134-7-7-7z" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10 22h4" strokeLinecap="round" strokeLinejoin="round"/>
          <rect x="11" y="17" width="2" height="3" fill="#facc15" stroke="none" />
        </svg>
      </div>
      <div className="text-center">
        <span className={`${textClass} font-black tracking-tight text-white uppercase flex items-center gap-2`}>
          AI <span className="text-[#facc15]">Ads</span>
        </span>
        <p className={`${subTextClass} text-yellow-500/80 font-bold uppercase tracking-widest leading-none`}>
          Turn products into eye-catching ads
        </p>
      </div>
    </div>
  );
};

const LoadingScreen: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex flex-col items-center justify-center p-12 glass rounded-[2.5rem] shadow-2xl border border-white/5 relative overflow-hidden yellow-glow">
    <div className="absolute inset-0 shimmer opacity-10"></div>
    <div className="w-20 h-20 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mb-8"></div>
    <h3 className="text-2xl font-bold text-white text-center mb-3 tracking-tight">{message}</h3>
    <p className="text-yellow-500/50 text-sm animate-pulse font-bold uppercase tracking-widest">Directing your masterpiece...</p>
  </div>
);

const Navbar: React.FC<{ user: UserProfile | null; onLogout: () => void }> = ({ user, onLogout }) => (
  <nav className="bg-black/80 backdrop-blur-xl sticky top-0 z-50 border-b border-white/5">
    <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="w-8 h-8 text-white" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18h6m-3-15c-3.866 0-7 3.134-7 7 0 2.21.942 4.187 2.43 5.568l1.07 1.432c.323.432.5.96.5 1.5V19h6v-1.5c0-.54.177-1.068.5-1.5l1.07-1.432C20.058 14.187 21 12.21 21 10c0-3.866-3.134-7-7-7z" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="text-xl font-black text-white uppercase tracking-tighter">AI <span className="text-[#facc15]">Ads</span></span>
      </div>
      {user && (
        <div className="flex items-center gap-8">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-bold text-slate-200">{user.shopName}</span>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-24 bg-white/10 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-yellow-500" 
                  style={{ width: `${(user.adsCreatedToday / DAILY_LIMIT) * 100}%` }}
                ></div>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-yellow-500 font-black">
                {user.adsCreatedToday}/{DAILY_LIMIT} Daily Ads
              </span>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="text-sm font-black text-white hover:text-yellow-500 transition-colors px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 uppercase tracking-widest border border-white/5"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  </nav>
);

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [step, setStep] = useState<'auth' | 'profile' | 'templates' | 'prompt' | 'questions' | 'generating' | 'result'>('auth');
  const [draft, setDraft] = useState<AdDraft>({
    templateId: 'festival',
    prompt: '',
    userScript: '',
    language: Language.ENGLISH,
    refinementQuestions: [],
    refinementAnswers: {},
    voice: VOICE_OPTIONS.find(v => v.gender === 'female')!.id,
    musicId: MUSIC_LIBRARY[1].id,
    musicSourceType: 'library',
    duration: DURATION_OPTIONS[0],
    audioSourceType: 'ai'
  });
  
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('female');
  const [loadingMsg, setLoadingMsg] = useState('');
  const [isPreviewingVoice, setIsPreviewingVoice] = useState<string | null>(null);
  const [isPreviewingMusic, setIsPreviewingMusic] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const musicRef = useRef<HTMLAudioElement>(null);
  const previewMusicRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('adgenius_user');
    if (saved) {
      const parsedUser: UserProfile = JSON.parse(saved);
      const today = new Date().toDateString();
      if (parsedUser.lastLogin !== today) {
        parsedUser.adsCreatedToday = 0;
        parsedUser.lastLogin = today;
        localStorage.setItem('adgenius_user', JSON.stringify(parsedUser));
      }
      setUser(parsedUser);
      setStep('templates');
    }
  }, []);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStep('profile');
  };

  const handleProfileSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newUser: UserProfile = {
      shopName: formData.get('shopName') as string,
      address: formData.get('address') as string,
      email: formData.get('email') as string,
      lastLogin: new Date().toDateString(),
      adsCreatedToday: 0
    };
    localStorage.setItem('adgenius_user', JSON.stringify(newUser));
    setUser(newUser);
    setStep('templates');
  };

  const handleLogout = () => {
    localStorage.removeItem('adgenius_user');
    setUser(null);
    setStep('auth');
  };

  const previewVoice = async (voiceId: string) => {
    if (isPreviewingVoice) return;
    setIsPreviewingVoice(voiceId);
    try {
      const voice = VOICE_OPTIONS.find(v => v.id === voiceId);
      const text = `Hello! I am ${voice?.name}. I'm ready for your custom script.`;
      const base64 = await geminiService.generateAudio(text, voiceId);
      if (base64) {
        const audioCtx = new AudioContext();
        const bytes = geminiService.decodeBase64(base64);
        const buffer = await geminiService.decodeAudioData(bytes, audioCtx, 24000, 1);
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.onended = () => setIsPreviewingVoice(null);
        source.start();
      }
    } catch (e) {
      console.error(e);
      setIsPreviewingVoice(null);
    }
  };

  const previewMusic = (musicId: string) => {
    if (isPreviewingMusic === musicId) {
      if (previewMusicRef.current) previewMusicRef.current.pause();
      setIsPreviewingMusic(null);
      return;
    }

    const music = MUSIC_LIBRARY.find(m => m.id === musicId);
    if (music && music.url) {
      setIsPreviewingMusic(musicId);
      if (previewMusicRef.current) {
        previewMusicRef.current.src = music.url;
        previewMusicRef.current.play();
        previewMusicRef.current.onended = () => setIsPreviewingMusic(null);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'voice' | 'music') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        if (type === 'voice') {
          setDraft(prev => ({ ...prev, uploadedAudioBase64: base64, audioSourceType: 'upload' }));
        } else {
          setDraft(prev => ({ ...prev, uploadedMusicBase64: base64, musicSourceType: 'upload' }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePromptSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (previewMusicRef.current) previewMusicRef.current.pause();
    setIsPreviewingMusic(null);

    const formData = new FormData(e.currentTarget);
    const promptValue = formData.get('prompt') as string;
    const userScriptValue = formData.get('userScript') as string;
    
    setLoadingMsg('Analyzing your requirements...');
    setStep('generating');
    
    try {
      const questions = await geminiService.getRefinementQuestions(`${promptValue}. Script: ${userScriptValue}`, draft.templateId);
      setDraft(prev => ({ 
        ...prev, 
        prompt: promptValue, 
        userScript: userScriptValue,
        refinementQuestions: questions 
      }));
      setStep('questions');
    } catch (err) {
      setError('Failed to process request. Please try again.');
      setStep('prompt');
    }
  };

  const generateFullAd = async (prompt: string, answers: Record<string, string>) => {
    if (!user) return;
    
    try {
      setStep('generating');
      
      // @ts-ignore
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        // @ts-ignore
        await window.aistudio.openSelectKey();
      }

      setLoadingMsg('Crafting your visual plan...');
      const selectedMusicMood = draft.musicSourceType === 'library' 
        ? (MUSIC_LIBRARY.find(m => m.id === draft.musicId)?.mood || 'Professional')
        : 'User-provided Custom Music';
      
      const strategy = await geminiService.generateAdStrategy(
        prompt, 
        answers, 
        draft.templateId, 
        draft.language,
        user.shopName,
        user.address,
        draft.duration,
        selectedMusicMood,
        draft.userScript
      );

      let finalAudioUrl = draft.uploadedAudioBase64;
      if (draft.audioSourceType === 'ai') {
        const voiceLabel = VOICE_OPTIONS.find(v => v.id === draft.voice)?.name || 'AI';
        setLoadingMsg(`Recording with the ${voiceLabel} voice...`);
        finalAudioUrl = await geminiService.generateAudio(draft.userScript, draft.voice);
      }
      
      setLoadingMsg('Directing your high-quality AI video...');
      const videoUrl = await geminiService.generateVideo(strategy.visualPrompt);

      setDraft(prev => ({ ...prev, script: draft.userScript, videoUrl, audioUrl: finalAudioUrl }));
      
      const updatedUser = { ...user, adsCreatedToday: user.adsCreatedToday + 1 };
      localStorage.setItem('adgenius_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      setStep('result');
    } catch (err: any) {
      console.error('Generation error:', err);
      const errMsg = err?.message || String(err);
      
      if (errMsg.includes("Requested entity was not found.")) {
        // Handle specifically required "Requested entity was not found" error
        setError("Your API key doesn't have access to the Video model. Please select a key from a paid GCP project.");
        // Re-trigger key selection as per instructions
        // @ts-ignore
        await window.aistudio.openSelectKey();
        setStep('prompt');
      } else {
        setError('An error occurred during production. Please try again or check your API key.');
        setStep('templates');
      }
    }
  };

  const playAd = () => {
    if (!draft.audioUrl) return;
    setIsPlaying(true);
    
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
    }
    
    if (musicRef.current) {
      if (draft.musicSourceType === 'library') {
        const musicTrack = MUSIC_LIBRARY.find(m => m.id === draft.musicId);
        if (musicTrack && musicTrack.url) {
          musicRef.current.src = musicTrack.url;
        }
      } else if (draft.uploadedMusicBase64) {
        musicRef.current.src = `data:audio/mp3;base64,${draft.uploadedMusicBase64}`;
      }
      
      if (draft.musicId !== 'none' || draft.musicSourceType === 'upload') {
        musicRef.current.volume = 0.15;
        musicRef.current.loop = true;
        musicRef.current.play();
      }
    }

    const audioCtx = new AudioContext();
    const bytes = geminiService.decodeBase64(draft.audioUrl);
    geminiService.decodeAudioData(bytes, audioCtx, 24000, 1).then(buffer => {
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      source.onended = () => {
        setIsPlaying(false);
        if (musicRef.current) musicRef.current.pause();
        if (videoRef.current) videoRef.current.pause();
      };
      source.start();
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-slate-200">
      <Navbar user={user} onLogout={handleLogout} />
      <audio ref={previewMusicRef} />

      <main className="flex-grow max-w-7xl mx-auto w-full px-6 py-12">
        {error && (
          <div className="mb-8 glass border-yellow-500/20 text-yellow-500 px-6 py-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4 duration-300">
            <span className="font-bold uppercase tracking-wider">{error}</span>
            <button onClick={() => setError(null)} className="text-2xl hover:opacity-70">×</button>
          </div>
        )}

        {step === 'auth' && (
          <div className="max-w-md mx-auto mt-12 animate-in fade-in zoom-in duration-500">
            <div className="glass rounded-[3rem] p-12 shadow-2xl relative overflow-hidden group border border-white/5 yellow-glow">
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-yellow-500 blur-[100px] opacity-10"></div>
              <div className="flex justify-center mb-12">
                <Logo size="lg" />
              </div>
              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-[0.3em] mb-3 ml-1 text-slate-500">Business Login</label>
                  <input required name="email" type="email" placeholder="owner@business.com" className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all placeholder:text-slate-700 text-white font-bold" />
                </div>
                <div className="pb-4">
                  <label className="block text-[10px] font-black uppercase tracking-[0.3em] mb-3 ml-1 text-slate-500">Security Key</label>
                  <input required name="password" type="password" placeholder="••••••••" className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all placeholder:text-slate-700 text-white font-bold" />
                </div>
                <button type="submit" className="w-full py-5 bg-yellow-400 text-black rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-yellow-400/10 hover:bg-yellow-300 active:scale-95 transition-all">
                  Access Studio
                </button>
              </form>
            </div>
          </div>
        )}

        {step === 'profile' && (
          <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
            <div className="glass rounded-[3rem] p-10 border border-white/5 yellow-glow">
              <h2 className="text-4xl font-black mb-2 tracking-tighter text-white">Brand <span className="text-yellow-400">Identity</span></h2>
              <p className="text-slate-500 mb-12 text-sm font-bold uppercase tracking-widest leading-none">Register your store for automated ad creation.</p>
              <form onSubmit={handleProfileSubmit} className="space-y-10">
                <div className="space-y-8">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] mb-3 text-slate-500">Store Name</label>
                    <input required name="shopName" placeholder="e.g. Skyline Urban Wear" className="w-full px-6 py-5 rounded-2xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all text-xl font-black text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] mb-3 text-slate-500">Official Address</label>
                    <input required name="address" placeholder="45 Fashion St, Downtown" className="w-full px-6 py-5 rounded-2xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all text-xl font-black text-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] mb-3 text-slate-500">Owner Contact</label>
                    <input required name="email" type="email" placeholder="owner@business.com" className="w-full px-6 py-5 rounded-2xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all text-xl font-black text-white" />
                  </div>
                </div>
                <button type="submit" className="w-full py-6 bg-yellow-400 text-black rounded-3xl font-black text-sm uppercase tracking-[0.3em] shadow-xl hover:bg-yellow-300 transition-all mt-4">
                  Finalize Profile
                </button>
              </form>
            </div>
          </div>
        )}

        {step === 'templates' && (
          <div className="space-y-16 animate-in slide-in-from-bottom-10 duration-700">
            <div className="text-center max-w-3xl mx-auto">
              <h2 className="text-6xl font-black text-white mb-6 tracking-tighter">Choose Your <span className="text-yellow-400">Vibe</span></h2>
              <p className="text-sm text-slate-500 font-black uppercase tracking-[0.4em]">Select a cinematic blueprint to begin</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {AD_TEMPLATES.map((t) => (
                <div 
                  key={t.id}
                  onClick={() => {
                    setDraft(prev => ({ ...prev, templateId: t.id }));
                    setStep('prompt');
                  }}
                  className={`group relative p-10 rounded-[3rem] glass border-white/5 transition-all cursor-pointer hover:border-yellow-500/50 hover:-translate-y-3 hover:shadow-yellow-500/5 hover:shadow-2xl overflow-hidden`}
                >
                  <div className="absolute -right-8 -top-8 w-32 h-32 bg-yellow-400/5 rounded-full blur-3xl group-hover:bg-yellow-400/20 transition-all"></div>
                  <div className="text-6xl mb-8 group-hover:scale-110 transition-transform duration-500">{t.icon}</div>
                  <h3 className="text-3xl font-black text-white mb-3 tracking-tight group-hover:text-yellow-400 transition-colors">{t.title}</h3>
                  <p className="text-slate-400 leading-relaxed text-lg mb-8 font-medium">{t.description}</p>
                  <div className="flex items-center gap-2 font-black text-yellow-500 group-hover:gap-4 transition-all uppercase tracking-widest text-[10px]">
                    Customize <span className="text-xl">→</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 'prompt' && (
          <div className="max-w-5xl mx-auto animate-in fade-in duration-500">
            <button onClick={() => setStep('templates')} className="mb-10 text-slate-500 hover:text-white font-black flex items-center gap-3 transition-colors uppercase tracking-[0.3em] text-[10px]">
              <span className="text-xl">←</span> Return to Templates
            </button>
            <div className="glass rounded-[3.5rem] p-12 border border-white/5 shadow-3xl yellow-glow">
              <div className="flex items-center gap-6 mb-12 border-b border-white/5 pb-10">
                <div className="w-20 h-20 rounded-[1.5rem] bg-yellow-400 flex items-center justify-center text-4xl shadow-xl shadow-yellow-400/20">
                  {AD_TEMPLATES.find(t => t.id === draft.templateId)?.icon}
                </div>
                <div>
                  <h2 className="text-4xl font-black tracking-tighter text-white">{AD_TEMPLATES.find(t => t.id === draft.templateId)?.title}</h2>
                  <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-1">Template Selection Confirmed</p>
                </div>
              </div>

              <form onSubmit={handlePromptSubmit} className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Language</label>
                    <select 
                      name="language" 
                      value={draft.language} 
                      onChange={(e) => setDraft(d => ({ ...d, language: e.target.value as Language }))}
                      className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-lg font-black outline-none transition-all text-white focus:border-yellow-500"
                    >
                      {Object.values(Language).map(l => <option key={l} value={l} className="bg-black">{l}</option>)}
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Duration</label>
                    <select 
                      name="duration" 
                      value={draft.duration} 
                      onChange={(e) => setDraft(d => ({ ...d, duration: Number(e.target.value) }))}
                      className="w-full px-6 py-4 rounded-2xl bg-white/5 border border-white/10 font-black outline-none transition-all text-white focus:border-yellow-500"
                    >
                      {DURATION_OPTIONS.map(d => <option key={d} value={d} className="bg-black">{d} Seconds</option>)}
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Voiceover Method</label>
                        <div className="grid grid-cols-2 gap-3 p-1 bg-white/5 rounded-2xl border border-white/10">
                          <button 
                            type="button"
                            onClick={() => setDraft(d => ({ ...d, audioSourceType: 'ai' }))}
                            className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${draft.audioSourceType === 'ai' ? 'bg-yellow-400 text-black' : 'text-slate-500 hover:text-white'}`}
                          >AI Direct</button>
                          <button 
                            type="button"
                            onClick={() => setDraft(d => ({ ...d, audioSourceType: 'upload' }))}
                            className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${draft.audioSourceType === 'upload' ? 'bg-yellow-400 text-black' : 'text-slate-500 hover:text-white'}`}
                          >Manual</button>
                        </div>
                      </div>

                      <div className="flex flex-col justify-end">
                        {draft.audioSourceType === 'ai' ? (
                          <div className="space-y-6">
                            <div className="space-y-3">
                              <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Category</label>
                              <div className="grid grid-cols-2 gap-3 p-1 bg-white/5 rounded-2xl border border-white/10">
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setSelectedGender('male');
                                    setDraft(d => ({ ...d, voice: VOICE_OPTIONS.find(v => v.gender === 'male')!.id }));
                                  }}
                                  className={`py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${selectedGender === 'male' ? 'bg-white/10 text-yellow-400 shadow-inner' : 'text-slate-500 hover:text-white'}`}
                                >Male</button>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setSelectedGender('female');
                                    setDraft(d => ({ ...d, voice: VOICE_OPTIONS.find(v => v.gender === 'female')!.id }));
                                  }}
                                  className={`py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${selectedGender === 'female' ? 'bg-white/10 text-yellow-400 shadow-inner' : 'text-slate-500 hover:text-white'}`}
                                >Female</button>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Select Persona</label>
                              <div className="grid grid-cols-1 gap-3">
                                {VOICE_OPTIONS.filter(v => v.gender === selectedGender).map(v => (
                                  <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => setDraft(d => ({ ...d, voice: v.id }))}
                                    className={`px-5 py-4 rounded-2xl border transition-all flex items-center justify-between text-left group/btn ${draft.voice === v.id ? 'bg-yellow-400/10 border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.1)]' : 'bg-white/5 border-white/10 hover:border-white/20'}`}
                                  >
                                    <div className="flex flex-col">
                                      <span className={`text-xs font-black uppercase tracking-widest ${draft.voice === v.id ? 'text-yellow-400' : 'text-white'}`}>{v.name}</span>
                                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">{v.description}</span>
                                    </div>
                                    <span 
                                      onClick={(e) => { e.stopPropagation(); previewVoice(v.id); }}
                                      className={`ml-4 text-[8px] uppercase font-black px-3 py-1.5 rounded-xl transition-all ${isPreviewingVoice === v.id ? 'bg-yellow-400 text-black animate-pulse' : 'bg-white/10 group-hover/btn:bg-white/20 text-slate-300'}`}
                                    >
                                      {isPreviewingVoice === v.id ? 'Playing' : 'Preview'}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Audio File</label>
                            <input 
                              type="file" 
                              accept="audio/*"
                              onChange={(e) => handleFileUpload(e, 'voice')}
                              className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 font-bold outline-none file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-yellow-400 file:text-black cursor-pointer"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-8 border-t border-white/5 pt-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Background Audio</label>
                        <div className="grid grid-cols-2 gap-3 p-1 bg-white/5 rounded-2xl border border-white/10">
                          <button 
                            type="button"
                            onClick={() => setDraft(d => ({ ...d, musicSourceType: 'library' }))}
                            className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${draft.musicSourceType === 'library' ? 'bg-yellow-400 text-black' : 'text-slate-500 hover:text-white'}`}
                          >Library</button>
                          <button 
                            type="button"
                            onClick={() => setDraft(d => ({ ...d, musicSourceType: 'upload' }))}
                            className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${draft.musicSourceType === 'upload' ? 'bg-yellow-400 text-black' : 'text-slate-500 hover:text-white'}`}
                          >Custom</button>
                        </div>
                      </div>

                      <div className="flex flex-col justify-end">
                        {draft.musicSourceType === 'library' ? (
                          <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Track Selector</label>
                            <div className="flex gap-2">
                              <select 
                                name="musicId" 
                                value={draft.musicId} 
                                onChange={(e) => setDraft(d => ({ ...d, musicId: e.target.value }))}
                                className="flex-grow px-6 py-4 rounded-2xl bg-white/5 border border-white/10 font-black text-white outline-none focus:border-yellow-500"
                              >
                                {MUSIC_LIBRARY.map(m => <option key={m.id} value={m.id} className="bg-black">{m.name} ({m.mood})</option>)}
                              </select>
                              <button 
                                type="button"
                                disabled={draft.musicId === 'none'}
                                onClick={() => previewMusic(draft.musicId)}
                                className={`px-6 rounded-2xl border-2 font-black text-[10px] uppercase tracking-widest transition-all disabled:opacity-30 ${isPreviewingMusic === draft.musicId ? 'bg-yellow-400 text-black border-yellow-400' : 'border-white/10 text-white hover:border-yellow-400/50 hover:text-yellow-400'}`}
                              >
                                {isPreviewingMusic === draft.musicId ? 'Stop' : 'Listen'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Upload Score</label>
                            <input 
                              type="file" 
                              accept="audio/*"
                              onChange={(e) => handleFileUpload(e, 'music')}
                              className="w-full px-5 py-3 rounded-2xl bg-white/5 border border-white/10 font-bold outline-none file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-yellow-400 file:text-black cursor-pointer"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-12 border-t border-white/5 pt-12">
                  <div className="space-y-5">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-yellow-400 ml-1">Voiceover Script (What the voice speaks)</label>
                    <textarea 
                      required 
                      name="userScript" 
                      rows={3} 
                      value={draft.userScript}
                      onChange={(e) => setDraft(d => ({ ...d, userScript: e.target.value }))}
                      placeholder="Type exactly what you want the AI voice to say..." 
                      className="w-full px-8 py-8 rounded-[2rem] bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all text-xl font-black leading-relaxed text-white placeholder:text-slate-800"
                    />
                  </div>

                  <div className="space-y-5">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">Visual Narrative (What is seen in the video)</label>
                    <textarea 
                      required 
                      name="prompt" 
                      rows={4} 
                      value={draft.prompt}
                      onChange={(e) => setDraft(d => ({ ...d, prompt: e.target.value }))}
                      placeholder="Describe the cinematic scenes, lighting, and product focus for the video..." 
                      className="w-full px-8 py-8 rounded-[2rem] bg-white/5 border border-white/10 focus:border-yellow-500 outline-none transition-all text-xl font-black leading-relaxed text-white placeholder:text-slate-800"
                    />
                  </div>
                </div>

                <button type="submit" className="w-full py-8 bg-yellow-400 text-black rounded-[2.5rem] font-black text-2xl uppercase tracking-[0.2em] shadow-3xl shadow-yellow-400/10 hover:bg-yellow-300 transition-all active:scale-95 flex items-center justify-center gap-6 group">
                  Finalize Strategy <span className="text-4xl group-hover:translate-x-2 transition-transform">→</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {step === 'questions' && (
          <div className="max-w-3xl mx-auto animate-in fade-in duration-500">
             <div className="glass rounded-[3.5rem] p-12 border border-white/5 shadow-3xl yellow-glow">
              <h2 className="text-5xl font-black mb-4 tracking-tighter text-white">Creative <span className="text-yellow-400">Sync</span></h2>
              <p className="text-slate-500 mb-12 text-sm font-bold uppercase tracking-[0.3em]">Our AI director requires final context before rendering {user?.shopName}'s masterwork.</p>
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const answers: Record<string, string> = {};
                  draft.refinementQuestions.forEach((q, i) => {
                    answers[q] = formData.get(`q${i}`) as string;
                  });
                  generateFullAd(draft.prompt, answers);
                }} 
                className="space-y-12"
              >
                {draft.refinementQuestions.map((q, i) => (
                  <div key={i} className="space-y-4">
                    <label className="block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 ml-1">{q}</label>
                    <input required name={`q${i}`} className="w-full px-8 py-6 rounded-3xl bg-white/5 border border-white/10 focus:border-yellow-500 outline-none text-2xl font-black text-white" />
                  </div>
                ))}
                <button type="submit" className="w-full py-8 bg-yellow-400 text-black rounded-[2.5rem] font-black text-2xl uppercase tracking-[0.3em] shadow-2xl hover:bg-yellow-300 transition-all">
                  Render Production
                </button>
              </form>
            </div>
          </div>
        )}

        {step === 'generating' && (
          <div className="max-w-2xl mx-auto mt-20">
            <LoadingScreen message={loadingMsg} />
          </div>
        )}

        {step === 'result' && (
          <div className="max-w-6xl mx-auto animate-in zoom-in-95 duration-700">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-8 space-y-10">
                <div className="bg-slate-950 rounded-[4rem] shadow-[0_0_120px_rgba(250,204,21,0.08)] overflow-hidden aspect-video relative group ring-1 ring-white/10">
                  {draft.videoUrl && (
                    <video 
                      ref={videoRef}
                      src={draft.videoUrl} 
                      className="w-full h-full object-cover"
                    />
                  )}
                  <audio ref={musicRef} />
                  
                  {!isPlaying && (
                    <div 
                      onClick={playAd}
                      className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center cursor-pointer group-hover:bg-black/60 transition-all"
                    >
                      <div className="w-32 h-32 bg-yellow-400 rounded-full flex items-center justify-center shadow-3xl scale-100 group-hover:scale-110 transition-transform duration-500">
                        <span className="text-5xl text-black ml-2">▶</span>
                      </div>
                      <p className="mt-8 text-yellow-400 font-black uppercase tracking-[0.4em] text-[10px]">Review Campaign Master</p>
                    </div>
                  )}

                  <div className="absolute top-10 left-10 flex items-center gap-4 glass p-4 rounded-3xl border border-white/20">
                    <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#facc15]" fill="currentColor">
                      <path d="M9 18h6m-3-15c-3.866 0-7 3.134-7 7 0 2.21.942 4.187 2.43 5.568l1.07 1.432c.323.432.5.96.5 1.5V19h6v-1.5c0-.54.177-1.068.5-1.5l1.07-1.432C20.058 14.187 21 12.21 21 10c0-3.866-3.134-7-7-7z"/>
                    </svg>
                    <span className="text-[10px] font-black tracking-[0.4em] text-white uppercase">AI Ads Master</span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/40 to-transparent p-12 text-white">
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="font-black text-5xl mb-3 tracking-tighter">{user?.shopName}</p>
                        <p className="text-yellow-400 font-black uppercase tracking-[0.3em] text-[10px] flex items-center gap-3">
                           <span className="w-2 h-2 rounded-full bg-yellow-400 yellow-glow"></span> {user?.address}
                        </p>
                      </div>
                      <div className="glass border-white/20 px-6 py-3 rounded-2xl text-[8px] font-black uppercase tracking-[0.4em] text-yellow-400">
                        Ultra 4K Render
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-8">
                  <button 
                    onClick={playAd}
                    disabled={isPlaying}
                    className="flex-[2] py-8 bg-yellow-400 text-black rounded-[2.5rem] font-black text-xl uppercase tracking-[0.3em] hover:bg-yellow-300 transition-all disabled:opacity-50 shadow-2xl shadow-yellow-400/20"
                  >
                    {isPlaying ? 'Streaming Production...' : 'Watch Campaign Master'}
                  </button>
                  <a 
                    href={draft.videoUrl} 
                    download={`${user?.shopName}-AI-Ad.mp4`}
                    className="flex-1 py-8 glass border-white/10 text-white rounded-[2.5rem] font-black text-xl hover:bg-white/5 transition-all text-center flex items-center justify-center gap-4 uppercase tracking-[0.2em]"
                  >
                    Export
                  </a>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-10">
                <div className="glass rounded-[3.5rem] p-12 border border-white/5 yellow-glow">
                  <h2 className="text-2xl font-black mb-10 tracking-tighter text-white flex items-center gap-4 uppercase tracking-[0.2em]">
                    <span className="w-1.5 h-10 bg-yellow-400 rounded-full"></span>
                    Stats
                  </h2>
                  <div className="space-y-10">
                    <div className="flex flex-wrap gap-4">
                      <span className="px-5 py-2 glass rounded-2xl text-[8px] font-black uppercase tracking-[0.4em] text-yellow-400 border border-yellow-500/20">{draft.duration}s Master</span>
                      <span className="px-5 py-2 glass rounded-2xl text-[8px] font-black uppercase tracking-[0.4em] text-white border border-white/10">{VOICE_OPTIONS.find(v => v.id === draft.voice)?.name} Persona</span>
                      <span className="px-5 py-2 glass rounded-2xl text-[8px] font-black uppercase tracking-[0.4em] text-slate-500 border border-white/10">{draft.musicSourceType === 'library' ? MUSIC_LIBRARY.find(m => m.id === draft.musicId)?.name : 'Custom'}</span>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-6">Master Script</h4>
                      <p className="text-xl font-black italic text-white leading-relaxed bg-white/5 p-8 rounded-[2rem] border border-white/5 shadow-inner">
                        "{draft.script}"
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        setStep('templates');
                        setDraft(prev => ({ ...prev, videoUrl: undefined, audioUrl: undefined }));
                      }}
                      className="w-full py-6 border border-yellow-400/20 text-yellow-400 rounded-[2rem] font-black uppercase tracking-[0.4em] text-[10px] hover:bg-yellow-400/5 transition-all mt-6"
                    >
                      New Campaign
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="py-24 border-t border-white/5 bg-black">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex flex-col items-center gap-10">
            <Logo size="md" />
            <p className="text-slate-600 text-[10px] font-black tracking-[0.6em] uppercase max-w-lg leading-loose">
              Powering the future of retail through decentralized generative intelligence.
            </p>
            <div className="flex gap-12 text-[10px] font-black text-slate-800 uppercase tracking-[0.4em]">
              <span className="hover:text-yellow-400 cursor-pointer transition-colors">Security</span>
              <span className="hover:text-yellow-400 cursor-pointer transition-colors">Policy</span>
              <span className="hover:text-yellow-400 cursor-pointer transition-colors">Support</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;