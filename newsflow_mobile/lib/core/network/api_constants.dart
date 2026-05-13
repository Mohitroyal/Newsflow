class ApiConstants {
  // Base URL (includes /api prefix as per best practices)
  static const String baseUrl = 'https://mohit12365-newsflow-backend.hf.space/api';
  
  // Public Endpoints
  static const String test = '/test'; // This will now be /api/test
  static const String allPublished = '/public/all-published';
  static const String articleDetail = '/public/article/'; // + :id
  
  // Auth Endpoints
  static const String login = '/login';
  static const String register = '/register';
  
  // Admin Endpoints
  static const String submissions = '/admin/submissions';
}
