import '../services/feedback.dart';

import 'package:flutter/material.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';

/// The app's primitives, as the website's components/ui: rows with hairline
/// dividers, section heads, state tiles, buttons and big numbers. Screens are
/// built from these rather than styling widgets one by one.

Duration motion(BuildContext context, [int ms = 200]) =>
    MediaQuery.disableAnimationsOf(context) ? Duration.zero : Duration(milliseconds: ms);

/// A page's title and, under it, a line of context.
class TopBar extends StatelessWidget {
  const TopBar({super.key, required this.title, this.subtitle, this.onBack});

  final String title;
  final String? subtitle;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (onBack != null) QuietButton(label: 'Back', onPressed: onBack!, padding: EdgeInsets.zero),
          Semantics(
            header: true,
            child: Text(title, style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 30)),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 4),
            Text(subtitle!, style: DhikrlyType.small.copyWith(color: c.ink2)),
          ],
        ],
      ),
    );
  }
}

/// A page pushed over the tabs, with the bar's Back word.
class SubPage extends StatelessWidget {
  const SubPage({super.key, required this.title, this.subtitle, required this.children});

  final String title;
  final String? subtitle;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 48),
          children: [
            TopBar(title: title, subtitle: subtitle, onBack: () => Navigator.of(context).maybePop()),
            ...groupRows(context, children),
          ],
        ),
      ),
    );
  }
}

/// Rows that follow one another sit together on one grey card with hairline
/// dividers, the grouped look of Settings. Anything else stays as it is.
List<Widget> groupRows(BuildContext context, List<Widget> children) {
  final c = context.colors;
  final out = <Widget>[];
  var run = <Widget>[];
  void flush() {
    if (run.isEmpty) return;
    final rows = <Widget>[];
    for (var i = 0; i < run.length; i++) {
      if (i > 0) rows.add(Divider(height: 1, thickness: 1, color: c.line, indent: 18));
      rows.add(run[i]);
    }
    out.add(
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
          child: ColoredBox(
            color: c.alt,
            child: _InGroup(
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: rows),
            ),
          ),
        ),
      ),
    );
    run = [];
  }

  for (final w in children) {
    if (w is RowTile) {
      run.add(w);
    } else {
      flush();
      out.add(w);
    }
  }
  flush();
  return out;
}

/// Marks rows drawn inside a grouped card.
class _InGroup extends InheritedWidget {
  const _InGroup({required super.child});

  static bool of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_InGroup>() != null;

  @override
  bool updateShouldNotify(_InGroup oldWidget) => false;
}

class SectionHead extends StatelessWidget {
  const SectionHead(this.text, {super.key, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 28, DhikrlyTokens.gutter, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Semantics(
              header: true,
              child: Text(text, style: DhikrlyType.head.copyWith(color: c.ink2, fontSize: 14)),
            ),
          ),
          if (trailing != null)
            DefaultTextStyle.merge(
              style: DhikrlyType.small.copyWith(color: c.ink2),
              child: trailing!,
            ),
        ],
      ),
    );
  }
}

/// A full-width row with a hairline under it, at least 60 high.
/// [f], with the tap feedback the person chose (off unless they turned it on).
VoidCallback? withTap(VoidCallback? f) => f == null
    ? null
    : () {
        AppFeedback.tap();
        f();
      };

class RowTile extends StatelessWidget {
  const RowTile({
    super.key,
    required this.title,
    this.sub,
    this.detail,
    this.leading,
    this.trailing,
    this.onTap,
    this.emphasis = false,
    this.semanticLabel,
  });

