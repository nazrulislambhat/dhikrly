import 'dart:async';
import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:http/http.dart' as http;
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/config.dart';
import '../data/today_model.dart';
import '../services/place.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Masjids near you, from the website's own /api/masjids, so the providers
/// (MasjidNearMe, then OpenStreetMap's Overpass and Nominatim), the filter,
/// the de-duplication and the order are exactly the website's.
class MasjidsPage extends StatefulWidget {
  const MasjidsPage({super.key, required this.model});

  final TodayModel model;

  @override
  State<MasjidsPage> createState() => _MasjidsPageState();
}

class _MasjidsPageState extends State<MasjidsPage> {
  List<Masjid>? _masjids;
  List<PendingMasjid> _pending = const [];
  String? _reviewingId;
  num? _radiusKm;
  String? _error;
  bool _loading = false;
  bool _exact = false;
  bool _locating = false;
  String? _here;
  late double _lat = widget.model.location.lat;
  late double _lng = widget.model.location.lng;

  @override
  void initState() {
    super.initState();
    unawaited(_start());
  }

  /// Where the phone is, when it says quickly; otherwise the saved city.
  Future<void> _start() async {
    if (await _locate(quiet: true)) return;
    if (mounted) await _fetch();
  }

  String get _savedCity {
    final l = widget.model.location;
    return [l.city, l.country].where((s) => s.isNotEmpty).join(', ');
  }

  /// The place shown at the top: the named spot you are in, else the city.
  String get _placeName => _exact ? (_here ?? 'your location') : (_savedCity.isEmpty ? 'this spot' : _savedCity);

