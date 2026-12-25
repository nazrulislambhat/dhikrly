import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// ʿUmrah, as app/umrah: the steps in order with their duʿāʾ, and counters for
/// the seven circuits of ṭawāf and the seven laps of saʿī.
class UmrahPage extends StatefulWidget {
  const UmrahPage({super.key, required this.storage});

  final AppStorage storage;

  @override
  State<UmrahPage> createState() => _UmrahPageState();
}

class _UmrahPageState extends State<UmrahPage> {
  bool _sai = false;

  String get _key => _sai ? saiLapsKey : tawafCircuitKey;
  int get _count {
    final v = widget.storage.read(_key);
    return v is num ? v.toInt().clamp(0, 7) : 0;
  }

  void _set(int n) {
    widget.storage.write(_key, n.clamp(0, 7));
    n >= 7 ? AppFeedback.medium() : AppFeedback.light();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final n = _count;
    final where = _sai
        ? (n == 0 ? 'Begin at Ṣafā' : (n.isOdd ? 'You are at Marwah' : 'You are at Ṣafā'))
        : (n == 0 ? 'Begin at the Black Stone' : 'Back at the Black Stone');
    return SubPage(
      title: 'ʿUmrah',
      subtitle: 'The steps, their duʿāʾ, and a counter',
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 4, DhikrlyTokens.gutter, 8),
          child: Wrap(
            spacing: 8,
            children: [
              OptionChip(label: 'Ṭawāf', selected: !_sai, onTap: () => setState(() => _sai = false)),
              OptionChip(label: 'Saʿī', selected: _sai, onTap: () => setState(() => _sai = true)),
            ],
          ),
        ),
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                _sai ? 'Laps of saʿī' : 'Circuits of ṭawāf',
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
              ),
              BigNumber('$n of 7', size: 46),
              Text(
                n >= 7
                    ? (_sai ? 'Saʿī is complete. Now shave or trim.' : 'Ṭawāf is complete. Pray two rakʿahs.')
                    : where,
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
              const SizedBox(height: 14),
              BlockButton(
                label: n >= 7 ? 'Done' : (_sai ? 'Lap done' : 'Circuit done'),
                large: true,
                onPressed: n >= 7 ? null : () => _set(n + 1),
              ),
              Row(
                children: [
                  QuietButton(label: 'Undo', onPressed: n > 0 ? () => _set(n - 1) : null),
                  const Spacer(),
                  QuietButton(label: 'Start again', muted: true, onPressed: n > 0 ? () => _set(0) : null),
                ],
              ),
            ],
          ),
        ),
        _Dua(dua: _sai ? safaMarwahDua : tawafDuaYamani),
        const SectionHead('The Talbiyah'),
        _Dua(dua: talbiyah, showTitle: false),
        const SectionHead('Step by step'),
        for (final s in umrahSteps) _Step(step: s),
      ],
    );
  }
}

class _Dua extends StatelessWidget {
  const _Dua({required this.dua, this.showTitle = true});

  final UmrahDua dua;
  final bool showTitle;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (showTitle)
            Text(
              dua.title,
              style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
            ),
          const SizedBox(height: 8),
          Text(
            dua.arabic,
            textDirection: TextDirection.rtl,
            textAlign: TextAlign.right,
            locale: const Locale('ar'),
            style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 23, height: 1.9),
          ),
          const SizedBox(height: 6),
          Text(dua.transliteration, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
          const SizedBox(height: 4),
          Text(dua.meaning, style: DhikrlyType.body.copyWith(color: c.ink2, fontSize: 14.5, height: 1.55)),
          const SizedBox(height: 4),
          Text(dua.reference, style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
        ],
      ),
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({required this.step});

  final UmrahStep step;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 16),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: c.line)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32,
            height: 32,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: c.tintSoft, borderRadius: BorderRadius.circular(10)),
            child: Text(
              '${step.number}',
              style: TextStyle(color: c.tint, fontWeight: FontWeight.w800),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  step.title,
                  style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                ),
                Text(step.place, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13)),
                const SizedBox(height: 6),
                Text(step.description, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 14.5, height: 1.5)),
                if (step.arabic != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    step.arabic!,
                    textDirection: TextDirection.rtl,
                    textAlign: TextAlign.right,
                    locale: const Locale('ar'),
                    style: DhikrlyType.quran.copyWith(color: c.ink, fontSize: 21, height: 1.9),
                  ),
                  if (step.transliteration != null)
                    Text(step.transliteration!, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13.5)),
                  if (step.meaning != null)
                    Text(step.meaning!, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13.5)),
                ],
                if (step.warning != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    step.warning!,
                    style: DhikrlyType.small.copyWith(color: c.ink, fontSize: 13.5, fontWeight: FontWeight.w600),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