  final String title;
  final String? sub;
  final String? detail;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool emphasis;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final grouped = _InGroup.of(context);
    final row = Container(
      constraints: const BoxConstraints(minHeight: 60),
      padding: EdgeInsets.symmetric(horizontal: grouped ? 18 : DhikrlyTokens.gutter, vertical: 10),
      decoration: BoxDecoration(
        border: grouped ? null : Border(bottom: BorderSide(color: c.line)),
      ),
      child: Row(
        children: [
          if (leading != null) ...[leading!, const SizedBox(width: 14)],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  style: DhikrlyType.body.copyWith(
                    color: emphasis ? c.tint : c.ink,
                    fontWeight: emphasis ? FontWeight.w600 : FontWeight.w500,
                  ),
                ),
                if (sub != null) Text(sub!, style: DhikrlyType.small.copyWith(color: c.ink2)),
              ],
            ),
          ),
          if (detail != null)
            Padding(
              padding: const EdgeInsets.only(left: 12),
              child: Text(
                detail!,
                style: DhikrlyType.body.copyWith(
                  color: emphasis ? c.tint : c.ink2,
                  fontWeight: emphasis ? FontWeight.w600 : FontWeight.w400,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
          if (trailing != null) ...[const SizedBox(width: 12), trailing!],
        ],
      ),
    );
    if (onTap == null) return Semantics(label: semanticLabel, child: row);
    return Semantics(
      button: true,
      label: semanticLabel,
      // A switch at the end keeps its own meaning for screen readers.
      excludeSemantics: semanticLabel != null && trailing == null,
      child: InkWell(onTap: withTap(onTap), enableFeedback: false, child: row),
    );
  }
}

enum TileState { done, next, later, missed }

/// State as a rounded-square tile: tint with a tick when done, a tint ring when
/// next, grey when not yet, red when missed.
class StateTile extends StatelessWidget {
  const StateTile({super.key, required this.state, this.size = 28});

  final TileState state;
  final double size;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (fill, border) = switch (state) {
      TileState.done => (c.tint, null),
      TileState.next => (c.tintSoft, c.tint),
      TileState.later => (c.fill, null),
      TileState.missed => (c.danger, null),
    };
    return ExcludeSemantics(
      child: AnimatedContainer(
        duration: motion(context),
        curve: Curves.easeOut,
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: fill,
          borderRadius: BorderRadius.circular(size * 0.3),
          border: border == null ? null : Border.all(color: border, width: 1.5),
        ),
        child: state == TileState.done
            ? CustomPaint(painter: _Tick(c.onTint))
            : state == TileState.missed
            ? CustomPaint(painter: _Cross(c.bg))
            : null,
      ),
    );
  }
}

class _Tick extends CustomPainter {
  const _Tick(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size s) {
    final p = Path()
      ..moveTo(s.width * 0.28, s.height * 0.52)
      ..lineTo(s.width * 0.44, s.height * 0.67)
      ..lineTo(s.width * 0.73, s.height * 0.36);
    canvas.drawPath(
      p,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = s.width * 0.09
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_Tick old) => old.color != color;
}

class _Cross extends CustomPainter {
  const _Cross(this.color);
  final Color color;
  @override
  void paint(Canvas canvas, Size s) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = s.width * 0.09
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(s.width * 0.34, s.height * 0.34), Offset(s.width * 0.66, s.height * 0.66), paint);
    canvas.drawLine(Offset(s.width * 0.66, s.height * 0.34), Offset(s.width * 0.34, s.height * 0.66), paint);
  }

  @override
  bool shouldRepaint(_Cross old) => old.color != color;
}

enum ButtonKind { primary, secondary, danger }

