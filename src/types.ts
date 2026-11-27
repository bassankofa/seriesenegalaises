export type SeriesGenre = 'Drame' | 'Comédie' | 'Thriller' | 'Musique & Social' | 'Historique';

export type SeriesLanguage = 'Wolof' | 'Français' | 'Wolof & Français';

export interface SeriesItem {
  id: string;
  title: string;
  genre: SeriesGenre;
  language: SeriesLanguage;
  releaseYear: number;
  creator: string;
  city: string;
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  views: number;
  createdAt: string;
}

export interface EpisodeItem {
  id: string;
  seriesId: string;
  season: number;
  episodeNumber: number;
  title: string;
  synopsis: string;
  durationSeconds: number;
  videoUrl: string;
  subtitleSample: string;
  views: number;
  likes: number;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  episodeId: string;
  authorName: string;
  authorCity: string;
  content: string;
  likes: number;
  createdAt: string;
}

export interface AudioSearchResult {
  transcript: string;
  explanation: string;
  matchedSeriesIds: string[];
  matchedEpisodeIds: string[];
}

export type SortMode = 'series-az' | 'recent' | 'popular' | 'most-commented' | 'episodes-count';
