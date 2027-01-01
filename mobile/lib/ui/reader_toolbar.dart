import 'dart:async';

import 'package:flutter/material.dart';

import '../services/quran_player.dart';
import '../theme/app_theme.dart';
import 'widgets.dart';

String speedLabel(double s) => '${s == s.roundToDouble() ? s.toInt() : s}×';

/// The reader's controls at the top (design C): Play or Pause, where the
/// recitation is, Back, Next and the speed, with a thin line for how far
/// through the verse it is. Buttons are words.
class ReaderToolbar extends StatelessWidget {
  const ReaderToolbar({
    super.key,
    required this.playback,
    required this.active,
    required this.label,
    required this.onStart,
    this.onFollow,
  });

  final QuranPlayback playback;

  /// Whether the recitation loaded in the player belongs to this screen.
  final bool active;

  /// "Verse 5 of 7", "2:3, page 2", or where Play will start.
  final String label;

  /// Starts the recitation when none of this screen's is loaded.
  final VoidCallback onStart;

  /// Shown after you scroll away from the verse being recited.
  final VoidCallback? onFollow;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final player = QuranPlayer.instance;
    final playing = active && playback.playing;
    Widget word(String text, VoidCallback? onTap, {Color? color, String? semantics}) => Semantics(
      button: true,
      enabled: onTap != null,
      label: semantics ?? text,
      excludeSemantics: true,
      child: InkWell(
        onTap: withTap(onTap),
        enableFeedback: false,
        borderRadius: BorderRadius.circular(10),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Text(
                text,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: onTap == null ? c.ink3 : (color ?? c.ink),
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
          ),
        ),
      ),
    );

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.fromLTRB(5, 4, 4, 4),
          decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(16)),
          child: Row(
            children: [
              Semantics(
                button: true,
                label: playing ? 'Pause' : 'Play',
                excludeSemantics: true,
                child: GestureDetector(
                  onTap: withTap(() {
                    if (!active) {
                      onStart();
                    } else if (playback.playing) {
                      unawaited(player.pause());
                    } else {
                      unawaited(player.resume());
                    }
                  }),
                  child: Container(
                    height: 44,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: c.tint, borderRadius: BorderRadius.circular(12)),
                    child: playback.loading && active
                        ? SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2.2, color: c.onTint),
                          )
                        : Text(
                            playing ? 'Pause' : 'Play',
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: c.onTint),
                          ),
                  ),
                ),
              ),
              Expanded(
                child: onFollow != null
                    ? Align(
                        alignment: Alignment.centerLeft,
                        child: word('Go to verse', onFollow, color: c.tint),
                      )
                    : Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Semantics(
                          liveRegion: true,
                          child: Text(
                            label,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: c.ink),
                          ),
                        ),
                      ),
              ),
              word('Back', active ? () => unawaited(player.previous()) : null),
              word('Next', active ? () => unawaited(player.next()) : null),
              word(
                speedLabel(playback.speed),
                () => unawaited(player.nextSpeed()),
                semantics: 'Speed ${speedLabel(playback.speed)}',
              ),
            ],
          ),
        ),
        if (active)
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 6, 12, 0),
            child: StreamBuilder<Duration>(
              stream: player.position,
              builder: (context, snap) {
                final total = player.duration?.inMilliseconds ?? 0;
                final at = snap.data?.inMilliseconds ?? 0;
                final f = total > 0 ? (at / total).clamp(0.0, 1.0) : 0.0;
                return ExcludeSemantics(
                  child: Container(
                    height: 2,
                    color: c.line,
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: f,
                      child: Container(height: 2, color: c.tint),
                    ),
                  ),
                );
              },
            ),
          ),
      ],
    );
  }
}
