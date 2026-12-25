import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

String _money(double v) {
  final whole = v.round() == v;
  final s = v.toStringAsFixed(whole ? 0 : 2);
  final parts = s.split('.');
  final int0 = parts[0].replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return parts.length > 1 ? '$int0.${parts[1]}' : int0;
}

/// The zakāt calculator, as app/zakat: what you own less what you owe now,
/// against the nisāb of silver or gold at the price you enter. Nothing here is
/// saved or sent.
class ZakatPage extends StatefulWidget {
  const ZakatPage({super.key});

  @override
  State<ZakatPage> createState() => _ZakatPageState();
}

class _ZakatPageState extends State<ZakatPage> {
  static const _assets = [
    'Cash and bank balances',
    'Gold, at today’s value',
    'Silver, at today’s value',
    'Investments and shares',
    'Business goods for sale',
    'Money owed to you',
  ];
  final _fields = {for (final a in _assets) a: TextEditingController()};
  final _debts = TextEditingController();
  final _price = TextEditingController();
  bool _silver = true;
  bool _lunar = true;

  @override
  void dispose() {
    for (final t in [..._fields.values, _debts, _price]) {
      t.dispose();
    }
    super.dispose();
  }

  double _n(TextEditingController t) => double.tryParse(t.text.replaceAll(',', '').trim()) ?? 0;

  Widget _field(String label, TextEditingController t, {String? hint}) {
    final c = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 6, DhikrlyTokens.gutter, 6),
      child: TextField(
        controller: t,
        keyboardType: const TextInputType.numberWithOptions(decimal: true),
        inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.,]'))],
        onChanged: (_) => setState(() {}),
        decoration: InputDecoration(
          labelText: label,
          hintText: hint ?? '0',
          filled: true,
          fillColor: c.alt,
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
            borderSide: BorderSide.none,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final assets = _fields.values.fold(0.0, (n, t) => n + _n(t));
    final r = zakatFor(assets: assets, debts: _n(_debts), pricePerGram: _n(_price), silver: _silver, lunar: _lunar);
    final hasPrice = _n(_price) > 0;
    return SubPage(
      title: 'Zakāt',
      subtitle: 'Check your wealth against the nisāb',
      children: [
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                !hasPrice ? 'Enter today’s price below' : (r.due ? 'Zakāt due' : 'Below the nisāb'),
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
              ),
              BigNumber(hasPrice ? _money(r.owed) : '…', size: 46),
              const SizedBox(height: 4),
              Text(
                hasPrice
                    ? 'Wealth ${_money(r.net)}. Nisāb ${_money(r.nisab)} '
                          '(${_silver ? silverNisabGrams : goldNisabGrams} g of ${_silver ? 'silver' : 'gold'}).'
                    : 'The nisāb depends on the price of ${_silver ? 'silver' : 'gold'} where you are today.',
                style: DhikrlyType.small.copyWith(color: c.ink2),
              ),
            ],
          ),
        ),
        const SectionHead('Nisāb'),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: DhikrlyTokens.gutter),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OptionChip(label: 'Silver', selected: _silver, onTap: () => setState(() => _silver = true)),
              OptionChip(label: 'Gold', selected: !_silver, onTap: () => setState(() => _silver = false)),
              OptionChip(label: 'Lunar year', selected: _lunar, onTap: () => setState(() => _lunar = true)),
              OptionChip(label: 'Solar year', selected: !_lunar, onTap: () => setState(() => _lunar = false)),
            ],
          ),
        ),
        _field('Price of ${_silver ? 'silver' : 'gold'} per gram, in your currency', _price, hint: 'Today’s price'),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 0, DhikrlyTokens.gutter, 0),
          child: Text(
            'Silver gives the lower nisāb, so more people are counted as able to give. Over a solar year the rate is '
            '2.577% instead of 2.5%.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
        const SectionHead('What you own'),
        for (final a in _assets) _field(a, _fields[a]!),
        const SectionHead('What you owe now'),
        _field('Debts due now', _debts),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 16, DhikrlyTokens.gutter, 0),
          child: Text(
            'A guide only. Nothing you type is saved or sent. Ask a scholar you trust about your own case.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
      ],
    );
  }
}
