import React, { useEffect, useState } from 'react';
import { Heart, MessageSquare, Send, User } from 'lucide-react';
import type { CommentItem } from '../types';

interface CommentSectionProps {
  episodeId: string;
  episodeTitle: string;
  comments: CommentItem[];
  onCommentAdded: (comment: CommentItem) => void;
  onCommentLiked: (commentId: string, newLikes: number) => void;
}

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l’instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Il y a ${days} j`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  episodeId,
  episodeTitle,
  comments,
  onCommentAdded,
  onCommentLiked,
}) => {
  const [authorName, setAuthorName] = useState(() => {
    return localStorage.getItem('sunuserie_fan_name') || 'Awa Diagne';
  });
  const [authorCity, setAuthorCity] = useState(() => {
    return localStorage.getItem('sunuserie_fan_city') || 'Dakar';
  });
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    localStorage.setItem('sunuserie_fan_name', authorName);
  }, [authorName]);

  useEffect(() => {
    localStorage.setItem('sunuserie_fan_city', authorCity);
  }, [authorCity]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/episodes/${episodeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim() || 'Fan de Dakar',
          authorCity: authorCity.trim() || 'Sénégal',
          content: content.trim(),
        }),
      });

      const data = (await response.json()) as CommentItem & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Impossible de publier votre commentaire.');
      }

      onCommentAdded(data);
      setContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    try {
      const response = await fetch(`/api/comments/${commentId}/like`, { method: 'POST' });
      if (!response.ok) return;
      const updated = (await response.json()) as CommentItem;
      onCommentLiked(commentId, updated.likes);
    } catch {
      // Ignore transient like error
    }
  };

  return (
    <section aria-labelledby="fan-comments-heading" className="space-y-6 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-amber-400" aria-hidden="true" />
          <h3 id="fan-comments-heading" className="text-lg font-bold text-[#F5F3EE]">
            Espace commentaires des fans
          </h3>
          <span className="text-sm font-medium text-zinc-400 tabular-nums">
            ({comments.length})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setEditingProfile((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-zinc-300 underline decoration-white/25 underline-offset-4 hover:text-amber-400"
        >
          <User className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Profil : {authorName} ({authorCity})
          </span>
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 rounded-2xl border border-white/10 bg-[#14181F] p-4">
        {editingProfile && (
          <div className="grid gap-3 pb-2 sm:grid-cols-2">
            <div>
              <label htmlFor="fan-name-input" className="mb-1 block text-xs font-medium text-zinc-400">
                Votre nom ou pseudo
              </label>
              <input
                id="fan-name-input"
                type="text"
                maxLength={50}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>
            <div>
              <label htmlFor="fan-city-input" className="mb-1 block text-xs font-medium text-zinc-400">
                Ville / Quartier
              </label>
              <input
                id="fan-city-input"
                type="text"
                maxLength={40}
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F5F3EE] focus:outline-none focus:ring-2 focus:ring-amber-500/70"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="episode-comment-box" className="sr-only">
            Commentaire sur {episodeTitle}
          </label>
          <textarea
            id="episode-comment-box"
            rows={3}
            maxLength={600}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`Partagez votre réaction sur « ${episodeTitle} » avec la communauté...`}
            className="w-full rounded-xl border border-white/10 bg-[#0B0D10] p-3 text-sm text-[#F5F3EE] placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/70"
          />
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 tabular-nums">{content.length}/600</span>
          <button
            type="submit"
            disabled={!content.trim() || submitting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Publication...' : 'Publier le commentaire'}</span>
          </button>
        </div>
      </form>

      {comments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-400">
          Aucun commentaire pour cet épisode pour l’instant. Lancez la discussion !
        </div>
      ) : (
        <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#14181F]">
          {comments.map((comment) => (
            <li key={comment.id} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-sm font-semibold text-[#F5F3EE]">{comment.authorName}</span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-zinc-400">{comment.authorCity}</span>
                    <span aria-hidden="true" className="text-zinc-600">
                      ·
                    </span>
                    <span className="text-zinc-500">{formatRelativeDate(comment.createdAt)}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-zinc-200">{comment.content}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLikeComment(comment.id)}
                  aria-label={`Aimer le commentaire de ${comment.authorName}`}
                  className="inline-flex min-h-[40px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-amber-400 shrink-0"
                >
                  <Heart className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular-nums">{comment.likes}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
