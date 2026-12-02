import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:uuid/uuid.dart';

import '../config/supabase_config.dart';
import '../data/master_data.dart';
import '../models/models.dart';
import 'local_storage_service.dart';
import 'workout_repository.dart';

/// Supabase テーブル操作のテスト可能ゲートウェイ契約
abstract interface class SupabaseWorkoutGateway {
  Future<Map<String, dynamic>?> fetchProfileRow(String userId);
  Future<void> upsertProfileRow(Map<String, dynamic> row);
  Future<int?> fetchSessionCount(String userId);
  Future<void> upsertSessionCountRow(Map<String, dynamic> row);
  Future<List<Map<String, dynamic>>> fetchMuscleStateRows(String userId);
  Future<void> upsertMuscleStateRows(List<Map<String, dynamic>> rows);
  Future<List<Map<String, dynamic>>> fetchMachineHistoryRows(String userId);
  Future<void> upsertMachineHistoryRows(List<Map<String, dynamic>> rows);
  Future<List<Map<String, dynamic>>> fetchWorkoutSessionRows(String userId);
  Future<void> upsertWorkoutSessionRow(Map<String, dynamic> row);
  Future<List<Map<String, dynamic>>> fetchUserMachineRows(String userId);
  Future<void> upsertUserMachineRows(List<Map<String, dynamic>> rows);
  Future<List<Map<String, dynamic>>> searchGymRows(String query);
  Future<Map<String, dynamic>?> fetchGymRowById(String gymId);
  Future<Map<String, dynamic>> insertGymRow(Map<String, dynamic> row);
  Future<List<Map<String, dynamic>>> fetchGymMachineRows(String gymId);
  Future<void> upsertGymMachineRows(List<Map<String, dynamic>> rows);
  Future<void> upsertSelectedGymId(String userId, String? gymId, DateTime updatedAt);
  Future<void> deleteUserData(String userId);
}

class _PostgrestWorkoutGateway implements SupabaseWorkoutGateway {
  final SupabaseClient _client;

  const _PostgrestWorkoutGateway(this._client);

  @override
  Future<Map<String, dynamic>?> fetchProfileRow(String userId) {
    return _client
        .from('user_profiles')
        .select()
        .eq('user_id', userId)
        .maybeSingle();
  }

  @override
  Future<void> upsertProfileRow(Map<String, dynamic> row) async {
    await _client.from('user_profiles').upsert(row, onConflict: 'user_id');
  }

  @override
  Future<int?> fetchSessionCount(String userId) async {
    final row = await _client
        .from('user_profiles')
        .select('session_count')
        .eq('user_id', userId)
        .maybeSingle();
    return (row?['session_count'] as num?)?.toInt();
  }

  @override
  Future<void> upsertSessionCountRow(Map<String, dynamic> row) async {
    await _client.from('user_profiles').upsert(row, onConflict: 'user_id');
  }

