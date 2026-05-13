import "package:flutter_tts/flutter_tts.dart";
import "package:speech_to_text/speech_to_text.dart" as stt;
import "package:permission_handler/permission_handler.dart";

class VoiceService {
  static final FlutterTts _tts = FlutterTts();
  static final stt.SpeechToText _stt = stt.SpeechToText();
  static bool _sttAvailable = false;

  static Future<void> speak(String text, String language) async {
    await _tts.awaitSpeakCompletion(true);
    await _tts.setVolume(1.0);
    await _tts.setSpeechRate(0.45);
    await _tts.setPitch(1.0);
    switch (language) {
      case "hindi": await _tts.setLanguage("hi-IN"); break;
      case "telugu": await _tts.setLanguage("te-IN"); break;
      default: await _tts.setLanguage("en-IN");
    }
    await _tts.stop();
    await _tts.speak(text);
  }

  static Future<void> stop() async => await _tts.stop();

  static Future<bool> initStt() async {
    final status = await Permission.microphone.request();
    if (!status.isGranted) return false;
    _sttAvailable = await _stt.initialize(
      onError: (e) => print("STT error: $e"),
      onStatus: (s) => print("STT status: $s"),
    );
    return _sttAvailable;
  }

  static Future<void> startListening({
    required String language,
    required Function(String) onResult,
    required Function() onDone,
  }) async {
    final status = await Permission.microphone.request();
    if (!status.isGranted) { onDone(); return; }
    if (!_sttAvailable) _sttAvailable = await initStt();
    if (!_sttAvailable) { onDone(); return; }

    String localeId = language == "hindi" ? "hi-IN" : language == "telugu" ? "te-IN" : "en-IN";

    await _stt.listen(
      onResult: (result) {
        print("STT result: ${result.recognizedWords} final=${result.finalResult}");
        if (result.finalResult && result.recognizedWords.isNotEmpty) {
          onResult(result.recognizedWords);
          onDone();
        }
      },
      localeId: localeId,
      listenFor: const Duration(seconds: 20),
      pauseFor: const Duration(seconds: 4),
      partialResults: false,
      cancelOnError: false,
    );
  }

  static Future<void> stopListening() async => await _stt.stop();
  static bool get isListening => _stt.isListening;
}
