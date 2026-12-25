import 'package:dhikrly_core/sync.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../auth/sign_in_page.dart';

import '../theme/app_theme.dart';
import '../theme/appearance.dart';
import '../theme/tokens.dart';
import 'dhikrly_mark.dart';

/// More: settings and the rest. This build has Appearance: light, dark or match
/// device, and the accent colour, stored as on the web so they can sync.
class MorePage extends StatelessWidget {
  const MorePage({super.key, required this.appearance, this.session});

  final AppearanceController appearance;
  final AppSession? session;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final s = session;
    return ListenableBuilder(
      listenable: Listenable.merge([appearance, if (s != null) s]),
      builder: (context, _) => SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 120),
          children: [
            DhikrlyLogo(size: 24, color: c.ink),
            if (s != null) ...[
              const SizedBox(height: 28),
              _Account(session: s),
            ],
            const SizedBox(height: 28),
            Semantics(header: true, child: Text('Appearance', style: DhikrlyType.title.copyWith(color: c.ink))),
            const SizedBox(height: 20),
            Text('Theme', style: DhikrlyType.head.copyWith(color: c.ink2)),
            const SizedBox(height: 10),
            _ThemeChoices(appearance: appearance),
            const SizedBox(height: 28),
            Text('Colour', style: DhikrlyType.head.copyWith(color: c.ink2)),
            const SizedBox(height: 10),
            _AccentChoices(appearance: appearance),
          ],
        ),
      ),
    );
  }
}

class _ThemeChoices extends StatelessWidget {
  const _ThemeChoices({required this.appearance});

  final AppearanceController appearance;

  static const _choices = [
    (AppearanceMode.light, 'Light'),
    (AppearanceMode.dark, 'Dark'),
    (AppearanceMode.system, 'Match device'),
  ];

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Row(
      children: [
        for (final (mode, label) in _choices) ...[
          Expanded(
            child: Semantics(
              inMutuallyExclusiveGroup: true,
              checked: appearance.mode == mode,
              button: true,
              label: label,
              excludeSemantics: true,
              child: GestureDetector(
                onTap: () => appearance.setMode(mode),
                child: Container(
                  height: 48,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: appearance.mode == mode ? c.tintSoft : c.alt,
                    borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                    border: Border.all(
                      color: appearance.mode == mode ? c.tint : const Color(0x00000000),
                      width: 2,
                    ),
                  ),
                  child: Text(
                    label,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: appearance.mode == mode ? c.tint : c.ink,
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (mode != AppearanceMode.system) const SizedBox(width: 10),
        ],
      ],
    );
  }
}

class _AccentChoices extends StatelessWidget {
  const _AccentChoices({required this.appearance});

  final AppearanceController appearance;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [
        for (final a in dhikrlyAccents)
          Semantics(
            inMutuallyExclusiveGroup: true,
            checked: appearance.accentId == a.id,
            button: true,
            label: a.id == defaultAccentId ? '${a.label} (default)' : a.label,
            excludeSemantics: true,
            child: GestureDetector(
              onTap: () => appearance.setAccent(a.id),
              child: Container(
                width: 48,
                height: 48,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: appearance.accentId == a.id ? c.ink : const Color(0x00000000),
                    width: 2.5,
                  ),
                ),
                child: DecoratedBox(
                  decoration: BoxDecoration(color: dark ? a.dark : a.light, shape: BoxShape.circle),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Signed out: an invitation to sign in. Signed in: who, whether it's synced,
/// and sign out.
class _Account extends StatelessWidget {
  const _Account({required this.session});

  final AppSession session;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final user = session.user;
    final status = switch (session.syncState?.status) {
      SyncStatus.syncing => 'Syncing',
      SyncStatus.offline => 'Offline. Changes are saved on this phone and sync when you’re back online.',
      SyncStatus.error => 'Couldn’t sync just now. Dhikrly will try again.',
      _ => 'Synced with your account',
    };
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(color: c.alt, borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Semantics(header: true, child: Text('Account', style: DhikrlyType.head.copyWith(color: c.ink2))),
          const SizedBox(height: 8),
          if (user == null) ...[
            Text('Sign in to keep your prayers, adhkār and settings the same here and on dhikrly.com.',
                style: DhikrlyType.body.copyWith(color: c.ink)),
            const SizedBox(height: 14),
            SizedBox(
              height: 48,
              child: FilledButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => SignInPage(session: session))),
                style: FilledButton.styleFrom(
                  backgroundColor: c.tint,
                  foregroundColor: c.onTint,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton)),
                ),
                child: const Text('Sign in', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
          ] else ...[
            Text(user.email ?? 'Signed in', style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600)),
            const SizedBox(height: 4),
            Semantics(liveRegion: true, child: Text(status, style: DhikrlyType.small.copyWith(color: c.ink2))),
            const SizedBox(height: 10),
            Row(
              children: [
                TextButton(
                  onPressed: session.syncNow,
                  style: TextButton.styleFrom(foregroundColor: c.tint, minimumSize: const Size(44, 44)),
                  child: const Text('Sync now', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: session.signOut,
                  style: TextButton.styleFrom(foregroundColor: c.ink2, minimumSize: const Size(44, 44)),
                  child: const Text('Sign out', style: TextStyle(fontWeight: FontWeight.w600)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