  @override
  Future<List<Map<String, dynamic>>> fetchMuscleStateRows(String userId) async {
    final rows = await _client
        .from('muscle_states')
        .select()
        .eq('user_id', userId);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> upsertMuscleStateRows(List<Map<String, dynamic>> rows) async {
    await _client
        .from('muscle_states')
        .upsert(rows, onConflict: 'user_id,muscle_id');
  }

  @override
  Future<List<Map<String, dynamic>>> fetchMachineHistoryRows(
    String userId,
  ) async {
    final rows = await _client
        .from('machine_history')
        .select()
        .eq('user_id', userId);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> upsertMachineHistoryRows(List<Map<String, dynamic>> rows) async {
    await _client
        .from('machine_history')
        .upsert(rows, onConflict: 'user_id,machine_id');
  }

  @override
  Future<List<Map<String, dynamic>>> fetchWorkoutSessionRows(
    String userId,
  ) async {
    final rows = await _client
        .from('workout_sessions')
        .select()
        .eq('user_id', userId)
        .order('completed_at', ascending: true);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> upsertWorkoutSessionRow(Map<String, dynamic> row) async {
    await _client.from('workout_sessions').upsert(row, onConflict: 'id');
  }

  @override
  Future<List<Map<String, dynamic>>> fetchUserMachineRows(String userId) async {
    final rows = await _client
        .from('user_machines')
        .select()
        .eq('user_id', userId);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> upsertUserMachineRows(List<Map<String, dynamic>> rows) async {
    await _client
        .from('user_machines')
        .upsert(rows, onConflict: 'user_id,machine_id');
  }

  @override
  Future<List<Map<String, dynamic>>> searchGymRows(String query) async {
    final trimmed = query.trim();
    final rows = trimmed.isEmpty
        ? await _client.from('gyms').select().order('name').limit(30)
        : await _client
              .from('gyms')
              .select()
              .ilike('name', '%$trimmed%')
              .order('name')
              .limit(30);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<Map<String, dynamic>?> fetchGymRowById(String gymId) {
    return _client.from('gyms').select().eq('id', gymId).maybeSingle();
  }

  @override
  Future<Map<String, dynamic>> insertGymRow(Map<String, dynamic> row) async {
    final inserted = await _client
        .from('gyms')
        .upsert(row, onConflict: 'name')
        .select()
        .single();
    return Map<String, dynamic>.from(inserted);
  }

  @override
  Future<List<Map<String, dynamic>>> fetchGymMachineRows(String gymId) async {
    final rows = await _client
        .from('gym_machines')
        .select()
        .eq('gym_id', gymId);
    return rows.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> upsertGymMachineRows(List<Map<String, dynamic>> rows) async {
    await _client
        .from('gym_machines')
        .upsert(rows, onConflict: 'gym_id,machine_id');
  }

  @override
  Future<void> upsertSelectedGymId(
    String userId,
    String? gymId,
    DateTime updatedAt,
  ) async {
    await _client.from('user_profiles').upsert(<String, dynamic>{
      'user_id': userId,
      'selected_gym_id': gymId,
      'updated_at': updatedAt.toUtc().toIso8601String(),
    }, onConflict: 'user_id');
  }

  @override
  Future<void> deleteUserData(String userId) async {
    await _client.from('workout_sessions').delete().eq('user_id', userId);
    await _client.from('muscle_states').delete().eq('user_id', userId);
    await _client.from('machine_history').delete().eq('user_id', userId);
    await _client.from('user_machines').delete().eq('user_id', userId);
    await _client.from('user_profiles').delete().eq('user_id', userId);
  }
}

/// ローカルキャッシュ書き込み先行 ＋ Supabase PostgreSQL 同期リポジトリ
class SupabaseWorkoutRepository implements WorkoutRepository {
  final LocalWorkoutRepository _localCache;
  final SupabaseClient? _clientOverride;
  final String? Function()? _userIdProvider;
  final String? Function()? _userEmailProvider;
  final SupabaseWorkoutGateway? _remoteGatewayOverride;
  final DateTime Function() _clock;
  final List<Duration> _retryDelays;
  final Duration _sessionReadyTimeout;
  bool _lastProfileLoadFailed = false;

  bool get lastProfileLoadFailed => _lastProfileLoadFailed;

  static const Uuid _uuid = Uuid();
  static const List<Duration> defaultRetryDelays = <Duration>[
    Duration(milliseconds: 300),
    Duration(milliseconds: 600),
    Duration(milliseconds: 1200),
  ];

  static const String _pendingProfileKey = 'noukin_pending_sync_profile';
  static const String _pendingMusclesKey = 'noukin_pending_sync_muscles';
  static const String _pendingHistoryKey = 'noukin_pending_sync_history';
  static const String _pendingSessionCountKey =
      'noukin_pending_sync_session_count';
  static const String _pendingMachinesKey = 'noukin_pending_sync_machines';
  static const String _pendingSelectedGymKey =
      'noukin_pending_sync_selected_gym';
  static const String _pendingGymIdsKey = 'noukin_pending_sync_gym_ids';
  static const String _pendingGymMachineIdsKey =
      'noukin_pending_sync_gym_machine_ids';

  SupabaseWorkoutRepository({
    required this._localCache,
    SupabaseClient? client,
    this._userIdProvider,
    this._userEmailProvider,
    SupabaseWorkoutGateway? remoteGateway,
    DateTime Function()? clock,
    List<Duration>? retryDelays,
    Duration? sessionReadyTimeout,
  }) : _clientOverride = client,
       _remoteGatewayOverride = remoteGateway,
       _clock = clock ?? DateTime.now,
       _retryDelays = retryDelays ?? defaultRetryDelays,
       _sessionReadyTimeout =
           sessionReadyTimeout ?? const Duration(milliseconds: 2000);

  /// リモート通信前に Supabase Auth のセッション復元完了を待機する
  Future<void> _ensureAuthReady() async {
    if (_userIdProvider != null) {
      return;
    }
    final client = _resolveClient();
    if (client == null) {
      return;
    }
    try {
      if (client.auth.currentSession != null) {
        return;
      }
      await client.auth.onAuthStateChange
          .firstWhere(
            (data) =>
                data.event == AuthChangeEvent.initialSession ||
                data.session != null,
          )
          .timeout(_sessionReadyTimeout);
    } catch (_) {
      // セッション未存在（ログアウト中）またはタイムアウト時はそのまま続行
    }
  }

  /// 一時的な通信・セッション不安定に備えて最大3回まで指数バックオフでリトライする
  Future<T> _runWithRetry<T>(
    Future<T> Function() action, {
    required String operationName,
  }) async {
    Object? lastError;
    StackTrace? lastStackTrace;
    for (var attempt = 0; attempt <= _retryDelays.length; attempt++) {
      try {
        return await action();
      } catch (e, st) {
        lastError = e;
        lastStackTrace = st;
        debugPrint(
          '[SupabaseWorkoutRepository] $operationName failed (attempt ${attempt + 1}/${_retryDelays.length + 1}): $e',
        );
        if (attempt < _retryDelays.length) {
          final delay = _retryDelays[attempt];
          if (delay > Duration.zero) {
            await Future<void>.delayed(delay);
          }
        }
      }
    }
    Error.throwWithStackTrace(lastError!, lastStackTrace!);
  }

  bool _getPendingFlag(String key) => _localCache.prefs.getBool(key) ?? false;

  Future<void> _setPendingFlag(String key, bool value) async {
    if (value) {
      await _localCache.prefs.setBool(key, true);
    } else {
      await _localCache.prefs.remove(key);
    }
  }

  Set<String> _getPendingSet(String key) {
    final list = _localCache.prefs.getStringList(key);
    return list == null ? <String>{} : list.toSet();
  }

  Future<void> _addPendingSetItem(String key, String value) async {
    final next = _getPendingSet(key)..add(value);
    await _localCache.prefs.setStringList(key, next.toList());
  }

  Future<void> _removePendingSetItem(String key, String value) async {
    final next = _getPendingSet(key)..remove(value);
    if (next.isEmpty) {
      await _localCache.prefs.remove(key);
    } else {
      await _localCache.prefs.setStringList(key, next.toList());
    }
  }

  Future<void> _clearAllPendingFlags() async {
    await _localCache.prefs.remove(_pendingProfileKey);
    await _localCache.prefs.remove(_pendingMusclesKey);
    await _localCache.prefs.remove(_pendingHistoryKey);
    await _localCache.prefs.remove(_pendingSessionCountKey);
    await _localCache.prefs.remove(_pendingMachinesKey);
    await _localCache.prefs.remove(_pendingSelectedGymKey);
    await _localCache.prefs.remove(_pendingGymIdsKey);
    await _localCache.prefs.remove(_pendingGymMachineIdsKey);
  }

  SupabaseClient? _resolveClient() {
    if (_clientOverride != null) {
      return _clientOverride;
    }
    if (!SupabaseConfig.isInitialized) {
      return null;
    }
    try {
      return Supabase.instance.client;
    } catch (_) {
      return null;
    }
  }

  String? _resolveUserId() {
    if (_userIdProvider != null) {
      return _userIdProvider();
    }
    try {
      return _resolveClient()?.auth.currentUser?.id;
    } catch (_) {
      return null;
    }
  }

  String? _resolveUserEmail() {
    if (_userEmailProvider != null) {
      return _userEmailProvider();
    }
    try {
      return _resolveClient()?.auth.currentUser?.email;
    } catch (_) {
      return null;
    }
  }

  SupabaseWorkoutGateway? _resolveGateway() {
    if (_remoteGatewayOverride != null) {
      return _remoteGatewayOverride;
    }
    final client = _resolveClient();
    if (client == null) {
      return null;
    }
    return _PostgrestWorkoutGateway(client);
  }

  /// `user_profiles` テーブル用ペイロードへ変換する（`id` / `email` / `session_count` は除外）
  static Map<String, dynamic> profileToRow(
    UserProfile profile, {
    required String userId,
    DateTime? updatedAt,
  }) {
    return <String, dynamic>{
      'user_id': userId,
      'gender': profile.gender.id,
      'birth_year': profile.birthYear,
      'experience': profile.experience.id,
      'body_weight_kg': profile.bodyWeightKg,
      'purpose': profile.purpose.id,
      'is_first_time': profile.isFirstTime,
      'updated_at': (updatedAt ?? DateTime.now()).toUtc().toIso8601String(),
    };
  }

  /// `user_profiles` の行データを `UserProfile` へ変換する
  static UserProfile profileFromRow(
    Map<String, dynamic> row, {
    String? email,
  }) {
    final normalized = Map<String, dynamic>.from(row);
    if (email != null && normalized['email'] == null) {
      normalized['email'] = email;
    }
    return UserProfile.fromJson(normalized);
  }

  /// `muscle_states` テーブル用行リストへ変換する
  static List<Map<String, dynamic>> muscleStatesToRows(
    Map<String, MuscleInputState> states, {
    required String userId,
    DateTime? updatedAt,
  }) {
    final isoNow = (updatedAt ?? DateTime.now()).toUtc().toIso8601String();
    return states.values
        .map(
          (state) => <String, dynamic>{
            ...state.toJson(),
            'user_id': userId,
            'updated_at': isoNow,
          },
        )
        .toList();
  }

  /// `muscle_states` の行リストをマップへ変換する
  static Map<String, MuscleInputState> muscleStatesFromRows(
    List<Map<String, dynamic>> rows,
  ) {
    final result = <String, MuscleInputState>{};
    for (final row in rows) {
      try {
        final parsed = MuscleInputState.fromJson(row);
        if (parsed.muscleId.isNotEmpty) {
          result[parsed.muscleId] = parsed;
        }
      } catch (_) {
        // 不正行をスキップ
      }
    }
    return result;
  }

  /// `machine_history` テーブル用行リストへ変換する
  static List<Map<String, dynamic>> machineHistoryToRows(
    Map<String, MachineHistoryEntry> history, {
    required String userId,
    DateTime? updatedAt,
  }) {
    final isoNow = (updatedAt ?? DateTime.now()).toUtc().toIso8601String();
    return history.values
        .map(
          (entry) => <String, dynamic>{
            ...entry.toJson(),
            'user_id': userId,
            'updated_at': isoNow,
          },
        )
        .toList();
  }

  /// `machine_history` の行リストをマップへ変換する
  static Map<String, MachineHistoryEntry> machineHistoryFromRows(
    List<Map<String, dynamic>> rows,
  ) {
    final result = <String, MachineHistoryEntry>{};
    for (final row in rows) {
      try {
        final parsed = MachineHistoryEntry.fromJson(row);
        if (parsed.machineId.isNotEmpty) {
          result[parsed.machineId] = parsed;
        }
      } catch (_) {
        // 不正行をスキップ
      }
    }
    return result;
  }

  /// `workout_sessions.id`（uuid 型）向けに非 UUID 文字列を決定論的 UUID v5 へ正規化する
  static String normalizeSessionId(String id) {
    final trimmed = id.trim();
    if (trimmed.isNotEmpty && Uuid.isValidUUID(fromString: trimmed)) {
      return trimmed;
    }
    if (trimmed.isNotEmpty) {
      return _uuid.v5(Namespace.oid.value, trimmed);
    }
    return _uuid.v4();
  }

  /// `workout_sessions` テーブル用行データへ変換する
  static Map<String, dynamic> sessionToRow(
    WorkoutSessionRecord record, {
    required String userId,
  }) {
    return <String, dynamic>{
      'id': normalizeSessionId(record.id),
      'user_id': userId,
      'completed_at': record.completedAt.toUtc().toIso8601String(),
      'duration_course': record.durationCourse.id,
      'condition': record.condition.id,
      'time_slot': record.timeSlot.id,
      'focus_muscle_id': record.focusMuscleId,
      'feedback': record.feedback.id,
      'exercises_json': record.exercises.map((e) => e.toJson()).toList(),
      'created_at': record.createdAt.toUtc().toIso8601String(),
    };
  }

  /// `workout_sessions` の行データを `WorkoutSessionRecord` へ変換する
  static WorkoutSessionRecord sessionFromRow(Map<String, dynamic> row) {
    return WorkoutSessionRecord.fromJson(row);
  }

  Future<T> _fetchRemoteWithNullGuard<T>({
    required String operationName,
    required Future<T> Function() fetch,
    required bool Function(T remote) isEmptyOrNull,
    required Future<bool> Function() hasLocalData,
  }) async {
    return _runWithRetry<T>(() async {
      final remote = await fetch();
      if (isEmptyOrNull(remote) && await hasLocalData()) {
        for (final delay in _retryDelays) {
          if (delay > Duration.zero) {
            await Future<void>.delayed(delay);
          }
          final retried = await fetch();
          if (!isEmptyOrNull(retried)) {
            return retried;
          }
        }
      }
      return remote;
    }, operationName: operationName);
  }

  @override
  Future<UserProfile?> loadProfile() async {
    _lastProfileLoadFailed = false;
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final row = await _fetchRemoteWithNullGuard<Map<String, dynamic>?>(
          operationName: 'loadProfile',
          fetch: () => gateway.fetchProfileRow(userId),
          isEmptyOrNull: (r) => r == null,
          hasLocalData: () async => (await _localCache.loadProfile()) != null,
        );
        if (row != null) {
          final profile = profileFromRow(row, email: _resolveUserEmail());
          await _localCache.saveProfile(profile);
          await _setPendingFlag(_pendingProfileKey, false);
          final remoteCount = (row['session_count'] as num?)?.toInt();
          if (remoteCount != null && remoteCount > 0) {
            await _localCache.saveSessionCount(remoteCount);
          }
          return profile;
        }
      } catch (e, st) {
        _lastProfileLoadFailed = true;
        debugPrint('[SupabaseWorkoutRepository] loadProfile failed after retries: $e\n$st');
      }
    }
    return _localCache.loadProfile();
  }

  @override
  Future<void> saveProfile(UserProfile profile) async {
    debugPrint(
      '[SupabaseWorkoutRepository] saveProfile: experience=${profile.experience.id}, gender=${profile.gender.id}, birthYear=${profile.birthYear}, bodyWeightKg=${profile.bodyWeightKg}',
    );
    _lastProfileLoadFailed = false;
    await _localCache.saveProfile(profile);
    await _setPendingFlag(_pendingProfileKey, true);
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.upsertProfileRow(
          profileToRow(profile, userId: userId, updatedAt: _clock()),
        );
        await _setPendingFlag(_pendingProfileKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveProfile failed: $e\n$st');
      }
    }
  }

  @override
  Future<Map<String, MuscleInputState>> loadMuscleStates() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final rows = await _fetchRemoteWithNullGuard<List<Map<String, dynamic>>>(
          operationName: 'loadMuscleStates',
          fetch: () => gateway.fetchMuscleStateRows(userId),
          isEmptyOrNull: (r) => r.isEmpty,
          hasLocalData: () async =>
              (await _localCache.loadMuscleStates()).isNotEmpty,
        );
        if (rows.isNotEmpty) {
          final parsed = muscleStatesFromRows(rows);
          if (parsed.isNotEmpty) {
            await _localCache.saveMuscleStates(parsed);
            await _setPendingFlag(_pendingMusclesKey, false);
            return parsed;
          }
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadMuscleStates failed after retries: $e\n$st');
      }
    }
    return _localCache.loadMuscleStates();
  }

  @override
  Future<void> saveMuscleStates(Map<String, MuscleInputState> states) async {
    await _localCache.saveMuscleStates(states);
    if (states.isNotEmpty) {
      await _setPendingFlag(_pendingMusclesKey, true);
    }
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null &&
        userId.isNotEmpty &&
        gateway != null &&
        states.isNotEmpty) {
      try {
        await gateway.upsertMuscleStateRows(
          muscleStatesToRows(states, userId: userId, updatedAt: _clock()),
        );
        await _setPendingFlag(_pendingMusclesKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveMuscleStates failed: $e\n$st');
      }
    }
  }

  @override
  Future<Map<String, MachineHistoryEntry>> loadMachineHistory() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final rows = await _fetchRemoteWithNullGuard<List<Map<String, dynamic>>>(
          operationName: 'loadMachineHistory',
          fetch: () => gateway.fetchMachineHistoryRows(userId),
          isEmptyOrNull: (r) => r.isEmpty,
          hasLocalData: () async =>
              (await _localCache.loadMachineHistory()).isNotEmpty,
        );
        if (rows.isNotEmpty) {
          final parsed = machineHistoryFromRows(rows);
          if (parsed.isNotEmpty) {
            await _localCache.saveMachineHistory(parsed);
            await _setPendingFlag(_pendingHistoryKey, false);
            return parsed;
          }
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadMachineHistory failed after retries: $e\n$st');
      }
    }
    return _localCache.loadMachineHistory();
  }

  @override
  Future<void> saveMachineHistory(
    Map<String, MachineHistoryEntry> history,
  ) async {
    await _localCache.saveMachineHistory(history);
    if (history.isNotEmpty) {
      await _setPendingFlag(_pendingHistoryKey, true);
    }
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null &&
        userId.isNotEmpty &&
        gateway != null &&
        history.isNotEmpty) {
      try {
        await gateway.upsertMachineHistoryRows(
          machineHistoryToRows(history, userId: userId, updatedAt: _clock()),
        );
        await _setPendingFlag(_pendingHistoryKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveMachineHistory failed: $e\n$st');
      }
    }
  }

  @override
  Future<List<WorkoutSessionRecord>> loadSessionHistory() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final rows = await _fetchRemoteWithNullGuard<List<Map<String, dynamic>>>(
          operationName: 'loadSessionHistory',
          fetch: () => gateway.fetchWorkoutSessionRows(userId),
          isEmptyOrNull: (r) => r.isEmpty,
          hasLocalData: () async =>
              (await _localCache.loadSessionHistory()).isNotEmpty,
        );
        if (rows.isNotEmpty) {
          final parsed = <WorkoutSessionRecord>[];
          for (final row in rows) {
            try {
              parsed.add(sessionFromRow(row));
            } catch (_) {
              // 不正行をスキップ
            }
          }
          if (parsed.isNotEmpty) {
            final localRecords = await _localCache.loadSessionHistory();
            final mergedById = <String, WorkoutSessionRecord>{};
            for (final localRecord in localRecords) {
              final normalizedId = normalizeSessionId(localRecord.id);
              mergedById[normalizedId] = normalizedId == localRecord.id
                  ? localRecord
                  : localRecord.copyWith(id: normalizedId);
            }
            for (final remoteRecord in parsed) {
              final normalizedId = normalizeSessionId(remoteRecord.id);
              mergedById[normalizedId] = normalizedId == remoteRecord.id
                  ? remoteRecord
                  : remoteRecord.copyWith(id: normalizedId);
            }
            final merged = LocalWorkoutRepository.sortSessionsChronologically(
              mergedById.values.toList(),
            );
            await _localCache.saveSessionHistory(merged);
            return merged;
          }
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadSessionHistory failed after retries: $e\n$st');
      }
    }
    return _localCache.loadSessionHistory();
  }

  @override
  Future<void> saveSessionRecord(WorkoutSessionRecord record) async {
    final normalizedId = normalizeSessionId(record.id);
    final normalizedRecord = normalizedId == record.id
        ? record
        : record.copyWith(id: normalizedId);
    await _localCache.saveNormalizedSessionRecord(
      normalizedRecord,
      normalizeSessionId,
    );

    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.upsertWorkoutSessionRow(
          sessionToRow(normalizedRecord, userId: userId),
        );
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveSessionRecord failed: $e\n$st');
      }
    }
  }

  @override
  Future<int> loadSessionCount() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final remoteCount = await _runWithRetry<int?>(
          () => gateway.fetchSessionCount(userId),
          operationName: 'loadSessionCount',
        );
        if (remoteCount != null) {
          final normalized = remoteCount <= 0 ? 1 : remoteCount;
          await _localCache.saveSessionCount(normalized);
          await _setPendingFlag(_pendingSessionCountKey, false);
          return normalized;
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadSessionCount failed after retries: $e\n$st');
      }
    }
    return _localCache.loadSessionCount();
  }

  @override
  Future<void> saveSessionCount(int count) async {
    final normalized = count <= 0 ? 1 : count;
    await _localCache.saveSessionCount(normalized);
    await _setPendingFlag(_pendingSessionCountKey, true);
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.upsertSessionCountRow(<String, dynamic>{
          'user_id': userId,
          'session_count': normalized,
          'updated_at': _clock().toUtc().toIso8601String(),
        });
        await _setPendingFlag(_pendingSessionCountKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveSessionCount failed: $e\n$st');
      }
    }
  }

  /// `user_machines` テーブル用行リストへ変換する（全マスタマシンについて利用可否を出力）
  static List<Map<String, dynamic>> userMachinesToRows(
    Set<String> availableMachineIds, {
    required String userId,
    DateTime? updatedAt,
  }) {
    final isoNow = (updatedAt ?? DateTime.now()).toUtc().toIso8601String();
    return MasterData.machines
        .map(
          (mac) => <String, dynamic>{
            'user_id': userId,
            'machine_id': mac.id,
            'is_available': availableMachineIds.contains(mac.id),
            'updated_at': isoNow,
          },
        )
        .toList();
  }

  /// `user_machines` の行リストから利用可能マシンIDセットを復元する
  static Set<String> userMachinesFromRows(List<Map<String, dynamic>> rows) {
    final result = <String>{};
    for (final row in rows) {
      final machineId = row['machine_id'] as String?;
      final isAvailable = row['is_available'] as bool? ?? true;
      if (machineId != null && machineId.isNotEmpty && isAvailable) {
        result.add(machineId);
      }
    }
    return result;
  }

  @override
  Future<Set<String>?> loadAvailableMachineIds() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final rows = await _fetchRemoteWithNullGuard<List<Map<String, dynamic>>>(
          operationName: 'loadAvailableMachineIds',
          fetch: () => gateway.fetchUserMachineRows(userId),
          isEmptyOrNull: (r) => r.isEmpty,
          hasLocalData: () async {
            final local = await _localCache.loadAvailableMachineIds();
            return local != null && local.isNotEmpty;
          },
        );
        if (rows.isNotEmpty) {
          final parsed = userMachinesFromRows(rows);
          if (parsed.isNotEmpty) {
            await _localCache.saveAvailableMachineIds(parsed);
            await _setPendingFlag(_pendingMachinesKey, false);
            return parsed;
          }
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadAvailableMachineIds failed after retries: $e\n$st');
      }
    }
    return _localCache.loadAvailableMachineIds();
  }

  @override
  Future<void> saveAvailableMachineIds(Set<String> machineIds) async {
    await _localCache.saveAvailableMachineIds(machineIds);
    await _setPendingFlag(_pendingMachinesKey, true);
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.upsertUserMachineRows(
          userMachinesToRows(machineIds, userId: userId, updatedAt: _clock()),
        );
        await _setPendingFlag(_pendingMachinesKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveAvailableMachineIds failed: $e\n$st');
      }
    }
  }

  /// `gym_machines` テーブル用行リストへ変換する
  static List<Map<String, dynamic>> gymMachinesToRows(
    Set<String> machineIds, {
    required String gymId,
    DateTime? updatedAt,
  }) {
    final isoNow = (updatedAt ?? DateTime.now()).toUtc().toIso8601String();
    return MasterData.machines
        .map(
          (mac) => <String, dynamic>{
            'gym_id': gymId,
            'machine_id': mac.id,
            'is_available': machineIds.contains(mac.id),
            'updated_at': isoNow,
          },
        )
        .toList();
  }

  /// `gym_machines` の行リストから利用可能マシンIDセットを復元する
  static Set<String> gymMachinesFromRows(List<Map<String, dynamic>> rows) {
    final result = <String>{};
    for (final row in rows) {
      final machineId = row['machine_id'] as String?;
      final isAvailable = row['is_available'] as bool? ?? true;
      if (machineId != null && machineId.isNotEmpty && isAvailable) {
        result.add(machineId);
      }
    }
    return result;
  }

  @override
  Future<List<Gym>> searchGyms(String query) async {
    await _ensureAuthReady();
    final gateway = _resolveGateway();
    final userId = _resolveUserId();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final gymRows = await _runWithRetry<List<Map<String, dynamic>>>(
          () => gateway.searchGymRows(query),
          operationName: 'searchGyms',
        );
        final results = <Gym>[];
        for (final row in gymRows) {
          final gymId = (row['id'] ?? '').toString();
          final name = (row['name'] ?? '').toString();
          if (gymId.isEmpty || name.isEmpty) continue;
          final machineRows = await gateway.fetchGymMachineRows(gymId);
          final machineIds = gymMachinesFromRows(machineRows);
          results.add(
            Gym(
              id: gymId,
              name: name,
              machineIds: machineIds.isEmpty
                  ? MasterData.machines.map((m) => m.id).toSet()
                  : machineIds,
              updatedAt: row['updated_at'] is String
                  ? DateTime.tryParse(row['updated_at'] as String)
                  : null,
            ),
          );
        }
        // ローカルキャッシュへも統合保存し、ローカル限定の未同期ジムも含めて部分一致を返す
        final localGyms = await _localCache.loadAllGyms();
        final merged = <String, Gym>{
          for (final g in localGyms) g.id: g,
          for (final g in results) g.id: g,
        };
        await _localCache.saveAllGyms(merged.values.toList());
        final localMatches = await _localCache.searchGyms(query);
        final combinedById = <String, Gym>{
          for (final g in localMatches) g.id: g,
          for (final g in results) g.id: g,
        };
        return combinedById.values.toList();
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] searchGyms failed after retries: $e\n$st');
      }
    }
    return _localCache.searchGyms(query);
  }

  @override
  Future<Gym> registerGym(String name, Set<String> machineIds) async {
    await _ensureAuthReady();
    final gateway = _resolveGateway();
    final userId = _resolveUserId();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final now = _clock();
        final inserted = await gateway.insertGymRow(<String, dynamic>{
          'name': name.trim(),
          'created_by': userId,
          'updated_at': now.toUtc().toIso8601String(),
        });
        final gymId = (inserted['id'] ?? '').toString();
        if (gymId.isNotEmpty) {
          await gateway.upsertGymMachineRows(
            gymMachinesToRows(machineIds, gymId: gymId, updatedAt: now),
          );
          final created = Gym(
            id: gymId,
            name: (inserted['name'] ?? name.trim()).toString(),
            machineIds: Set<String>.from(machineIds),
            updatedAt: now,
          );
          final localGyms = await _localCache.loadAllGyms();
          final merged = <String, Gym>{
            for (final g in localGyms) g.id: g,
            created.id: created,
          };
          await _localCache.saveAllGyms(merged.values.toList());
          return created;
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] registerGym failed: $e\n$st');
      }
    }
    final localCreated = await _localCache.registerGym(name, machineIds);
    await _addPendingSetItem(_pendingGymIdsKey, localCreated.id);
    return localCreated;
  }

  @override
  Future<Gym> updateGymMachines(String gymId, Set<String> machineIds) async {
    await _ensureAuthReady();
    final gateway = _resolveGateway();
    final userId = _resolveUserId();
    Gym? updatedLocal;
    try {
      updatedLocal = await _localCache.updateGymMachines(gymId, machineIds);
    } catch (_) {
      // リモートのみにある店舗の場合は後続のリモート更新後にローカルへ追加
    }
    await _addPendingSetItem(_pendingGymMachineIdsKey, gymId);

    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final now = _clock();
        await gateway.upsertGymMachineRows(
          gymMachinesToRows(machineIds, gymId: gymId, updatedAt: now),
        );
        await _removePendingSetItem(_pendingGymMachineIdsKey, gymId);
        if (updatedLocal != null) {
          return updatedLocal;
        }
        final row = await gateway.fetchGymRowById(gymId);
        if (row != null) {
          final updated = Gym(
            id: gymId,
            name: (row['name'] ?? '').toString(),
            machineIds: Set<String>.from(machineIds),
            updatedAt: now,
          );
          final localGyms = await _localCache.loadAllGyms();
          await _localCache.saveAllGyms(<Gym>[...localGyms, updated]);
          return updated;
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] updateGymMachines failed: $e\n$st');
      }
    }
    if (updatedLocal != null) {
      return updatedLocal;
    }
    throw StateError('Gym not found: $gymId');
  }

  @override
  Future<Gym?> loadSelectedGym() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        final profileRow =
            await _fetchRemoteWithNullGuard<Map<String, dynamic>?>(
          operationName: 'loadSelectedGym',
          fetch: () => gateway.fetchProfileRow(userId),
          isEmptyOrNull: (r) =>
              r == null || (r['selected_gym_id'] as String? ?? '').isEmpty,
          hasLocalData: () async =>
              (await _localCache.loadSelectedGym()) != null,
        );
        final gymId = profileRow?['selected_gym_id'] as String?;
        if (gymId != null && gymId.isNotEmpty) {
          await _localCache.saveSelectedGymId(gymId);
          await _setPendingFlag(_pendingSelectedGymKey, false);
          final gymRow = await _runWithRetry<Map<String, dynamic>?>(
            () => gateway.fetchGymRowById(gymId),
            operationName: 'fetchGymRowById',
          );
          if (gymRow != null) {
            final machineRows = await _runWithRetry<List<Map<String, dynamic>>>(
              () => gateway.fetchGymMachineRows(gymId),
              operationName: 'fetchGymMachineRows',
            );
            final machineIds = gymMachinesFromRows(machineRows);
            return Gym(
              id: gymId,
              name: (gymRow['name'] ?? '').toString(),
              machineIds: machineIds.isEmpty
                  ? MasterData.machines.map((m) => m.id).toSet()
                  : machineIds,
            );
          }
        }
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] loadSelectedGym failed after retries: $e\n$st');
      }
    }
    return _localCache.loadSelectedGym();
  }

  @override
  Future<void> saveSelectedGymId(String? gymId) async {
    await _localCache.saveSelectedGymId(gymId);
    await _setPendingFlag(_pendingSelectedGymKey, true);
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.upsertSelectedGymId(userId, gymId, _clock());
        await _setPendingFlag(_pendingSelectedGymKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] saveSelectedGymId failed: $e\n$st');
      }
    }
  }

  @override
  Future<void> clearAllData() async {
    await _localCache.clearAllData();
    await _clearAllPendingFlags();
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId != null && userId.isNotEmpty && gateway != null) {
      try {
        await gateway.deleteUserData(userId);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] clearAllData failed: $e\n$st');
      }
    }
  }

  /// 未同期フラグのついたローカルデータおよびローカル限定店舗をリモートへ再送信する
  Future<void> syncPendingData() async {
    await _ensureAuthReady();
    final userId = _resolveUserId();
    final gateway = _resolveGateway();
    if (userId == null || userId.isEmpty || gateway == null) {
      return;
    }

    await _migrateAndSyncLocalGyms(userId: userId, gateway: gateway);

    final pendingGymMachines = _getPendingSet(_pendingGymMachineIdsKey);
    if (pendingGymMachines.isNotEmpty) {
      final gyms = await _localCache.loadAllGyms();
      final gymById = <String, Gym>{for (final g in gyms) g.id: g};
      for (final gymId in pendingGymMachines) {
        final gym = gymById[gymId];
        if (gym == null) {
          await _removePendingSetItem(_pendingGymMachineIdsKey, gymId);
          continue;
        }
        try {
          await gateway.upsertGymMachineRows(
            gymMachinesToRows(
              gym.machineIds,
              gymId: gym.id,
              updatedAt: _clock(),
            ),
          );
          await _removePendingSetItem(_pendingGymMachineIdsKey, gymId);
        } catch (e, st) {
          debugPrint('[SupabaseWorkoutRepository] syncPendingData gym_machines($gymId) failed: $e\n$st');
        }
      }
    }

    if (_getPendingFlag(_pendingProfileKey)) {
      final localProfile = await _localCache.loadProfile();
      if (localProfile != null) {
        try {
          await gateway.upsertProfileRow(
            profileToRow(localProfile, userId: userId, updatedAt: _clock()),
          );
          await _setPendingFlag(_pendingProfileKey, false);
        } catch (e, st) {
          debugPrint('[SupabaseWorkoutRepository] syncPendingData profile failed: $e\n$st');
        }
      } else {
        await _setPendingFlag(_pendingProfileKey, false);
      }
    }

    if (_getPendingFlag(_pendingSelectedGymKey)) {
      final rawSelectedId = _localCache.prefs.getString(
        LocalStorageKeys.selectedGymId,
      );
      try {
        await gateway.upsertSelectedGymId(userId, rawSelectedId, _clock());
        await _setPendingFlag(_pendingSelectedGymKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] syncPendingData selected_gym_id failed: $e\n$st');
      }
    }

    if (_getPendingFlag(_pendingMachinesKey)) {
      final localMachines = await _localCache.loadAvailableMachineIds();
      if (localMachines != null && localMachines.isNotEmpty) {
        try {
          await gateway.upsertUserMachineRows(
            userMachinesToRows(
              localMachines,
              userId: userId,
              updatedAt: _clock(),
            ),
          );
          await _setPendingFlag(_pendingMachinesKey, false);
        } catch (e, st) {
          debugPrint('[SupabaseWorkoutRepository] syncPendingData user_machines failed: $e\n$st');
        }
      } else {
        await _setPendingFlag(_pendingMachinesKey, false);
      }
    }

    if (_getPendingFlag(_pendingMusclesKey)) {
      final localMuscles = await _localCache.loadMuscleStates();
      if (localMuscles.isNotEmpty) {
        try {
          await gateway.upsertMuscleStateRows(
            muscleStatesToRows(localMuscles, userId: userId, updatedAt: _clock()),
          );
          await _setPendingFlag(_pendingMusclesKey, false);
        } catch (e, st) {
          debugPrint('[SupabaseWorkoutRepository] syncPendingData muscle_states failed: $e\n$st');
        }
      } else {
        await _setPendingFlag(_pendingMusclesKey, false);
      }
    }

    if (_getPendingFlag(_pendingHistoryKey)) {
      final localHistory = await _localCache.loadMachineHistory();
      if (localHistory.isNotEmpty) {
        try {
          await gateway.upsertMachineHistoryRows(
            machineHistoryToRows(
              localHistory,
              userId: userId,
              updatedAt: _clock(),
            ),
          );
          await _setPendingFlag(_pendingHistoryKey, false);
        } catch (e, st) {
          debugPrint('[SupabaseWorkoutRepository] syncPendingData machine_history failed: $e\n$st');
        }
      } else {
        await _setPendingFlag(_pendingHistoryKey, false);
      }
    }

    if (_getPendingFlag(_pendingSessionCountKey)) {
      final localCount = await _localCache.loadSessionCount();
      try {
        await gateway.upsertSessionCountRow(<String, dynamic>{
          'user_id': userId,
          'session_count': localCount <= 0 ? 1 : localCount,
          'updated_at': _clock().toUtc().toIso8601String(),
        });
        await _setPendingFlag(_pendingSessionCountKey, false);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] syncPendingData session_count failed: $e\n$st');
      }
    }
  }

  /// ローカルにのみ存在する店舗（非UUIDまたは未同期登録）をリモートへ移行し、ローカルIDと参照を差し替える
  Future<void> _migrateAndSyncLocalGyms({
    required String userId,
    required SupabaseWorkoutGateway gateway,
  }) async {
    final pendingGymIds = _getPendingSet(_pendingGymIdsKey);
    final localGyms = await _localCache.loadAllGyms();
    if (localGyms.isEmpty && pendingGymIds.isEmpty) {
      return;
    }

    var gymsChanged = false;
    final updatedGyms = List<Gym>.from(localGyms);
    final selectedGymId = _localCache.prefs.getString(
      LocalStorageKeys.selectedGymId,
    );

    for (var i = 0; i < updatedGyms.length; i++) {
      final gym = updatedGyms[i];
      final isLocalOnlyId = !Uuid.isValidUUID(fromString: gym.id);
      final isPending = pendingGymIds.contains(gym.id);
      if (!isLocalOnlyId && !isPending) {
        continue;
      }

      try {
        final now = _clock();
        final inserted = await gateway.insertGymRow(<String, dynamic>{
          'name': gym.name.trim(),
          'created_by': userId,
          'updated_at': now.toUtc().toIso8601String(),
        });
        final remoteGymId = (inserted['id'] ?? '').toString();
        if (remoteGymId.isEmpty) {
          continue;
        }

        await gateway.upsertGymMachineRows(
          gymMachinesToRows(
            gym.machineIds,
            gymId: remoteGymId,
            updatedAt: now,
          ),
        );

        final oldId = gym.id;
        updatedGyms[i] = gym.copyWith(
          id: remoteGymId,
          name: (inserted['name'] ?? gym.name).toString(),
          updatedAt: now,
        );
        gymsChanged = true;

        if (selectedGymId == oldId) {
          await _localCache.saveSelectedGymId(remoteGymId);
          await _setPendingFlag(_pendingSelectedGymKey, true);
        }

        await _removePendingSetItem(_pendingGymIdsKey, oldId);
        await _removePendingSetItem(_pendingGymMachineIdsKey, oldId);
      } catch (e, st) {
        debugPrint('[SupabaseWorkoutRepository] migrate local gym(${gym.id}) failed: $e\n$st');
      }
    }

    if (gymsChanged) {
      await _localCache.saveAllGyms(updatedGyms);
    }
  }
}
