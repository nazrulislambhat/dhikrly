import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/today_model.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

const _months = [
  'January', 'February', 'March', 'April', 'May', 'June', //
  'July', 'August', 'September', 'October', 'November', 'December',
];

String _thousands(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

/// Qaḍāʾ: prayers to make up, as app/qada on the website, and the same
/// numbers (dhikrly_qada_tracker_v1, synced).
class QadaPage extends StatelessWidget {
  const QadaPage({super.key, required this.model});

  final TodayModel model;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: model,
      builder: (context, _) {
        final c = context.colors;
        final s = model.qada;
        final left = s.remaining;
        final done = s.totalMadeUp;
        final base = s.totalInitial > left + done ? s.totalInitial : left + done;
        final pct = base > 0 ? (done / base).clamp(0.0, 1.0) : 0.0;
        final days = left > 0 ? (left / s.dailyTarget).ceil() : 0;
        final end = DateTime.now().add(Duration(days: days));
        final line = left == 0
            ? done > 0
                  ? 'All made up. ${_thousands(done)} prayed in total.'
                  : 'Nothing recorded. Add what you owe below, or estimate it from the years missed.'
            : 'At ${s.dailyTarget} a day you finish on ${end.day} ${_months[end.month - 1]} ${end.year}.';
        return Scaffold(
          body: SafeArea(
            child: ListView(
              padding: const EdgeInsets.only(bottom: 48),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: TopBar(
                        title: 'Qaḍāʾ',
                        subtitle: 'Prayers and fasts to make up',
                        onBack: () => Navigator.of(context).maybePop(),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(right: 12, top: 40),
                      child: QuietButton(label: 'Estimate', onPressed: () => _estimate(context)),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                GreyCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'To make up',
                        style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
                      ),
                      BigNumber(_thousands(left), size: 54),
                      const SizedBox(height: 6),
                      Text(line, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14.5)),
                      if (base > 0) ...[
                        const SizedBox(height: 16),
                        Semantics(
                          label: 'Made up so far',
                          value: '${(pct * 100).round()}%',
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(3),
                            child: LinearProgressIndicator(
                              value: pct,
                              minHeight: 6,
                              color: c.tint,
                              backgroundColor: c.fill,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SectionHead('Owed'),
                for (final p in QadaPrayer.values)
                  Container(
                    constraints: const BoxConstraints(minHeight: 60),
                    padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
                    decoration: BoxDecoration(
                      border: Border(bottom: BorderSide(color: c.line)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(p.label, style: DhikrlyType.body.copyWith(color: c.ink)),
                        ),
                        RoundButton(
                          symbol: '−',
                          label: 'Made up one ${p.label}',
                          onPressed: (s.owed[p] ?? 0) > 0 ? () => model.changeQada(s.change(p, -1)) : null,
                        ),
                        SizedBox(
                          width: 64,
                          child: Center(child: BigNumber('${s.owed[p] ?? 0}', size: 19, tint: false)),
                        ),
                        RoundButton(
                          symbol: '+',
                          label: 'Add one owed ${p.label}',
                          onPressed: () => model.changeQada(s.change(p, 1)),
                        ),
                      ],
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
                  child: Text('Tap minus each time you make one up.', style: DhikrlyType.small.copyWith(color: c.ink2)),
                ),
                const SectionHead('Fasts'),
                Container(
                  constraints: const BoxConstraints(minHeight: 60),
                  padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: c.line)),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text('Fasts owed', style: DhikrlyType.body.copyWith(color: c.ink)),
                      ),
                      RoundButton(
                        symbol: '−',
                        label: 'Made up one fast',
                        onPressed: s.fasts > 0 ? () => model.changeQada(s.changeFasts(-1)) : null,
                      ),
                      SizedBox(width: 64, child: Center(child: BigNumber('${s.fasts}', size: 19, tint: false))),
                      RoundButton(
                        symbol: '+',
                        label: 'Add one fast owed',
                        onPressed: () => model.changeQada(s.changeFasts(1)),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
                  child: Text(
                    'A day of Ramadan marked missed adds one here. Marking it fasted again takes it off.',
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                ),
                const SectionHead('Daily pace'),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final rate in const [1, 2, 5, 10])
                        OptionChip(
                          label: '$rate a day',
                          selected: s.dailyTarget == rate,
                          onTap: () => model.changeQada(s.withPace(rate)),
                        ),
                    ],
                  ),
                ),
                if (s.dailyTarget == 5)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 10, DhikrlyTokens.gutter, 0),
                    child: Text(
                      'One with each of the five daily prayers.',
                      style: DhikrlyType.small.copyWith(color: c.ink2),
                    ),
                  ),
                const SectionHead('Start again'),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'If the numbers above aren’t right, set them again from the years missed, or clear '
                        'everything and add what you owe by hand.',
                        style: DhikrlyType.small.copyWith(color: c.ink2),
                      ),
                      const SizedBox(height: 12),
                      BlockButton(
                        label: 'Estimate again',
                        kind: ButtonKind.secondary,
                        onPressed: () => _estimate(context),
                      ),
                      const SizedBox(height: 10),
                      BlockButton(
                        label: 'Reset Qaḍāʾ',
                        kind: ButtonKind.danger,
                        onPressed: left == 0 && done == 0 && s.totalInitial == 0 ? null : () => _reset(context),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 32, DhikrlyTokens.gutter, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '“Whoever forgets a prayer or sleeps through it, its expiation is to pray it when he remembers it.”',
                        style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Ṣaḥīḥ Muslim 684. Make-up prayers can be prayed at any time except sunrise, the sun at its '
                        'zenith and sunset.',
                        style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _reset(BuildContext context) async {
    final c = context.colors;
    final s = model.qada;
    final ok = await showModalBottomSheet<bool>(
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
              Semantics(
                header: true,
                child: Text('Reset Qaḍāʾ?', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
              ),
              const SizedBox(height: 6),
              Text(
                'This clears ${_thousands(s.remaining)} owed and ${_thousands(s.totalMadeUp)} made up, on every '
                'device signed in to your account. It can’t be undone.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
              const SizedBox(height: 20),
              BlockButton(
                label: 'Reset Qaḍāʾ',
                kind: ButtonKind.danger,
                onPressed: () => Navigator.of(sheet).pop(true),
              ),
              const SizedBox(height: 10),
              BlockButton(
                label: 'Keep the numbers',
                kind: ButtonKind.secondary,
                onPressed: () => Navigator.of(sheet).pop(false),
              ),
            ],
          ),
        ),
      ),
    );
    if (ok != true) return;
    model.changeQada(model.qada.reset());
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Qaḍāʾ is reset.')));
    }
  }

  Future<void> _estimate(BuildContext context) async {
    final result = await showModalBottomSheet<(int, int)>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: context.colors.bg,
      builder: (_) => const _EstimateSheet(),
    );
    if (result == null) return;
    model.changeQada(model.qada.estimate(years: result.$1, months: result.$2));
  }
}

