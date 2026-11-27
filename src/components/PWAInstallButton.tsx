import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{compact ? 'Installer' : 'Installer sur Android / PC'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-[#F5F3EE] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 text-amber-400" aria-hidden="true" />
        <span>{compact ? 'App Android' : 'Installer l’app Android'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14181F] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="install-guide-title" className="text-lg font-bold text-[#F5F3EE]">
                {isIOS ? 'Installer sur iPhone / iPad' : 'Installer SunuSérie sur Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-zinc-300">
                <li>1. Appuyez sur le bouton Partager dans la barre Safari.</li>
                <li>2. Faites défiler et sélectionnez « Sur l’écran d’accueil ».</li>
                <li>3. Confirmez pour lancer SunuSérie en plein écran.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-zinc-300">
                <li>1. Ouvrez ce site dans Chrome sur votre téléphone Android.</li>
                <li>2. Ouvrez le menu Chrome (trois points en haut à droite).</li>
                <li>
                  3. Appuyez sur « Installer l’application » ou « Ajouter à l’écran d’accueil » pour profiter du mode plein écran et de la recherche vocale.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