/// A button is a word on a block. Primary is tint; secondary grey.
class BlockButton extends StatelessWidget {
  const BlockButton({
    super.key,
    required this.label,
    this.onPressed,
    this.kind = ButtonKind.primary,
    this.large = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final ButtonKind kind;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (bg, fg) = switch (kind) {
      ButtonKind.primary => (c.tint, c.onTint),
      ButtonKind.secondary => (c.alt, c.ink),
      ButtonKind.danger => (c.danger, c.bg),
    };
    // At least this tall, and taller when big text or a long label needs two
    // lines, so the words never sit cramped against the edges.
    return ConstrainedBox(
      constraints: BoxConstraints(minHeight: large ? 56 : 48),
      child: FilledButton(
        onPressed: withTap(onPressed),
        style: FilledButton.styleFrom(
          enableFeedback: false,
          minimumSize: Size(0, large ? 56 : 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
          backgroundColor: bg,
          foregroundColor: fg,
          disabledBackgroundColor: c.fill,
          disabledForegroundColor: c.ink3,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
          textStyle: TextStyle(fontSize: large ? 17 : 15.5, fontWeight: FontWeight.w700),
        ),
        child: Text(label, textAlign: TextAlign.center),
      ),
    );
  }
}

/// A text button: the word alone, in tint.
class QuietButton extends StatelessWidget {
  const QuietButton({super.key, required this.label, required this.onPressed, this.padding, this.muted = false});

  final String label;
  final VoidCallback? onPressed;
  final EdgeInsetsGeometry? padding;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return TextButton(
      onPressed: withTap(onPressed),
      style: TextButton.styleFrom(
        enableFeedback: false,
        foregroundColor: muted ? c.ink2 : c.tint,
        minimumSize: const Size(44, 44),
        padding: padding ?? const EdgeInsets.symmetric(horizontal: 8),
        tapTargetSize: MaterialTapTargetSize.padded,
        alignment: Alignment.centerLeft,
        textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
      child: Text(label),
    );
  }
}

/// A round − or + beside a count.
class RoundButton extends StatelessWidget {
  const RoundButton({super.key, required this.symbol, required this.label, this.onPressed});

  final String symbol;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      button: true,
      enabled: onPressed != null,
      label: label,
      excludeSemantics: true,
      child: SizedBox(
        width: 44,
        height: 44,
        child: IconButton(
          onPressed: withTap(onPressed),
          enableFeedback: false,
          style: IconButton.styleFrom(backgroundColor: c.alt, disabledBackgroundColor: c.alt),
          icon: Text(
            symbol,
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.w600, color: onPressed == null ? c.ink3 : c.ink),
          ),
        ),
      ),
    );
  }
}

/// A heavy tabular figure that rolls when it changes.
class BigNumber extends StatelessWidget {
  const BigNumber(this.text, {super.key, this.size = 50, this.tint = true});

  final String text;
  final double size;
  final bool tint;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return AnimatedSwitcher(
      duration: motion(context, 260),
      transitionBuilder: (child, a) => FadeTransition(
        opacity: a,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.25), end: Offset.zero).animate(a),
          child: child,
        ),
      ),
      layoutBuilder: (current, previous) => Stack(alignment: Alignment.centerLeft, children: [...previous, ?current]),
      child: Text(
        text,
        key: ValueKey(text),
        style: DhikrlyType.number.copyWith(
          fontSize: size,
          color: tint ? c.tint : c.ink,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
  }
}

/// Grey on white, 20px corners, no shadow.
class GreyCard extends StatelessWidget {
  const GreyCard({super.key, required this.child, this.padding = const EdgeInsets.all(20)});

  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
    padding: padding,
    decoration: BoxDecoration(color: context.colors.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
    child: child,
  );
}

/// One choice in a row of options; tint when chosen.
class OptionChip extends StatelessWidget {
  const OptionChip({super.key, required this.label, required this.selected, required this.onTap});

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Semantics(
      inMutuallyExclusiveGroup: true,
      checked: selected,
      button: true,
      child: GestureDetector(
        onTap: withTap(onTap),
        child: AnimatedContainer(
          duration: motion(context),
          height: 44,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(color: selected ? c.tint : c.alt, borderRadius: BorderRadius.circular(22)),
          // As wide as its words: a chip in a Wrap sits beside the next one.
          child: Align(
            widthFactor: 1,
            child: Text(
              label,
              style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w500, color: selected ? c.onTint : c.ink),
            ),
          ),
        ),
      ),
    );
  }
}

/// An on/off switch in tint.
class Toggle extends StatelessWidget {
  const Toggle({super.key, required this.value, required this.onChanged});

  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Switch(
      value: value,
      onChanged: onChanged,
      activeTrackColor: c.tint,
      activeThumbColor: c.onTint,
      inactiveTrackColor: c.fill,
      inactiveThumbColor: c.bg,
      trackOutlineColor: WidgetStatePropertyAll(c.line2),
    );
  }
}
