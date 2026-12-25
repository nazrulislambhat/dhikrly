// The website's halal check (lib/halalData.ts): an ingredient list and any
// additive tags, checked against the same additive list, with the same words.
// Barcodes are looked up by the website's /api/halal.

import 'more_data.dart';

/// `lookupAdditive`: by code (e471, 471) or by name.
AdditiveInfo? lookupAdditive(String query) {
  final clean = query.trim().toLowerCase().replaceAll(RegExp(r'[\s\-_]'), '');
  if (clean.isEmpty) return null;
  final direct = commonAdditives[clean];
  if (direct != null) return direct;
  if (RegExp(r'^\d+[a-z]?$').hasMatch(clean) && commonAdditives['e$clean'] != null) return commonAdditives['e$clean'];
  for (final item in commonAdditives.values) {
    final itemClean = item.name.toLowerCase();
    if (itemClean.contains(clean) || clean.contains(itemClean)) return item;
  }
  return null;
}

class HalalResult {
  const HalalResult({
    required this.barcode,
    required this.name,
    required this.brand,
    required this.imageUrl,
    required this.ingredientsText,
    required this.flagged,
    required this.status,
    required this.summary,
    required this.noIngredients,
  });

  final String barcode;
  final String name;
  final String? brand;
  final String? imageUrl;
  final String ingredientsText;
  final List<AdditiveInfo> flagged;

  /// halal, mushbooh or haram.
  final String status;
  final String summary;
  final bool noIngredients;
}

/// `analyzeIngredients`.
HalalResult analyzeIngredients({
  String? barcode,
  String? name,
  String? brand,
  String? imageUrl,
  String? ingredientsText,
  List<String> additiveTags = const [],
}) {
  final text = (ingredientsText ?? '').trim();
  final flagged = <AdditiveInfo>[];
  final found = <String>{};

  // 1. Additive tags from the database (en:e471 and the like).
  for (final tag in additiveTags) {
    final code = tag.replaceFirst(RegExp(r'^[a-z]{2}:'), '').toLowerCase();
    final info = lookupAdditive(code);
    if (info != null && !found.contains(info.code)) {
      flagged.add(info);
      found.add(info.code);
    }
  }

  // 2. E-numbers and names in the text, codes as whole words ("E 471", "INS 471").
  final lower = text.toLowerCase();
  final compact = lower.replaceAllMapped(RegExp(r'\b(?:e|ins)[\s-]*(\d{3,4}[a-z]?)\b'), (m) => 'e${m[1]}');
  for (final info in commonAdditives.values) {
    if (found.contains(info.code)) continue;
    final code = info.code.toLowerCase();
    final codeHit = RegExp('\\b${RegExp.escape(code)}\\b').hasMatch(compact);
    final nameHit = info.name
        .toLowerCase()
        .split('/')
        .map((t) => t.replaceAll(RegExp(r'\(.*?\)'), '').trim())
        .any((t) => t.length > 3 && lower.contains(t));
    if (codeHit || nameHit) {
      flagged.add(info);
      found.add(info.code);
    }
  }

  final noIngredients = text.isEmpty && additiveTags.isEmpty;
  var status = 'halal';
  var summary = 'No doubtful or prohibited additives found in the ingredient list.';
  final haram = flagged.where((f) => f.status == 'haram').toList();
  final mushbooh = flagged.where((f) => f.status == 'mushbooh').toList();
  if (haram.isNotEmpty) {
    status = 'haram';
    summary = 'Contains prohibited ingredients: ${haram.map((f) => f.name).join(', ')}.';
  } else if (mushbooh.isNotEmpty) {
    status = 'mushbooh';
    summary =
        'Contains doubtful ingredients: ${mushbooh.map((f) => f.name).join(', ')}. Check for a halal certificate or ask the maker.';
  } else if (noIngredients) {
    status = 'mushbooh';
    summary =
        'We know this product, but no database has its ingredient list. Type or paste it from the pack to check it.';
  }
  return HalalResult(
    barcode: barcode ?? '',
    name: (name == null || name.isEmpty) ? 'Your ingredient list' : name,
    brand: brand,
    imageUrl: imageUrl,
    ingredientsText: text,
    flagged: flagged,
    status: status,
    summary: summary,
    noIngredients: noIngredients,
  );
}

/// The digits a barcode lookup accepts, or null.
String? cleanBarcode(String input) {
  final d = input.replaceAll(RegExp(r'\D'), '');
  return d.length >= 8 && d.length <= 14 ? d : null;
}

/// What `/api/halal?barcode=` answered: a checked product, or null when no
/// database has it (then the app asks for the ingredient list).
HalalResult? halalFromApi(Object? body, String barcode) {
  if (body is! Map || body['found'] != true) return null;
  String? str(Object? v) => v is String && v.isNotEmpty ? v : null;
  return analyzeIngredients(
    barcode: str(body['barcode']) ?? barcode,
    name: str(body['name']),
    brand: str(body['brand']),
    imageUrl: str(body['imageUrl']),
    ingredientsText: str(body['ingredientsText']),
    additiveTags: body['additiveTags'] is List ? (body['additiveTags'] as List).whereType<String>().toList() : const [],
  );
}
