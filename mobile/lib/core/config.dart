/// Public client values, safe to ship and commit: the database is protected by
/// row-level security, not by hiding them. Override with --dart-define.
abstract final class Config {
  /// The same Supabase project as the website, so it is the same account.
  static const supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://kglwngehoisxgaukyppw.supabase.co',
  );
  static const supabaseKey = String.fromEnvironment(
    'SUPABASE_PUBLISHABLE_KEY',
    defaultValue: 'sb_publishable_AE2HiU1j9Koj4VNg-uYOEA_JxdLPPr-',
  );

  static bool get hasBackend => supabaseUrl.isNotEmpty && supabaseKey.isNotEmpty;

  /// Email links and Google sign-in come back here. Must match the intent
  /// filter in tool/setup_android.py and a redirect URL allowed in Supabase.
  static const authRedirect = 'com.stacknothing.dhikrly://login-callback';
}