  Future<void> _fetch({bool refresh = false}) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await http
          .get(Uri.parse('${Config.webBase}/api/masjids?lat=$_lat&lng=$_lng&min=30${refresh ? '&refresh=1' : ''}'))
          .timeout(const Duration(seconds: 30));
      if (res.statusCode != 200) throw const FormatException('the search service did not answer');
      final r = masjidsFromApi(jsonDecode(res.body));
      if (r == null) throw const FormatException('the answer was not readable');
      setState(() {
        _masjids = r.masjids;
        _pending = r.pendingMasjids;
        _radiusKm = r.radiusKm;
        if (r.masjids.isEmpty)
          _error = 'No masjids found within ${r.radiusKm ?? 50} km of $_placeName. Try another city.';
      });
    } catch (e) {
      final why = e is FormatException ? e.message : 'no connection';
      setState(() {
        _masjids = const [];
        _pending = const [];
        _error = 'Couldn’t load nearby masjids ($why). Check your connection and try again.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String? get _accessToken =>
      Config.hasBackend ? Supabase.instance.client.auth.currentSession?.accessToken : null;

  Future<void> _votePending(PendingMasjid p, String vote) async {
    final token = _accessToken;
    if (token == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in from More to confirm nearby masjids.')),
      );
      return;
    }
    setState(() => _reviewingId = p.id);
    try {
      final res = await http
          .post(
            Uri.parse('${Config.webBase}/api/masjids/community/${p.id}/vote'),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer $token',
            },
            body: jsonEncode({
              'vote': vote,
              if (_exact) 'lat': _lat,
              if (_exact) 'lng': _lng,
            }),
          )
          .timeout(const Duration(seconds: 15));
      final body = jsonDecode(res.body) as Map;
      if (!mounted) return;
      if (res.statusCode != 200) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(body['error']?.toString() ?? 'Could not save your vote.')),
        );
        return;
      }
      final status = body['status']?.toString();
      final msg = status == 'approved'
          ? '${p.name} is confirmed and added to Dhikrly.'
          : status == 'rejected'
          ? '${p.name} has been removed from review.'
          : 'Thank you. Your response for ${p.name} has been recorded.';
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
      await _fetch(refresh: true);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not save your vote. Check your connection.')),
        );
      }
    } finally {
      if (mounted) setState(() => _reviewingId = null);
    }
  }

  Future<void> _openAddMasjid() async {
    final token = _accessToken;
    if (token == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in from More to add a masjid.')),
      );
      return;
    }
    final nameCtrl = TextEditingController();
    final addressCtrl = TextEditingController();
    String? formError;
    bool sending = false;
    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: context.colors.bg,
      builder: (sheet) => StatefulBuilder(
        builder: (sheet, setSheet) {
          final c = sheet.colors;
          return Padding(
            padding: EdgeInsets.fromLTRB(
              DhikrlyTokens.gutter,
              0,
              DhikrlyTokens.gutter,
              MediaQuery.viewInsetsOf(sheet).bottom + 24,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Add a masjid', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
                const SizedBox(height: 4),
                Text(
                  'Uses $_placeName (${_lat.toStringAsFixed(4)}, ${_lng.toStringAsFixed(4)}). '
                  'Once one more person nearby confirms it, it shows up for everyone.',
                  style: DhikrlyType.small.copyWith(color: c.ink2),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Masjid name'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: addressCtrl,
                  decoration: const InputDecoration(labelText: 'Area or landmark (optional)'),
                ),
                if (formError != null) ...[
                  const SizedBox(height: 10),
                  Text(formError!, style: DhikrlyType.small.copyWith(color: c.danger)),
                ],
                const SizedBox(height: 16),
                BlockButton(
                  label: sending ? 'Submitting' : 'Submit for review',
                  onPressed: sending
                      ? null
                      : () async {
                          final name = nameCtrl.text.trim();
                          if (name.length < 3) {
                            setSheet(() => formError = 'Enter the masjid name (at least 3 characters).');
                            return;
                          }
                          setSheet(() {
                            sending = true;
                            formError = null;
                          });
                          try {
                            final res = await http
                                .post(
                                  Uri.parse('${Config.webBase}/api/masjids/community'),
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': 'Bearer $token',
                                  },
                                  body: jsonEncode({
                                    'name': name,
                                    if (addressCtrl.text.trim().isNotEmpty) 'address': addressCtrl.text.trim(),
                                    'lat': _lat,
                                    'lng': _lng,
                                  }),
                                )
                                .timeout(const Duration(seconds: 15));
                            final body = jsonDecode(res.body) as Map;
                            if (res.statusCode == 201) {
                              if (sheet.mounted) Navigator.of(sheet).pop(true);
                            } else {
                              setSheet(() {
                                sending = false;
                                formError = body['error']?.toString() ?? 'Could not submit masjid.';
                              });
                            }
                          } catch (_) {
                            setSheet(() {
                              sending = false;
                              formError = 'Check your connection and try again.';
                            });
                          }
                        },
                ),
              ],
            ),
          );
        },
      ),
    );
    nameCtrl.dispose();
    addressCtrl.dispose();
    if (submitted == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Submitted for review. Once one more nearby person confirms it, it shows up for everyone.'),
        ),
      );
      await _fetch(refresh: true);
    }
  }

  /// Finds the phone, names the place, and searches around it. Returns false
  /// when the position couldn't be had; [quiet] keeps that out of sight.
  Future<bool> _locate({bool quiet = false}) async {
    setState(() {
      _locating = true;
      _loading = true;
      if (!quiet) _error = null;
    });
    try {
      final p = await exactPosition();
      if (!mounted) return true;
      setState(() {
        _lat = p.lat;
        _lng = p.lng;
        _exact = true;
        _here = null;
        _locating = false;
      });
      unawaited(
        nameOf(p.lat, p.lng).then((n) {
          if (mounted && _lat == p.lat && _lng == p.lng) setState(() => _here = n);
        }),
      );
      await _fetch();
      return true;
    } catch (e) {
      if (mounted) {
        setState(() {
          _locating = false;
          _loading = false;
          if (!quiet)
            _error = e is PlaceError ? e.message : 'Couldn’t find your location. Showing masjids near $_savedCity.';
        });
      }
      return false;
    }
  }

  void _useSavedCity() {
    setState(() {
      _exact = false;
      _here = null;
      _lat = widget.model.location.lat;
      _lng = widget.model.location.lng;
    });
    unawaited(_fetch());
  }

  Future<void> _logJamah(Masjid m) async {
    final model = widget.model;
    final suggested = model.prayer?.current ?? PrayerName.dhuhr;
    final picked = await showModalBottomSheet<PrayerName>(
      context: context,
      showDragHandle: true,
      backgroundColor: context.colors.bg,
      builder: (context) {
        final c = context.colors;
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Semantics(
                  header: true,
                  child: Text('Log Jamāʿah', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
                ),
                const SizedBox(height: 4),
                Text('Which prayer did you pray at ${m.name}?', style: DhikrlyType.small.copyWith(color: c.ink2)),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final p in PrayerName.values)
                      OptionChip(
                        label: prayerLabel(p, friday: model.isFridayNow),
                        selected: p == suggested,
                        onTap: () => Navigator.of(context).pop(p),
                      ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
    if (picked == null || !mounted) return;
    model.setJamah(picked);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Recorded ${prayerLabel(picked, friday: model.isFridayNow)} in Jamāʿah at ${m.name}.')),
    );
  }

  /// A masjid tapped on the map: its row, with the same actions.
  Future<void> _openOnMap(Masjid m, bool saved) => showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    backgroundColor: context.colors.bg,
    builder: (sheet) => SafeArea(
      child: _MasjidRow(
        index: (_masjids?.indexOf(m) ?? 0) + 1,
        masjid: m,
        saved: saved,
        onSave: () {
          _toggleSaved(m.id);
          Navigator.of(sheet).pop();
        },
        onDirections: () => launchUrl(
          m.directions(fromLat: _exact ? _lat : null, fromLng: _exact ? _lng : null),
          mode: LaunchMode.externalApplication,
        ),
        onJamah: () {
          Navigator.of(sheet).pop();
          _logJamah(m);
        },
      ),
    ),
  );

  void _toggleSaved(String id) {
    final s = widget.model.storage;
    s.write(favoriteMasjidsKey, toggleId(s.read(favoriteMasjidsKey), id));
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final list = _masjids;
    final saved = idsOf(widget.model.storage.read(favoriteMasjidsKey)).toSet();
    final ordered = list == null
        ? null
        : [...list.where((m) => saved.contains(m.id)), ...list.where((m) => !saved.contains(m.id))];
    return SubPage(
      title: 'Masjids',
      subtitle: list == null || list.isEmpty || _loading
          ? 'Near ${_exact ? 'you' : _placeName}'
          : '${list.length} within ${_radiusKm ?? 50} km',
      children: [
        RowTile(
          title: _locating ? 'Finding you' : _placeName,
          sub: _locating
              ? 'Asking the phone where you are'
              : _exact
              ? 'Your location now'
              : 'Your prayer-times city',
          semanticLabel: _locating ? 'Finding your location' : 'Showing masjids near $_placeName',
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 8),
          child: Row(
            children: [
              Expanded(
                child: BlockButton(
                  label: _locating
                      ? 'Finding you'
                      : _exact
                      ? (_savedCity.isEmpty ? 'Search again' : 'Use $_savedCity')
                      : 'Use my location',
                  kind: ButtonKind.secondary,
                  onPressed: _loading ? null : (_exact ? (_savedCity.isEmpty ? _fetch : _useSavedCity) : () => _locate()),
                ),
              ),
              const SizedBox(width: 8),
              QuietButton(label: 'Add a masjid', onPressed: _openAddMasjid),
            ],
          ),
        ),
        if (_pending.isNotEmpty) ...[
          const SectionHead('Help confirm nearby masjids'),
          for (final p in _pending)
            Container(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 14, DhikrlyTokens.gutter, 8),
              decoration: BoxDecoration(border: Border(bottom: BorderSide(color: c.line))),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(p.name, style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600)),
                  if (p.nameAr != null)
                    Text(p.nameAr!, textDirection: TextDirection.rtl, style: DhikrlyType.small.copyWith(color: c.ink2)),
                  Text(
                    '${p.address.isNotEmpty ? '${p.address}, ' : ''}${p.distanceText} straight line, '
                    '${p.confirmations} of ${p.neededConfirmations} confirmed',
                    style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
                  ),
                  Row(
                    children: [
                      QuietButton(
                        label: 'Yes, it’s here',
                        onPressed: _reviewingId == p.id ? null : () => _votePending(p, 'confirm'),
                        padding: EdgeInsets.zero,
                      ),
                      const SizedBox(width: 16),
                      QuietButton(
                        label: 'Not a masjid',
                        muted: true,
                        onPressed: _reviewingId == p.id ? null : () => _votePending(p, 'reject'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
        ],
        if (_error != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
            child: Semantics(
              liveRegion: true,
              child: Text(_error!, style: DhikrlyType.small.copyWith(color: c.ink2)),
            ),
          ),
        if (_loading && list == null)
          const Padding(
            padding: EdgeInsets.all(48),
            child: Center(child: CircularProgressIndicator.adaptive()),
          ),
        if (list != null && list.isNotEmpty)
          _MasjidMap(
            key: ValueKey('$_lat,$_lng,${list.length}'),
            centre: LatLng(_lat, _lng),
            masjids: list.take(20).toList(),
            exact: _exact,
            onOpen: (m) => _openOnMap(m, saved.contains(m.id)),
          ),
        if (ordered != null)
          for (final (i, m) in ordered.indexed)
            _MasjidRow(
              index: i + 1,
              masjid: m,
              saved: saved.contains(m.id),
              onSave: () => _toggleSaved(m.id),
              onDirections: () => launchUrl(
                m.directions(fromLat: _exact ? _lat : null, fromLng: _exact ? _lng : null),
                mode: LaunchMode.externalApplication,
              ),
              onJamah: () => _logJamah(m),
            ),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 24, DhikrlyTokens.gutter, 0),
          child: Text(
            'From MasjidNearMe and OpenStreetMap. Walking distances use OpenStreetMap paths where available, otherwise a straight line.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
      ],
    );
  }
}

class _MasjidRow extends StatelessWidget {
  const _MasjidRow({
    required this.index,
    required this.masjid,
    required this.saved,
    required this.onSave,
    required this.onDirections,
    required this.onJamah,
  });

  final int index;
  final Masjid masjid;
  final bool saved;
  final VoidCallback onSave;
  final VoidCallback onDirections;
  final VoidCallback onJamah;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final m = masjid;
    return Container(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 10),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      m.name,
                      style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                    ),
                    if (m.nameAr != null)
                      Text(
                        m.nameAr!,
                        textDirection: TextDirection.rtl,
                        style: DhikrlyType.small.copyWith(color: c.ink2),
                      ),
                    if (m.address.isNotEmpty)
                      Text(m.address, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Text(
                m.distanceText,
                style: DhikrlyType.body.copyWith(
                  color: index == 1 ? c.tint : c.ink,
                  fontWeight: FontWeight.w600,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            [
              if (m.cardinal.isNotEmpty) '${m.cardinal}, ${m.bearing}°' else '${m.bearing}°',
              'about ${m.walkMinutes} min walk',
              ...m.facilities,
            ].join('. '),
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
          Row(
            children: [
              QuietButton(label: 'Directions', onPressed: onDirections, padding: EdgeInsets.zero),
              const SizedBox(width: 16),
              QuietButton(label: 'Log Jamāʿah', onPressed: onJamah),
              const Spacer(),
              QuietButton(label: saved ? 'Saved' : 'Save', muted: !saved, onPressed: onSave),
            ],
          ),
        ],
      ),
    );
  }
}

