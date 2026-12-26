import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../data/today_model.dart';
import '../services/updater.dart';
import '../theme/app_theme.dart';
import '../theme/appearance.dart';
import 'dhikr_page.dart';
import 'dhikrly_icon.dart';
import 'prayer_page.dart';
import 'more_page.dart';
import 'placeholder_page.dart';
import 'quran_page.dart';
import 'update_sheet.dart';
import 'today_page.dart';
import 'widgets.dart';

/// The app's frame: one floating pill at the bottom, as on the web (Today,
/// Qur'an, Dhikr, More). Pages keep their place when you switch between them.
class Shell extends StatefulWidget {
  const Shell({super.key, required this.appearance, this.session, this.today, this.updater});

  final AppearanceController appearance;
  final AppSession? session;
  final TodayModel? today;
  final Updater? updater;

  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _index = 0;

  static const _labels = ['Today', 'Prayer', 'Qur’an', 'Dhikr', 'More'];
  static const _icons = [
    DhikrlyIconName.today,
    DhikrlyIconName.mat,
    DhikrlyIconName.book,
    DhikrlyIconName.beads,
    DhikrlyIconName.more,
  ];

  @override
  Widget build(BuildContext context) {
    final pages = <Widget>[
      if (widget.today case final t?)
        TodayPage(model: t, applied: widget.session?.applied, onTab: (i) => setState(() => _index = i))
      else
        const PlaceholderPage(title: 'Today'),
      if (widget.today case final t?)
        PrayerPage(model: t, applied: widget.session?.applied)
      else
        const PlaceholderPage(title: 'Prayer'),
      if (widget.today case final t?)
        QuranPage(storage: t.storage, applied: widget.session?.applied)
      else
        const PlaceholderPage(title: 'Qur’an'),
      if (widget.today case final t?)
        DhikrPage(storage: t.storage, applied: widget.session?.applied)
      else
        const PlaceholderPage(title: 'Dhikr'),
      MorePage(appearance: widget.appearance, session: widget.session, today: widget.today, updater: widget.updater),
    ];
    // Back from another tab goes to Today first, as Android apps with tabs do;
    // from Today it leaves the app.
    return PopScope(
      canPop: _index == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) setState(() => _index = 0);
      },
      child: Scaffold(
        body: Stack(
          children: [
            Positioned.fill(
              child: IndexedStack(index: _index, children: pages),
            ),
            if (widget.updater case final u?)
              Positioned(
                left: 16,
                right: 16,
                bottom: 24 + 60 + 12 + MediaQuery.paddingOf(context).bottom,
                child: UpdateBanner(updater: u),
              ),
            Positioned(
              left: 24,
              right: 24,
              bottom: 24 + MediaQuery.paddingOf(context).bottom,
              child: _Pill(labels: _labels, icons: _icons, index: _index, onSelect: (i) => setState(() => _index = i)),
            ),
          ],
        ),
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.labels, required this.icons, required this.index, required this.onSelect});

  final List<String> labels;
  final List<DhikrlyIconName> icons;
  final int index;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    // The bar is ink in light and a raised grey in dark, as in the plan.
    final bar = Theme.of(context).brightness == Brightness.dark ? c.fill : c.ink;
    final onBar = Theme.of(context).brightness == Brightness.dark ? c.ink : c.bg;
    return Semantics(
      container: true,
      label: 'Main',
      child: Container(
        height: 64,
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(color: bar, borderRadius: BorderRadius.circular(30)),
        child: Row(
          children: [
            for (var i = 0; i < labels.length; i++)
              Expanded(
                child: Semantics(
                  button: true,
                  selected: i == index,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: withTap(() => onSelect(i)),
                    child: AnimatedContainer(
                      duration: MediaQuery.disableAnimationsOf(context)
                          ? Duration.zero
                          : const Duration(milliseconds: 200),
                      curve: Curves.easeOut,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: i == index ? onBar : const Color(0x00000000),
                        borderRadius: BorderRadius.circular(25),
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          DhikrlyIcon(icons[i], color: i == index ? bar : onBar, size: 20),
                          const SizedBox(height: 2),
                          Text(
                            labels[i],
                            maxLines: 1,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: i == index ? bar : onBar,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
