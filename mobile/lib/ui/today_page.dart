import 'package:flutter/material.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';

/// Today: the sky at the top and the day's prayers below. This build draws the
/// frame only; prayer times arrive with the shared core in the next stage.
class TodayPage extends StatelessWidget {
  const TodayPage({super.key});

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return LayoutBuilder(
      builder: (context, box) {
        final skyHeight = box.maxHeight * 0.52;
        return Column(
          children: [
            Container(
              height: skyHeight,
              width: double.infinity,
              color: c.tint,
              child: SafeArea(
                bottom: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(24, 16, 24, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          'Today',
                          style: DhikrlyType.display.copyWith(color: c.onTint, fontSize: 64, letterSpacing: -2.8),
                        ),
                      ),
                      const Spacer(),
                      Align(
                        alignment: Alignment.centerRight,
                        child: ExcludeSemantics(
                          child: Container(
                            width: 92,
                            height: 92,
                            margin: const EdgeInsets.only(bottom: 40, right: 24),
                            decoration: const BoxDecoration(color: LogoSky.sunDay, shape: BoxShape.circle),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
                child: Align(
                  alignment: Alignment.topLeft,
                  child: Text(
                    'Prayer times come with the next build.',
                    style: DhikrlyType.body.copyWith(color: c.ink2),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
