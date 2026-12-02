import 'package:flutter/material.dart';

import '../data/master_data.dart';
import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_colors.dart';
import 'machine_selection_screen.dart';

/// 画面 C: ユーザープロファイル設定（性別・誕生年のみ・経験レベル・体重）および認証連携
class ProfileSettingsScreen extends StatefulWidget {
  final AppState appState;

  const ProfileSettingsScreen({super.key, required this.appState});

  @override
  State<ProfileSettingsScreen> createState() => _ProfileSettingsScreenState();
}

class _ProfileSettingsScreenState extends State<ProfileSettingsScreen> {
  late UserProfile _initialProfile;
  late Gender _selectedGender;
  late ExperienceLevel _selectedExperience;
  late final TextEditingController _birthYearController;
  late final TextEditingController _bodyWeightController;

  bool _isSyncingControllers = false;
  bool _isSavingProfile = false;
  bool _isAuthBusy = false;

  @override
  void initState() {
    super.initState();
    final profile = widget.appState.profile;
    _initialProfile = profile;
    _selectedGender = profile.gender;
    _selectedExperience = profile.experience;
    _birthYearController = TextEditingController(
      text: profile.birthYear.toString(),
    )..addListener(_onInputChanged);
    _bodyWeightController = TextEditingController(
      text: _formatBodyWeight(profile.bodyWeightKg),
    )..addListener(_onInputChanged);
    widget.appState.addListener(_onAppStateChanged);
  }

