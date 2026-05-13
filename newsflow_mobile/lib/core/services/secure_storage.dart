import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Migrated from flutter_secure_storage to shared_preferences
// to eliminate NDK/JNI dependency
class SecureStorage {
  static Future<void> write(String key, String value) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(key, value);
    } catch (e) {
      debugPrint('Error writing to SharedPreferences: $e');
    }
  }

  static Future<String?> read(String key) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getString(key);
    } catch (e) {
      debugPrint('Error reading from SharedPreferences: $e');
      return null;
    }
  }

  static Future<void> delete(String key) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(key);
    } catch (e) {
      debugPrint('Error deleting from SharedPreferences: $e');
    }
  }

  static Future<void> clear() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.clear();
    } catch (e) {
      debugPrint('Error clearing SharedPreferences: $e');
    }
  }
}
