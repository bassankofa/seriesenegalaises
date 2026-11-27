import React, { useRef } from 'react';
import { AudioLines, Loader2, Mic, MicOff, Search, Upload, X } from 'lucide-react';
import type { AudioSearchResult } from '../types';
import { useVoiceSearch, type VoiceEngineMode } from '../hooks/useVoiceSearch';

interface VoiceSearchBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  audioMatchInfo: AudioSearchResult | null;
  onClearAudioMatch: () => void;
  onVoiceTranscript: (transcript: string, engine: VoiceEngineMode) => void;
  onAudioSearchSuccess: (result: AudioSearchResult) => void;
}

export const VoiceSearchBar: React.FC<VoiceSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  audioMatchInfo,
  onClearAudioMatch,
  onVoiceTranscript,
  onAudioSearchSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isListening,
    isRecordingAudio,
    isAnalyzingAudio,
    interimTranscript,
    voiceError,
    lang,
    setLang,
    hasAndroidBridge,
    startVoiceSearch,
    stopWebSpeech,
    startAudioRecording,
    stopAudioRecording,
    uploadAudioFile,
    clearVoiceError,
  } = useVoiceSearch({
    onTranscriptReady: (transcript, engine) => {
      onSearchChange(transcript);
      onVoiceTranscript(transcript, engine);
    },
    onAudioSearchResult: (result) => {
      onSearchChange(result.transcript);
      onAudioSearchSuccess(result);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void uploadAudioFile(file);
      e.target.value = '';
    }
  };

  return (
    <section aria-label="Recherche textuelle, vocale et audio" className="space-y-3">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#14181F] p-2.5 sm:flex-row sm:items-center">
        <div className="relative flex flex-1 items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-zinc-400" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (!e.target.value.trim() && audioMatchInfo) {
                onClearAudioMatch();
              }
            }}
            placeholder="Rechercher une série (Keur Mbaye, Ndar, Dakar...) ou prononcer son titre"
            aria-label="Rechercher une série sénégalaise"
            className="min-h-[44px] w-full rounded-xl bg-[#0B0D10] pl-10 pr-10 text-sm text-[#F5F3EE] placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/70"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onClearAudioMatch();
              }}
              aria-label="Effacer la recherche"
              className="absolute right-1 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as 'fr-FR' | 'fr-SN' | 'en-US')}
            aria-label="Langue de reconnaissance vocale"
            className="min-h-[44px] rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-xs font-medium text-zinc-300 focus:outline-none focus:ring-2 focus:ring-amber-500/70"
          >
            <option value="fr-FR">Français (FR)</option>
            <option value="fr-SN">Français (SN)</option>
            <option value="en-US">English</option>
          </select>

          <button
            type="button"
            onClick={isListening ? stopWebSpeech : startVoiceSearch}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isListening
                ? 'bg-red-500 text-white hover:bg-red-400'
                : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-4 w-4" aria-hidden="true" />
                <span>Arrêter la voix</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>{hasAndroidBridge ? 'Voix Android' : 'Recherche vocale'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={isRecordingAudio ? stopAudioRecording : () => void startAudioRecording()}
            disabled={isAnalyzingAudio}
            title="Enregistrer un extrait audio analysé par IA (français / wolof)"
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isRecordingAudio
                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                : 'border-white/15 bg-white/5 text-[#F5F3EE] hover:bg-white/10'
            } disabled:opacity-50`}
          >
            {isAnalyzingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" aria-hidden="true" />
            ) : (
              <AudioLines className="h-4 w-4 text-amber-400" aria-hidden="true" />
            )}
            <span>
              {isAnalyzingAudio
                ? 'Analyse audio...'
                : isRecordingAudio
                ? 'Analyser l’audio'
                : 'Audio IA'}
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Importer un fichier audio pour la recherche"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzingAudio}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 text-zinc-300" aria-hidden="true" />
            <span>Fichier audio</span>
          </button>
        </div>
      </div>

      {(isListening || isRecordingAudio || isAnalyzingAudio || interimTranscript) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-100">
          <div className="flex items-center gap-2.5">
            {(isListening || isRecordingAudio) && (
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" aria-hidden="true" />
            )}
            <span className="font-medium">
              {isListening
                ? 'Écoute vocale active — prononcez le titre de la série :'
                : isRecordingAudio
                ? 'Enregistrement audio en cours — parlez puis cliquez sur « Analyser l’audio »'
                : isAnalyzingAudio
                ? 'Transcription et recherche sémantique en cours...'
                : 'Transcription détectée :'}
            </span>
            {interimTranscript && (
              <span className="italic text-white">« {interimTranscript} »</span>
            )}
          </div>
        </div>
      )}

      {voiceError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200"
        >
          <span>{voiceError}</span>
          <button
            type="button"
            onClick={clearVoiceError}
            className="min-h-[36px] px-2 text-xs font-medium text-red-100 underline hover:text-white"
          >
            Fermer
          </button>
        </div>
      )}

      {audioMatchInfo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#14181F] px-4 py-2.5 text-sm">
          <div className="text-zinc-200">
            <span className="font-semibold text-amber-400">Recherche audio : </span>
            <span>{audioMatchInfo.explanation}</span>
          </div>
          <button
            type="button"
            onClick={onClearAudioMatch}
            className="text-xs font-medium text-zinc-400 underline hover:text-white"
          >
            Réinitialiser le filtre
          </button>
        </div>
      )}
    </section>
  );
};
