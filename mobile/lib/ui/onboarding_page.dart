import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../auth/sign_in_page.dart';
import '../data/today_model.dart';
import '../services/place.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'dhikrly_mark.dart';
import 'widgets.dart';

const onboardedKey = 'dhikrly_onboarded_v1';

enum _Step { welcome, account, location, notifications }

/// The first time Dhikrly opens: sign in (or not), then the two permissions
/// the app needs, each explained before Android asks. Every step can be done
/// later from More.
class OnboardingPage extends StatefulWidget {
  const OnboardingPage({super.key, required this.session, required this.today, required this.onDone});

  final AppSession? session;
  final TodayModel today;
  final VoidCallback onDone;

  @override
  State<OnboardingPage> createState() => _OnboardingPageState();
}

class _OnboardingPageState extends State<OnboardingPage> {
  _Step _step = _Step.welcome;
  bool _busy = false;
  String? _error;
  final _query = TextEditingController();
  List<SalahLocation>? _results;

  @override
  void dispose() {
    _query.dispose();
    super.dispose();
  }

  void _go(_Step s) => setState(() {
    _step = s;
    _error = null;
    _busy = false;
  });

  void _afterWelcome() {
    final s = widget.session;
    _go(s == null || s.signedIn ? _Step.location : _Step.account);
  }

  Future<void> _signIn() async {
    final s = widget.session;
    if (s == null) return _go(_Step.location);
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => SignInPage(session: s)));
    if (mounted && s.signedIn) _go(_Step.location);
  }

  Future<void> _locate() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      widget.today.setLocation(await locateMe());
      if (mounted) _go(_Step.notifications);
    } on PlaceError catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      if (mounted) setState(() => _error = 'Couldn’t find your location. Search for your city instead.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _search() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final r = await searchPlaces(_query.text);
      setState(() {
        _results = r;
        if (r.isEmpty) _error = 'No place matches that. Try the city’s name in English.';
      });
    } catch (_) {
      setState(() => _error = 'Couldn’t search places just now. Try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _turnOnChimes() async {
    setState(() => _busy = true);
    final allowed = await widget.today.reminders.askPermission();
    if (allowed) {
      for (final p in PrayerName.values) {
        widget.today.setPrayerAlert(p, true);
      }
    }
    widget.onDone();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final (title, body) = switch (_step) {
      _Step.welcome => (
        'Welcome to Dhikrly',
        'Prayer times, the Qur’an, adhkār and the qibla, kept the same on your phone and on dhikrly.com.',
      ),
      _Step.account => (
        'Your account',
        'Sign in with the account you use on dhikrly.com and your prayers, adhkār and settings come across. You can also start without one.',
      ),
      _Step.location => (
        'Where are you?',
        'Prayer times and the qibla depend on where you are. Your location stays on this phone.',
      ),
      _Step.notifications => (
        'A chime at each prayer',
        'Dhikrly can play a gentle chime when each prayer begins, even with the app closed. Choose which prayers later in Reminders.',
      ),
    };
    final stepNo = _Step.values.indexOf(_step);
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 24, DhikrlyTokens.gutter, 32),
          children: [
            Row(
              children: [
                const DhikrlyMark(size: 40),
                const Spacer(),
                if (_step != _Step.welcome)
                  Semantics(
                    label: 'Step $stepNo of 3',
                    excludeSemantics: true,
                    child: Row(
                      children: [
                        for (var i = 1; i <= 3; i++)
                          AnimatedContainer(
                            duration: motion(context),
                            width: i == stepNo ? 22 : 8,
                            height: 8,
                            margin: const EdgeInsets.only(left: 6),
                            decoration: BoxDecoration(
                              color: i <= stepNo ? c.tint : c.fill,
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                      ],
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 48),
            AnimatedSwitcher(
              duration: motion(context, 240),
              child: Column(
                key: ValueKey(_step),
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    header: true,
                    child: Text(title, style: DhikrlyType.display.copyWith(color: c.ink, fontSize: 38, height: 1.05)),
                  ),
                  const SizedBox(height: 14),
                  Text(body, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 17, height: 1.5)),
                  const SizedBox(height: 32),
                  ..._actions(context),
                  if (_error != null) ...[
                    const SizedBox(height: 14),
                    Semantics(
                      liveRegion: true,
                      child: Text(_error!, style: DhikrlyType.small.copyWith(color: c.danger)),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  List<Widget> _actions(BuildContext context) {
    final c = context.colors;
    switch (_step) {
      case _Step.welcome:
        return [BlockButton(label: 'Get started', large: true, onPressed: _afterWelcome)];
      case _Step.account:
        return [
          BlockButton(label: 'Sign in or create an account', large: true, onPressed: _signIn),
          const SizedBox(height: 8),
          QuietButton(label: 'Start without an account', muted: true, onPressed: () => _go(_Step.location)),
        ];
      case _Step.location:
        return [
          BlockButton(label: _busy ? 'Finding you' : 'Use my location', large: true, onPressed: _busy ? null : _locate),
          const SizedBox(height: 20),
          TextField(
            controller: _query,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => _search(),
            decoration: InputDecoration(
              hintText: 'Or search for your city',
              filled: true,
              fillColor: c.alt,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
                borderSide: BorderSide.none,
              ),
            ),
          ),
          if (_results != null)
            for (final r in _results!)
              InkWell(
                enableFeedback: false,
                onTap: withTap(() {
                  widget.today.setLocation(r);
                  _go(_Step.notifications);
                }),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 56),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: c.line)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        r.city,
                        style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                      ),
                      if (r.country.isNotEmpty) Text(r.country, style: DhikrlyType.small.copyWith(color: c.ink2)),
                    ],
                  ),
                ),
              ),
          const SizedBox(height: 8),
          QuietButton(
            label: 'Not now, use ${widget.today.location.city}',
            muted: true,
            onPressed: () => _go(_Step.notifications),
          ),
        ];
      case _Step.notifications:
        return [
          BlockButton(label: 'Turn on prayer chimes', large: true, onPressed: _busy ? null : _turnOnChimes),
          const SizedBox(height: 8),
          QuietButton(label: 'Not now', muted: true, onPressed: widget.onDone),
        ];
    }
  }
}
