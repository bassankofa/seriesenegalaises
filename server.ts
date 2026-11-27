import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { CommentItem, EpisodeItem, SeriesItem } from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

interface DatabaseSchema {
  series: SeriesItem[];
  episodes: EpisodeItem[];
  comments: CommentItem[];
}

const INITIAL_DB: DatabaseSchema = {
  series: [
    {
      id: 'ser-ombres-dakar',
      title: 'Les Ombres de Dakar',
      genre: 'Drame',
      language: 'Wolof & Français',
      releaseYear: 2026,
      creator: 'Studio Teranga Films',
      city: 'Dakar · Corniche Ouest',
      synopsis:
        'Aïssatou Diop, jeune magistrate au tribunal de Dakar, découvre un réseau d’influences entre promoteurs côtiers et élites locales alors qu’un témoin clé disparaît sur la Corniche.',
      posterUrl: '/src/assets/images/poster_wiri_dakar_1795772905923.jpg',
      backdropUrl: '/src/assets/images/hero_dakar_nights_1795772906246.jpg',
      views: 184200,
      createdAt: '2026-09-12T18:00:00.000Z',
    },
    {
      id: 'ser-keur-mbaye',
      title: 'Keur Mbaye',
      genre: 'Comédie',
      language: 'Wolof',
      releaseYear: 2025,
      creator: 'Médina Production',
      city: 'Dakar · Médina',
      synopsis:
        'Dans une grande concession familiale de la Médina, Mame Diarra gère avec humour et fermeté les ambitions rocambolesques de ses trois enfants entre tontines, mariages et startup de thiéboudienne.',
      posterUrl: '/src/assets/images/poster_keur_mbaye_1795772907538.jpg',
      backdropUrl: '/src/assets/images/poster_keur_mbaye_1795772907538.jpg',
      views: 249800,
      createdAt: '2025-11-04T15:30:00.000Z',
    },
    {
      id: 'ser-ndar-brume',
      title: 'Ndar : Le Pont de Brume',
      genre: 'Thriller',
      language: 'Français',
      releaseYear: 2026,
      creator: 'Atelier Ciné Saint-Louis',
      city: 'Saint-Louis · Île de Ndar',
      synopsis:
        'Sous la brume matinale du pont Faidherbe, le commissaire Cheikh Ndiaye enquête sur des manuscrits anciens volés dans les archives coloniales de Saint-Louis.',
      posterUrl: '/src/assets/images/poster_ndar_ombre_1795772907159.jpg',
      backdropUrl: '/src/assets/images/poster_ndar_ombre_1795772907159.jpg',
      views: 129400,
      createdAt: '2026-10-18T20:15:00.000Z',
    },
    {
      id: 'ser-yoff-studio',
      title: 'Yoff Studio 221',
      genre: 'Musique & Social',
      language: 'Wolof & Français',
      releaseYear: 2025,
      creator: 'Collectif Soleil',
      city: 'Dakar · Yoff',
      synopsis:
        'Quatre amis musiciens et stylistes transforment un vieux hangar face à l’océan en laboratoire créatif mêlant kora acoustique, afro-fusion et mode sénégalaise.',
      posterUrl: '/src/assets/images/poster_yoff_marche_1795772907142.jpg',
      backdropUrl: '/src/assets/images/poster_yoff_marche_1795772907142.jpg',
      views: 96500,
      createdAt: '2025-08-22T12:00:00.000Z',
    },
  ],
  episodes: [
    {
      id: 'ep-od-s1e1',
      seriesId: 'ser-ombres-dakar',
      season: 1,
      episodeNumber: 1,
      title: 'Minuit sur la Corniche',
      synopsis:
        'Un dossier confidentiel atterrit sur le bureau d’Aïssatou le soir même où une vedette quitte discrètement le port de Dakar.',
      durationSeconds: 2640,
      videoUrl: '',
      subtitleSample: '« Dëgg du fenn, même sous les lumières de la Corniche. »',
      views: 68400,
      likes: 4120,
      createdAt: '2026-09-12T18:00:00.000Z',
    },
    {
      id: 'ep-od-s1e2',
      seriesId: 'ser-ombres-dakar',
      season: 1,
      episodeNumber: 2,
      title: 'Le Serment du Plateau',
      synopsis:
        'Les auditions commencent au Palais de Justice tandis qu’un enregistrement audio anonyme bouleverse la stratégie de l’accusation.',
      durationSeconds: 2520,
      videoUrl: '',
      subtitleSample: '« Écoutez cette bande avant que le soleil ne se lève sur le Plateau. »',
      views: 59100,
      likes: 3680,
      createdAt: '2026-09-19T18:00:00.000Z',
    },
    {
      id: 'ep-od-s1e3',
      seriesId: 'ser-ombres-dakar',
      season: 1,
      episodeNumber: 3,
      title: 'Marée Haute à Soumbédioune',
      synopsis:
        'Aïssatou retrouve le pêcheur qui a recueilli la boîte noire à Soumbédioune et découvre une trahison au sein même de son cabinet.',
      durationSeconds: 2790,
      videoUrl: '',
      subtitleSample: '« L’océan finit toujours par rendre ce qu’on lui confie la nuit. »',
      views: 56700,
      likes: 3910,
      createdAt: '2026-09-26T18:00:00.000Z',
    },
    {
      id: 'ep-km-s1e1',
      seriesId: 'ser-keur-mbaye',
      season: 1,
      episodeNumber: 1,
      title: 'La Tontine du Vendredi',
      synopsis:
        'Modou emprunte sans prévenir les fonds de la tontine familiale pour lancer une livraison de jus de bouye par scooter.',
      durationSeconds: 1680,
      videoUrl: '',
      subtitleSample: '« Modou ! Sama xaalisu tontine bi fan la dem ? »',
      views: 98200,
      likes: 7850,
      createdAt: '2025-11-04T15:30:00.000Z',
    },
    {
      id: 'ep-km-s1e2',
      seriesId: 'ser-keur-mbaye',
      season: 1,
      episodeNumber: 2,
      title: 'Le Thiéboudienne de la Réconciliation',
      synopsis:
        'Mame Diarra organise un grand déjeuner dominical pour réconcilier deux cousins brouillés depuis le dernier derby de lutte.',
      durationSeconds: 1740,
      videoUrl: '',
      subtitleSample: '« Ku bëgg jàmm, toogal ci ndab li ! »',
      views: 84100,
      likes: 6420,
      createdAt: '2025-11-11T15:30:00.000Z',
    },
    {
      id: 'ep-km-s2e1',
      seriesId: 'ser-keur-mbaye',
      season: 2,
      episodeNumber: 1,
      title: 'Wi-Fi dans la Cour',
      synopsis:
        'L’installation de la fibre optique dans la concession attire tout le quartier et transforme le salon en cybercafé improvisé.',
      durationSeconds: 1810,
      videoUrl: '',
      subtitleSample: '« Mot de passe bi moy teranga221 ! »',
      views: 67500,
      likes: 5390,
      createdAt: '2026-02-14T15:30:00.000Z',
    },
    {
      id: 'ep-nb-s1e1',
      seriesId: 'ser-ndar-brume',
      season: 1,
      episodeNumber: 1,
      title: 'L’Inconnu du Pont Faidherbe',
      synopsis:
        'À l’aube, une mallette scellée est retrouvée sur la travée centrale du pont alors qu’une coupure d’électricité plonge l’île dans le silence.',
      durationSeconds: 2940,
      videoUrl: '',
      subtitleSample: '« À Saint-Louis, chaque maison coloniale garde une clef oubliée. »',
      views: 71200,
      likes: 4510,
      createdAt: '2026-10-18T20:15:00.000Z',
    },
    {
      id: 'ep-nb-s1e2',
      seriesId: 'ser-ndar-brume',
      season: 1,
      episodeNumber: 2,
      title: 'Les Lettres de Sor',
      synopsis:
        'Le commissaire Ndiaye remonte la piste jusqu’à un vieil relieur du quartier de Sor qui connaît le véritable auteur du codex.',
      durationSeconds: 2820,
      videoUrl: '',
      subtitleSample: '« L’encre s’efface, mais les noms gravés sur le fleuve restent. »',
      views: 58200,
      likes: 3740,
      createdAt: '2026-10-25T20:15:00.000Z',
    },
    {
      id: 'ep-ys-s1e1',
      seriesId: 'ser-yoff-studio',
      season: 1,
      episodeNumber: 1,
      title: 'Première Prise au Lever du Jour',
      synopsis:
        'Ibou et Ndeye enregistrent leur premier morceau mêlant kora et synthé analogique avant l’arrivée du propriétaire qui menace de vendre le local.',
      durationSeconds: 2100,
      videoUrl: '',
      subtitleSample: '« Sunu rythme bi, dafa joge ci géej gi ak kora bi. »',
      views: 52300,
      likes: 3890,
      createdAt: '2025-08-22T12:00:00.000Z',
    },
    {
      id: 'ep-ys-s1e2',
      seriesId: 'ser-yoff-studio',
      season: 1,
      episodeNumber: 2,
      title: 'Le Concert sur la Plage',
      synopsis:
        'Pour sauver le studio, le collectif prépare une session live acoustique sur le sable de Yoff devant les habitants du village.',
      durationSeconds: 2280,
      videoUrl: '',
      subtitleSample: '« Quand Yoff chante ensemble, personne ne peut fermer les portes. »',
      views: 44200,
      likes: 3410,
      createdAt: '2025-08-29T12:00:00.000Z',
    },
  ],
  comments: [
    {
      id: 'com-1',
      episodeId: 'ep-od-s1e1',
      authorName: 'Fatou Sarr',
      authorCity: 'Dakar',
      content: 'La photographie de nuit sur la Corniche est incroyable ! Le jeu d’Aïssatou dès les cinq premières minutes donne des frissons.',
      likes: 48,
      createdAt: '2026-11-25T19:20:00.000Z',
    },
    {
      id: 'com-2',
      episodeId: 'ep-od-s1e1',
      authorName: 'Ousmane Ba',
      authorCity: 'Thiès',
      content: 'Enfin un polar judiciaire sénégalais avec autant de tension et des dialogues aussi naturels en wolof et français.',
      likes: 31,
      createdAt: '2026-11-26T09:15:00.000Z',
    },
    {
      id: 'com-3',
      episodeId: 'ep-od-s1e2',
      authorName: 'Mariama Diallo',
      authorCity: 'Saint-Louis',
      content: 'Le rebondissement avec la bande audio dans la salle d’audience m’a laissé sans voix. Vivement l’épisode 3 !',
      likes: 22,
      createdAt: '2026-11-26T14:40:00.000Z',
    },
    {
      id: 'com-4',
      episodeId: 'ep-km-s1e1',
      authorName: 'Moussa Gueye',
      authorCity: 'Pikine',
      content: 'Mame Diarra me tue de rire à chaque réplique. Modou et son projet de jus de bouye, on a tous un cousin comme ça !',
      likes: 94,
      createdAt: '2026-11-24T21:10:00.000Z',
    },
    {
      id: 'com-5',
      episodeId: 'ep-km-s1e1',
      authorName: 'Khady Ndiaye',
      authorCity: 'Rufisque',
      content: 'Meilleure série familiale du moment, on regarde chaque épisode ensemble à la maison.',
      likes: 57,
      createdAt: '2026-11-25T11:05:00.000Z',
    },
    {
      id: 'com-6',
      episodeId: 'ep-nb-s1e1',
      authorName: 'Ibrahima Fall',
      authorCity: 'Saint-Louis',
      content: 'Voir le pont Faidherbe filmé dans la brume comme un grand thriller nordique, quelle fierté pour Ndar !',
      likes: 39,
      createdAt: '2026-11-26T16:00:00.000Z',
    },
    {
      id: 'com-7',
      episodeId: 'ep-ys-s1e1',
      authorName: 'Aminata Cissé',
      authorCity: 'Yoff',
      content: 'La fusion kora + synthé à la 14e minute est magistrale. J’espère qu’ils vont sortir la bande originale.',
      likes: 29,
      createdAt: '2026-11-25T20:45:00.000Z',
    },
  ],
};

function ensureDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DB, null, 2), 'utf-8');
    return structuredClone(INITIAL_DB);
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!Array.isArray(parsed.series) || !Array.isArray(parsed.episodes) || !Array.isArray(parsed.comments)) {
      throw new Error('Invalid DB structure');
    }
    return parsed;
  } catch {
    fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DB, null, 2), 'utf-8');
    return structuredClone(INITIAL_DB);
  }
}

function saveDatabase(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function matchCatalogWithGemini(
  ai: GoogleGenAI,
  queryText: string,
  db: DatabaseSchema
): Promise<{ explanation: string; matchedSeriesIds: string[]; matchedEpisodeIds: string[] }> {
  const catalogContext = db.series.map((s) => ({
    id: s.id,
    title: s.title,
    genre: s.genre,
    language: s.language,
    city: s.city,
    creator: s.creator,
    synopsis: s.synopsis,
    episodes: db.episodes
      .filter((e) => e.seriesId === s.id)
      .map((e) => ({
        id: e.id,
        season: e.season,
        episodeNumber: e.episodeNumber,
        title: e.title,
        synopsis: e.synopsis,
      })),
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Voici le catalogue de séries sénégalaises :\n${JSON.stringify(
              catalogContext
            )}\n\nRequête vocale / audio transcrite de l'utilisateur : "${queryText}"\n\nIdentifie les séries et épisodes les plus pertinents (en tenant compte du français, du wolof et d'éventuelles fautes phonétiques de transcription vocale comme "ker mbay" -> "Keur Mbaye", "dar" -> "Ndar", "yof" -> "Yoff"). Retourne un JSON structuré.`,
          },
        ],
      },
    ],
    config: {
      systemInstruction:
        'Tu es le moteur de recherche sémantique de SunuSérie. Réponds en français concis et naturel.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          explanation: {
            type: Type.STRING,
            description: 'Brève explication en français des résultats trouvés pour la requête vocale.',
          },
          matchedSeriesIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Liste ordonnée des identifiants de séries correspondantes.',
          },
          matchedEpisodeIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Liste ordonnée des identifiants d’épisodes correspondants.',
          },
        },
        required: ['explanation', 'matchedSeriesIds', 'matchedEpisodeIds'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    explanation?: string;
    matchedSeriesIds?: string[];
    matchedEpisodeIds?: string[];
  };

  const validSeriesIds = new Set(db.series.map((s) => s.id));
  const validEpisodeIds = new Set(db.episodes.map((e) => e.id));

  return {
    explanation: parsed.explanation || `Résultats pour « ${queryText} »`,
    matchedSeriesIds: (parsed.matchedSeriesIds || []).filter((id) => validSeriesIds.has(id)),
    matchedEpisodeIds: (parsed.matchedEpisodeIds || []).filter((id) => validEpisodeIds.has(id)),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/catalog', (_req, res) => {
    const db = ensureDatabase();
    res.json(db);
  });

  app.post('/api/series', (req, res) => {
    const title = sanitizeText(req.body?.title, 100);
    const genre = sanitizeText(req.body?.genre, 40) as SeriesItem['genre'];
    const language = sanitizeText(req.body?.language, 40) as SeriesItem['language'];
    const creator = sanitizeText(req.body?.creator, 80);
    const city = sanitizeText(req.body?.city, 80) || 'Dakar';
    const synopsis = sanitizeText(req.body?.synopsis, 600);
    const posterUrl =
      sanitizeText(req.body?.posterUrl, 2000000) ||
      '/src/assets/images/poster_wiri_dakar_1795772905923.jpg';
    const backdropUrl = sanitizeText(req.body?.backdropUrl, 2000000) || posterUrl;
    const releaseYearRaw = Number(req.body?.releaseYear);
    const releaseYear =
      Number.isFinite(releaseYearRaw) && releaseYearRaw >= 1990 && releaseYearRaw <= 2030
        ? Math.round(releaseYearRaw)
        : 2026;

    if (!title || !creator || !synopsis) {
      res.status(400).json({ error: 'Titre, créateur et synopsis sont obligatoires.' });
      return;
    }

    const validGenres: SeriesItem['genre'][] = [
      'Drame',
      'Comédie',
      'Thriller',
      'Musique & Social',
      'Historique',
    ];
    const validLanguages: SeriesItem['language'][] = ['Wolof', 'Français', 'Wolof & Français'];

    const db = ensureDatabase();
    const newSeries: SeriesItem = {
      id: `ser-${Date.now().toString(36)}`,
      title,
      genre: validGenres.includes(genre) ? genre : 'Drame',
      language: validLanguages.includes(language) ? language : 'Wolof & Français',
      releaseYear,
      creator,
      city,
      synopsis,
      posterUrl,
      backdropUrl,
      views: 0,
      createdAt: new Date().toISOString(),
    };

    db.series.unshift(newSeries);
    saveDatabase(db);
    res.status(201).json(newSeries);
  });

  app.post('/api/series/:seriesId/episodes', (req, res) => {
    const { seriesId } = req.params;
    const db = ensureDatabase();
    const parentSeries = db.series.find((s) => s.id === seriesId);
    if (!parentSeries) {
      res.status(404).json({ error: 'Série introuvable.' });
      return;
    }

    const title = sanitizeText(req.body?.title, 120);
    const synopsis = sanitizeText(req.body?.synopsis, 600);
    const videoUrl = sanitizeText(req.body?.videoUrl, 4000);
    const subtitleSample = sanitizeText(req.body?.subtitleSample, 200) || `« ${title} — ${parentSeries.title} »`;
    const seasonRaw = Number(req.body?.season);
    const episodeNumberRaw = Number(req.body?.episodeNumber);
    const durationMinutesRaw = Number(req.body?.durationMinutes);

    if (!title || !synopsis) {
      res.status(400).json({ error: 'Le titre et le synopsis de l’épisode sont obligatoires.' });
      return;
    }

    const season = Number.isFinite(seasonRaw) && seasonRaw >= 1 ? Math.round(seasonRaw) : 1;
    const episodeNumber =
      Number.isFinite(episodeNumberRaw) && episodeNumberRaw >= 1 ? Math.round(episodeNumberRaw) : 1;
    const durationSeconds =
      Number.isFinite(durationMinutesRaw) && durationMinutesRaw >= 1
        ? Math.round(durationMinutesRaw * 60)
        : 1800;

    const newEpisode: EpisodeItem = {
      id: `ep-${Date.now().toString(36)}`,
      seriesId,
      season,
      episodeNumber,
      title,
      synopsis,
      durationSeconds,
      videoUrl,
      subtitleSample,
      views: 0,
      likes: 0,
      createdAt: new Date().toISOString(),
    };

    db.episodes.push(newEpisode);
    saveDatabase(db);
    res.status(201).json(newEpisode);
  });

  app.get('/api/episodes/:episodeId/comments', (req, res) => {
    const { episodeId } = req.params;
    const db = ensureDatabase();
    const comments = db.comments
      .filter((c) => c.episodeId === episodeId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(comments);
  });

  app.post('/api/episodes/:episodeId/comments', (req, res) => {
    const { episodeId } = req.params;
    const db = ensureDatabase();
    const episode = db.episodes.find((e) => e.id === episodeId);
    if (!episode) {
      res.status(404).json({ error: 'Épisode introuvable.' });
      return;
    }

    const authorName = sanitizeText(req.body?.authorName, 50) || 'Fan de Dakar';
    const authorCity = sanitizeText(req.body?.authorCity, 40) || 'Sénégal';
    const content = sanitizeText(req.body?.content, 600);

    if (!content) {
      res.status(400).json({ error: 'Le commentaire ne peut pas être vide.' });
      return;
    }

    const newComment: CommentItem = {
      id: `com-${Date.now().toString(36)}`,
      episodeId,
      authorName,
      authorCity,
      content,
      likes: 0,
      createdAt: new Date().toISOString(),
    };

    db.comments.unshift(newComment);
    saveDatabase(db);
    res.status(201).json(newComment);
  });

  app.post('/api/comments/:commentId/like', (req, res) => {
    const { commentId } = req.params;
    const db = ensureDatabase();
    const comment = db.comments.find((c) => c.id === commentId);
    if (!comment) {
      res.status(404).json({ error: 'Commentaire introuvable.' });
      return;
    }
    comment.likes += 1;
    saveDatabase(db);
    res.json(comment);
  });

  app.post('/api/episodes/:episodeId/view', (req, res) => {
    const { episodeId } = req.params;
    const db = ensureDatabase();
    const episode = db.episodes.find((e) => e.id === episodeId);
    if (!episode) {
      res.status(404).json({ error: 'Épisode introuvable.' });
      return;
    }
    episode.views += 1;
    const series = db.series.find((s) => s.id === episode.seriesId);
    if (series) {
      series.views += 1;
    }
    saveDatabase(db);
    res.json({ episodeViews: episode.views, seriesViews: series?.views ?? 0 });
  });

  app.post('/api/episodes/:episodeId/like', (req, res) => {
    const { episodeId } = req.params;
    const db = ensureDatabase();
    const episode = db.episodes.find((e) => e.id === episodeId);
    if (!episode) {
      res.status(404).json({ error: 'Épisode introuvable.' });
      return;
    }
    episode.likes += 1;
    saveDatabase(db);
    res.json({ likes: episode.likes });
  });

  app.post('/api/audio-search', async (req, res) => {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
    const mimeType = sanitizeText(req.body?.mimeType, 80) || 'audio/webm';

    if (!audioBase64) {
      res.status(400).json({ error: 'Aucun fichier ou extrait audio reçu.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY non configurée côté serveur. Configurez votre clé dans Settings > Secrets pour activer l’analyse audio.',
      });
      return;
    }

    try {
      const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const transcriptionResponse = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: 'Transcris exactement ce qui est dit dans cet audio (en français ou en wolof, par exemple un titre de série sénégalaise ou une description). Retourne uniquement la transcription brute.',
            },
          ],
        },
      });

      const transcript = (transcriptionResponse.text ?? '').trim();
      if (!transcript) {
        res.status(422).json({
          error: 'Aucune parole n’a pu être détectée dans cet enregistrement audio.',
        });
        return;
      }

      const db = ensureDatabase();
      const matched = await matchCatalogWithGemini(ai, transcript, db);
      res.json({
        transcript,
        ...matched,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur lors de la recherche audio.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/voice-match', async (req, res) => {
    const transcript = sanitizeText(req.body?.transcript, 300);
    if (!transcript) {
      res.status(400).json({ error: 'La transcription vocale est vide.' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Clé GEMINI_API_KEY non configurée côté serveur pour la correspondance vocale intelligente.',
      });
      return;
    }

    try {
      const db = ensureDatabase();
      const matched = await matchCatalogWithGemini(ai, transcript, db);
      res.json({
        transcript,
        ...matched,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur de correspondance vocale.';
      res.status(500).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SunuSérie server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
