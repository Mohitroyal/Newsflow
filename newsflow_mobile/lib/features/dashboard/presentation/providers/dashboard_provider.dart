import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/network/api_service.dart';
import '../../../../core/network/api_constants.dart';
import '../../data/models/item_model.dart';

final dashboardRepositoryProvider = Provider((ref) => _DashboardRepository());

class _DashboardRepository {
  final ApiService _apiService = ApiService();

  Future<List<NewsItem>> fetchNews() async {
    // Connect to /api/public/all-published
    final res = await _apiService.get(ApiConstants.allPublished);
    if (res is List) {
      return res.map((e) => NewsItem.fromJson(e)).toList();
    }
    return [];
  }

  Future<NewsItem> fetchArticleDetail(int id) async {
    // Connect to /api/public/article/:id
    final res = await _apiService.get('${ApiConstants.articleDetail}$id');
    return NewsItem.fromJson(res);
  }
}

final newsProvider = FutureProvider.autoDispose<List<NewsItem>>((ref) async {
  return ref.watch(dashboardRepositoryProvider).fetchNews();
});
