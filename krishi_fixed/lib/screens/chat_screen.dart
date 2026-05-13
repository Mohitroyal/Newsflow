import "package:flutter/material.dart";
import "package:uuid/uuid.dart";
import "../models/chat_message.dart";
import "../models/app_theme.dart";
import "../services/api_service.dart";
import "../services/voice_service.dart";
import "../widgets/chat_bubble.dart";
import "../widgets/typing_indicator.dart";

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final TextEditingController _inputCtrl = TextEditingController();
  final ScrollController _scrollCtrl = ScrollController();
  final List<ChatMessage> _messages = [];
  final String _sessionId = const Uuid().v4();
  String _language = "english";
  bool _isTyping = false;
  bool _isListening = false;
  bool _useAudioMode = false;
  bool _serverHealthy = false;

  static const Map<String, String> _langImages = {
    "english": "assets/images/english.png",
    "hindi": "assets/images/hindi.png",
    "telugu": "assets/images/telugu.jpg",
  };

  @override
  void initState() {
    super.initState();
    _checkServer();
    VoiceService.initStt();
    _messages.add(ChatMessage(text: "Namaste! I am KrishiBot — your agricultural advisor.\n\nAsk me anything about crops, pests, fertilizers, irrigation, or diseases.\n\nYou can type or use your voice in English, Hindi, or Telugu.", role: MessageRole.bot));
  }

  Future<void> _checkServer() async {
    final ok = await ApiService.checkHealth();
    if (mounted) setState(() => _serverHealthy = ok);
  }

  Future<void> _sendMessage(String text) async {
    if (text.trim().isEmpty) return;
    _inputCtrl.clear();
    setState(() { _messages.add(ChatMessage(text: text.trim(), role: MessageRole.user)); _isTyping = true; });
    _scrollToBottom();
    try {
      final result = _useAudioMode
          ? await ApiService.audioQuery(question: text.trim(), language: _language, sessionId: _sessionId)
          : await ApiService.textQuery(question: text.trim(), language: _language, sessionId: _sessionId);
      final answer = result["answer"] as String? ?? "No response.";
      final suggestions = (result["suggestions"] as List?)?.cast<String>() ?? [];
      final crop = result["crop"] as String?;
      setState(() { _isTyping = false; _messages.add(ChatMessage(text: answer, role: MessageRole.bot, suggestions: suggestions, crop: crop)); });
    } catch (e) {
      setState(() { _isTyping = false; _messages.add(ChatMessage(text: "Error: $e", role: MessageRole.error)); });
    }
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) _scrollCtrl.animateTo(_scrollCtrl.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    });
  }

  Future<void> _toggleListening() async {
    if (_isListening) { await VoiceService.stopListening(); setState(() => _isListening = false); return; }
    setState(() => _isListening = true);
    await VoiceService.startListening(language: _language, onResult: (text) { _inputCtrl.text = text; _sendMessage(text); }, onDone: () { if (mounted) setState(() => _isListening = false); });
  }

  Future<void> _clearChat() async {
    final confirmed = await showDialog<bool>(context: context, builder: (_) => AlertDialog(
      title: const Text("Clear Chat"),
      content: Text(AppStrings.get(_language, "clearConfirm")),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context, false), child: Text(AppStrings.get(_language, "no"))),
        TextButton(onPressed: () => Navigator.pop(context, true), child: Text(AppStrings.get(_language, "yes"))),
      ],
    ));
    if (confirmed == true) { await ApiService.clearHistory(_sessionId); setState(() { _messages.clear(); _messages.add(ChatMessage(text: "Namaste! I am KrishiBot. Ask me about crops!", role: MessageRole.bot)); }); }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bg,
      appBar: AppBar(
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text("Krishindira", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          Row(children: [
            Container(width: 7, height: 7, decoration: BoxDecoration(color: _serverHealthy ? Colors.greenAccent : Colors.red, shape: BoxShape.circle)),
            const SizedBox(width: 4),
            Text(_serverHealthy ? "Online - Multilingual RAG" : "Connecting...", style: const TextStyle(fontSize: 11, color: Colors.white70)),
          ]),
        ]),
        actions: [
          IconButton(icon: const Icon(Icons.refresh, color: Colors.white), onPressed: _checkServer),
          IconButton(icon: const Icon(Icons.delete_outline, color: Colors.white), onPressed: _clearChat),
        ],
        bottom: PreferredSize(preferredSize: const Size.fromHeight(56), child: Container(
          color: AppTheme.primary,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(children: [
            ..._langImages.entries.map((e) => Padding(padding: const EdgeInsets.only(right: 6), child: GestureDetector(
              onTap: () => setState(() => _language = e.key),
              child: Container(
                padding: const EdgeInsets.all(2),
                decoration: BoxDecoration(
                  border: Border.all(color: _language == e.key ? Colors.white : Colors.transparent, width: 2.5),
                  borderRadius: BorderRadius.circular(8),
                  color: _language == e.key ? Colors.white : Colors.white24,
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: Image.asset(e.value, width: 48, height: 32, fit: BoxFit.cover),
                ),
              ),
            ))),
            const Spacer(),
            GestureDetector(onTap: () => setState(() => _useAudioMode = !_useAudioMode),
              child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(color: _useAudioMode ? AppTheme.accent : Colors.white24, borderRadius: BorderRadius.circular(14)),
                child: Row(children: [Icon(_useAudioMode ? Icons.mic : Icons.text_fields, size: 14, color: Colors.white), const SizedBox(width: 4), Text(_useAudioMode ? "Audio" : "Text", style: const TextStyle(fontSize: 12, color: Colors.white))]),
              )),
          ]),
        )),
      ),
      body: Column(children: [
        Expanded(child: ListView.builder(
          controller: _scrollCtrl,
          padding: const EdgeInsets.symmetric(vertical: 10),
          itemCount: _messages.length + (_isTyping ? 1 : 0),
          itemBuilder: (context, index) {
            if (_isTyping && index == _messages.length) return TypingIndicator(label: AppStrings.get(_language, "thinking"));
            return ChatBubble(message: _messages[index], onSuggestionTap: _sendMessage, onSpeak: (text) => VoiceService.speak(text, _language));
          },
        )),
        Container(color: Colors.white, padding: const EdgeInsets.fromLTRB(12, 8, 12, 16), child: Column(children: [
          Row(children: [
            Expanded(child: TextField(controller: _inputCtrl, minLines: 1, maxLines: 4, textInputAction: TextInputAction.send, onSubmitted: _sendMessage,
              decoration: InputDecoration(hintText: AppStrings.get(_language, "hint"), hintStyle: TextStyle(color: Colors.grey[400]), filled: true, fillColor: AppTheme.bg,
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none),
                focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: const BorderSide(color: AppTheme.primaryLight, width: 1.5)),
              ),
            )),
            const SizedBox(width: 8),
            GestureDetector(onTap: _toggleListening, child: AnimatedContainer(duration: const Duration(milliseconds: 200), width: 44, height: 44,
              decoration: BoxDecoration(color: _isListening ? Colors.red : AppTheme.primaryLight, shape: BoxShape.circle),
              child: Icon(_isListening ? Icons.stop : Icons.mic, color: Colors.white, size: 22),
            )),
            const SizedBox(width: 8),
            GestureDetector(onTap: () => _sendMessage(_inputCtrl.text), child: Container(width: 44, height: 44,
              decoration: const BoxDecoration(color: AppTheme.primary, shape: BoxShape.circle),
              child: const Icon(Icons.send, color: Colors.white, size: 20),
            )),
          ]),
          const SizedBox(height: 4),
          Text(AppStrings.get(_language, "placeholder"), style: TextStyle(fontSize: 11, color: Colors.grey[400])),
        ])),
      ]),
    );
  }

  @override
  void dispose() { _inputCtrl.dispose(); _scrollCtrl.dispose(); VoiceService.stop(); super.dispose(); }
}