  @override
  void didUpdateWidget(covariant ProfileSettingsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.appState != widget.appState) {
      oldWidget.appState.removeListener(_onAppStateChanged);
      widget.appState.addListener(_onAppStateChanged);
      _syncFromProfile(widget.appState.profile, force: true);
    }
  }

  @override
  void dispose() {
    widget.appState.removeListener(_onAppStateChanged);
    _birthYearController.removeListener(_onInputChanged);
    _bodyWeightController.removeListener(_onInputChanged);
    _birthYearController.dispose();
    _bodyWeightController.dispose();
    super.dispose();
  }

  static String _formatBodyWeight(double weight) {
    if (weight == weight.roundToDouble()) {
      return weight.toInt().toString();
    }
    return weight.toStringAsFixed(1);
  }

  bool get _hasUnsavedChanges {
    if (_selectedGender != _initialProfile.gender ||
        _selectedExperience != _initialProfile.experience) {
      return true;
    }
    if (_birthYearController.text.trim() !=
        _initialProfile.birthYear.toString()) {
      return true;
    }
    final initialWeightText = _formatBodyWeight(_initialProfile.bodyWeightKg);
    final currentWeightText = _bodyWeightController.text.trim();
    if (currentWeightText != initialWeightText) {
      final parsed = double.tryParse(currentWeightText);
      if (parsed == null || parsed != _initialProfile.bodyWeightKg) {
        return true;
      }
    }
    return false;
  }

  void _onInputChanged() {
    if (_isSyncingControllers || !mounted) return;
    setState(() {});
  }

  void _onAppStateChanged() {
    if (!mounted) return;
    if (!_hasUnsavedChanges) {
      _syncFromProfile(widget.appState.profile);
    }
    setState(() {});
  }

  void _syncFromProfile(UserProfile profile, {bool force = false}) {
    if (!force && _hasUnsavedChanges) {
      return;
    }
    _isSyncingControllers = true;
    try {
      _initialProfile = profile;
      _selectedGender = profile.gender;
      _selectedExperience = profile.experience;
      _birthYearController.text = profile.birthYear.toString();
      _bodyWeightController.text = _formatBodyWeight(profile.bodyWeightKg);
    } finally {
      _isSyncingControllers = false;
    }
  }

  Future<void> _handleSaveProfile() async {
    if (_isSavingProfile || !_hasUnsavedChanges) return;
    FocusScope.of(context).unfocus();
    final rawYear = _birthYearController.text.trim();
    final parsedYear = int.tryParse(rawYear);
    final isValidYear =
        parsedYear != null &&
        parsedYear >= AppState.minValidBirthYear &&
        parsedYear <= AppState.maxValidBirthYear;

    final rawWeight = _bodyWeightController.text.trim();
    final parsedWeight = double.tryParse(rawWeight);
    final isValidWeight =
        parsedWeight != null &&
        parsedWeight.isFinite &&
        parsedWeight >= AppState.minValidBodyWeightKg &&
        parsedWeight <= AppState.maxValidBodyWeightKg;

    final targetYear = isValidYear
        ? parsedYear
        : widget.appState.profile.birthYear;
    final targetWeight = isValidWeight
        ? parsedWeight
        : widget.appState.profile.bodyWeightKg;

    _isSyncingControllers = true;
    try {
      _birthYearController.text = targetYear.toString();
      _bodyWeightController.text = _formatBodyWeight(targetWeight);
    } finally {
      _isSyncingControllers = false;
    }

    setState(() {
      _isSavingProfile = true;
    });
    debugPrint(
      '[ProfileSettingsScreen] saving profile: experience=${_selectedExperience.id}, gender=${_selectedGender.id}, birthYear=$targetYear, bodyWeightKg=$targetWeight',
    );
    try {
      await widget.appState.updateProfile(
        gender: _selectedGender,
        birthYear: targetYear,
        experience: _selectedExperience,
        bodyWeightKg: targetWeight,
      );
      if (!mounted) return;
      _syncFromProfile(widget.appState.profile, force: true);
      setState(() {});
      final message = (isValidYear && isValidWeight)
          ? 'プロフィールを保存しました'
          : '範囲外の値は前回の値に戻して保存しました';
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            backgroundColor: AppColors.surfaceVariant,
            content: Text(
              message,
              style: const TextStyle(color: AppColors.textPrimary),
            ),
          ),
        );
    } catch (e, st) {
      debugPrint('[ProfileSettingsScreen] saveProfile failed: $e\n$st');
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.error,
            content: Text(
              'プロフィールの保存に失敗しました',
              style: TextStyle(color: AppColors.onError),
            ),
          ),
        );
    } finally {
      if (mounted) {
        setState(() {
          _isSavingProfile = false;
        });
      }
    }
  }

  Future<void> _handleGoogleLogin() async {
    if (_isAuthBusy) return;
    setState(() {
      _isAuthBusy = true;
    });
    try {
      await widget.appState.signInWithGoogle();
    } catch (e, st) {
      debugPrint('Google Sign-In failed: $e\n$st');
      if (mounted) {
        ScaffoldMessenger.maybeOf(context)
          ?..hideCurrentSnackBar()
          ..showSnackBar(
            const SnackBar(
              backgroundColor: AppColors.error,
              content: Text(
                'ログインに失敗しました。接続設定をご確認ください。',
                style: TextStyle(color: AppColors.onError),
              ),
            ),
          );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isAuthBusy = false;
        });
      }
    }
  }

  Future<void> _handleLogout() async {
    if (_isAuthBusy) return;
    setState(() {
      _isAuthBusy = true;
    });
    try {
      await widget.appState.signOut();
    } finally {
      if (mounted) {
        setState(() {
          _isAuthBusy = false;
        });
      }
    }
  }

  Future<bool> _confirmDestructiveAction({
    required String title,
    required String message,
    required String confirmLabel,
    required Key confirmKey,
  }) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: AppColors.surface,
        title: Text(
          title,
          style: const TextStyle(
            color: AppColors.textPrimary,
            fontWeight: FontWeight.bold,
          ),
        ),
        content: Text(
          message,
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 13),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('キャンセル'),
          ),
          FilledButton(
            key: confirmKey,
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.error,
              foregroundColor: AppColors.onError,
            ),
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: Text(confirmLabel),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  Future<void> _handleClearData() async {
    if (_isAuthBusy) return;
    final confirmed = await _confirmDestructiveAction(
      title: 'データ消去',
      message: 'トレーニング履歴・部位設定・マシン設定・プロフィールを初期化します。この操作は取り消せません。',
      confirmLabel: '消去する',
      confirmKey: const Key('confirm_clear_data'),
    );
    if (!confirmed || !mounted) return;

    setState(() {
      _isAuthBusy = true;
    });
    try {
      await widget.appState.clearAllData();
      if (!mounted) return;
      _syncFromProfile(widget.appState.profile, force: true);
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.surfaceVariant,
            content: Text(
              'データを消去しました',
              style: TextStyle(color: AppColors.textPrimary),
            ),
          ),
        );
    } finally {
      if (mounted) {
        setState(() {
          _isAuthBusy = false;
        });
      }
    }
  }

  Future<void> _handleDeleteAccount() async {
    if (_isAuthBusy) return;
    final confirmed = await _confirmDestructiveAction(
      title: 'アカウント消去',
      message: '全データを消去し、アカウントを削除してログアウトします。この操作は取り消せません。',
      confirmLabel: '消去する',
      confirmKey: const Key('confirm_delete_account'),
    );
    if (!confirmed || !mounted) return;

    setState(() {
      _isAuthBusy = true;
    });
    try {
      await widget.appState.deleteAccount();
      if (!mounted) return;
      _syncFromProfile(widget.appState.profile, force: true);
      ScaffoldMessenger.maybeOf(context)
        ?..hideCurrentSnackBar()
        ..showSnackBar(
          const SnackBar(
            backgroundColor: AppColors.surfaceVariant,
            content: Text(
              'アカウントを消去しました',
              style: TextStyle(color: AppColors.textPrimary),
            ),
          ),
        );
    } finally {
      if (mounted) {
        setState(() {
          _isAuthBusy = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.appState.currentUser;
    final isLocalFallback = widget.appState.isLocalFallbackMode;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildMachineSelectionCard(context),
                  const SizedBox(height: 6),
                  _buildProfileCard(),
                  const SizedBox(height: 6),
                  _buildAuthCard(user, isLocalFallback),
                  const SizedBox(height: 6),
                  _buildDangerActionsRow(),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildMachineSelectionCard(BuildContext context) {
    final selectedCount = widget.appState.availableMachineIds.length;
    final totalCount = MasterData.machines.length;
    final selectedGym = widget.appState.selectedGym;
    final isFiltered = selectedCount < totalCount;

    return Material(
      color: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: AppColors.border),
      ),
      child: InkWell(
        key: const Key('btn_select_machines'),
        borderRadius: BorderRadius.circular(14),
        onTap: () {
          Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (_) =>
                  MachineSelectionScreen(appState: widget.appState),
            ),
          );
        },
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          child: Row(
            children: [
              const Icon(
                Icons.fitness_center,
                color: AppColors.tealAccent,
                size: 18,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'マシン',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    if (selectedGym != null)
                      Text(
                        selectedGym.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppColors.tealAccent,
                        ),
                      ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: isFiltered
                      ? AppColors.highlightSelectedSurface
                      : AppColors.surfaceVariant,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: isFiltered ? AppColors.tealAccent : AppColors.border,
                  ),
                ),
                child: Text(
                  '$selectedCount / $totalCount 台',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    color: isFiltered
                        ? AppColors.tealAccent
                        : AppColors.textSecondary,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              const Icon(
                Icons.chevron_right,
                color: AppColors.textSecondary,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProfileCard() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            '性別',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: 6),
          _buildGenderSelector(),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      '誕生年',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      key: const Key('birth_year_input'),
                      controller: _birthYearController,
                      keyboardType: TextInputType.number,
                      style: const TextStyle(
                        color: AppColors.textPrimary,
                        fontSize: 14,
                      ),
                      decoration: const InputDecoration(
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        hintText: '1995',
                        suffixText: '年',
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      '体重',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextField(
                      key: const Key('body_weight_input'),
                      controller: _bodyWeightController,
                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                      ),
                      style: const TextStyle(
                        color: AppColors.textPrimary,
                        fontSize: 14,
                      ),
                      decoration: const InputDecoration(
                        isDense: true,
                        contentPadding: EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 10,
                        ),
                        hintText: '65.0',
                        suffixText: 'kg',
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          const Text(
            '経験',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: 6),
          _buildExperienceSelector(),
          const SizedBox(height: 12),
          ElevatedButton(
            key: const Key('btn_save_profile'),
            onPressed: (_hasUnsavedChanges && !_isSavingProfile)
                ? _handleSaveProfile
                : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primaryAccent,
              foregroundColor: AppColors.onPrimaryAccent,
              disabledBackgroundColor: AppColors.surfaceVariant,
              disabledForegroundColor: AppColors.textTertiary,
              minimumSize: const Size.fromHeight(40),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: const Text(
              '保存',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGenderSelector() {
    return Container(
      key: const Key('gender_selector'),
      child: Row(
        children: [
          for (var i = 0; i < Gender.values.length; i++) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              child: _buildChoiceTile(
                label: Gender.values[i].label,
                selected: _selectedGender == Gender.values[i],
                onTap: () {
                  setState(() {
                    _selectedGender = Gender.values[i];
                  });
                },
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildExperienceSelector() {
    return Container(
      key: const Key('experience_selector'),
      child: Row(
        children: [
          for (var i = 0; i < ExperienceLevel.values.length; i++) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              child: _buildChoiceTile(
                label: ExperienceLevel.values[i].label,
                selected: _selectedExperience == ExperienceLevel.values[i],
                onTap: () {
                  setState(() {
                    _selectedExperience = ExperienceLevel.values[i];
                  });
                },
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildChoiceTile({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return Material(
      color: selected
          ? AppColors.highlightSelectedSurface
          : AppColors.surfaceVariant,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: selected ? AppColors.tealAccent : AppColors.border,
          width: selected ? 2.0 : 1.0,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 10),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                selected ? Icons.check_circle : Icons.radio_button_unchecked,
                size: 18,
                color: selected ? AppColors.tealAccent : AppColors.textSecondary,
              ),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  label,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: selected
                        ? AppColors.tealAccent
                        : AppColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAuthCard(AuthUser? user, bool isLocalFallback) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: user != null
          ? Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user.displayName ?? user.id,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      if (user.email != null)
                        Text(
                          user.email!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textSecondary,
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                OutlinedButton(
                  key: const Key('btn_logout'),
                  onPressed: _isAuthBusy ? null : _handleLogout,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.textPrimary,
                    side: const BorderSide(color: AppColors.border),
                    minimumSize: const Size(0, 40),
                  ),
                  child: const Text('ログアウト'),
                ),
              ],
            )
          : ElevatedButton.icon(
              key: const Key('btn_google_login'),
              onPressed: _isAuthBusy ? null : _handleGoogleLogin,
              icon: const Icon(Icons.login),
              label: const Text(
                'Googleでログイン',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.tealAccent,
                foregroundColor: Colors.black,
                minimumSize: const Size.fromHeight(44),
              ),
            ),
    );
  }

  Widget _buildDangerActionsRow() {
    return Row(
      children: [
        Expanded(
          child: OutlinedButton(
            key: const Key('btn_clear_data'),
            onPressed: _isAuthBusy ? null : _handleClearData,
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.error,
              side: const BorderSide(color: AppColors.border),
              minimumSize: const Size(0, 38),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: const Text(
              'データ消去',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
            ),
          ),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: OutlinedButton(
            key: const Key('btn_delete_account'),
            onPressed: _isAuthBusy ? null : _handleDeleteAccount,
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.error,
              side: const BorderSide(color: AppColors.border),
              minimumSize: const Size(0, 38),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: const Text(
              'アカウント消去',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold),
            ),
          ),
        ),
      ],
    );
  }
}
