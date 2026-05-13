class User {
  final int id; // Backend usually returns an integer ID, but wait, the login response doesn't even return the ID directly, only in the token!
  // Wait, let's just keep role for now, or decode the token to get the ID.
  final String role;

  User({required this.id, required this.role});
}
