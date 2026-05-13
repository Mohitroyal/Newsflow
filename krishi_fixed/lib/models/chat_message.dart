enum MessageRole { user, bot, error }

class ChatMessage {
  final String text;
  final MessageRole role;
  final DateTime timestamp;
  final List<String> suggestions;
  final String? crop;

  ChatMessage({
    required this.text,
    required this.role,
    DateTime? timestamp,
    this.suggestions = const [],
    this.crop,
  }) : timestamp = timestamp ?? DateTime.now();
}
