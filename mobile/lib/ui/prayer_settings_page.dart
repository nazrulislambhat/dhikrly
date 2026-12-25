import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../services/place.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Where you are and how prayer times are worked out. Kept on this phone, as
/// the website keeps them per browser (salah_settings_v1).
class PrayerSettingsPage extends StatefulWidget {
  const PrayerSettingsPage({super.key, required this.model});

  final TodayModel model;

  @override
  State<PrayerSettingsPage> createState() => _PrayerSettingsPageState();
}

class _PrayerSettingsPageState extends State<PrayerSettingsPage> {
  bool _busy = false;
  String? _error;
  final _query = TextEditingController();
  List<SalahLocation>? _results;
  bool _searching = false;

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  Future<void> _search() async {
    setState(() {
      _searching = true;
      _error = null;
    });
    try {
      final r = await searchPlaces(_query.text);
      setState(() => _results = r);
      if (r.isEmpty) setState(() => _error = 'No place matches that. Try the city’s name in English.');
    } on PlaceError catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = 'Couldn’t search places just now. Try again.');
    } finally {
      if (mounted) setState(() => _searching = false);
    }
  }

  void _choose(SalahLocation l) {
    widget.model.setLocation(l);
    setState(() {
      _results = null;
      _query.clear();
    });
    FocusScope.of(context).unfocus();
  }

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
                  const SizedBox(height: 12),
                  TextField(
                    controller: _query,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => _search(),
                    decoration: InputDecoration(
                      hintText: 'Or search for your city',
                      filled: true,
                      fillColor: c.alt,
                      suffixIcon: _searching
                          ? const Padding(
                              padding: EdgeInsets.all(14),
                              child: CircularProgressIndicator.adaptive(strokeWidth: 2),
                            )
                          : null,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                        borderSide: BorderSide.none,
                      ),
                    ),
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
            if (_results != null)
              for (final r in _results!)
                RowTile(
                  title: r.city,
                  sub: r.country,
                  detail: '${r.lat.toStringAsFixed(2)}, ${r.lng.toStringAsFixed(2)}',
                  onTap: () => _choose(r),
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
