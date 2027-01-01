import 'dart:async';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:just_audio/just_audio.dart';
import 'package:just_audio_background/just_audio_background.dart';

/// What the Qur'an player is doing, for the reader and the mini player.
class QuranPlayback {
  const QuranPlayback({
    this.surah,
    this.verse,
    this.playing = false,
    this.loading = false,
    this.error,
    this.reciter = '',
    this.speed = 1,
    this.repeatVerse = false,
  });

  /// The surah that's loaded, or null when nothing is.
  final int? surah;

  /// The verse that's playing (number in the surah).
  final int? verse;
  final bool playing;
  final bool loading;
  final String? error;

  /// The reciter's name, for the mini player.
  final String reciter;
  final double speed;
  final bool repeatVerse;
}

/// One player for the whole app, so a surah keeps playing when you leave the
/// reader, with the screen off, and from the lock screen and notification
/// (Android's media session, through just_audio_background).
class QuranPlayer {
  QuranPlayer._() {
    _subs.addAll([
      _player.playerStateStream.listen((_) => _emit()),
      _player.currentIndexStream.listen((_) => _emit()),
      _player.playbackEventStream.listen(
        (_) {},
        onError: (Object e, StackTrace _) {
          _error = 'Couldn’t play this verse. Check your connection and try again.';
          _emit();
        },
      ),
    ]);
  }

  static final QuranPlayer instance = QuranPlayer._();

  final AudioPlayer _player = AudioPlayer();
  final _subs = <StreamSubscription<Object?>>[];
  final _state = StreamController<QuranPlayback>.broadcast();
  int? _surah;
  List<int> _numbers = const [];
  String? _error;
  String _reciter = '';
  QuranPlayback _last = const QuranPlayback();

  Stream<QuranPlayback> get changes => _state.stream;

  /// Where the current verse's recitation is, for highlighting its words.
  Stream<Duration> get position => _player.positionStream;
  Duration? get duration => _player.duration;
  QuranPlayback get now => _last;

  void _emit() {
    final i = _player.currentIndex;
    final s = _player.playerState;
    _last = QuranPlayback(
      surah: _surah,
      verse: i != null && i < _numbers.length ? _numbers[i] : null,
      playing: s.playing && s.processingState != ProcessingState.completed,
      loading: s.processingState == ProcessingState.loading || s.processingState == ProcessingState.buffering,
      error: _error,
      reciter: _reciter,
      speed: _player.speed,
      repeatVerse: _player.loopMode == LoopMode.one,
    );
    if (s.processingState == ProcessingState.completed && s.playing) unawaited(_player.pause());
    _state.add(_last);
  }

  /// Plays [meta] from verse [from] to the end. [audio] maps each verse
  /// number to its recitation's address (a web address or a file on the phone).
  Future<void> play({
    required SurahMeta meta,
    required Map<int, String> audio,
    required String reciter,
    int from = 1,
  }) async {
    final numbers = audio.keys.toList()..sort();
    if (numbers.isEmpty) {
      _error = 'This surah’s recitation isn’t available just now.';
      _emit();
      return;
    }
    _error = null;
    final sameReciter = _reciter == reciter;
    _reciter = reciter;
    if (sameReciter && _surah == meta.number && _numbers.length == numbers.length) {
      final at = numbers.indexOf(from);
      await _player.seek(Duration.zero, index: at < 0 ? 0 : at);
      unawaited(_player.play());
      return;
    }
    _surah = meta.number;
    _numbers = numbers;
    final sources = [
      for (final n in numbers)
        AudioSource.uri(
          _uri(audio[n]!),
          tag: MediaItem(
            id: '${meta.number}:$n',
            title: '${meta.englishName}, verse $n',
            album: 'Qur’an',
            artist: reciter,
            displaySubtitle: '${meta.englishNameTranslation}, verse $n of ${meta.numberOfAyahs}',
          ),
        ),
    ];
    try {
      final at = numbers.indexOf(from);
      await _player.setAudioSources(sources, initialIndex: at < 0 ? 0 : at);
      unawaited(_player.play());
    } catch (_) {
      _error = 'Couldn’t start the recitation. Check your connection and try again.';
      _emit();
    }
  }

  static Uri _uri(String a) => a.startsWith('/') ? Uri.file(a) : Uri.parse(a);

  Future<void> pause() => _player.pause();

  /// The next speed in 0.75, 1, 1.25, 1.5.
  Future<void> nextSpeed() async {
    const speeds = [0.75, 1.0, 1.25, 1.5];
    final i = speeds.indexWhere((s) => (s - _player.speed).abs() < 0.01);
    await _player.setSpeed(speeds[(i + 1) % speeds.length]);
    _emit();
  }

  /// Plays at [speed], one of 0.75, 1, 1.25 and 1.5.
  Future<void> setSpeed(double speed) async {
    await _player.setSpeed(speed);
    _emit();
  }

  /// Plays the same verse again and again, or goes on through the surah.
  Future<void> toggleRepeatVerse() async {
    await _player.setLoopMode(_player.loopMode == LoopMode.one ? LoopMode.off : LoopMode.one);
    _emit();
  }

  Future<void> resume() async {
    if (_player.processingState == ProcessingState.completed) await _player.seek(Duration.zero, index: 0);
    unawaited(_player.play());
  }

  Future<void> next() => _player.hasNext ? _player.seekToNext() : Future.value();

  Future<void> previous() => _player.hasPrevious ? _player.seekToPrevious() : _player.seek(Duration.zero);

  Future<void> stop() async {
    await _player.stop();
    _surah = null;
    _numbers = const [];
    _error = null;
    _emit();
  }
}
