import 'dart:async';
import 'dart:math' as math;

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_compass/flutter_compass.dart';

import '../data/today_model.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'prayer_settings_page.dart';
import 'widgets.dart';

String _thousands(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

/// Qibla: the bearing to the Kaaba from the saved city, and a dial that turns
/// with the phone's compass so the qibla mark points the way, as app/qibla.
class QiblaPage extends StatefulWidget {
  const QiblaPage({super.key, required this.model});

  final TodayModel model;

  @override
  State<QiblaPage> createState() => _QiblaPageState();
}

class _QiblaPageState extends State<QiblaPage> {
  StreamSubscription<CompassEvent>? _sub;
  double? _heading;
  bool _aligned = false;

  @override
  void initState() {
    super.initState();
    final events = FlutterCompass.events;
    _sub = events?.listen((e) {
      final h = e.heading;
      if (h == null || !mounted) return;
      final heading = (h + 360) % 360;
      final loc = widget.model.location;
      final bearing = calculateQiblaBearing(loc.lat, loc.lng);
      final aligned = qiblaInstruction(bearing, heading) == 'You are facing the qibla.';
      if (aligned && !_aligned) HapticFeedback.mediumImpact();
      setState(() {
        _heading = heading;
        _aligned = aligned;
      });
    });
  }

  @override
  void dispose() {
    unawaited(_sub?.cancel());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.model,
      builder: (context, _) {
        final c = context.colors;
        final loc = widget.model.location;
        final bearing = calculateQiblaBearing(loc.lat, loc.lng);
        final distance = calculateDistanceToKaaba(loc.lat, loc.lng);
        final heading = _heading;
        final instruction = qiblaInstruction(bearing, heading);
        return SubPage(
          title: 'Qibla',
          subtitle: '${loc.city.isEmpty ? 'Here' : loc.city} to Makkah, ${_thousands(distance.km)} km',
          children: [
            Center(
              child: Semantics(
                label: 'Qibla bearing ${bearing.round()} degrees from north',
                excludeSemantics: true,
                child: BigNumber('${bearing.round()}°', size: 60),
              ),
            ),
            const SizedBox(height: 12),
            Center(
              child: ExcludeSemantics(
                child: SizedBox(
                  width: 300,
                  height: 300,
                  child: TweenAnimationBuilder<double>(
                    // The dial turns so north on it points north on the ground.
                    tween: Tween(end: -(heading ?? 0) * math.pi / 180),
                    duration: motion(context, 120),
                    builder: (context, angle, _) => CustomPaint(
                      painter: _Dial(
                        angle: angle,
                        bearing: bearing,
                        disc: c.alt,
                        ink: c.ink,
                        faint: c.ink3,
                        tint: c.tint,
                        aligned: _aligned,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Semantics(
              liveRegion: true,
              child: Text(
                instruction,
                textAlign: TextAlign.center,
                style: DhikrlyType.title.copyWith(color: _aligned ? c.tint : c.ink, fontSize: 22),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
              child: Text(
                heading == null
                    ? 'This phone has no compass, or it is off. Use the bearing with a compass, or the sun.'
                    : 'Hold the phone flat, away from metal and magnets. If the dial wanders, move it in a figure of eight.',
                textAlign: TextAlign.center,
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ),
            const SizedBox(height: 12),
            RowTile(
              title: 'Location',
              sub: widget.model.guessed ? 'A guess from your time zone' : 'Saved on this phone',
              detail: loc.city.isEmpty ? 'Your location' : loc.city,
              onTap: () =>
                  Navigator.of(context)
                      .push(MaterialPageRoute<void>(builder: (_) => PrayerSettingsPage(model: widget.model))),
            ),
          ],
        );
      },
    );
  }
}

class _Dial extends CustomPainter {
  const _Dial({
    required this.angle,
    required this.bearing,
    required this.disc,
    required this.ink,
    required this.faint,
    required this.tint,
    required this.aligned,
  });

  final double angle;
  final double bearing;
  final Color disc;
  final Color ink;
  final Color faint;
  final Color tint;
  final bool aligned;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.width / 2;
    canvas.drawCircle(c, r, Paint()..color = disc);
    canvas.save();
    canvas.translate(c.dx, c.dy);
    canvas.rotate(angle);
    final tick = Paint()..strokeCap = StrokeCap.round;
    for (var a = 0; a < 360; a += 5) {
      final big = a % 90 == 0, mid = a % 10 == 0;
      final rad = a * math.pi / 180;
      final r1 = r * 0.88, r2 = big ? r * 0.75 : (mid ? r * 0.8 : r * 0.83);
      tick
        ..color = big ? ink : faint
        ..strokeWidth = big ? 2.5 : 1.2;
      canvas.drawLine(
        Offset(math.sin(rad) * r1, -math.cos(rad) * r1),
        Offset(math.sin(rad) * r2, -math.cos(rad) * r2),
        tick,
      );
    }
    for (final (deg, label) in const [(0, 'N'), (90, 'E'), (180, 'S'), (270, 'W')]) {
      final rad = deg * math.pi / 180;
      final tp = TextPainter(
        text: TextSpan(
          text: label,
          style: TextStyle(color: ink, fontSize: 15, fontWeight: FontWeight.w700),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(math.sin(rad) * r * 0.62 - tp.width / 2, -math.cos(rad) * r * 0.62 - tp.height / 2));
    }
    // The qibla: a line from the centre and a tile at its end.
    final q = bearing * math.pi / 180;
    final end = Offset(math.sin(q) * r * 0.7, -math.cos(q) * r * 0.7);
    canvas.drawLine(
      Offset.zero,
      end,
      Paint()
        ..color = tint
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromCenter(center: end, width: 26, height: 26), const Radius.circular(8)),
      Paint()..color = tint,
    );
    canvas.restore();
    canvas.drawCircle(c, 6, Paint()..color = ink);
    // The phone's own direction: a fixed mark at the top of the dial.
    canvas.drawLine(
      Offset(c.dx, c.dy - r),
      Offset(c.dx, c.dy - r + 18),
      Paint()
        ..color = aligned ? tint : ink
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_Dial old) =>
      old.angle != angle || old.bearing != bearing || old.aligned != aligned || old.ink != ink || old.tint != tint;
}