/// How many years and months were missed; each of the six prayers is owed for
/// every day of them.
class _EstimateSheet extends StatefulWidget {
  const _EstimateSheet();

  @override
  State<_EstimateSheet> createState() => _EstimateSheetState();
}

class _EstimateSheetState extends State<_EstimateSheet> {
  int _years = 0;
  int _months = 0;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final days = _years * 365 + _months * 30;
    Widget stepper(String label, int value, int max, ValueChanged<int> set) => Container(
      constraints: const BoxConstraints(minHeight: 60),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: DhikrlyType.body.copyWith(color: c.ink)),
          ),
          RoundButton(
            symbol: '−',
            label: 'One fewer',
            onPressed: value > 0 ? () => setState(() => set(value - 1)) : null,
          ),
          SizedBox(width: 56, child: Center(child: BigNumber('$value', size: 19, tint: false))),
          RoundButton(
            symbol: '+',
            label: 'One more',
            onPressed: value < max ? () => setState(() => set(value + 1)) : null,
          ),
        ],
      ),
    );
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Semantics(
              header: true,
              child: Text('Estimate missed prayers', style: DhikrlyType.title.copyWith(color: c.ink, fontSize: 22)),
            ),
            const SizedBox(height: 6),
            Text(
              'Each of the five prayers and witr is owed for every day. This replaces the counts above.',
              style: DhikrlyType.small.copyWith(color: c.ink2),
            ),
            const SizedBox(height: 8),
            stepper('Years', _years, 80, (v) => _years = v),
            stepper('Months', _months, 11, (v) => _months = v),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: BlockButton(
                label: days > 0 ? 'Owe ${_thousands(days * 6)} prayers' : 'Choose years or months',
                onPressed: days > 0 ? () => Navigator.of(context).pop((_years, _months)) : null,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
