import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';

import '../auth/session.dart';
import '../data/app_storage.dart';
import '../services/profile.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'dhikrly_icon.dart';
import 'settings_group.dart';
import 'widgets.dart';

/// The icons someone can pick instead of a photo.
const avatarIcons = [
  DhikrlyIconName.kaaba,
  DhikrlyIconName.crescent,
  DhikrlyIconName.masjid,
  DhikrlyIconName.book,
  DhikrlyIconName.beads,
  DhikrlyIconName.leaf,
  DhikrlyIconName.fajr,
  DhikrlyIconName.night,
];

/// The Google photo, when signed in with Google.
String? googlePhoto(AppSession? session) {
  final meta = session?.user?.userMetadata ?? const {};
  final url = meta['avatar_url'] ?? meta['picture'];
  return url is String && url.startsWith('http') ? url : null;
}

/// The account's picture: an uploaded photo, the Google photo, a chosen icon,
/// or the first letter of the name.
class ProfileAvatar extends StatelessWidget {
  const ProfileAvatar({super.key, required this.storage, this.session, this.size = 48, this.fallback = '?'});

  final AppStorage storage;
  final AppSession? session;
  final double size;
  final String fallback;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return ValueListenableBuilder<int>(
      valueListenable: Profile.changed,
      builder: (context, _, _) {
        final p = Profile.of(storage);
        final url = p.avatarUrl ?? (p.avatarIcon == null ? googlePhoto(session) : null);
        final radius = BorderRadius.circular(size * 0.3);
        Widget letter() => Container(
          color: c.tint,
          alignment: Alignment.center,
          child: Text(
            fallback,
            style: TextStyle(color: c.onTint, fontSize: size * 0.42, fontWeight: FontWeight.w700),
          ),
        );
        Widget child;
        if (url != null && url.startsWith('data:image')) {
          try {
            child = Image.memory(base64Decode(url.substring(url.indexOf(',') + 1)), fit: BoxFit.cover);
          } catch (_) {
            child = letter();
          }
        } else if (url != null) {
          child = Image.network(url, fit: BoxFit.cover, errorBuilder: (_, _, _) => letter());
        } else if (p.avatarIcon != null) {
          final name = DhikrlyIconName.values.where((n) => n.name == p.avatarIcon).firstOrNull;
          child = name == null
              ? letter()
              : Container(
                  color: c.tint,
                  alignment: Alignment.center,
                  child: DhikrlyIcon(name, color: c.onTint, size: size * 0.55),
                );
        } else {
          child = letter();
        }
        return ExcludeSemantics(
          child: ClipRRect(
            borderRadius: radius,
            child: SizedBox(width: size, height: size, child: child),
          ),
        );
      },
    );
  }
}

