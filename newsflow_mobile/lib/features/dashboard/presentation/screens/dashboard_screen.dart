import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../../core/network/api_constants.dart';
import '../providers/dashboard_provider.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final newsAsync = ref.watch(newsProvider);
    final authState = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('NewsFlow Mobile'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () => ref.read(authProvider.notifier).logout(),
          ),
        ],
      ),
      body: newsAsync.when(
        data: (newsList) => RefreshIndicator(
          onRefresh: () => ref.refresh(newsProvider.future),
          child: newsList.isEmpty 
            ? const Center(child: Text("No news available."))
            : ListView.builder(
            itemCount: newsList.length,
            itemBuilder: (_, index) {
              final news = newsList[index];
              final dateStr = DateFormat('MMM d, yyyy').format(news.createdAt);
              
              // Handle relative image URLs (e.g. /uploads/news_123.jpg)
              String? finalImageUrl;
              if (news.imageUrl != null && news.imageUrl!.isNotEmpty) {
                if (news.imageUrl!.startsWith('http')) {
                  finalImageUrl = news.imageUrl;
                } else {
                  // Prepend the backend URL for relative paths
                  finalImageUrl = '${ApiConstants.baseUrl}${news.imageUrl}';
                }
              }

              return Card(
                margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (finalImageUrl != null)
                      Image.network(
                        finalImageUrl,
                        height: 200,
                        width: double.infinity,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) => 
                            const SizedBox(height: 100, child: Center(child: Icon(Icons.image_not_supported))),
                      ),
                    Padding(
                      padding: const EdgeInsets.all(16.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(news.title, style: Theme.of(context).textTheme.titleLarge),
                          const SizedBox(height: 8),
                          Text(
                            news.content, 
                            maxLines: 3, 
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            'Published: $dateStr',
                            style: Theme.of(context).textTheme.bodySmall?.copyWith(color: Colors.grey),
                          ),
                        ],
                      ),
                    )
                  ],
                ),
              );
            },
          ),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text('Error: $err'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => ref.invalidate(newsProvider),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ),
      floatingActionButton: authState.user?.role == 'admin' ? FloatingActionButton(
        onPressed: () {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Admin features coming soon!")));
        },
        child: const Icon(Icons.admin_panel_settings),
      ) : null,
    );
  }
}
