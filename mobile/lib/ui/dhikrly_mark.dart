import 'package:flutter/widgets.dart';

import '../theme/tokens.dart';

/// The Dhikrly mark at midday: the D is the sun, white on the day sky. The same
/// geometry as the web (components/ui/Logo.tsx): a 100-unit tile, the D from
/// (35, 20) to (35, 80) with a radius of 30, corners at 24%.
class DhikrlyMark extends StatelessWidget {
  const DhikrlyMark({super.key, this.size = 28, this.semanticLabel});

  final double size;

  /// Leave out when the mark sits beside the word Dhikrly.
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final mark = CustomPaint(size: Size.square(size), painter: const _MarkPainter());
    return semanticLabel == null
        ? ExcludeSemantics(child: mark)
        : Semantics(label: semanticLabel, image: true, child: mark);
  }
}

class _MarkPainter extends CustomPainter {
  const _MarkPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final u = size.width / 100;
    final tile = RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(24 * u));
    canvas.drawRRect(tile, Paint()..color = LogoSky.day);
    final d = Path()
      ..moveTo(35 * u, 20 * u)
      ..arcToPoint(Offset(35 * u, 80 * u), radius: Radius.circular(30 * u))
      ..close();
    canvas.drawPath(d, Paint()..color = LogoSky.sunDay);
  }

  @override
  bool shouldRepaint(_MarkPainter oldDelegate) => false;
}

/// The wordmark: the mark stands in for the D, then "hikrly". Read as "Dhikrly".
class DhikrlyLogo extends StatelessWidget {
  const DhikrlyLogo({super.key, this.size = 24, this.color});

  /// Font size of "hikrly"; the mark scales with it.
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Dhikrly',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          DhikrlyMark(size: (size * 1.12).roundToDouble()),
          SizedBox(width: size * 0.1),
          Text(
            'hikrly',
            style: TextStyle(
              fontSize: size,
              height: 1,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.03 * size,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}
