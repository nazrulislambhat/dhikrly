/// Public client values, safe to ship and commit: the database is protected by
/// row-level security, not by hiding them. Override with --dart-define.
abstract final class Config {
  /// Same as in pubspec.yaml and the newest entry in assets/whats_new.json;
  /// a test checks both.
  static const version = '1.13.1';

  /// The number of the published build, or 0 when built by hand.
  static const build = int.fromEnvironment('BUILD');

  /// Copies from GitHub update themselves. The Play Store doesn't allow that,
  /// so its copy is built without this.
  static const selfUpdate = bool.fromEnvironment('SELF_UPDATE');

  /// Where new builds are announced. The release workflow publishes here.
  static const updateFeed = String.fromEnvironment(
    'UPDATE_FEED',
    defaultValue: 'https://github.com/nazrulislambhat/dhikrly/releases/latest/download/update.json',
  );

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

  /// The website, whose API the app also reads (the Qur'an text, as the web
  /// app does, so both show the same script and translation).
  static const webBase = String.fromEnvironment('WEB_BASE', defaultValue: 'https://dhikrly.com');

  /// Email links and Google sign-in come back here. Must match the intent
  /// filter in tool/setup_android.py and a redirect URL allowed in Supabase.
  static const authRedirect = 'com.stacknothing.dhikrly://login-callback';
}
