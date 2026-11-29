import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noukin/data/master_data.dart';
import 'package:noukin/models/models.dart';

import 'illustrations_test_helpers.dart';

void main() {
  group('Tier 4 — End-to-End NoukinApp Workout Journeys', () {
    testWidgets(
      'T4-01: Standard 45m course (TrainingPreScreen -> TrainingScreen 4 exercises -> ReviewScreen -> TrainingPreScreen)',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        await pumpNoukinApp(tester, clock: fixedClock(kClockDaytime1300));
        expectNoRenderOverflow(tester);

        await tapKey(tester, 'course_standard');
        await tapKey(tester, 'condition_normal');
        await tapKey(tester, 'btn_start_workout');

        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 4,
          errorCollector: errors,
        );
        expect(completed.length, 4);
        expect(completed.map((m) => m.id).toSet().length, 4);

        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');
        expectNoRenderOverflow(tester);

        final persisted = await loadPersistedAppState(
          fixedClock(kClockDaytime1300),
        );
        expect(persisted.sessionHistory.length, 1);
        expect(
          persisted.sessionHistory.single.durationCourse,
          WorkoutDurationCourse.standard45,
        );
        expect(persisted.sessionHistory.single.exercises.length, 4);
      },
    );

    testWidgets(
      'T4-02: Custom machine selection via MachineSelectionScreen limits prescribed exercises and renders their PNGs',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        await pumpNoukinApp(tester, clock: fixedClock(kClockMorning0800));

        const allowedIds = <String>{'mac24', 'mac25', 'mac26'};
        await configureEnabledMachinesViaSettingsUi(tester, allowedIds);

        await tapNavTab(tester, 'nav_tab_training');
        await tapKey(tester, 'course_short');
        await tapKey(tester, 'btn_start_workout');

        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 2,
          errorCollector: errors,
        );
        for (final machine in completed) {
          expect(
            allowedIds.contains(machine.id),
            isTrue,
            reason:
                'Only selected machines $allowedIds may be prescribed, got ${machine.id}',
          );
        }

        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');
        expectNoRenderOverflow(tester);
      },
    );

    testWidgets(
      'T4-03: Two-run 6-category coverage (course_full + course_short via supercompensation rotation) displays all 6 MuscleGroups',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final clock = MutableTestClock(kClockDaytime1300);
        await pumpNoukinApp(tester, clock: clock.call);

        const onePerCategoryIds = <String>{
          'mac1',
          'mac11',
          'mac16',
          'mac21',
          'mac24',
          'mac27',
        };
        await configureEnabledMachinesViaSettingsUi(tester, onePerCategoryIds);

        // First run: course_full picks 5 distinct categories.
        await tapNavTab(tester, 'nav_tab_training');
        await tapKey(tester, 'course_full');
        await tapKey(tester, 'condition_normal');
        await tapKey(tester, 'btn_start_workout');

        final run1Machines = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 5,
          errorCollector: errors,
        );
        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');

        final run1Categories = run1Machines.map((m) => m.category).toSet();
        expect(run1Categories.length, 5);

        // Second run: supercompensation recovery guards run-1 primaries so the 6th category is selected.
        await tapKey(tester, 'course_short');
        await tapKey(tester, 'condition_normal');
        await tapKey(tester, 'btn_start_workout');

        final run2Machines = await completeWorkoutVerifyingAllImages(
          tester,
          errorCollector: errors,
        );
        expect(run2Machines, isNotEmpty);
        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');

        final allCategoriesCovered = <MuscleGroup>{
          ...run1Machines.map((m) => m.category),
          ...run2Machines.map((m) => m.category),
        };
        expect(
          allCategoriesCovered,
          MuscleGroup.values.toSet(),
          reason:
              'Two consecutive runs across 6 representative machines must cover all 6 MuscleGroups',
        );
      },
    );

    testWidgets(
      'T4-04: Updated mac1 & mac11 verification (filter to mac1+mac11 -> swap -> weight edit -> ReviewScreen)',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        await pumpNoukinApp(tester, clock: fixedClock(kClockEvening1800));

        await configureEnabledMachinesViaSettingsUi(
          tester,
          const <String>{'mac1', 'mac11'},
        );

        await tapNavTab(tester, 'nav_tab_training');
        await tapKey(tester, 'course_short');
        await tapKey(tester, 'btn_start_workout');

        String? swappedFirstTitle;
        double? editedFirstWeight;
        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 2,
          errorCollector: errors,
          onExercise: (index, machine) async {
            if (index == 0) {
              final originalTitle = machine.name;
              PaintingBinding.instance.imageCache.clear();
              await tapKey(tester, 'btn_select_exercise');
              expect(find.byType(BottomSheet), findsOneWidget);
              await tapKey(tester, 'swap_exercise_option_1');
              await pumpUntilExerciseImageSettled(tester, expectFallback: false);

              swappedFirstTitle = readWidgetTextByKey(tester, 'exercise_title');
              expect(swappedFirstTitle, isNot(equals(originalTitle)));
              final swappedMachine = matchMachineByTitle(swappedFirstTitle!);
              expectExerciseImageDecoded(
                tester,
                expectedAssetPath: kCanonicalWorkoutAssetPaths[swappedMachine.id],
                machineId: swappedMachine.id,
                errorCollector: errors,
                contextLabel: 'Swapped updated asset ($swappedFirstTitle)',
              );

              final beforeWeight = readCounterCardNumericValue(
                tester,
                'card_weight',
              );
              await tapCounterButton(tester, 'card_weight', increment: true);
              await tester.pumpAndSettle();
              editedFirstWeight = readCounterCardNumericValue(
                tester,
                'card_weight',
              );
              expect(editedFirstWeight, beforeWeight + 2.5);
            }
          },
        );

        expect(
          completed.map((m) => m.id).toSet(),
          const <String>{'mac1', 'mac11'},
        );

        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');

        final persisted = await loadPersistedAppState(
          fixedClock(kClockEvening1800),
        );
        expect(persisted.sessionHistory.length, 1);
        final savedFirst = persisted.sessionHistory.single.exercises.first;
        expect(savedFirst.machineName, swappedFirstTitle);
        expect(savedFirst.weightKg, editedFirstWeight);
      },
    );

    testWidgets(
      'T4-05: Custom purpose + shoulder injury filter on compact 360x640 viewport completes workout with zero overflow or fallback',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        await pumpNoukinApp(
          tester,
          clock: fixedClock(kClockNight2230),
          viewportSize: const Size(360, 640),
        );
        expectNoRenderOverflow(tester);

        // Configure custom purpose and shoulder injury filter on Screen B.
        await tapNavTab(tester, 'nav_tab_custom');
        await selectOptionInControl(tester, 'purpose_selector', 'ウィンドサーフィン');
        await tapKey(tester, 'btn_sub_controls');
        await tapKey(tester, 'sub_control_injury_filter');
        await tapKey(tester, 'injury_toggle_m34');
        await tapKey(tester, 'injury_toggle_m35');
        await tapKey(tester, 'btn_back_injury_filter');
        expectNoRenderOverflow(tester);

        // Run standard 45m course with tired condition on compact 360x640 viewport.
        await tapNavTab(tester, 'nav_tab_training');
        await tapKey(tester, 'course_standard');
        await tapKey(tester, 'condition_tired');
        await tapKey(tester, 'btn_start_workout');

        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 4,
          maxImageHeight: 150.0,
          errorCollector: errors,
        );
        for (final machine in completed) {
          final involvesInjured =
              machine.primaryMuscleIds.contains('m34') ||
              machine.primaryMuscleIds.contains('m35') ||
              machine.synergistMuscleIds.contains('m34') ||
              machine.synergistMuscleIds.contains('m35');
          expect(
            involvesInjured,
            isFalse,
            reason:
                '${machine.id} must be excluded when m34/m35 are marked injured',
          );
        }

        await submitReviewAndReturnToPreScreen(tester, 'feedback_too_hard');
        expectNoRenderOverflow(tester);

        final persisted = await loadPersistedAppState(
          fixedClock(kClockNight2230),
        );
        expect(persisted.profile.purpose, TrainingPurpose.windsurfing);
        expect(persisted.sessionHistory.length, 1);
      },
    );

    testWidgets(
      'T4-06: Mid-workout abort via training_back_button leaves history clean, then completed course_full persists across cold restart',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        final clock = fixedClock(kClockDaytime1300);
        await pumpNoukinApp(tester, clock: clock);

        // Start short course, verify first image decodes, then abort.
        await tapKey(tester, 'course_short');
        await tapKey(tester, 'btn_start_workout');
        await pumpUntilExerciseImageSettled(tester, expectFallback: false);
        final firstTitle = readWidgetTextByKey(tester, 'exercise_title');
        final firstMachine = matchMachineByTitle(firstTitle);
        expectExerciseImageDecoded(
          tester,
          expectedAssetPath: kCanonicalWorkoutAssetPaths[firstMachine.id],
          machineId: firstMachine.id,
          errorCollector: errors,
        );

        await tapKey(tester, 'training_back_button');
        expect(find.byKey(const Key('btn_start_workout')), findsOneWidget);

        final afterAbort = await loadPersistedAppState(clock);
        expect(
          afterAbort.sessionHistory,
          isEmpty,
          reason: 'Aborted workout must not persist a completed record',
        );

        // Start full 60m course, verify all 5 images decode, and finish review.
        await tapKey(tester, 'course_full');
        await tapKey(tester, 'btn_start_workout');

        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 5,
          errorCollector: errors,
        );
        expect(completed.length, 5);
        await submitReviewAndReturnToPreScreen(tester, 'feedback_just_right');

        // Simulate cold restart without resetting SharedPreferences.
        await restartNoukinApp(tester, clock: clock);
        expectNoRenderOverflow(tester);
        expect(find.byKey(const Key('btn_start_workout')), findsOneWidget);

        final afterRestart = await loadPersistedAppState(clock);
        expect(afterRestart.sessionHistory.length, 1);
        expect(
          afterRestart.sessionHistory.single.durationCourse,
          WorkoutDurationCourse.full60,
        );
        expect(afterRestart.sessionHistory.single.exercises.length, 5);
        expect(
          MasterData.machines.length,
          29,
        );
      },
    );
  });
}
