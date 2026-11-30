import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../controllers/training_session_controller.dart';
import '../models/models.dart';
import '../services/earphone_audio_service.dart';
import '../theme/app_colors.dart';

/// 画面 A2: トレーニング中画面（noukin_app UI 忠実移植）
class TrainingScreen extends StatefulWidget {
  final TrainingSessionController controller;
  final FutureOr<void> Function()? onCompleted;
  final VoidCallback? onBackPressed;

  const TrainingScreen({
    super.key,
    required this.controller,
    this.onCompleted,
    this.onBackPressed,
  });

  @override
  State<TrainingScreen> createState() => _TrainingScreenState();
}

class _TrainingScreenState extends State<TrainingScreen> {
  final FocusNode _keyboardFocusNode = FocusNode();
  bool _hasNavigatedToReview = false;

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_onControllerChanged);
    KeyEventChannelDispatcher.instance.registerListener(_onHardwareKeyAction);
  }

  @override
  void didUpdateWidget(covariant TrainingScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_onControllerChanged);
      widget.controller.addListener(_onControllerChanged);
      _hasNavigatedToReview = false;
    }
  }

  @override
  void dispose() {
    KeyEventChannelDispatcher.instance.unregisterListener(_onHardwareKeyAction);
    widget.controller.removeListener(_onControllerChanged);
    _keyboardFocusNode.dispose();
    super.dispose();
  }

  void _onControllerChanged() {
    if (mounted) {
      setState(() {});
    }
  }

  void _onHardwareKeyAction(ButtonAction action) {
    if (!mounted || _hasNavigatedToReview) return;
    final isCurrentRoute = ModalRoute.of(context)?.isCurrent ?? true;
    if (!isCurrentRoute) return;
    unawaited(_handleButtonAction(action));
  }

  Future<void> _handleButtonAction(ButtonAction action) async {
    if (_hasNavigatedToReview) return;
    final completed = widget.controller.handleButtonAction(action);
    if (!completed) return;
    await _completeAndNavigate();
  }

  Future<void> _handlePrimaryAction() async {
    if (_hasNavigatedToReview) return;
    final completed = widget.controller.advanceOrComplete();
    if (!completed) return;
    await _completeAndNavigate();
  }

  Future<void> _completeAndNavigate() async {
    if (_hasNavigatedToReview) return;
    _hasNavigatedToReview = true;
    unawaited(KeyEventChannelDispatcher.instance.setInterceptionEnabled(false));
    try {
      await widget.onCompleted?.call();
    } finally {
      if (mounted) {
        _hasNavigatedToReview = false;
        final isCurrentRoute = ModalRoute.of(context)?.isCurrent ?? true;
        if (isCurrentRoute) {
          unawaited(
            KeyEventChannelDispatcher.instance.setInterceptionEnabled(true),
          );
        }
      }
    }
  }

  /// PC/デスクトップ検証用のキーボードショートカット処理
  KeyEventResult _handleKeyboardEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent || _hasNavigatedToReview) {
      return KeyEventResult.ignored;
    }
    final key = event.logicalKey;

    if (key == LogicalKeyboardKey.space ||
        key == LogicalKeyboardKey.mediaPlayPause) {
      unawaited(_handleButtonAction(ButtonAction.mediaPlayPause));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft ||
        key == LogicalKeyboardKey.mediaTrackPrevious) {
      unawaited(_handleButtonAction(ButtonAction.mediaPrevious));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.mediaTrackNext) {
      unawaited(_handleButtonAction(ButtonAction.mediaNext));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp ||
        key == LogicalKeyboardKey.audioVolumeUp) {
      unawaited(_handleButtonAction(ButtonAction.volumeUp));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown ||
        key == LogicalKeyboardKey.audioVolumeDown) {
      unawaited(_handleButtonAction(ButtonAction.volumeDown));
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _showExerciseSwapBottomSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (sheetContext) {
        final exercises = widget.controller.exercises;
        final currentIdx = widget.controller.currentIndex;
        final maxSheetHeight = MediaQuery.sizeOf(sheetContext).height * 0.75;

        return SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: maxSheetHeight),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text(
                    '種目変更（現在の種目と順番を入れ替え）',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Flexible(
                    child: SingleChildScrollView(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: List.generate(exercises.length, (index) {
                          final item = exercises[index];
                          final isCurrent = index == currentIdx;
                          final wText =
                              TrainingSessionController.formatWeightNumber(
                                item.weightKg,
                              );
                          return ListTile(
                            key: Key('swap_exercise_option_$index'),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            tileColor: isCurrent
                                ? AppColors.surfaceVariant
                                : Colors.transparent,
                            leading: Icon(
                              isCurrent
                                  ? Icons.check_circle
                                  : Icons.swap_vert,
                              color: isCurrent
                                  ? AppColors.primaryAccent
                                  : AppColors.tealAccent,
                            ),
                            title: Text(
                              '${index + 1}. ${item.machine.name}',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: isCurrent
                                    ? AppColors.primaryAccent
                                    : AppColors.textPrimary,
                              ),
                            ),
                            subtitle: Text(
                              '$wText kg / ${item.reps} 回 / ${item.sets} セット',
                              style: const TextStyle(
                                color: AppColors.textSecondary,
                              ),
                            ),
                            onTap: () {
                              Navigator.of(sheetContext).pop();
                              widget.controller.swapExercise(index);
                            },
                          );
                        }),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    final exercise = controller.displayedExerciseOrNull;
    if (exercise == null) {
      return ColoredBox(
        color: AppColors.surface,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Scaffold(
              backgroundColor: AppColors.background,
              body: SafeArea(
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(8, 8, 16, 0),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: IconButton(
                          key: const Key('training_back_button'),
                          icon: const Icon(Icons.arrow_back),
                          tooltip: 'メイン画面へ戻る',
                          onPressed:
                              widget.onBackPressed ??
                              () => Navigator.of(context).pop(),
                        ),
                      ),
                    ),
                    const Expanded(
                      child: Center(
                        child: Text(
                          '実施可能な種目がありません。',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }

    final mode = controller.mode;
    final target = controller.selectedTarget;
    final isExerciseSelectedInB =
        mode == TrainingMode.adjustSelect &&
        target == AdjustmentTarget.exercise;
    final isExerciseEditingInC =
        mode == TrainingMode.adjustValue && target == AdjustmentTarget.exercise;

    return Focus(
      focusNode: _keyboardFocusNode,
      autofocus: true,
      onKeyEvent: _handleKeyboardEvent,
      child: ColoredBox(
        color: AppColors.surface,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: Scaffold(
              backgroundColor: AppColors.background,
              body: SafeArea(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 8, 16, 4),
                      child: Row(
                        children: [
                          IconButton(
                            key: const Key('training_back_button'),
                            icon: const Icon(Icons.arrow_back),
                            tooltip: 'メイン画面へ戻る',
                            onPressed:
                                widget.onBackPressed ??
                                () => Navigator.of(context).pop(),
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Align(
                              alignment: Alignment.center,
                              child: GestureDetector(
                                key: const Key('btn_select_exercise'),
                                onTap: _showExerciseSwapBottomSheet,
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 160),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isExerciseEditingInC
                                        ? AppColors.primaryAccent.withAlpha(45)
                                        : (isExerciseSelectedInB
                                              ? AppColors.tealAccent
                                                    .withAlpha(35)
                                              : Colors.transparent),
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(
                                      color: isExerciseEditingInC
                                          ? AppColors.primaryAccent
                                          : (isExerciseSelectedInB
                                                ? AppColors.tealAccent
                                                : Colors.transparent),
                                      width:
                                          (isExerciseEditingInC ||
                                              isExerciseSelectedInB)
                                          ? 2.0
                                          : 1.0,
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Flexible(
                                        child: Text(
                                          exercise.machine.name,
                                          key: const Key('exercise_title'),
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontSize:
                                                isExerciseEditingInC ? 22 : 20,
                                            fontWeight: FontWeight.bold,
                                            letterSpacing: 0.8,
                                            color: isExerciseEditingInC
                                                ? AppColors.primaryAccent
                                                : (isExerciseSelectedInB
                                                      ? AppColors.tealAccent
                                                      : AppColors.textPrimary),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 4),
                                      Icon(
                                        Icons.swap_horiz,
                                        size: 18,
                                        color: isExerciseEditingInC
                                            ? AppColors.primaryAccent
                                            : AppColors.textSecondary,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 40),
                        ],
                      ),
                    ),
                    Expanded(
                      child: LayoutBuilder(
                        builder: (context, constraints) {
                          final isCompact = constraints.maxHeight < 560;
                          return Padding(
                            padding: const EdgeInsets.fromLTRB(20, 2, 20, 8),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                _buildProgressBadge(controller, exercise),
                            Expanded(
                              child: Center(
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 8.0,
                                  ),
                                  child: ClipRRect(
                                    key: const Key('exercise_image'),
                                    borderRadius: BorderRadius.circular(16),
                                    child: ConstrainedBox(
                                      constraints: BoxConstraints(
                                        maxHeight: isCompact ? 150.0 : 220.0,
                                      ),
                                      child: _buildExerciseImage(
                                        exercise,
                                        isCompact: isCompact,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            _buildTargetMusclesBadge(exercise),
                            Padding(
                              padding: const EdgeInsets.only(bottom: 6.0),
                              child: ElevatedButton(
                                key: const Key('btn_next_workout'),
                                onPressed: _handlePrimaryAction,
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: AppColors.primaryAccent,
                                  foregroundColor: AppColors.onPrimaryAccent,
                                  minimumSize: const Size.fromHeight(50),
                                  elevation: 4,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                ),
                                child: Text(
                                  controller.isStarted ? '次へ' : '開始',
                                  style: const TextStyle(
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ),
                            _buildCounterCard(
                              cardKey: const Key('card_weight'),
                              target: AdjustmentTarget.weight,
                              label: '重量',
                              valueText: controller.formattedWeightDisplay,
                              downKey: const Key('btn_weight_down'),
                              upKey: const Key('btn_weight_up'),
                              onDown: () => controller.adjustWeight(
                                -TrainingSessionController.weightStepKg,
                              ),
                              onUp: () => controller.adjustWeight(
                                TrainingSessionController.weightStepKg,
                              ),
                            ),
                            _buildCounterCard(
                              cardKey: const Key('card_reps'),
                              target: AdjustmentTarget.reps,
                              label: 'レップ数',
                              valueText: '${controller.reps} 回',
                              downKey: const Key('btn_reps_down'),
                              upKey: const Key('btn_reps_up'),
                              onDown: () => controller.adjustReps(-1),
                              onUp: () => controller.adjustReps(1),
                            ),
                            _buildCounterCard(
                              cardKey: const Key('card_sets'),
                              target: AdjustmentTarget.sets,
                              label: 'セット数',
                              valueText: '${controller.sets} セット',
                              downKey: const Key('btn_sets_down'),
                              upKey: const Key('btn_sets_up'),
                              onDown: () => controller.adjustSets(-1),
                              onUp: () => controller.adjustSets(1),
                            ),
                            _buildVoiceVolumeCard(controller),
                          ],
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
    ),
    );
  }

  Widget _buildProgressBadge(
    TrainingSessionController controller,
    PrescribedExercise exercise,
  ) {
    return Container(
      key: const Key('exercise_progress_badge'),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppColors.border),
      ),
      child: Text(
        '種目 ${controller.progressText} ・ ${exercise.sets} セット',
        style: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.bold,
          color: AppColors.tealAccent,
        ),
      ),
    );
  }

  Widget _buildExerciseImage(
    PrescribedExercise exercise, {
    required bool isCompact,
  }) {
    final assetPath = exercise.machine.imageAssetPath;
    if (assetPath == null || assetPath.isEmpty) {
      return _buildImageFallback(
        exercise.machine.name,
        null,
        isCompact: isCompact,
      );
    }
    return Image.asset(
      assetPath,
      fit: BoxFit.contain,
      errorBuilder: (context, error, stackTrace) {
        return _buildImageFallback(
          exercise.machine.name,
          assetPath,
          isCompact: isCompact,
        );
      },
    );
  }

  Widget _buildImageFallback(
    String machineName,
    String? assetPath, {
    required bool isCompact,
  }) {
    return Container(
      width: double.infinity,
      height: isCompact ? 140.0 : 180.0,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.fitness_center,
            size: isCompact ? 44 : 56,
            color: AppColors.tealAccent,
          ),
          const SizedBox(height: 8),
          Text(
            machineName,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: isCompact ? 16 : 18,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
          if (assetPath != null) ...[
            const SizedBox(height: 4),
            Text(
              assetPath,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 12,
                color: AppColors.textTertiary,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildTargetMusclesBadge(PrescribedExercise exercise) {
    final primaryText = exercise.primaryMuscleNames.isNotEmpty
        ? exercise.primaryMuscleNames.join('・')
        : 'なし';
    final synergistText = exercise.synergistMuscleNames.join('・');

    return Container(
      key: const Key('target_muscles_badge'),
      margin: const EdgeInsets.only(bottom: 10.0),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '〇 主動筋: $primaryText',
            softWrap: true,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: AppColors.tealAccent,
            ),
          ),
          if (synergistText.isNotEmpty) ...[
            const SizedBox(height: 3),
            Text(
              '△ 協働筋: $synergistText',
              softWrap: true,
              style: const TextStyle(
                fontSize: 12,
                color: AppColors.textSecondary,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildCounterCard({
    required Key cardKey,
    required AdjustmentTarget target,
    required String label,
    required String valueText,
    required Key downKey,
    required Key upKey,
    required VoidCallback onDown,
    required VoidCallback onUp,
  }) {
    final isSelectedInB =
        widget.controller.mode == TrainingMode.adjustSelect &&
        widget.controller.selectedTarget == target;
    final isEditingInC =
        widget.controller.mode == TrainingMode.adjustValue &&
        widget.controller.selectedTarget == target;

    final borderColor = isEditingInC
        ? AppColors.primaryAccent
        : (isSelectedInB ? AppColors.tealAccent : AppColors.border);
    final borderWidth = (isEditingInC || isSelectedInB) ? 2.0 : 1.0;
    final cardColor = isEditingInC
        ? AppColors.highlightEditingSurface
        : (isSelectedInB
              ? AppColors.highlightSelectedSurface
              : AppColors.surface);
    final valueColor = isEditingInC
        ? AppColors.primaryAccent
        : AppColors.tealAccent;

    return Card(
      key: cardKey,
      color: cardColor,
      margin: const EdgeInsets.symmetric(vertical: 2),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: borderColor, width: borderWidth),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            IconButton.filledTonal(
              key: downKey,
              icon: const Icon(Icons.remove, size: 18),
              onPressed: onDown,
              style: IconButton.styleFrom(
                backgroundColor: AppColors.surfaceVariant,
                foregroundColor: valueColor,
                minimumSize: const Size(38, 38),
                padding: EdgeInsets.zero,
              ),
            ),
            Flexible(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 12,
                      color: (isEditingInC || isSelectedInB)
                          ? AppColors.textPrimary
                          : AppColors.textSecondary,
                      fontWeight: (isEditingInC || isSelectedInB)
                          ? FontWeight.bold
                          : FontWeight.w500,
                    ),
                  ),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      valueText,
                      style: TextStyle(
                        fontSize: isEditingInC ? 24 : 20,
                        fontWeight: FontWeight.bold,
                        color: valueColor,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            IconButton.filledTonal(
              key: upKey,
              icon: const Icon(Icons.add, size: 18),
              onPressed: onUp,
              style: IconButton.styleFrom(
                backgroundColor: AppColors.surfaceVariant,
                foregroundColor: valueColor,
                minimumSize: const Size(38, 38),
                padding: EdgeInsets.zero,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildVoiceVolumeCard(TrainingSessionController controller) {
    final volume = controller.voiceVolume;
    final percent = (volume * 100).round();
    final isMuted = controller.isVoiceMuted;

    return Card(
      key: const Key('card_voice_volume'),
      color: AppColors.surface,
      margin: const EdgeInsets.symmetric(vertical: 2),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: AppColors.border),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 2),
        child: Row(
          children: [
            Icon(
              isMuted ? Icons.volume_off : Icons.volume_up,
              size: 18,
              color: isMuted
                  ? AppColors.textTertiary
                  : AppColors.textSecondary,
            ),
            const SizedBox(width: 6),
            const Text(
              '音声',
              style: TextStyle(
                fontSize: 12,
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w500,
              ),
            ),
            Expanded(
              child: SliderTheme(
                data: SliderTheme.of(context).copyWith(
                  activeTrackColor: AppColors.tealAccent,
                  inactiveTrackColor: AppColors.trackInactive,
                  thumbColor: AppColors.tealAccent,
                  overlayColor: AppColors.tealAccent.withValues(alpha: 0.2),
                  trackHeight: 4,
                ),
                child: Slider(
                  key: const Key('slider_voice_volume'),
                  value: volume,
                  min: 0.0,
                  max: 1.0,
                  divisions: 20,
                  onChanged: controller.setVoiceVolume,
                ),
              ),
            ),
            Text(
              '$percent%',
              key: const Key('voice_volume_percent'),
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                color: isMuted
                    ? AppColors.textTertiary
                    : AppColors.tealAccent,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
