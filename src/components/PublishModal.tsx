import React, { useState } from 'react';
import { Film, PlusCircle, Upload, X } from 'lucide-react';
import type { EpisodeItem, SeriesGenre, SeriesItem, SeriesLanguage } from '../types';

interface PublishModalProps {
  isOpen: boolean;
  initialMode?: 'series' | 'episode';
  defaultSeriesId?: string;
  seriesList: SeriesItem[];
  onClose: () => void;
  onSeriesCreated: (newSeries: SeriesItem) => void;
  onEpisodeCreated: (newEpisode: EpisodeItem) => void;
}

const PRESET_POSTERS = [
  {
    label: 'Dakar Corniche',
    url: '/src/assets/images/poster_wiri_dakar_1795772905923.jpg',
  },
  {
    label: 'Cour Médina',
    url: '/src/assets/images/poster_keur_mbaye_1795772907538.jpg',
  },
  {
    label: 'Pont de Saint-Louis',
    url: '/src/assets/images/poster_ndar_ombre_1795772907159.jpg',
  },
  {
    label: 'Studio Yoff',
    url: '/src/assets/images/poster_yoff_marche_1795772907142.jpg',
  },
];

export const PublishModal: React.FC<PublishModalProps> = ({
  isOpen,
  initialMode = 'series',
  defaultSeriesId,
  seriesList,
  onClose,
  onSeriesCreated,
  onEpisodeCreated,
}) => {
  const [mode, setMode] = useState<'series' | 'episode'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Series form state
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<SeriesGenre>('Drame');
  const [language, setLanguage] = useState<SeriesLanguage>('Wolof & Français');
  const [releaseYear, setReleaseYear] = useState(2026);
  const [creator, setCreator] = useState('');
  const [city, setCity] = useState('Dakar');
  const [synopsis, setSynopsis] = useState('');
  const [posterUrl, setPosterUrl] = useState(PRESET_POSTERS[0].url);

  // Episode form state
  const [selectedSeriesId, setSelectedSeriesId] = useState(
    defaultSeriesId || seriesList[0]?.id || ''
  );
  const [season, setSeason] = useState(1);
  const [episodeNumber, setEpisodeNumber] = useState(1);
  const [epTitle, setEpTitle] = useState('');
  const [epDurationMinutes, setEpDurationMinutes] = useState(32);
  const [epSynopsis, setEpSynopsis] = useState('');
  const [epSubtitleSample, setEpSubtitleSample] = useState('');
  const [epVideoUrl, setEpVideoUrl] = useState('');

  if (!isOpen) return null;

  const handlePosterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.2 * 1024 * 1024) {
      setError('Image trop volumineuse (max 1,2 Mo).');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setPosterUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLocalVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setEpVideoUrl(objectUrl);
  };

  const handleCreateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch('/api/series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          genre,
          language,
          releaseYear,
          creator,
          city,
          synopsis,
          posterUrl,
          backdropUrl: posterUrl,
        }),
      });
      const data = (await response.json()) as SeriesItem & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Impossible de publier la série.');
      }
      onSeriesCreated(data);
      setSelectedSeriesId(data.id);
      setTitle('');
      setCreator('');
      setSynopsis('');
      setMode('episode');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSeriesId = selectedSeriesId || seriesList[0]?.id;
    if (!targetSeriesId) {
      setError('Créez d’abord une série.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/series/${targetSeriesId}/episodes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          season,
          episodeNumber,
          title: epTitle,
          durationMinutes: epDurationMinutes,
          synopsis: epSynopsis,
          subtitleSample: epSubtitleSample,
          videoUrl: epVideoUrl,
        }),
      });
      const data = (await response.json()) as EpisodeItem & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Impossible de publier l’épisode.');
      }
      onEpisodeCreated(data);
      setEpTitle('');
      setEpSynopsis('');
      setEpSubtitleSample('');
      setEpVideoUrl('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#14181F] p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h2 id="publish-modal-title" className="text-lg font-bold text-[#F5F3EE]">
              Studio de publication
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le studio de publication"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex gap-1.5 rounded-xl bg-[#0B0D10] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('series');
              setError(null);
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              mode === 'series' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Nouvelle série
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('episode');
              setError(null);
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              mode === 'episode' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-300 hover:text-white'
            }`}
          >
            Nouvel épisode
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
            {error}
          </div>
        )}

        {mode === 'series' ? (
          <form onSubmit={(e) => void handleCreateSeries(e)} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Titre de la série *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Teranga Blues"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Réalisateur / Studio *
                </label>
                <input
                  type="text"
                  required
                  value={creator}
                  onChange={(e) => setCreator(e.target.value)}
                  placeholder="Ex. Dakar Ciné Lab"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Genre</label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value as SeriesGenre)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                >
                  <option value="Drame">Drame</option>
                  <option value="Comédie">Comédie</option>
                  <option value="Thriller">Thriller</option>
                  <option value="Musique & Social">Musique & Social</option>
                  <option value="Historique">Historique</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Langue</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SeriesLanguage)}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                >
                  <option value="Wolof & Français">Wolof & Français</option>
                  <option value="Wolof">Wolof</option>
                  <option value="Français">Français</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Année</label>
                <input
                  type="number"
                  min={1995}
                  max={2030}
                  value={releaseYear}
                  onChange={(e) => setReleaseYear(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Ville / Lieu de tournage
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Dakar, Saint-Louis, Ziguinchor..."
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Synopsis *</label>
              <textarea
                rows={3}
                required
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Décrivez l’intrigue et les personnages principaux..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0D10] p-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-300">Affiche de la série</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_POSTERS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setPosterUrl(preset.url)}
                    className={`min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      posterUrl === preset.url
                        ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                        : 'border-white/10 bg-[#0B0D10] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-xs font-medium text-zinc-300 hover:bg-white/5">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Importer image</span>
                  <input type="file" accept="image/*" onChange={handlePosterUpload} className="hidden" />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Publication en cours...' : 'Publier la série'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleCreateEpisode(e)} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Série parente *
              </label>
              <select
                value={selectedSeriesId || seriesList[0]?.id || ''}
                onChange={(e) => setSelectedSeriesId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              >
                {seriesList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Saison</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={season}
                  onChange={(e) => setSeason(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Épisode</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Durée (min)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={epDurationMinutes}
                  onChange={(e) => setEpDurationMinutes(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Titre de l’épisode *
              </label>
              <input
                type="text"
                required
                value={epTitle}
                onChange={(e) => setEpTitle(e.target.value)}
                placeholder="Ex. Le Retour de Saint-Louis"
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Synopsis *</label>
              <textarea
                rows={3}
                required
                value={epSynopsis}
                onChange={(e) => setEpSynopsis(e.target.value)}
                placeholder="Résumé de cet épisode..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0D10] p-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Réplique culte / Sous-titre
                </label>
                <input
                  type="text"
                  value={epSubtitleSample}
                  onChange={(e) => setEpSubtitleSample(e.target.value)}
                  placeholder="Ex. « Ku bëgg jàmm... »"
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F5F3EE]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  URL vidéo MP4/WebM (optionnel)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={epVideoUrl}
                    onChange={(e) => setEpVideoUrl(e.target.value)}
                    placeholder="https://..."
                    className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE]"
                  />
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-xs font-medium text-zinc-300 hover:bg-white/5">
                    <span>Fichier</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleLocalVideoSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Publication en cours...' : 'Publier l’épisode'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