/// The masjids around you on an OpenStreetMap map, numbered as in the list,
/// with you in the middle. Tap one for its directions.
class _MasjidMap extends StatelessWidget {
  const _MasjidMap({super.key, required this.centre, required this.masjids, required this.exact, required this.onOpen});

  final LatLng centre;
  final List<Masjid> masjids;
  final bool exact;
  final ValueChanged<Masjid> onOpen;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final points = [centre, for (final m in masjids) LatLng(m.lat, m.lng)];
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 12, DhikrlyTokens.gutter, 8),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusCard),
        child: SizedBox(
          height: 300,
          child: Semantics(
            label: 'Map of ${masjids.length} masjids near ${exact ? 'you' : 'your city'}',
            child: FlutterMap(
              options: MapOptions(
                initialCameraFit: CameraFit.coordinates(
                  coordinates: points,
                  padding: const EdgeInsets.all(36),
                  maxZoom: 16,
                ),
                interactionOptions: const InteractionOptions(flags: InteractiveFlag.all & ~InteractiveFlag.rotate),
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.stacknothing.dhikrly',
                ),
                MarkerLayer(
                  markers: [
                    Marker(
                      point: centre,
                      width: 20,
                      height: 20,
                      child: Container(
                        decoration: BoxDecoration(
                          color: c.ink,
                          shape: BoxShape.circle,
                          border: Border.all(color: const Color(0xFFFFFFFF), width: 3),
                        ),
                      ),
                    ),
                    for (final (i, m) in masjids.indexed)
                      Marker(
                        point: LatLng(m.lat, m.lng),
                        width: 34,
                        height: 34,
                        child: Semantics(
                          button: true,
                          label: '${i + 1}, ${m.name}, ${m.distanceText}',
                          excludeSemantics: true,
                          child: GestureDetector(
                            onTap: withTap(() => onOpen(m)),
                            child: Container(
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: c.tint,
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: const Color(0xFFFFFFFF), width: 2),
                              ),
                              child: Text(
                                '${i + 1}',
                                style: TextStyle(color: c.onTint, fontSize: 13, fontWeight: FontWeight.w800),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
                const RichAttributionWidget(
                  showFlutterMapAttribution: false,
                  attributions: [TextSourceAttribution('OpenStreetMap contributors')],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
