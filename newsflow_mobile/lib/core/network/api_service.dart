import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'api_constants.dart';

class ApiService {
  final String _baseUrl = ApiConstants.baseUrl;
  static const String _tokenKey = 'jwt_token';
  late final Dio _dio;

  // Singleton pattern for easy access
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;

  ApiService._internal() {
    _dio = Dio(BaseOptions(
      baseUrl: _baseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    ));

    // Add interceptor for token injection
    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await getToken();
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        
        if (kDebugMode) {
          print('URL => ${options.baseUrl}${options.path}');
        }
        return handler.next(options);
      },
      onError: (DioException e, handler) {
        if (kDebugMode) {
          print('API Error [${e.response?.statusCode}]: ${e.message}');
          print('Response: ${e.response?.data}');
        }
        return handler.next(e);
      },
    ));
  }

  // GET Request
  Future<dynamic> get(String endpoint) async {
    try {
      final response = await _dio.get(endpoint);
      return _processResponse(response);
    } catch (e) {
      rethrow;
    }
  }

  // POST Request
  Future<dynamic> post(String endpoint, Map<String, dynamic> data) async {
    try {
      final response = await _dio.post(endpoint, data: data);
      return _processResponse(response);
    } catch (e) {
      rethrow;
    }
  }

  // Token storage helpers
  Future<void> saveToken(String token) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_tokenKey, token);
    } catch (e) {
      if (kDebugMode) print('Prefs error: $e');
    }
  }

  Future<void> clearToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_tokenKey);
    } catch (e) {
      if (kDebugMode) print('Prefs error: $e');
    }
  }

  Future<String?> getToken() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      return prefs.getString(_tokenKey);
    } catch (e) {
      if (kDebugMode) print('Prefs error: $e');
      return null;
    }
  }

  // Process API Response
  dynamic _processResponse(Response response) {
    final data = response.data;
    
    if (response.statusCode! >= 200 && response.statusCode! < 300) {
      return data;
    } else {
      final message = data is Map ? data['message'] : 'An error occurred';
      throw Exception(message ?? 'Status code: ${response.statusCode}');
    }
  }
}
