import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Film,
  ListOrdered,
  MessageSquare,
  Mic,
  Play,
  Plus,
  Smartphone,
} from 'lucide-react';
import { AndroidCompanionSection } from './components/AndroidCompanionSection';
import { CommentSection } from './components/CommentSection';
import { EpisodePlayer } from './components/EpisodePlayer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PublishModal } from './components/PublishModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResilientImage } from './components/ResilientImage';
import { VoiceSearchBar } from './components/VoiceSearchBar';
import type { VoiceEngineMode } from './hooks/useVoiceSearch';
import type {
  AudioSearchResult,
  CommentItem,
  EpisodeItem,
  SeriesGenre,
  SeriesItem,
  SeriesLanguage,
  SortMode,
} from './types';

const GENRE_FILTERS: Array<'Toutes' | SeriesGenre> = [
  'Toutes',
  'Drame',
  'Comédie',
  'Thriller',
  'Musique & Social',
  'Historique',
];

const LANGUAGE_FILTERS: Array<'Toutes' | SeriesLanguage> = [
  'Toutes',
  'Wolof & Français',
  'Wolof',
  'Français',
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min`;
}

export default function App() {
  const [seriesList, setSeriesList] = useState<SeriesItem[]>([]);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>('');
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<number | 'all'>('all');

  const [searchQuery, setSearchQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<'Toutes' | SeriesGenre>('Toutes');
  const [languageFilter, setLanguageFilter] = useState<'Toutes' | SeriesLanguage>('Toutes');
  const [sortMode, setSortMode] = useState<SortMode>('series-az');
  const [catalogView, setCatalogView] = useState<'series' | 'episodes-by-series'>('series');

  const [audioMatchInfo, setAudioMatchInfo] = useState<AudioSearchResult | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishInitialMode, setPublishInitialMode] = useState<'series' | 'episode'>('series');
  const [mobileTab, setMobileTab] = useState<'series' | 'search' | 'android'>('series');

  const playerSectionRef = useRef<HTMLElement | null>(null);
  const catalogSectionRef = useRef<HTMLElement | null>(null);
  const searchSectionRef = useRef<HTMLDivElement | null>(null);
  const androidSectionRef = useRef<HTMLDivElement | null>(null);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch('/api/catalog');
      if (!response.ok) {
        throw new Error('Impossible de charger le catalogue des séries.');
      }
      const data = (await response.json()) as {
        series: SeriesItem[];
        episodes: EpisodeItem[];
        comments: CommentItem[];
      };
      setSeriesList(data.series);
      setEpisodes(data.episodes);
      setComments(data.comments);

      if (data.series.length > 0) {
        setSelectedSeriesId((prev) => prev || data.series[0].id);
        const firstEp = data.episodes
          .filter((e) => e.seriesId === data.series[0].id)
          .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber)[0];
        if (firstEp) {
          setSelectedEpisodeId((prev) => prev || firstEp.id);
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const commentsCountBySeries = useMemo(() => {
    const episodeToSeries = new Map(episodes.map((e) => [e.id, e.seriesId]));
    const counts = new Map<string, number>();
    for (const c of comments) {
      const sid = episodeToSeries.get(c.episodeId);
      if (sid) {
        counts.set(sid, (counts.get(sid) || 0) + 1);
      }
    }
    return counts;
  }, [episodes, comments]);

  const commentsCountByEpisode = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of comments) {
      counts.set(c.episodeId, (counts.get(c.episodeId) || 0) + 1);
    }
    return counts;
  }, [comments]);

  const episodesCountBySeries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ep of episodes) {
      counts.set(ep.seriesId, (counts.get(ep.seriesId) || 0) + 1);
    }
    return counts;
  }, [episodes]);

  const filteredAndSortedSeries = useMemo(() => {
    const normQuery = normalizeText(searchQuery);

    const filtered = seriesList.filter((s) => {
      if (genreFilter !== 'Toutes' && s.genre !== genreFilter) return false;
      if (languageFilter !== 'Toutes' && s.language !== languageFilter) return false;

      if (audioMatchInfo && audioMatchInfo.matchedSeriesIds.length > 0) {
        return audioMatchInfo.matchedSeriesIds.includes(s.id);
      }

      if (!normQuery) return true;

      const seriesEpisodes = episodes.filter((e) => e.seriesId === s.id);
      const haystack = normalizeText(
        [
          s.title,
          s.genre,
          s.language,
          s.creator,
          s.city,
          s.synopsis,
          ...seriesEpisodes.map((e) => `${e.title} ${e.synopsis}`),
        ].join(' ')
      );
      return haystack.includes(normQuery);
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'series-az') {
        return a.title.localeCompare(b.title, 'fr');
      }
      if (sortMode === 'recent') {
        return b.releaseYear - a.releaseYear || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortMode === 'popular') {
        return b.views - a.views;
      }
      if (sortMode === 'most-commented') {
        return (commentsCountBySeries.get(b.id) || 0) - (commentsCountBySeries.get(a.id) || 0);
      }
      return (episodesCountBySeries.get(b.id) || 0) - (episodesCountBySeries.get(a.id) || 0);
    });
  }, [
    seriesList,
    episodes,
    genreFilter,
    languageFilter,
    searchQuery,
    audioMatchInfo,
    sortMode,
    commentsCountBySeries,
    episodesCountBySeries,
  ]);

  const activeSeries = useMemo(
    () => seriesList.find((s) => s.id === selectedSeriesId) || seriesList[0] || null,
    [seriesList, selectedSeriesId]
  );

  const activeSeriesEpisodes = useMemo(() => {
    if (!activeSeries) return [];
    return episodes
      .filter((e) => e.seriesId === activeSeries.id)
      .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber);
  }, [episodes, activeSeries]);

  const availableSeasons = useMemo(() => {
    const set = new Set<number>(activeSeriesEpisodes.map((e) => e.season));
    return Array.from(set).sort((a, b) => a - b);
  }, [activeSeriesEpisodes]);

  const filteredActiveSeriesEpisodes = useMemo(() => {
    if (selectedSeasonFilter === 'all') return activeSeriesEpisodes;
    return activeSeriesEpisodes.filter((e) => e.season === selectedSeasonFilter);
  }, [activeSeriesEpisodes, selectedSeasonFilter]);

  const activeEpisode = useMemo(() => {
    return (
      episodes.find((e) => e.id === selectedEpisodeId) ||
      activeSeriesEpisodes[0] ||
      null
    );
  }, [episodes, selectedEpisodeId, activeSeriesEpisodes]);

  const activeEpisodeComments = useMemo(() => {
    if (!activeEpisode) return [];
    return comments
      .filter((c) => c.episodeId === activeEpisode.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [comments, activeEpisode]);

  const selectSeriesAndPlay = (seriesId: string, episodeId?: string) => {
    setSelectedSeriesId(seriesId);
    setSelectedSeasonFilter('all');
    const seriesEps = episodes
      .filter((e) => e.seriesId === seriesId)
      .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber);
    const targetEp = episodeId
      ? seriesEps.find((e) => e.id === episodeId) || seriesEps[0]
      : seriesEps[0];
    if (targetEp) {
      setSelectedEpisodeId(targetEp.id);
    }
    window.setTimeout(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleVoiceTranscript = useCallback(
    async (transcript: string, engine: VoiceEngineMode) => {
      const norm = normalizeText(transcript);
      if (!norm) return;

      // Check direct local match first
      const directSeries = seriesList.find((s) => normalizeText(s.title).includes(norm) || norm.includes(normalizeText(s.title)));
      if (directSeries) {
        setAudioMatchInfo({
          transcript,
          explanation: `Série trouvée par reconnaissance vocale (${engine === 'android-native' ? 'Android' : 'Web Speech'}) : ${directSeries.title}`,
          matchedSeriesIds: [directSeries.id],
          matchedEpisodeIds: [],
        });
        setSelectedSeriesId(directSeries.id);
        return;
      }

      // Otherwise ask Gemini semantic matcher to handle Wolof / phonetic spellings / descriptions
      try {
        const res = await fetch('/api/voice-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as AudioSearchResult;
        if (data.matchedSeriesIds.length > 0) {
          setAudioMatchInfo(data);
          setSelectedSeriesId(data.matchedSeriesIds[0]);
          if (data.matchedEpisodeIds.length > 0) {
            setSelectedEpisodeId(data.matchedEpisodeIds[0]);
          }
        }
      } catch {
        // Keep simple substring filter if semantic endpoint unavailable
      }
    },
    [seriesList]
  );

  const handleAudioSearchSuccess = useCallback((result: AudioSearchResult) => {
    setAudioMatchInfo(result);
    if (result.matchedSeriesIds.length > 0) {
      setSelectedSeriesId(result.matchedSeriesIds[0]);
    }
    if (result.matchedEpisodeIds.length > 0) {
      setSelectedEpisodeId(result.matchedEpisodeIds[0]);
    }
  }, []);

  const handleLikeEpisode = async (episodeId: string) => {
    try {
      const res = await fetch(`/api/episodes/${episodeId}/like`, { method: 'POST' });
      if (!res.ok) return;
      const data = (await res.json()) as { likes: number };
      setEpisodes((prev) =>
        prev.map((ep) => (ep.id === episodeId ? { ...ep, likes: data.likes } : ep))
      );
    } catch {
      // Ignore transient error
    }
  };

  const handleViewEpisode = async (episodeId: string) => {
    try {
      const res = await fetch(`/api/episodes/${episodeId}/view`, { method: 'POST' });
      if (!res.ok) return;
      const data = (await res.json()) as { episodeViews: number; seriesViews: number };
      setEpisodes((prev) =>
        prev.map((ep) => (ep.id === episodeId ? { ...ep, views: data.episodeViews } : ep))
      );
      const targetEp = episodes.find((e) => e.id === episodeId);
      if (targetEp) {
        setSeriesList((prev) =>
          prev.map((s) => (s.id === targetEp.seriesId ? { ...s, views: data.seriesViews } : s))
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const heroSeries = seriesList[0] || null;
  const heroFirstEpisode = heroSeries
    ? episodes
        .filter((e) => e.seriesId === heroSeries.id)
        .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber)[0]
    : null;

  return (
    <div className="min-h-screen bg-[#0B0D10] pb-20 text-[#F5F3EE] md:pb-12">
      {/* Desktop Top Bar (Strict 3-zone Contract) */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D10]/90 backdrop-blur-md">
        <div className="mx-auto hidden max-w-7xl items-center justify-between gap-8 px-6 py-3.5 md:flex">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-[#F5F3EE] whitespace-nowrap shrink-0"
          >
            SunuSérie
          </a>

          {/* Zone 2: 4 concise single-line text links */}
          <nav aria-label="Navigation principale" className="flex items-center gap-7 text-sm font-medium text-zinc-300">
            <button
              type="button"
              onClick={() => {
                setCatalogView('series');
                catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Catalogue
            </button>
            <button
              type="button"
              onClick={() => {
                setCatalogView('episodes-by-series');
                catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Par série
            </button>
            <button
              type="button"
              onClick={() => searchSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Recherche audio
            </button>
            <button
              type="button"
              onClick={() => androidSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-amber-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Android
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setPublishInitialMode('series');
                setPublishOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              Publier
            </button>
          </div>
        </div>

        {/* Mobile Compact Top App Bar (48px, <15% sticky cap with bottom bar) */}
        <div className="flex h-12 items-center justify-between px-4 md:hidden">
          <span className="font-display text-lg font-extrabold tracking-tight text-[#F5F3EE] whitespace-nowrap">
            SunuSérie
          </span>
          <PWAInstallButton compact />
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl space-y-10 px-4 pt-5 sm:px-6 lg:space-y-12 lg:pt-8">
        {/* Hero Featured Banner */}
        {heroSeries && (
          <section
            aria-label="Série à la une"
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#14181F]"
          >
            <div className="relative aspect-[16/10] w-full sm:aspect-[16/8] lg:aspect-[21/9]">
              <ResilientImage
                src={heroSeries.backdropUrl || heroSeries.posterUrl}
                alt={heroSeries.title}
                fallbackTitle={heroSeries.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10] via-[#0B0D10]/70 to-black/25" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D10]/90 via-[#0B0D10]/50 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10">
                <div className="max-w-2xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-400 tabular-nums">
                    <span>À la une</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroSeries.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroSeries.language}</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroSeries.releaseYear}</span>
                  </div>

                  <h1
                    className="font-display text-3xl font-extrabold tracking-tight text-[#F5F3EE] sm:text-4xl lg:text-5xl"
                    style={{ textWrap: 'balance' }}
                  >
                    {heroSeries.title}
                  </h1>

                  <p className="line-clamp-2 text-sm leading-relaxed text-zinc-200 sm:line-clamp-3 sm:text-base">
                    {heroSeries.synopsis}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {heroFirstEpisode && (
                      <button
                        type="button"
                        onClick={() => selectSeriesAndPlay(heroSeries.id, heroFirstEpisode.id)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        <span>Regarder S1 · Épisode 1</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPublishInitialMode('series');
                        setPublishOpen(true);
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-[#F5F3EE] backdrop-blur-sm transition-colors hover:bg-white/15 whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Publier une série</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Voice & Audio Search Section */}
        <div ref={searchSectionRef}>
          <VoiceSearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            audioMatchInfo={audioMatchInfo}
            onClearAudioMatch={() => setAudioMatchInfo(null)}
            onVoiceTranscript={(t, engine) => void handleVoiceTranscript(t, engine)}
            onAudioSearchSuccess={handleAudioSearchSuccess}
          />
        </div>

        {/* Series Sorting, Filtering & Catalog */}
        <section ref={catalogSectionRef} aria-labelledby="catalog-heading" className="space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-end">
            <div className="space-y-1">
              <h2
                id="catalog-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#F5F3EE] sm:text-3xl"
              >
                Séries sénégalaises
              </h2>
              <p className="text-sm text-zinc-400 tabular-nums">
                {filteredAndSortedSeries.length} série{filteredAndSortedSeries.length > 1 ? 's' : ''} · triées et groupées par série
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* View mode segmented buttons */}
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#14181F] p-1">
                <button
                  type="button"
                  onClick={() => setCatalogView('series')}
                  className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    catalogView === 'series'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Affiches
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogView('episodes-by-series')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    catalogView === 'episodes-by-series'
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Épisodes par série</span>
                </button>
              </div>

              {/* Sort dropdown */}
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#14181F] px-3">
                <ArrowUpDown className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Trier les séries"
                  className="min-h-[42px] bg-transparent text-xs font-semibold text-[#F5F3EE] focus:outline-none"
                >
                  <option value="series-az" className="bg-[#14181F]">Trier par série (A–Z)</option>
                  <option value="recent" className="bg-[#14181F]">Plus récentes</option>
                  <option value="popular" className="bg-[#14181F]">Plus regardées</option>
                  <option value="most-commented" className="bg-[#14181F]">Plus commentées</option>
                  <option value="episodes-count" className="bg-[#14181F]">Nombre d’épisodes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Interactive Genre & Language Filter Tabs */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {GENRE_FILTERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreFilter(g)}
                  className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    genreFilter === g
                      ? 'bg-white text-zinc-950'
                      : 'bg-[#14181F] text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {LANGUAGE_FILTERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLanguageFilter(l)}
                  className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    languageFilter === l
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[3/4] animate-pulse rounded-2xl border border-white/10 bg-[#14181F]"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm text-red-200">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchCatalog()}
                className="mt-3 min-h-[40px] rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Réessayer
              </button>
            </div>
          ) : filteredAndSortedSeries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
              <p className="text-base font-medium text-zinc-300">
                Aucune série ne correspond à votre recherche.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setGenreFilter('Toutes');
                  setLanguageFilter('Toutes');
                  setAudioMatchInfo(null);
                }}
                className="mt-4 min-h-[44px] rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950"
              >
                Afficher tout le catalogue
              </button>
            </div>
          ) : catalogView === 'series' ? (
            /* Series Grid Cards */
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredAndSortedSeries.map((series) => {
                const epCount = episodesCountBySeries.get(series.id) || 0;
                const commCount = commentsCountBySeries.get(series.id) || 0;
                const isSelected = activeSeries?.id === series.id;

                return (
                  <article
                    key={series.id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                      isSelected
                        ? 'border-amber-500/70 bg-[#181D26]'
                        : 'border-white/10 bg-[#14181F] hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectSeriesAndPlay(series.id)}
                      className="relative aspect-[3/4] w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                      <ResilientImage
                        src={series.posterUrl}
                        alt={`Affiche de ${series.title}`}
                        fallbackTitle={series.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <h3 className="font-display text-lg font-bold leading-snug text-[#F5F3EE]">
                          {series.title}
                        </h3>
                        <p className="mt-1 text-xs text-zinc-300 tabular-nums">
                          {series.genre} · {series.language} · {series.releaseYear}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                        {series.synopsis}
                      </p>
                      <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-400 tabular-nums">
                        <span>
                          {epCount} épisode{epCount > 1 ? 's' : ''} · {commCount} avis
                        </span>
                        <button
                          type="button"
                          onClick={() => selectSeriesAndPlay(series.id)}
                          className="font-semibold text-amber-400 hover:text-amber-300"
                        >
                          Regarder
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Grouped Episodes Sorted by Series */
            <div className="space-y-6">
              {filteredAndSortedSeries.map((series) => {
                const seriesEps = episodes
                  .filter((e) => e.seriesId === series.id)
                  .sort((a, b) => a.season - b.season || a.episodeNumber - b.episodeNumber);

                return (
                  <div
                    key={series.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#14181F]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#F5F3EE]">
                          {series.title}
                        </h3>
                        <p className="text-xs text-zinc-400 tabular-nums">
                          {series.genre} · {series.language} · {series.city} · {seriesEps.length} épisode{seriesEps.length > 1 ? 's' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSeriesId(series.id);
                          setPublishInitialMode('episode');
                          setPublishOpen(true);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ajouter un épisode</span>
                      </button>
                    </div>

                    {seriesEps.length === 0 ? (
                      <div className="p-5 text-sm text-zinc-400">
                        Aucun épisode publié dans cette série pour le moment.
                      </div>
                    ) : (
                      <ul className="divide-y divide-white/10">
                        {seriesEps.map((ep) => {
                          const epCommentsCount = commentsCountByEpisode.get(ep.id) || 0;
                          return (
                            <li key={ep.id}>
                              <button
                                type="button"
                                onClick={() => selectSeriesAndPlay(series.id, ep.id)}
                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/5"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 tabular-nums">
                                    <span>S{ep.season} · E{ep.episodeNumber}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-zinc-400">{formatDuration(ep.durationSeconds)}</span>
                                  </div>
                                  <p className="truncate text-sm font-semibold text-[#F5F3EE]">
                                    {ep.title}
                                  </p>
                                  <p className="line-clamp-1 text-xs text-zinc-400">
                                    {ep.synopsis}
                                  </p>
                                </div>
                                <div className="flex items-center gap-4 text-xs text-zinc-400 shrink-0 tabular-nums">
                                  <span className="hidden items-center gap-1 sm:inline-flex">
                                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                    {epCommentsCount}
                                  </span>
                                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                                  </span>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Episode Player + Episode List by Series + Fan Comments */}
        {activeSeries && activeEpisode && (
          <section
            ref={playerSectionRef}
            aria-label="Lecteur vidéo et espace fans"
            className="grid gap-8 border-t border-white/10 pt-8 lg:grid-cols-12"
          >
            {/* Main Column: Player + Fan Comments directly below */}
            <div className="space-y-6 lg:col-span-8">
              <EpisodePlayer
                series={activeSeries}
                episode={activeEpisode}
                onLikeEpisode={(id) => void handleLikeEpisode(id)}
                onViewEpisode={(id) => void handleViewEpisode(id)}
              />

              <CommentSection
                episodeId={activeEpisode.id}
                episodeTitle={activeEpisode.title}
                comments={activeEpisodeComments}
                onCommentAdded={(newComment) => setComments((prev) => [newComment, ...prev])}
                onCommentLiked={(commentId, newLikes) =>
                  setComments((prev) =>
                    prev.map((c) => (c.id === commentId ? { ...c, likes: newLikes } : c))
                  )
                }
              />
            </div>

            {/* Right Column: Series Episodes Queue sorted by Season/Episode */}
            <aside className="space-y-4 lg:col-span-4">
              <div className="rounded-2xl border border-white/10 bg-[#14181F] p-5">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs font-medium text-amber-400">Série en lecture</p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#F5F3EE]">
                      {activeSeries.title}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      {activeSeries.creator} · {activeSeries.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPublishInitialMode('episode');
                      setPublishOpen(true);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/15 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Épisode</span>
                  </button>
                </div>

                {availableSeasons.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSeasonFilter('all')}
                      className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold ${
                        selectedSeasonFilter === 'all'
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-[#0B0D10] text-zinc-400 hover:text-white'
                      }`}
                    >
                      Toutes saisons
                    </button>
                    {availableSeasons.map((seasonNum) => (
                      <button
                        key={seasonNum}
                        type="button"
                        onClick={() => setSelectedSeasonFilter(seasonNum)}
                        className={`min-h-[36px] rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                          selectedSeasonFilter === seasonNum
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-[#0B0D10] text-zinc-400 hover:text-white'
                        }`}
                      >
                        Saison {seasonNum}
                      </button>
                    ))}
                  </div>
                )}

                <ul className="mt-4 divide-y divide-white/10">
                  {filteredActiveSeriesEpisodes.map((ep) => {
                    const isCurrent = ep.id === activeEpisode.id;
                    const count = commentsCountByEpisode.get(ep.id) || 0;
                    return (
                      <li key={ep.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedEpisodeId(ep.id)}
                          className={`flex w-full items-start gap-3 py-3.5 text-left transition-colors ${
                            isCurrent ? 'text-amber-300' : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                              isCurrent
                                ? 'bg-amber-500 text-zinc-950'
                                : 'bg-[#0B0D10] text-zinc-400'
                            }`}
                          >
                            {ep.episodeNumber}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-sm font-semibold">{ep.title}</p>
                            <p className="text-xs text-zinc-400 tabular-nums">
                              S{ep.season} · {formatDuration(ep.durationSeconds)} · {count} avis
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          </section>
        )}

        {/* Android App & Native SpeechRecognizer Companion */}
        <div ref={androidSectionRef}>
          <AndroidCompanionSection />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto mt-14 max-w-7xl border-t border-white/10 px-4 py-8 text-xs text-zinc-500 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p>SunuSérie · Plateforme web et Android pour le cinéma et les séries du Sénégal.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                setPublishInitialMode('series');
                setPublishOpen(true);
              }}
              className="hover:text-zinc-300"
            >
              Publier une série
            </button>
            <button
              type="button"
              onClick={() => androidSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-zinc-300"
            >
              Application Android
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (56px, total sticky <15%) */}
      <nav
        aria-label="Navigation mobile"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-4 items-center border-t border-white/10 bg-[#0B0D10]/95 pb-safe backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setMobileTab('series');
            catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobileTab === 'series' ? 'text-amber-400' : 'text-zinc-400'
          }`}
        >
          <Film className="h-5 w-5" aria-hidden="true" />
          <span>Séries</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileTab('search');
            searchSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobileTab === 'search' ? 'text-amber-400' : 'text-zinc-400'
          }`}
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
          <span>Voix</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPublishInitialMode('series');
            setPublishOpen(true);
          }}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-zinc-300"
        >
          <Plus className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <span>Publier</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileTab('android');
            androidSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobileTab === 'android' ? 'text-amber-400' : 'text-zinc-400'
          }`}
        >
          <Smartphone className="h-5 w-5" aria-hidden="true" />
          <span>Android</span>
        </button>
      </nav>

      <PublishModal
        isOpen={publishOpen}
        initialMode={publishInitialMode}
        defaultSeriesId={activeSeries?.id}
        seriesList={seriesList}
        onClose={() => setPublishOpen(false)}
        onSeriesCreated={(newSeries) => {
          setSeriesList((prev) => [newSeries, ...prev]);
          setSelectedSeriesId(newSeries.id);
        }}
        onEpisodeCreated={(newEpisode) => {
          setEpisodes((prev) => [...prev, newEpisode]);
          setSelectedSeriesId(newEpisode.seriesId);
          setSelectedEpisodeId(newEpisode.id);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
