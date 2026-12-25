import 'dart:async';
import 'dart:convert';

import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:mobile_scanner/mobile_scanner.dart';

import '../core/config.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Halal check: scan a barcode or type one, or paste the ingredient list. The
/// product comes from the website's /api/halal and is checked against the same
/// additive list with the same words as app/halal.
class HalalPage extends StatefulWidget {
  const HalalPage({super.key});

  @override
  State<HalalPage> createState() => _HalalPageState();
}

class _HalalPageState extends State<HalalPage> {
  final _barcode = TextEditingController();
  final _ingredients = TextEditingController();
  HalalResult? _result;
  String? _error;
  bool _busy = false;
  bool _askIngredients = false;

  @override
  void dispose() {
    _barcode.dispose();
    _ingredients.dispose();
    super.dispose();
  }

  Future<void> _scan() async {
    final code = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => const _Scanner()));
    if (code == null || !mounted) return;
    _barcode.text = code;
    await _lookUp();
  }

  Future<void> _lookUp() async {
    final code = cleanBarcode(_barcode.text);
    if (code == null) {
      setState(() => _error = 'Enter the 8 to 14 digits under the barcode.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
      _result = null;
      _askIngredients = false;
    });
    try {
      final res = await http
          .get(Uri.parse('${Config.webBase}/api/halal?barcode=${Uri.encodeQueryComponent(code)}'))
          .timeout(const Duration(seconds: 20));
      final body = jsonDecode(res.body);
      if (res.statusCode != 200) {
        throw FormatException(
          body is Map && body['error'] is String ? body['error'] as String : 'Product lookup failed.',
        );
      }
      final r = halalFromApi(body, code);
      setState(() {
        _result = r;
        if (r == null) {
          _askIngredients = true;
          _error =
              'No product database has this barcode yet. Type or paste the ingredient list from the pack to check it.';
        }
      });
    } on FormatException catch (e) {
      setState(() => _error = e.message);
    } catch (_) {
      setState(() => _error = 'Couldn’t reach the product databases. Check your connection and try again.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _checkText() {
    if (_ingredients.text.trim().isEmpty) {
      setState(() => _error = 'Paste or type the ingredient list first.');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _error = null;
      _result = analyzeIngredients(ingredientsText: _ingredients.text, barcode: cleanBarcode(_barcode.text));
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    InputDecoration field(String hint) => InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: c.alt,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(DhikrlyTokens.radiusButton),
        borderSide: BorderSide.none,
      ),
    );
    return SubPage(
      title: 'Halal check',
      subtitle: 'Scan a product, or paste its ingredients',
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 8, DhikrlyTokens.gutter, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              BlockButton(label: 'Scan a barcode', large: true, onPressed: _busy ? null : _scan),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _barcode,
                      keyboardType: TextInputType.number,
                      textInputAction: TextInputAction.search,
                      onSubmitted: (_) => _lookUp(),
                      decoration: field('Or type the barcode number'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  BlockButton(label: 'Check', kind: ButtonKind.secondary, onPressed: _busy ? null : _lookUp),
                ],
              ),
              if (_busy)
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(child: CircularProgressIndicator.adaptive()),
                ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Semantics(
                  liveRegion: true,
                  child: Text(_error!, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 14)),
                ),
              ],
              const SizedBox(height: 20),
              Text(
                _askIngredients ? 'Ingredients from the pack' : 'Or check an ingredient list',
                style: DhikrlyType.head.copyWith(color: c.ink2, fontSize: 14),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _ingredients,
                minLines: 3,
                maxLines: 8,
                decoration: field('Sugar, wheat flour, emulsifier (E471)…'),
              ),
              const SizedBox(height: 10),
              Align(
                alignment: Alignment.centerLeft,
                child: BlockButton(label: 'Check ingredients', kind: ButtonKind.secondary, onPressed: _checkText),
              ),
            ],
          ),
        ),
        if (_result case final r?) _Result(result: r),
        Padding(
          padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 28, DhikrlyTokens.gutter, 0),
          child: Text(
            'A guide, not a certificate. Products come from Open Food Facts and UPCitemdb; additive rulings follow '
            'the majority positions noted with each one. When in doubt, look for a halal certificate or ask the maker.',
            style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5),
          ),
        ),
      ],
    );
  }
}

class _Result extends StatelessWidget {
  const _Result({required this.result});

  final HalalResult result;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final r = result;
    final (word, color) = switch (r.status) {
      'haram' => ('Not halal', c.danger),
      'mushbooh' => ('Doubtful', c.ink),
      _ => ('No problem found', c.tint),
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 24),
        GreyCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                [r.name, if (r.brand != null) r.brand!].join(', '),
                style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
              ),
              const SizedBox(height: 4),
              Semantics(
                liveRegion: true,
                child: Text(word, style: DhikrlyType.title.copyWith(color: color, fontSize: 30)),
              ),
              const SizedBox(height: 6),
              Text(r.summary, style: DhikrlyType.body.copyWith(color: c.ink, fontSize: 15, height: 1.5)),
            ],
          ),
        ),
        if (r.flagged.isNotEmpty) ...[
          const SectionHead('What we found'),
          for (final a in r.flagged)
            Container(
              padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 14, DhikrlyTokens.gutter, 14),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: c.line)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: StateTile(
                      state: switch (a.status) {
                        'haram' => TileState.missed,
                        'mushbooh' => TileState.next,
                        _ => TileState.done,
                      },
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${a.code}, ${a.name}',
                          style: DhikrlyType.body.copyWith(color: c.ink, fontWeight: FontWeight.w600),
                        ),
                        Text(a.source, style: DhikrlyType.small.copyWith(color: c.ink2)),
                        const SizedBox(height: 4),
                        Text(a.reason, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13.5)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
        ],
      ],
    );
  }
}

/// The camera, until it reads a barcode.
class _Scanner extends StatefulWidget {
  const _Scanner();

  @override
  State<_Scanner> createState() => _ScannerState();
}

class _ScannerState extends State<_Scanner> {
  final _controller = MobileScannerController(
    formats: const [BarcodeFormat.ean13, BarcodeFormat.ean8, BarcodeFormat.upcA, BarcodeFormat.upcE],
  );
  bool _done = false;

  @override
  void dispose() {
    unawaited(_controller.dispose());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF000000),
      body: Stack(
        children: [
          MobileScanner(
            controller: _controller,
            onDetect: (capture) {
              if (_done) return;
              final value = capture.barcodes.map((b) => b.rawValue).whereType<String>().firstOrNull;
              if (value == null || cleanBarcode(value) == null) return;
              _done = true;
              HapticFeedback.mediumImpact();
              Navigator.of(context).pop(value);
            },
            errorBuilder: (context, error) => Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text(
                  'The camera isn’t available. Allow Dhikrly to use it in Android settings, or type the number instead.',
                  textAlign: TextAlign.center,
                  style: DhikrlyType.body.copyWith(color: const Color(0xFFFFFFFF)),
                ),
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextButton(
                    onPressed: () => Navigator.of(context).pop(),
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFFFFFFFF),
                      minimumSize: const Size(44, 44),
                    ),
                    child: const Text('Cancel', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                  ),
                  const Spacer(),
                  Center(
                    child: Text(
                      'Point the camera at the barcode on the pack',
                      style: DhikrlyType.body.copyWith(color: const Color(0xFFFFFFFF)),
                    ),
                  ),
                  const SizedBox(height: 24),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
