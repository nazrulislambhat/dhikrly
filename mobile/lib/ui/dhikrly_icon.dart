import 'package:flutter/widgets.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'dhikrly_icons.g.dart';

export 'dhikrly_icons.g.dart' show DhikrlyIconName;

/// One of the website's own icons (components/icons/DhikrlyIcon.tsx), drawn
/// in [color]. Decorative: the words beside it carry the meaning.
class DhikrlyIcon extends StatelessWidget {
  const DhikrlyIcon(this.name, {super.key, required this.color, this.size = 22});

  final DhikrlyIconName name;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SvgPicture.string(
      dhikrlyIconSvg[name]!,
      width: size,
      height: size,
      theme: SvgTheme(currentColor: color),
    ),
  );
}

/// A tool's icon on a quiet rounded tile, as ToolIcon on the website.
class ToolIcon extends StatelessWidget {
  const ToolIcon(this.name, {super.key, required this.background, required this.color, this.size = 40});

  final DhikrlyIconName name;
  final Color background;
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(size * 0.3)),
    alignment: Alignment.center,
    child: DhikrlyIcon(name, color: color, size: size * 0.55),
  );
}
