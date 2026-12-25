import 'dart:convert';

import 'package:dhikrly_core/sync.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// The account's side of sync on Supabase: the website's sync_ops and
/// sync_snapshots tables and Realtime channel, queried the same way.
class SupabaseSyncBackend implements SyncBackend {
  SupabaseSyncBackend(this._client);

  final SupabaseClient _client;
  RealtimeChannel? _channel;

  /// Server JSON with object keys in JavaScript's order, as the website reads it.
  static Map<String, Object?> _js(Object? row) => (jsParse(jsonEncode(row))! as Map).cast<String, Object?>();

  @override
  Future<void> insertOps(List<Map<String, Object?>> rows) async {
    await _client.from('sync_ops').upsert(rows, onConflict: 'user_id,op_id', ignoreDuplicates: true);
  }

  @override
  Future<List<Map<String, Object?>>> fetchOps(String userId, int after, int limit) async {
    final data = await _client
        .from('sync_ops')
        .select('id, op_id, device_id, key, type, path, value, client_ts')
        .eq('user_id', userId)
        .gt('id', after)
        .order('id', ascending: true)
        .limit(limit);
    return [for (final r in data) _js(r)];
  }

  @override
  Future<Map<String, Object?>?> fetchSnapshot(String userId) async {
    final data = await _client.from('sync_snapshots').select('last_op_id, state').eq('user_id', userId).maybeSingle();
    return data == null ? null : _js(data);
  }

  @override
  Future<void> insertFirstSnapshot(String userId, Map<String, Object?> state) async {
    await _client
        .from('sync_snapshots')
        .upsert({'user_id': userId, 'last_op_id': 0, 'state': state}, onConflict: 'user_id', ignoreDuplicates: true);
  }

  @override
  Future<void> saveSnapshot(String userId, int lastOpId, Map<String, Object?> state) async {
    await _client.from('sync_snapshots').upsert({
      'user_id': userId,
      'last_op_id': lastOpId,
      'state': state,
      'updated_at': DateTime.now().toUtc().toIso8601String(),
    }, onConflict: 'user_id');
  }

  /// What the sync before 2.12.0 kept on the server: a port of lib/sync/legacy.ts.
  @override
  Future<Map<String, Object?>> readLegacyState(String userId) async {
    final out = <String, Object?>{};
    final results = await Future.wait([
      _client
          .from('daily_progress')
          .select('date, checked')
          .eq('user_id', userId)
          .order('date', ascending: false)
          .limit(365),
      _client.from('custom_duas').select('local_id, dua').eq('user_id', userId),
      _client
          .from('salah_progress')
          .select('date, log')
          .eq('user_id', userId)
          .order('date', ascending: false)
          .limit(365),
    ]);
    final userData = await _client
        .from('user_data')
        .select('streak, notif_settings')
        .eq('user_id', userId)
        .maybeSingle();

    final byDay = <String, Object?>{};
    for (final r in results[0]) {
      final row = _js(r);
      if (row['date'] is String && row['checked'] is Map) byDay[row['date']! as String] = row['checked'];
    }
    if (byDay.isNotEmpty) out['duas_checked_v3'] = byDay;

    final customs = <Object?>[];
    for (final r in results[1]) {
      final row = _js(r);
      final dua = row['dua'];
      if (dua is Map) {
        final local = row['local_id'];
        customs.add({...dua.cast<String, Object?>(), 'id': (local is String && local.isNotEmpty) ? local : dua['id']});
      }
    }
    if (customs.isNotEmpty) out['duas_custom_v1'] = customs;

    final logs = <String, Object?>{};
    for (final r in results[2]) {
      final row = _js(r);
      final date = row['date'];
      final log = row['log'];
      if (date is String && log is Map) logs[date] = {...log.cast<String, Object?>(), 'date': date};
    }
    if (logs.isNotEmpty) out['salah_log_v1'] = logs;

    if (userData != null) {
      final data = _js(userData);
      final streak = data['streak'];
      if (streak is Map) {
        final rest = <String, Object?>{...streak.cast<String, Object?>()};
        final ist = rest.remove('istighfar_10k');
        final quran = rest.remove('quran_tracker');
        if (ist is Map) out['dhikrly_10k_istighfar_v1'] = ist;
        if (quran is Map) out['dhikrly_quran_tracker_v1'] = quran;
        if (rest.isNotEmpty) out['duas_streak_v3'] = rest;
      }
      final notif = data['notif_settings'];
      final groups = notif is Map && notif['device_sync'] is Map ? (notif['device_sync']! as Map)['groups'] : null;
      if (groups is Map) {
        for (final g in groups.values) {
          final d = g is Map ? g['data'] : null;
          if (d is! Map) continue;
          for (final e in d.entries) {
            final key = e.key as String;
            final spec = specFor(key);
            final raw = e.value;
            if (spec == null || raw is! String) continue;
            final value = parseStored(raw, spec);
            if (!isUndefined(value)) out[key] = value;
          }
        }
      }
    }
    return out;
  }

  @override
  Future<void Function()> connect(
    String userId, {
    required void Function() onNudge,
    required void Function(bool live) onLive,
  }) async {
    final channel = _client.channel('dhikrly-sync-ops-$userId', opts: const RealtimeChannelConfig(self: false));
    channel.onBroadcast(event: 'changed', callback: (_) => onNudge());
    channel.subscribe((status, [error]) => onLive(status == RealtimeSubscribeStatus.subscribed));
    _channel = channel;
    return () {
      _channel = null;
      _client.removeChannel(channel);
    };
  }

  @override
  Future<void> nudge() async {
    await _channel?.sendBroadcastMessage(event: 'changed', payload: {'at': DateTime.now().millisecondsSinceEpoch});
  }
}
