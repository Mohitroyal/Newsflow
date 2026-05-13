import "package:flutter/material.dart";
import "../models/app_theme.dart";

class TypingIndicator extends StatefulWidget {
  final String label;
  const TypingIndicator({super.key, required this.label});
  @override
  State<TypingIndicator> createState() => _TypingIndicatorState();
}

class _TypingIndicatorState extends State<TypingIndicator> with TickerProviderStateMixin {
  late List<AnimationController> _controllers;
  late List<Animation<double>> _anims;

  @override
  void initState() {
    super.initState();
    _controllers = List.generate(3, (i) => AnimationController(vsync: this, duration: const Duration(milliseconds: 400)));
    _anims = _controllers.map((c) => Tween<double>(begin: 0, end: -6).animate(CurvedAnimation(parent: c, curve: Curves.easeInOut))).toList();
    for (int i = 0; i < 3; i++) Future.delayed(Duration(milliseconds: i * 150), () { if (mounted) _controllers[i].repeat(reverse: true); });
  }

  @override
  void dispose() { for (final c in _controllers) c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Row(children: [
        const CircleAvatar(radius: 16, backgroundColor: AppTheme.primary, child: Text("??", style: TextStyle(fontSize: 14))),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(color: Colors.white, borderRadius: const BorderRadius.only(topLeft: Radius.circular(18), topRight: Radius.circular(18), bottomRight: Radius.circular(18), bottomLeft: Radius.circular(4)), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 4, offset: const Offset(0, 2))]),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(mainAxisSize: MainAxisSize.min, children: List.generate(3, (i) => AnimatedBuilder(
              animation: _anims[i],
              builder: (_, __) => Transform.translate(offset: Offset(0, _anims[i].value),
                child: Container(margin: const EdgeInsets.symmetric(horizontal: 3), width: 8, height: 8, decoration: const BoxDecoration(color: AppTheme.primaryLight, shape: BoxShape.circle))),
            ))),
            const SizedBox(height: 4),
            Text(widget.label, style: TextStyle(fontSize: 11, color: Colors.grey[600], fontStyle: FontStyle.italic)),
          ]),
        ),
      ]),
    );
  }
}
