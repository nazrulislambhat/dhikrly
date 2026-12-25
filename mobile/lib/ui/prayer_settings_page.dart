import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../services/place.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Where you are and how prayer times are worked out. Kept on this phone, as
/// the website keeps them per browser (salah_settings_v1). Choosing a city
/// from a list comes with a later build.
class PrayerSettingsPage extends StatefulWidget {
  const PrayerSettingsPage({super.key, required this.model});

  final TodayModel model;

  @override
  State<PrayerSettingsPage> createState() => _PrayerSettingsPageState();
}

class _PrayerSettingsPageState extends State<PrayerSettingsPage> {
  bool _busy = false;
  String? _error;

  Future<void> _locate() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      widget.model.setLocation(await locateMe());
    } on PlaceError catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = 'Couldn’t find your location. Try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.model;
    return ListenableBuilder(
      listenable: m,
      builder: (context, _) {
        final c = context.colors;
        final loc = m.location;
        final place = [loc.city, loc.country].where((s) => s.isNotEmpty).join(', ');
        return SubPage(
          title: 'Prayer times',
          subtitle: 'Worked out on this phone for where you are',
          children: [
            const SectionHead('Location'),
            RowTile(
              title: place.isEmpty ? 'Your location' : place,
              sub: m.guessed ? 'A guess from your time zone' : 'Saved on this phone',
              detail: '${loc.lat.toStringAsFixed(2)}, ${loc.lng.toStringAsFixed(2)}',
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  BlockButton(
                    label: _busy ? 'Finding you' : 'Use my location',
                    kind: m.guessed ? ButtonKind.primary : ButtonKind.secondary,
                    onPressed: _busy ? null : _locate,
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 10),
                    Semantics(
                      liveRegion: true,
                      child: Text(_error!, style: DhikrlyType.small.copyWith(color: c.danger)),
                    ),
                  ],
                ],
              ),
            ),
            const SectionHead('Calculation method'),
            for (final method in CalcMethod.values)
              RowTile(
                title: method.label,
                leading: StateTile(state: m.settings.method == method ? TileState.done : TileState.later, size: 22),
                semanticLabel: '${method.label}${m.settings.method == method ? ', chosen' : ''}',
                onTap: () => m.setMethod(method),
              ),
            const SectionHead('Asr'),
            for (final (asr, label, sub) in const [
              (AsrMethod.standard, 'Standard', 'Shāfiʿī, Mālikī and Ḥanbalī'),
              (AsrMethod.hanafi, 'Ḥanafī', 'Later, when a shadow is twice its length'),
            ])
              RowTile(
                title: label,
                sub: sub,
                leading: StateTile(state: m.settings.asrMethod == asr ? TileState.done : TileState.later, size: 22),
                semanticLabel: '$label${m.settings.asrMethod == asr ? ', chosen' : ''}',
                onTap: () => m.setAsrMethod(asr),
              ),
          ],
        );
      },
    );
  }
}
