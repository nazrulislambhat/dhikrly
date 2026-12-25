import 'package:flutter/material.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';

/// A page that later stages fill in.
class PlaceholderPage extends StatelessWidget {
  const PlaceholderPage({super.key, required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 24, DhikrlyTokens.gutter, 0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              header: true,
              child: Text(title, style: DhikrlyType.title.copyWith(color: c.ink)),
            ),
            const SizedBox(height: 8),
            Text('Coming in a later build.', style: DhikrlyType.body.copyWith(color: c.ink2)),
          ],
        ),
      ),
    );
  }
}
