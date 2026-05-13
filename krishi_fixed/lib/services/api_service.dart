import "dart:convert";
import "package:http/http.dart" as http;

const String baseUrl = "https://mohit12365-krishindira-server.hf.space";

class ApiService {
  static const Duration _timeout = Duration(seconds: 60);

  static Future<Map<String, dynamic>> textQuery({
    required String question,
    required String language,
    required String sessionId,
  }) async {
    final response = await http.post(
      Uri.parse("$baseUrl/text-query"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"question": question, "language": language,
          "session_id": sessionId, "use_generative": true, "top_k": 3}),
    ).timeout(_timeout);
    if (response.statusCode == 200) return jsonDecode(utf8.decode(response.bodyBytes));
    throw Exception("Server error: ${response.statusCode} - ${response.body}");
  }

  static Future<Map<String, dynamic>> audioQuery({
    required String question, required String language, required String sessionId,
  }) async {
    final response = await http.post(
      Uri.parse("$baseUrl/audio-query"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"question": question, "language": language,
          "session_id": sessionId, "use_generative": true, "top_k": 3}),
    ).timeout(_timeout);
    if (response.statusCode == 200) return jsonDecode(utf8.decode(response.bodyBytes));
    throw Exception("Server error: ${response.statusCode}");
  }

  static Future<void> clearHistory(String sessionId) async {
    await http.post(Uri.parse("$baseUrl/clear-history"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"session_id": sessionId}),
    ).timeout(_timeout);
  }

  static Future<bool> checkHealth() async {
    try {
      final r = await http.get(Uri.parse("$baseUrl/health"))
          .timeout(const Duration(seconds: 15));
      return r.statusCode == 200;
    } catch (_) { return false; }
  }
}
