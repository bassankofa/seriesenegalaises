import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioSearchResult } from '../types';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    AndroidSpeechBridge?: {
      startVoiceSearch: (lang: string) => void;
      stopVoiceSearch?: () => void;
    };
    __onAndroidVoiceResult?: (transcript: string) => void;
    __onAndroidVoiceError?: (errorMessage: string) => void;
  }
}

export type VoiceEngineMode = 'web-speech' | 'android-native' | 'audio-gemini';

interface UseVoiceSearchOptions {
  onTranscriptReady: (transcript: string, engine: VoiceEngineMode) => void;
  onAudioSearchResult: (result: AudioSearchResult) => void;
}

export function useVoiceSearch({ onTranscriptReady, onAudioSearchResult }: UseVoiceSearchOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isAnalyzingAudio, setIsAnalyzingAudio] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [lang, setLang] = useState<'fr-FR' | 'fr-SN' | 'en-US'>('fr-FR');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const hasAndroidBridge =
    typeof window !== 'undefined' && typeof window.AndroidSpeechBridge?.startVoiceSearch === 'function';

  const hasWebSpeech =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    window.__onAndroidVoiceResult = (transcript: string) => {
      setIsListening(false);
      setInterimTranscript(transcript);
      setVoiceError(null);
      if (transcript.trim()) {
        onTranscriptReady(transcript.trim(), 'android-native');
      }
    };

    window.__onAndroidVoiceError = (errorMessage: string) => {
      setIsListening(false);
      setVoiceError(errorMessage || 'Reconnaissance vocale Android interrompue.');
    };

    return () => {
      delete window.__onAndroidVoiceResult;
      delete window.__onAndroidVoiceError;
    };
  }, [onTranscriptReady]);

  const stopWebSpeech = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const analyzeAudioBlob = useCallback(
    async (blob: Blob, mimeType: string) => {
      setIsAnalyzingAudio(true);
      setVoiceError(null);
      try {
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve, reject) => {
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Impossible de lire le fichier audio.'));
          reader.readAsDataURL(blob);
        });

        const response = await fetch('/api/audio-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64,
            mimeType: mimeType || blob.type || 'audio/webm',
          }),
        });

        const data = (await response.json()) as AudioSearchResult & { error?: string };
        if (!response.ok) {
          throw new Error(data.error || 'Échec de l’analyse audio.');
        }

        setInterimTranscript(data.transcript);
        onAudioSearchResult(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur lors de la recherche par audio.';
        setVoiceError(msg);
      } finally {
        setIsAnalyzingAudio(false);
      }
    },
    [onAudioSearchResult]
  );

  const stopAudioRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecordingAudio(false);
  }, []);

  const startAudioRecording = useCallback(async () => {
    setVoiceError(null);
    setInterimTranscript('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Votre navigateur ne permet pas l’accès au microphone.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mime });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        setIsRecordingAudio(false);
        if (audioBlob.size > 0) {
          void analyzeAudioBlob(audioBlob, mime.split(';')[0]);
        }
      };

      recorder.start();
      setIsRecordingAudio(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Accès au microphone refusé. Autorisez le micro dans votre navigateur.'
          : 'Impossible de démarrer l’enregistrement audio.';
      setVoiceError(msg);
      setIsRecordingAudio(false);
    }
  }, [analyzeAudioBlob]);

  const startVoiceSearch = useCallback(() => {
    setVoiceError(null);
    setInterimTranscript('');

    if (isListening) {
      stopWebSpeech();
      return;
    }

    // 1. Native Android SpeechRecognizer bridge if embedded in Android WebView
    if (hasAndroidBridge && window.AndroidSpeechBridge) {
      setIsListening(true);
      window.AndroidSpeechBridge.startVoiceSearch(lang);
      return;
    }

    // 2. Web Speech API
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      // Seamless fallback to MediaRecorder + Gemini Audio Search
      void startAudioRecording();
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let finalTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += ` ${piece}`;
          } else {
            interim += piece;
          }
        }
        const combined = `${finalTranscript} ${interim}`.trim();
        setInterimTranscript(combined);
        if (finalTranscript.trim()) {
          onTranscriptReady(finalTranscript.trim(), 'web-speech');
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone bloqué ou service Web Speech indisponible. Essayez l’enregistrement audio.');
        } else if (event.error === 'no-speech') {
          setVoiceError('Aucune voix détectée. Prononcez le titre d’une série sénégalaise.');
        } else {
          setVoiceError(`Reconnaissance vocale : ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      void startAudioRecording();
    }
  }, [hasAndroidBridge, isListening, lang, onTranscriptReady, startAudioRecording, stopWebSpeech]);

  const uploadAudioFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|webm|m4a|ogg)$/i)) {
        setVoiceError('Veuillez sélectionner un fichier audio valide (MP3, WAV, M4A, WebM).');
        return;
      }
      await analyzeAudioBlob(file, file.type || 'audio/mp3');
    },
    [analyzeAudioBlob]
  );

  return {
    isListening,
    isRecordingAudio,
    isAnalyzingAudio,
    interimTranscript,
    voiceError,
    lang,
    setLang,
    hasWebSpeech,
    hasAndroidBridge,
    startVoiceSearch,
    stopWebSpeech,
    startAudioRecording,
    stopAudioRecording,
    uploadAudioFile,
    clearVoiceError: () => setVoiceError(null),
  };
}
