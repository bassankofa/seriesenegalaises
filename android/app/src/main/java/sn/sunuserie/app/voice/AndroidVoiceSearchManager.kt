package sn.sunuserie.app.voice

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

/**
 * Gère la reconnaissance vocale native Android (SpeechRecognizer & RecognizerIntent)
 * aussi bien pour l'interface Jetpack Compose que pour le pont WebView (AndroidSpeechBridge).
 */
class AndroidVoiceSearchManager(
    private val context: Context,
    private val webView: WebView? = null,
    private val onResult: (String) -> Unit = {},
    private val onPartial: (String) -> Unit = {},
    private val onError: (String) -> Unit = {}
) {
    private var speechRecognizer: SpeechRecognizer? = null

    @JavascriptInterface
    fun startVoiceSearch(languageTag: String = "fr-FR") {
        if (!SpeechRecognizer.isRecognitionAvailable(context)) {
            val message = "Reconnaissance vocale native indisponible sur cet appareil."
            onError(message)
            dispatchErrorToWeb(message)
            return
        }

        speechRecognizer?.destroy()
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
            setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}

                override fun onPartialResults(partialResults: Bundle?) {
                    val partial = partialResults
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()
                        .orEmpty()
                    if (partial.isNotBlank()) {
                        onPartial(partial)
                    }
                }

                override fun onResults(results: Bundle?) {
                    val spoken = results
                        ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()
                        .orEmpty()
                    if (spoken.isNotBlank()) {
                        onResult(spoken)
                        dispatchResultToWeb(spoken)
                    } else {
                        val msg = "Aucune parole détectée."
                        onError(msg)
                        dispatchErrorToWeb(msg)
                    }
                }

                override fun onError(error: Int) {
                    val msg = when (error) {
                        SpeechRecognizer.ERROR_AUDIO -> "Erreur d'enregistrement audio."
                        SpeechRecognizer.ERROR_NO_MATCH -> "Titre de série non reconnu, réessayez."
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "Permission microphone requise."
                        else -> "Erreur vocale Android ($error)"
                    }
                    onError(msg)
                    dispatchErrorToWeb(msg)
                }

                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
        }

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
            )
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Prononcez le titre d'une série sénégalaise")
        }
        speechRecognizer?.startListening(intent)
    }

    @JavascriptInterface
    fun stopVoiceSearch() {
        speechRecognizer?.stopListening()
    }

    fun destroy() {
        speechRecognizer?.destroy()
        speechRecognizer = null
    }

    private fun dispatchResultToWeb(transcript: String) {
        webView?.post {
            webView.evaluateJavascript(
                "window.__onAndroidVoiceResult && window.__onAndroidVoiceResult(${JSONObject.quote(transcript)})",
                null
            )
        }
    }

    private fun dispatchErrorToWeb(message: String) {
        webView?.post {
            webView.evaluateJavascript(
                "window.__onAndroidVoiceError && window.__onAndroidVoiceError(${JSONObject.quote(message)})",
                null
            )
        }
    }
}
