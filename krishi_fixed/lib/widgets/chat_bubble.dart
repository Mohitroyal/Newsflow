import "package:flutter/material.dart";
import "../models/chat_message.dart";
import "../models/app_theme.dart";

class ChatBubble extends StatelessWidget {
  final ChatMessage message;
  final Function(String)? onSuggestionTap;
  final Function(String)? onSpeak;

  const ChatBubble({super.key, required this.message, this.onSuggestionTap, this.onSpeak});

  @override
  Widget build(BuildContext context) {
    final isUser = message.role == MessageRole.user;
    final isError = message.role == MessageRole.error;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      child: Column(
        crossAxisAlignment: isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: isUser ? MainAxisAlignment.end : MainAxisAlignment.start,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              if (!isUser) ...[
                const CircleAvatar(radius: 16, backgroundColor: AppTheme.primary, child: Text("??", style: TextStyle(fontSize: 14))),
                const SizedBox(width: 6),
              ],
              Flexible(
                child: Container(
                  constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: isUser ? AppTheme.userBubble : isError ? AppTheme.errorBubble : AppTheme.botBubble,
                    borderRadius: BorderRadius.only(
                      topLeft: const Radius.circular(18), topRight: const Radius.circular(18),
                      bottomLeft: Radius.circular(isUser ? 18 : 4), bottomRight: Radius.circular(isUser ? 4 : 18),
                    ),
                    boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 4, offset: const Offset(0, 2))],
                  ),
                  child: Text(message.text, style: TextStyle(color: isUser ? Colors.white : Colors.black87, fontSize: 15, height: 1.4)),
                ),
              ),
              if (!isUser) ...[
                const SizedBox(width: 4),
                IconButton(icon: const Icon(Icons.volume_up, size: 18), color: AppTheme.primary, padding: EdgeInsets.zero, constraints: const BoxConstraints(), onPressed: () => onSpeak?.call(message.text)),
              ],
            ],
          ),
          if (!isUser && message.suggestions.isNotEmpty) ...[
            const SizedBox(height: 6),
            Padding(
              padding: const EdgeInsets.only(left: 38),
              child: Wrap(
                spacing: 6, runSpacing: 6,
                children: message.suggestions.map((s) => GestureDetector(
                  onTap: () => onSuggestionTap?.call(s),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(border: Border.all(color: AppTheme.primaryLight, width: 1.2), borderRadius: BorderRadius.circular(14), color: Colors.white),
                    child: Text(s, style: const TextStyle(fontSize: 12, color: AppTheme.primary)),
                  ),
                )).toList(),
              ),
            ),
          ],
          Padding(
            padding: EdgeInsets.only(top: 2, left: isUser ? 0 : 38, right: isUser ? 4 : 0),
            child: Text("${message.timestamp.hour.toString().padLeft(2,"0")}:${message.timestamp.minute.toString().padLeft(2,"0")}", style: const TextStyle(fontSize: 10, color: Colors.grey)),
          ),
        ],
      ),
    );
  }
}
