import React, { useState } from 'react';
import { Check, Copy, Mic, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

const KOTLIN_VOICE_SNIPPET = `class AndroidVoiceSearchManager(
    private val context: Context,
    private val webView: WebView? = null,
    private val onResult: (String) -> Unit,
    private val onError: (String) -> Unit
) {
    private var speechRecognizer: SpeechRecognizer? = null

    fun startListening(languageTag: String = "fr-FR") {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            onError("Reconnaissance vocale Android indisponible sur cet appareil.")
            return
        }
        speechRecognizer?.destroy()
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onResults(results: Bundle?) {
                    val spoken = results
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()
                        .orEmpty()
                    if (spoken.isNotBlank()) {
                        onResult(spoken)
                        webView?.post {
                            webView.evaluateJavascript(
                                "window.__onAndroidVoiceResult(\${JSONObject.quote(spoken)})",
                                null
                            )
                        }
                    }
                }
                override fun onError(error: Int) {
                    onError("Erreur reconnaissance vocale Android ($error)")
                }
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        }
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        }
        speechRecognizer?.startListening(intent)
    }
}`;

export const AndroidCompanionSection: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(KOTLIN_VOICE_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section
      id="android-section"
      aria-labelledby="android-section-title"
      className="rounded-3xl border border-white/10 bg-[#14181F] p-6 sm:p-8"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            <span>Application Android & PWA</span>
          </div>
          <h2
            id="android-section-title"
            className="text-2xl font-bold tracking-tight text-[#F5F3EE] sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Emportez SunuSérie sur votre téléphone Android
          </h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Installez l’application directement depuis votre navigateur Android en mode plein écran sans passer par un store, ou compilez le module natif Kotlin Jetpack Compose inclus dans le projet avec prise en charge native de <code className="text-amber-300">SpeechRecognizer</code>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <PWAInstallButton />
          </div>

          <ul className="space-y-2.5 border-t border-white/10 pt-5 text-sm text-zinc-300">
            <li className="flex items-start gap-2.5">
              <Mic className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Web Speech API sur navigateur et pont natif <code className="text-xs text-zinc-200">AndroidSpeechBridge</code> sur Android.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Code source Android complet disponible dans <code className="text-xs text-zinc-200">/android/app/src/main/</code> (Manifest, Jetpack Compose, SpeechRecognizer).
              </span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D10]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-xs font-medium text-zinc-400">
                android/app/src/main/java/sn/sunuserie/app/voice/AndroidVoiceSearchManager.kt
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-zinc-200 hover:bg-white/10"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-amber-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            </div>
            <pre className="max-h-80 overflow-x-auto p-4 text-xs leading-relaxed text-zinc-300">
              <code>{KOTLIN_VOICE_SNIPPET}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
