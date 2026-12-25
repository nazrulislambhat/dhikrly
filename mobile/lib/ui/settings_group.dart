import 'package:flutter/material.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// A labelled group of settings rows on one rounded grey card, as in
/// iOS-style grouped settings: the label above, the rows divided by a line.
class SettingsGroup extends StatelessWidget {
  const SettingsGroup({super.key, this.label, required this.children, this.note});

  final String? label;
  final List<Widget> children;
  final String? note;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i++) {
      if (i > 0) rows.add(Divider(height: 1, thickness: 1, color: c.line, indent: 20, endIndent: 0));
      rows.add(children[i]);
    }
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (label != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(6, 28, 6, 8),
              child: Semantics(
                header: true,
                child: Text(label!, style: DhikrlyType.head.copyWith(color: c.ink2, fontSize: 14)),
              ),
            ),
          ClipRRect(
            borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
            child: ColoredBox(
              color: c.alt,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: rows),
            ),
          ),
          if (note != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(6, 8, 6, 0),
              child: Text(note!, style: DhikrlyType.small.copyWith(color: c.ink2)),
            ),
        ],
      ),
    );
  }
}

/// One row inside a [SettingsGroup]: a title, an optional line under it, and
/// a switch, a word action or a value on the right. Buttons are words, so a
/// row that opens a page says what it does (Change, Open) instead of a chevron.
class SettingsRow extends StatelessWidget {
  const SettingsRow({
    super.key,
    required this.title,
    this.sub,
    this.leading,
    this.trailing,
    this.action,
    this.value,
    this.onTap,
    this.semanticLabel,
  });

  final String title;
  final String? sub;
  final Widget? leading;
  final Widget? trailing;

  /// A tint word on the right, such as Change.
  final String? action;

  /// A quiet value on the right, such as a version number.
  final String? value;
  final VoidCallback? onTap;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final row = Container(
      constraints: const BoxConstraints(minHeight: 60),
      padding: const EdgeInsets.fromLTRB(20, 12, 16, 12),
      child: Row(
        children: [
          if (leading != null) ...[leading!, const SizedBox(width: 14)],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(title, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                if (sub != null) ...[
                  const SizedBox(height: 2),
                  Text(sub!, style: DhikrlyType.small.copyWith(color: c.ink2)),
                ],
              ],
            ),
          ),
          if (value != null) ...[
            const SizedBox(width: 12),
            Text(value!, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 15)),
          ],
          if (action != null) ...[
            const SizedBox(width: 12),
            Text(
              action!,
              style: TextStyle(color: c.tint, fontSize: 15, fontWeight: FontWeight.w600),
            ),
          ],
          if (trailing != null) ...[const SizedBox(width: 12), trailing!],
        ],
      ),
    );
    final tappable = onTap == null ? row : InkWell(onTap: withTap(onTap), child: row);
    return Semantics(
      button: onTap != null,
      label: semanticLabel,
      excludeSemantics: semanticLabel != null,
      child: tappable,
    );
  }
}

/// The theme as one segmented control inside a group: three choices on a
/// recessed track, the chosen one raised.
class Segmented<T> extends StatelessWidget {
  const Segmented({super.key, required this.choices, required this.value, required this.onChanged});

  final List<(T, String)> choices;
  final T value;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      height: 44,
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: c.fill, borderRadius: BorderRadius.circular(12)),
      child: Row(
        children: [
          for (final (v, label) in choices)
            Expanded(
              child: Semantics(
                inMutuallyExclusiveGroup: true,
                checked: v == value,
                button: true,
                label: label,
                excludeSemantics: true,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: withTap(() => onChanged(v)),
                  child: Container(
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: v == value ? c.bg : const Color(0x00000000),
                      borderRadius: BorderRadius.circular(9),
                    ),
                    child: Text(
                      label,
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: v == value ? FontWeight.w700 : FontWeight.w500,
                        color: v == value ? c.ink : c.ink2,
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
