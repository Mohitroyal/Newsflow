import "package:flutter/material.dart";
import "package:flutter/services.dart";
import "models/app_theme.dart";
import "screens/chat_screen.dart";

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  runApp(const KrishindiraApp());
}

class KrishindiraApp extends StatelessWidget {
  const KrishindiraApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: "Krishindira",
      debugShowCheckedModeBanner: false,
      theme: AppTheme.theme,
      home: const ChatScreen(),
    );
  }
}
