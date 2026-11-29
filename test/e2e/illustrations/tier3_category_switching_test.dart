import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noukin/controllers/training_session_controller.dart';
import 'package:noukin/data/master_data.dart';
import 'package:noukin/models/models.dart';
import 'package:noukin/services/earphone_audio_service.dart';

import 'illustrations_test_helpers.dart';

List<Machine> _sixCategoryMachines() {
  return MuscleGroup.values
      .map(
        (group) =>
            MasterData.machineById[kRepresentativeMachineIdByCategory[group]!]!,
      )
      .toList();
}

void main() {
  group('Tier 3 — Cross-Category Exercise Switching & UI Combinations', () {
    testWidgets(
      'T3-01: Sequential btn_next_workout switching across all 6 MuscleGroups renders 6 distinct decoded RawImages',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();
        expect(machines.map((m) => m.category).toSet().length, 6);

        await pumpTrainingScreenWithMachines(tester, machines);
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);

        final seenAssetNames = <String>[];
        for (var i = 0; i < machines.length; i++) {
          if (i == 0) {
            // First tap changes button from "開始" to "次へ" while staying on index 0.
            expect(readWidgetTextByKey(tester, 'exercise_title'), machines[0].name);
          } else {
            PaintingBinding.instance.imageCache.clear();
            await tapKey(tester, 'btn_next_workout');
            await pumpUntilExerciseImageSettled(tester, expectFallback: false);
            expect(readWidgetTextByKey(tester, 'exercise_title'), machines[i].name);
          }

          expectExerciseImageDecoded(
            tester,
            machineId: machines[i].id,
            errorCollector: errors,
            contextLabel: 'Category ${machines[i].category.name} (${machines[i].id})',
          );
          expectNoRenderOverflow(tester);

          final assetName = readDisplayedAssetImageName(tester);
          expect(assetName, isNotNull);
          seenAssetNames.add(assetName!);

          if (i == 0) {
            await tapKey(tester, 'btn_next_workout');
          }
        }

        expect(seenAssetNames.length, 6);
        expect(seenAssetNames.toSet().length, 6);
      },
    );

    testWidgets(
      'T3-02: Bottom sheet swap (btn_select_exercise) across 6 MuscleGroups updates illustration and preserves 1 / 6 progress',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();

        await pumpTrainingScreenWithMachines(tester, machines);
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[0].id,
          errorCollector: errors,
        );

        final initialAsset = readDisplayedAssetImageName(tester);
        expect(readWidgetTextByKey(tester, 'exercise_progress_badge'), contains('1 / 6'));

        for (final swapIndex in const <int>[1, 2, 3, 4, 5]) {
          PaintingBinding.instance.imageCache.clear();
          await tapKey(tester, 'btn_select_exercise');
          expect(find.byType(BottomSheet), findsOneWidget);
          expectNoRenderOverflow(tester);

          await tapKey(tester, 'swap_exercise_option_$swapIndex');
          expect(find.byType(BottomSheet), findsNothing);

          await pumpUntilExerciseImageSettled(tester, expectFallback: false);

          expect(
            readWidgetTextByKey(tester, 'exercise_progress_badge'),
            contains('1 / 6'),
          );
          expectExerciseImageDecoded(
            tester,
            machineId: machines[swapIndex].id,
            errorCollector: errors,
            contextLabel: 'BottomSheet swap to option $swapIndex',
          );
          expectNoRenderOverflow(tester);

          final swappedAsset = readDisplayedAssetImageName(tester);
          expect(swappedAsset, isNotNull);
          expect(swappedAsset, isNot(equals(initialAsset)));
        }
      },
    );

    testWidgets(
      'T3-03: Keyboard ButtonAction cross-category exercise preview (adjustValue) and commit updates RawImage cleanly',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();
        final tts = FakeTtsService();
        final sfx = FakeSoundEffectService();

        final controller = await pumpTrainingScreenWithMachines(
          tester,
          machines,
          ttsService: tts,
          soundEffectService: sfx,
        );
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[0].id,
          errorCollector: errors,
        );
        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[0].name);

        // Enter adjustSelect -> enter adjustValue on AdjustmentTarget.exercise.
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
        await tester.pumpAndSettle();
        expect(controller.mode, TrainingMode.adjustSelect);
        expect(controller.selectedTarget, AdjustmentTarget.exercise);

        await tester.sendKeyEvent(LogicalKeyboardKey.space);
        await tester.pumpAndSettle();
        expect(controller.mode, TrainingMode.adjustValue);

        // Preview index 1 (chest) and index 2 (back) via volumeUp (ArrowUp).
        PaintingBinding.instance.imageCache.clear();
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
        await tester.pump(const Duration(milliseconds: 800));
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[1].name);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[1].id,
          errorCollector: errors,
          contextLabel: 'Keyboard preview ${machines[1].id}',
        );

        PaintingBinding.instance.imageCache.clear();
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowUp);
        await tester.pump(const Duration(milliseconds: 800));
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[2].name);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[2].id,
          errorCollector: errors,
          contextLabel: 'Keyboard preview ${machines[2].id}',
        );

        // Commit swap (Space) and finish adjustment (ArrowRight -> normal mode).
        await tester.sendKeyEvent(LogicalKeyboardKey.space);
        await tester.pumpAndSettle();
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
        await tester.pumpAndSettle();

        expect(controller.mode, TrainingMode.normal);
        expect(controller.isStarted, isTrue);
        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[2].name);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[2].id,
          errorCollector: errors,
          contextLabel: 'Keyboard committed ${machines[2].id}',
        );
      },
    );

    testWidgets(
      'T3-04: Counter edits (weight/reps/sets) and voice volume slider persist properly across category switches',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();

        final controller = await pumpTrainingScreenWithMachines(
          tester,
          machines,
        );
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[0].id,
          errorCollector: errors,
        );

        final mac0InitialWeight = readCounterCardNumericValue(
          tester,
          'card_weight',
        );
        final mac0InitialReps = readCounterCardNumericValue(
          tester,
          'card_reps',
        );
        final mac0InitialSets = readCounterCardNumericValue(
          tester,
          'card_sets',
        );

        await tapCounterButton(tester, 'card_weight', increment: true);
        await tapCounterButton(tester, 'card_reps', increment: true);
        await tapCounterButton(tester, 'card_sets', increment: false);
        await tester.pumpAndSettle();

        expect(
          readCounterCardNumericValue(tester, 'card_weight'),
          mac0InitialWeight + 2.5,
        );
        expect(
          readCounterCardNumericValue(tester, 'card_reps'),
          mac0InitialReps + 1,
        );
        expect(
          readCounterCardNumericValue(tester, 'card_sets'),
          mac0InitialSets - 1,
        );

        final sliderFinder = find.byKey(const Key('slider_voice_volume'));
        await tester.ensureVisible(sliderFinder);
        await tester.drag(sliderFinder, const Offset(-80, 0));
        await tester.pumpAndSettle();
        final editedVolume = controller.voiceVolume;
        final editedVolumeLabel = readWidgetTextByKey(
          tester,
          'voice_volume_percent',
        );

        // Advance to index 1 (chest): verify independent counters & shared volume.
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_next_workout');
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);

        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[1].name);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[1].id,
          errorCollector: errors,
          contextLabel: 'After switch to ${machines[1].id}',
        );
        expect(
          readCounterCardNumericValue(tester, 'card_weight'),
          machines[1].baseWeight,
        );
        expect(controller.voiceVolume, editedVolume);
        expect(
          readWidgetTextByKey(tester, 'voice_volume_percent'),
          editedVolumeLabel,
        );

        // Swap index 0 back to current position and confirm edited counters persisted.
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_select_exercise');
        await tapKey(tester, 'swap_exercise_option_0');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);

        expect(readWidgetTextByKey(tester, 'exercise_title'), machines[0].name);
        expectExerciseImageDecoded(
          tester,
          machineId: machines[0].id,
          errorCollector: errors,
          contextLabel: 'After swap back to ${machines[0].id}',
        );
        expect(
          readCounterCardNumericValue(tester, 'card_weight'),
          mac0InitialWeight + 2.5,
        );
        expect(
          readCounterCardNumericValue(tester, 'card_reps'),
          mac0InitialReps + 1,
        );
        expect(
          readCounterCardNumericValue(tester, 'card_sets'),
          mac0InitialSets - 1,
        );
      },
    );

    testWidgets(
      'T3-05: Alternating valid PNGs and synthetic fallback machines in one session transitions cleanly without stale textures',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final mac1 = MasterData.machineById['mac1']!;
        final mac11Null = MasterData.machineById['mac11']!.copyWith(
          clearImageAssetPath: true,
        );
        final mac16 = MasterData.machineById['mac16']!;
        const missingPath = 'assets/images/workout/missing_alternating.png';
        final mac21Missing = MasterData.machineById['mac21']!.copyWith(
          imageAssetPath: missingPath,
        );
        final mac27 = MasterData.machineById['mac27']!;
        final mac24Empty = MasterData.machineById['mac24']!.copyWith(
          imageAssetPath: '',
        );
        final mac11 = MasterData.machineById['mac11']!;

        await pumpTrainingScreenWithMachines(tester, [
          mac1,
          mac11Null,
          mac16,
          mac21Missing,
          mac27,
          mac24Empty,
          mac11,
        ]);

        // 0: valid mac1
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: mac1.id,
          errorCollector: errors,
        );

        // Start + advance to 1: null mac11
        await tapKey(tester, 'btn_next_workout');
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(
          tester,
          expectFallback: true,
          expectedMachineName: mac11Null.name,
        );
        expectExerciseImageFallback(
          tester,
          expectedMachineName: mac11Null.name,
          errorCollector: errors,
        );

        // Advance to 2: valid mac16
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: mac16.id,
          errorCollector: errors,
        );

        // Advance to 3: missing mac21
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(
          tester,
          expectFallback: true,
          expectedMachineName: mac21Missing.name,
        );
        expectExerciseImageFallback(
          tester,
          expectedMachineName: mac21Missing.name,
          expectedAssetPath: missingPath,
          errorCollector: errors,
        );

        // Advance to 4: valid mac27 (clears stale errorBuilder from mac21Missing)
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: mac27.id,
          errorCollector: errors,
        );

        // Advance to 5: empty imageAssetPath mac24
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(
          tester,
          expectFallback: true,
          expectedMachineName: mac24Empty.name,
        );
        expectExerciseImageFallback(
          tester,
          expectedMachineName: mac24Empty.name,
          errorCollector: errors,
        );

        // Advance to 6: valid mac11
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_next_workout');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: mac11.id,
          errorCollector: errors,
        );
      },
    );

    testWidgets(
      'T3-06: Compact viewport (360x640) across 6-category switching and swap bottom sheet caps image height <= 150.0 with zero overflow',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();
        final expectedOrder = List<Machine>.from(machines);

        await pumpTrainingScreenWithMachines(
          tester,
          machines,
          viewportSize: const Size(360, 640),
        );
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expectExerciseImageDecoded(
          tester,
          machineId: expectedOrder[0].id,
          errorCollector: errors,
        );
        expect(
          tester.getSize(find.byKey(const Key('exercise_image'))).height,
          lessThanOrEqualTo(150.0),
        );
        expectNoRenderOverflow(tester);

        // Swap on compact viewport.
        PaintingBinding.instance.imageCache.clear();
        await tapKey(tester, 'btn_select_exercise');
        expect(find.byType(BottomSheet), findsOneWidget);
        expectNoRenderOverflow(tester);
        await tapKey(tester, 'swap_exercise_option_3');
        final swapped = expectedOrder[0];
        expectedOrder[0] = expectedOrder[3];
        expectedOrder[3] = swapped;
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expect(
          readWidgetTextByKey(tester, 'exercise_title'),
          expectedOrder[0].name,
        );
        expectExerciseImageDecoded(
          tester,
          machineId: expectedOrder[0].id,
          errorCollector: errors,
        );
        expect(
          tester.getSize(find.byKey(const Key('exercise_image'))).height,
          lessThanOrEqualTo(150.0),
        );
        expectNoRenderOverflow(tester);

        // Advance through remaining exercises on compact viewport.
        await tapKey(tester, 'btn_next_workout');
        for (var i = 1; i < expectedOrder.length; i++) {
          PaintingBinding.instance.imageCache.clear();
          await tapKey(tester, 'btn_next_workout');
          await pumpUntilExerciseImageSettled(tester, expectFallback: false);
          expect(
            readWidgetTextByKey(tester, 'exercise_title'),
            expectedOrder[i].name,
          );
          expectExerciseImageDecoded(
            tester,
            machineId: expectedOrder[i].id,
            errorCollector: errors,
          );
          expect(
            tester.getSize(find.byKey(const Key('exercise_image'))).height,
            lessThanOrEqualTo(150.0),
          );
          expectNoRenderOverflow(tester);
        }
      },
    );

    testWidgets(
      'T3-07: Normal (390x844) and wide (1280x800) viewports render long-title machines cleanly with image height <= 220.0',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final longTitleMachines = <Machine>[
          MasterData.machineById['mac13']!,
          MasterData.machineById['mac14']!,
          MasterData.machineById['mac18']!,
          MasterData.machineById['mac26']!,
        ];

        for (final viewport in const <Size>[
          Size(390, 844),
          Size(1280, 800),
        ]) {
          await pumpTrainingScreenWithMachines(
            tester,
            longTitleMachines,
            viewportSize: viewport,
          );
          await pumpUntilExerciseImageSettled(tester, expectFallback: false);
          expectExerciseImageDecoded(
            tester,
            machineId: longTitleMachines[0].id,
            errorCollector: errors,
          );
          expect(
            tester.getSize(find.byKey(const Key('exercise_image'))).height,
            lessThanOrEqualTo(220.0),
          );
          expectNoRenderOverflow(tester);

          await tapKey(tester, 'btn_next_workout');
          for (var i = 1; i < longTitleMachines.length; i++) {
            PaintingBinding.instance.imageCache.clear();
            await tapKey(tester, 'btn_next_workout');
            await pumpUntilExerciseImageSettled(tester, expectFallback: false);
            expect(
              readWidgetTextByKey(tester, 'exercise_title'),
              longTitleMachines[i].name,
            );
            expectExerciseImageDecoded(
              tester,
              machineId: longTitleMachines[i].id,
              errorCollector: errors,
              contextLabel:
                  '${viewport.width}x${viewport.height} ${longTitleMachines[i].id}',
            );
            expect(
              tester.getSize(find.byKey(const Key('exercise_image'))).height,
              lessThanOrEqualTo(220.0),
            );
            expectNoRenderOverflow(tester);
          }
        }
      },
    );

    testWidgets(
      'T3-08: Rapid consecutive btn_next_workout taps across 6 categories settle cleanly on the final RawImage without ImageStream errors',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final machines = _sixCategoryMachines();

        await pumpTrainingScreenWithMachines(tester, machines);
        await tester.pump();

        final nextBtn = find.byKey(const Key('btn_next_workout'));
        expect(nextBtn, findsOneWidget);
        await tester.ensureVisible(nextBtn);

        // 1 tap to start ("開始" -> "次へ") + 5 rapid taps to jump to index 5.
        for (var tap = 0; tap < 6; tap++) {
          await tester.tap(nextBtn);
          await tester.pump();
        }

        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        expect(readWidgetTextByKey(tester, 'exercise_title'), machines.last.name);
        expectExerciseImageDecoded(
          tester,
          expectedAssetPath: kCanonicalWorkoutAssetPaths[machines.last.id],
          machineId: machines.last.id,
          errorCollector: errors,
          contextLabel: 'Final machine after rapid taps (${machines.last.id})',
        );
        expectNoRenderOverflow(tester);
      },
    );
  });
}
