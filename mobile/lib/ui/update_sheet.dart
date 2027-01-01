import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../core/config.dart';
import '../services/updater.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'dhikrly_mark.dart';
import 'widgets.dart';

/// Sits above the tabs when there is a new version, or just was one.
class UpdateBanner extends StatelessWidget {
  const UpdateBanner({super.key, required this.updater});

  final Updater updater;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: updater,
    builder: (context, _) => AnimatedSwitcher(
      duration: motion(context, 260),
      transitionBuilder: (child, a) => FadeTransition(
        opacity: a,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.3), end: Offset.zero).animate(a),
          child: child,
        ),
      ),
      child: updater.wantsBanner ? _bar(context) : const SizedBox.shrink(),
    ),
  );

  Widget _bar(BuildContext context) {
    final c = context.colors;
    final update = updater.available;
    final done = updater.justUpdated;
    final (title, line, action) = done
        ? ('Dhikrly is updated', 'Version ${Config.version}', 'What’s new')
        : switch (updater.step) {
            UpdateStep.downloading => ('Downloading the update', '${(updater.progress * 100).round()}%', 'Show'),
            UpdateStep.ready => ('Update downloaded', 'Version ${update!.version}', 'Install'),
            _ => ('Update available', 'Version ${update!.version}, ${update.megabytes}', 'Update'),
          };
    void open() {
      if (done) {
        updater.dismiss();
        showWhatsNew(context);
      } else {
        showUpdate(context, updater);
      }
    }

    return Semantics(
      container: true,
      liveRegion: updater.step != UpdateStep.downloading,
      child: Material(
        color: c.alt,
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
        child: InkWell(
          borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
          onTap: withTap(open),
          enableFeedback: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(14, 10, 4, 10),
            child: Row(
              children: [
                const DhikrlyMark(size: 32),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                      ),
                      Text(line, maxLines: 1, style: DhikrlyType.small.copyWith(color: c.ink2)),
                    ],
                  ),
                ),
                QuietButton(label: action, onPressed: open),
                QuietButton(label: done ? 'Close' : 'Not now', muted: true, onPressed: updater.dismiss),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

Future<void> _sheet(BuildContext context, WidgetBuilder body) => showModalBottomSheet<void>(
  context: context,
  showDragHandle: true,
  isScrollControlled: true,
  useSafeArea: true,
  backgroundColor: context.colors.bg,
  builder: (sheet) => SafeArea(
    child: Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 16),
      child: body(sheet),
    ),
  ),
);

/// What the new version brings, and the button that installs it.
Future<void> showUpdate(BuildContext context, Updater updater) => _sheet(
  context,
  (sheet) => ListenableBuilder(
    listenable: updater,
    builder: (context, _) {
      final c = context.colors;
      final update = updater.available;
      if (update == null) return const SizedBox.shrink();
      final step = updater.step;
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Flexible(child: _Notes(notes: update.since(Config.version))),
          const SizedBox(height: 16),
          if (step == UpdateStep.downloading) ...[
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: updater.progress,
                minHeight: 8,
                color: c.tint,
                backgroundColor: c.fill,
                semanticsLabel: 'Downloading',
              ),
            ),
            const SizedBox(height: 12),
            Text(
              'Downloading, ${(updater.progress * 100).round()}% of ${update.megabytes}',
              textAlign: TextAlign.center,
              style: DhikrlyType.body.copyWith(color: c.ink),
            ),
            const SizedBox(height: 4),
            Text(
              'You can leave Dhikrly. It keeps downloading, and asks to install when you come back.',
              textAlign: TextAlign.center,
              style: DhikrlyType.small.copyWith(color: c.ink2),
            ),
            const SizedBox(height: 18),
          ] else ...[
            BlockButton(
              large: true,
              onPressed: updater.install,
              label: switch (step) {
                UpdateStep.ready => 'Install',
                UpdateStep.failed => 'Try again',
                _ => 'Update now, ${update.megabytes}',
              },
            ),
            const SizedBox(height: 12),
            Text(
              step == UpdateStep.failed
                  ? 'That didn’t work. Check your connection and free space. Trying again carries on where it stopped.'
                  : 'Android asks you to confirm. Your prayers, adhkār and settings stay.',
              textAlign: TextAlign.center,
              style: DhikrlyType.small.copyWith(color: step == UpdateStep.failed ? c.danger : c.ink2),
            ),
          ],
        ],
      );
    },
  ),
);

/// The list for the version that is installed.
Future<void> showWhatsNew(BuildContext context) async {
  final all = await installedNotes();
  if (!context.mounted) return;
  await _sheet(context, (_) => _Notes(notes: all.take(4).toList()));
}

class _Notes extends StatelessWidget {
  const _Notes({required this.notes});

  final List<WhatsNew> notes;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return ListView(
      shrinkWrap: true,
      children: [
        Semantics(
          header: true,
          child: Text('What’s new', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 24)),
        ),
        for (final n in notes) ...[
          Padding(
            padding: const EdgeInsets.only(top: 4, bottom: 4),
            child: Text('Version ${n.version}', style: DhikrlyType.small.copyWith(color: c.ink2)),
          ),
          for (final (name, lines) in n.sections) ...[
            Padding(
              padding: const EdgeInsets.only(top: 12, bottom: 4),
              child: Text(
                name,
                style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
              ),
            ),
            for (final line in lines)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: StateTile(state: name == 'Removed' ? TileState.later : TileState.done, size: 16),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(line, style: DhikrlyType.body.copyWith(color: c.ink, height: 1.4)),
                    ),
                  ],
                ),
              ),
          ],
          const SizedBox(height: 14),
        ],
      ],
    );
  }
}