/// Profile: picture, name, niyyah, madhhab, Hijri adjustment, daily goals and
/// the clock, the same as Settings on dhikrly.com.
class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key, required this.storage, this.session});

  final AppStorage storage;
  final AppSession? session;

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  late Profile _p = Profile.of(widget.storage);
  late final _name = TextEditingController(text: _p.displayName);
  late final _niyyah = TextEditingController(text: _p.niyyah);
  String? _note;

  @override
  void dispose() {
    _name.dispose();
    _niyyah.dispose();
    super.dispose();
  }

  void _save(Map<String, Object?> fields) {
    Profile.save(widget.storage, fields);
    setState(() => _p = Profile.of(widget.storage));
  }

  Future<void> _pickPhoto() async {
    try {
      final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1024, maxHeight: 1024);
      if (file == null) return;
      final decoded = img.decodeImage(await file.readAsBytes());
      if (decoded == null) {
        setState(() => _note = 'That file isn’t a picture Dhikrly can read. Try a JPG or PNG.');
        return;
      }
      // The website keeps a 256px JPEG as a data URL in the profile.
      final small = decoded.width >= decoded.height
          ? img.copyResize(decoded, width: decoded.width > 256 ? 256 : decoded.width)
          : img.copyResize(decoded, height: decoded.height > 256 ? 256 : decoded.height);
      final jpg = img.encodeJpg(small, quality: 85);
      _save({'avatarUrl': 'data:image/jpeg;base64,${base64Encode(jpg)}', 'avatarIcon': null});
      setState(() => _note = 'Profile photo updated.');
    } catch (e) {
      setState(() => _note = 'Couldn’t open the photo: $e');
    }
  }

  Future<void> _pictureSheet() async {
    final c = context.colors;
    final google = googlePhoto(widget.session);
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: c.bg,
      builder: (sheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('Profile picture', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              const SizedBox(height: 16),
              BlockButton(
                label: 'Choose a photo',
                onPressed: () {
                  Navigator.of(sheet).pop();
                  _pickPhoto();
                },
              ),
              if (google != null) ...[
                const SizedBox(height: 10),
                BlockButton(
                  label: 'Use my Google photo',
                  kind: ButtonKind.secondary,
                  onPressed: () {
                    Navigator.of(sheet).pop();
                    _save({'avatarUrl': null, 'avatarIcon': null});
                  },
                ),
              ],
              const SizedBox(height: 18),
              Text(
                'Or an icon',
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  for (final n in avatarIcons)
                    Semantics(
                      button: true,
                      label: '${n.name} icon',
                      child: GestureDetector(
                        onTap: withTap(() {
                          Navigator.of(sheet).pop();
                          _save({'avatarIcon': n.name, 'avatarUrl': null});
                        }),
                        child: Container(
                          width: 52,
                          height: 52,
                          decoration: BoxDecoration(
                            color: _p.avatarIcon == n.name ? c.tint : c.alt,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          alignment: Alignment.center,
                          child: DhikrlyIcon(n, color: _p.avatarIcon == n.name ? c.onTint : c.tint, size: 26),
                        ),
                      ),
                    ),
                ],
              ),
              if (_p.avatarUrl != null || _p.avatarIcon != null) ...[
                const SizedBox(height: 18),
                BlockButton(
                  label: 'Remove picture',
                  kind: ButtonKind.secondary,
                  onPressed: () {
                    Navigator.of(sheet).pop();
                    _save({'avatarUrl': null, 'avatarIcon': null});
                  },
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _field(String label, TextEditingController ctl, String hint, String key) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 16, 12),
      child: TextField(
        controller: ctl,
        textCapitalization: TextCapitalization.sentences,
        decoration: InputDecoration(
          labelText: label,
          hintText: hint,
          border: InputBorder.none,
          labelStyle: TextStyle(color: c.ink2),
        ),
        style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17),
        onChanged: (v) => Profile.save(widget.storage, {key: v.trim()}),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final user = widget.session?.user;
    final name = _p.displayName.isNotEmpty
        ? _p.displayName
        : ((user?.userMetadata?['full_name'] ?? user?.userMetadata?['name'] ?? user?.email ?? '') as String);
    return Scaffold(
      backgroundColor: c.bg,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 40),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 4, DhikrlyTokens.gutter, 0),
              child: Align(
                alignment: Alignment.centerLeft,
                child: QuietButton(label: 'Back', onPressed: () => Navigator.of(context).maybePop()),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 0),
              child: Column(
                children: [
                  ProfileAvatar(
                    storage: widget.storage,
                    session: widget.session,
                    size: 96,
                    fallback: name.isEmpty ? '?' : name.characters.first.toUpperCase(),
                  ),
                  const SizedBox(height: 10),
                  QuietButton(label: 'Change picture', onPressed: _pictureSheet),
                  if (_note != null)
                    Semantics(
                      liveRegion: true,
                      child: Text(_note!, style: DhikrlyType.small.copyWith(color: c.ink2)),
                    ),
                ],
              ),
            ),
            SettingsGroup(
              label: 'About you',
              children: [
                _field('Name', _name, 'Your name', 'displayName'),
                _field('Niyyah', _niyyah, 'Why you keep up your practice', 'niyyah'),
              ],
            ),
            SettingsGroup(
              label: 'Practice',
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Madhhab', style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                      const SizedBox(height: 12),
                      Segmented<String>(
                        choices: const [
                          ('Standard', 'Shāfiʿī and others'),
                          ('Hanafi', 'Ḥanafī'),
                          ('Jafari', 'Jaʿfarī'),
                        ],
                        value: _p.madhhab,
                        onChanged: (v) => _save({'madhhab': v}),
                      ),
                    ],
                  ),
                ),
                _Stepper(
                  title: 'Daily dhikr goal',
                  value: _p.dailyDhikrGoal,
                  step: 33,
                  min: 33,
                  max: 9999,
                  onChanged: (v) => _save({'dailyDhikrGoal': v}),
                ),
                _Stepper(
                  title: 'Daily Qurʾān goal',
                  unit: 'verses',
                  value: _p.dailyQuranGoal,
                  step: 5,
                  min: 1,
                  max: 604,
                  onChanged: (v) {
                    _save({'dailyQuranGoal': v});
                    widget.storage.write('quran_daily_goal_v1', v);
                  },
                ),
              ],
            ),
            SettingsGroup(
              label: 'Dates and times',
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Clock', style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                      const SizedBox(height: 12),
                      Segmented<String>(
                        choices: const [('12h', '12-hour'), ('24h', '24-hour')],
                        value: _p.clockFormat,
                        onChanged: (v) => _save({'clockFormat': v}),
                      ),
                    ],
                  ),
                ),
                _Stepper(
                  title: 'Hijri date',
                  value: _p.hijriOffset,
                  step: 1,
                  min: -2,
                  max: 2,
                  label: (v) => v == 0 ? 'As calculated' : '${v > 0 ? '+' : ''}$v ${v.abs() == 1 ? 'day' : 'days'}',
                  onChanged: (v) => _save({'hijriOffset': v}),
                ),
              ],
              note: 'Move the Hijri date a day or two if your local moon sighting differs.',
            ),
          ],
        ),
      ),
    );
  }
}

class _Stepper extends StatelessWidget {
  const _Stepper({
    required this.title,
    required this.value,
    required this.step,
    required this.min,
    required this.max,
    required this.onChanged,
    this.unit,
    this.label,
  });

  final String title;
  final int value;
  final int step;
  final int min;
  final int max;
  final ValueChanged<int> onChanged;
  final String? unit;
  final String Function(int)? label;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final text = label?.call(value) ?? '$value${unit == null ? '' : ' $unit'}';
    return Semantics(
      label: '$title, $text',
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 8, 8, 8),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 17)),
                  Text(text, style: DhikrlyType.small.copyWith(color: c.ink2)),
                ],
              ),
            ),
            QuietButton(label: 'Less', onPressed: value - step < min ? null : () => onChanged(value - step)),
            QuietButton(label: 'More', onPressed: value + step > max ? null : () => onChanged(value + step)),
          ],
        ),
      ),
    );
  }
}
