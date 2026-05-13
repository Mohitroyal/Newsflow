import '../../../../core/network/api_service.dart';
import '../../../../core/network/api_constants.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../models/user_model.dart';

class AuthRepositoryImpl implements AuthRepository {
  final ApiService _apiService = ApiService();

  @override
  Future<User> login(String email, String password) async {
    try {
      final res = await _apiService.post(ApiConstants.login, {
        'email': email,
        'password': password,
      });

      final token = res['token'];
      if (token == null) throw Exception('Token not found in response');
      
      await _apiService.saveToken(token);
      return UserModel.fromToken(token);
    } catch (e) {
      throw Exception(e.toString().replaceAll('Exception: ', ''));
    }
  }

  @override
  Future<User> register(String name, String email, String password, String phone) async {
    try {
      final res = await _apiService.post(ApiConstants.register, {
        'name': name,
        'email': email,
        'password': password,
        'phone': phone,
      });
      
      final token = res['token'];
      if (token == null) throw Exception('Registration successful but no token returned');
      
      await _apiService.saveToken(token);
      return UserModel.fromToken(token);
    } catch (e) {
      throw Exception(e.toString().replaceAll('Exception: ', ''));
    }
  }

  @override
  Future<void> logout() async {
    await _apiService.clearToken();
  }

  @override
  Future<User?> checkAuth() async {
    final token = await _apiService.getToken();
    if (token == null) return null;
    return UserModel.fromToken(token);
  }
}
