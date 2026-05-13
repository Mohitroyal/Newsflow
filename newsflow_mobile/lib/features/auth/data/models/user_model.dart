import 'dart:convert';
import '../../domain/entities/user.dart';

class UserModel extends User {
  UserModel({
    required super.id,
    required super.role,
  });

  factory UserModel.fromToken(String token) {
    try {
      final parts = token.split('.');
      if (parts.length != 3) throw Exception('Invalid token');
      
      String payload = parts[1];
      // Pad base64 string
      while (payload.length % 4 != 0) {
        payload += '=';
      }
      
      final String decoded = utf8.decode(base64Url.decode(payload));
      final Map<String, dynamic> data = jsonDecode(decoded);
      
      return UserModel(
        id: data['id'] ?? 0,
        role: data['role'] ?? 'user',
      );
    } catch (e) {
      return UserModel(id: 0, role: 'user');
    }
  }
}
