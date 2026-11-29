import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noukin/data/master_data.dart';
import 'package:noukin/models/models.dart';

import 'illustrations_test_helpers.dart';

Future<void> _verifyTrainingScreenMachineSweep(
  WidgetTester tester,
  List<Machine> machines,
) async {
  expect(machines, isNotEmpty);
  final errors = FlutterErrorCollector.install(tester);

  await pumpTrainingScreenWithMachines(tester, machines);
  await pumpUntilExerciseImageSettled(tester, expectFallback: false);

  expect(readWidgetTextByKey(tester, 'exercise_title'), machines.first.name);
  expectExerciseImageDecoded(
    tester,
    machineId: machines.first.id,
    errorCollector: errors,
    contextLabel: '${machines.first.id} (${machines.first.name})',
  );
  expectNoRenderOverflow(tester);

  if (machines.length == 1) {
    return;
  }

  // First tap transitions primary button from "開始" to "次へ" on index 0.
  await tapKey(tester, 'btn_next_workout');

  for (var i = 1; i < machines.length; i++) {
    PaintingBinding.instance.imageCache.clear();
    await tapKey(tester, 'btn_next_workout');
    await pumpUntilExerciseImageSettled(tester, expectFallback: false);

    final machine = machines[i];
    expect(readWidgetTextByKey(tester, 'exercise_title'), machine.name);
    expectExerciseImageDecoded(
      tester,
      machineId: machine.id,
      errorCollector: errors,
      contextLabel: '${machine.id} (${machine.name})',
    );
    expectNoRenderOverflow(tester);
  }
}

void main() {
  group('Tier 1 — Asset Presence, Uniform Format & All-29 UI Display', () {
    test(
      'T1-01: MasterData.machines defines 29 machines (mac1..mac29) with non-null unique imageAssetPaths',
      () {
        final machines = MasterData.machines;
        expect(machines.length, 29);
        expect(machines.map((m) => m.id).toList(), kExpectedMachineIds);

        final paths = <String>[];
        for (final machine in machines) {
          expect(
            machine.imageAssetPath,
            isNotNull,
            reason: '${machine.id} (${machine.name}) imageAssetPath must be set',
          );
          expect(
            machine.imageAssetPath!.trim(),
            isNotEmpty,
            reason: '${machine.id} imageAssetPath must not be empty',
          );
          paths.add(machine.imageAssetPath!);
        }

        expect(
          paths.toSet().length,
          29,
          reason: 'All 29 machines must map to distinct imageAssetPath values',
        );
      },
    );

    test(
      'T1-02: All 29 MasterData.machines use uniform lowercase .png format including updated mac1 and mac11',
      () {
        for (final machine in MasterData.machines) {
          final path = machine.imageAssetPath;
          expect(
            path,
            isNotNull,
            reason: '${machine.id} imageAssetPath must not be null',
          );
          expect(
            path!.endsWith('.png'),
            isTrue,
            reason: '${machine.id} must use lowercase .png extension, got $path',
          );
          expect(
            path.toLowerCase().endsWith('.avif'),
            isFalse,
            reason: '${machine.id} must not reference legacy .avif ($path)',
          );
        }

        final mac1 = MasterData.machineById['mac1']!;
        final mac11 = MasterData.machineById['mac11']!;
        expect(mac1.imageAssetPath, kCanonicalWorkoutAssetPaths['mac1']);
        expect(mac11.imageAssetPath, kCanonicalWorkoutAssetPaths['mac11']);
      },
    );

    test(
      'T1-03: Canonical filename contract matches MasterData.machines 1-to-1 and pubspec.yaml declares workout assets',
      () {
        final pubspec = readProjectFile('pubspec.yaml');
        expect(
          pubspec,
          contains('assets/images/workout/'),
          reason: 'pubspec.yaml must declare assets/images/workout/',
        );

        expect(kCanonicalWorkoutAssetPaths.length, 29);
        for (final id in kExpectedMachineIds) {
          final machine = MasterData.machineById[id];
          expect(machine, isNotNull, reason: 'Missing machine $id');
          expect(
            machine!.imageAssetPath,
            kCanonicalWorkoutAssetPaths[id],
            reason: '$id imageAssetPath must match canonical filename contract',
          );
        }
      },
    );

    test(
      'T1-04: assets/images/workout/ contains exactly 29 regular .png files matching MasterData.machines 1-to-1',
      () {
        final dir = workoutAssetsDir();
        expect(dir.existsSync(), isTrue, reason: '${dir.path} must exist');

        final regularFiles = dir
            .listSync(recursive: false, followLinks: false)
            .whereType<File>()
            .toList()
          ..sort((a, b) => a.path.compareTo(b.path));

        expect(
          regularFiles.length,
          29,
          reason:
              'Expected exactly 29 files in assets/images/workout/, found ${regularFiles.length}: '
              '${regularFiles.map((f) => f.uri.pathSegments.last).toList()}',
        );

        final diskRelativePaths = <String>{};
        for (final file in regularFiles) {
          final fileName = file.uri.pathSegments.last;
          expect(
            fileName.endsWith('.png'),
            isTrue,
            reason: 'All workout asset files must end with lowercase .png: $fileName',
          );
          expect(
            file.lengthSync(),
            greaterThan(kMinValidPngFileSizeBytes),
            reason: '$fileName must not be empty or truncated',
          );
          diskRelativePaths.add('assets/images/workout/$fileName');
        }

        final expectedPaths = kCanonicalWorkoutAssetPaths.values.toSet();
        expect(diskRelativePaths, expectedPaths);

        final masterPaths = MasterData.machines
            .map((m) => m.imageAssetPath)
            .whereType<String>()
            .toSet();
        expect(masterPaths, diskRelativePaths);
      },
    );

    testWidgets(
      'T1-05: All 29 canonical assets load via rootBundle and decode via ui.instantiateImageCodec at 1536x1024',
      (WidgetTester tester) async {
        final decodedSummary = await tester.runAsync<
            ({String? error, List<({String path, int w, int h})> items})>(
          () async {
            final results = <({String path, int w, int h})>[];
            for (final id in kExpectedMachineIds) {
              final assetPath = kCanonicalWorkoutAssetPaths[id]!;
              try {
                final data = await rootBundle.load(assetPath);
                if (data.lengthInBytes <= 0) {
                  return (
                    error: '$assetPath loaded 0 bytes via rootBundle',
                    items: results,
                  );
                }
                final bytes = data.buffer.asUint8List(
                  data.offsetInBytes,
                  data.lengthInBytes,
                );
                final codec = await ui.instantiateImageCodec(bytes);
                try {
                  final frame = await codec.getNextFrame();
                  final image = frame.image;
                  try {
                    results.add((
                      path: assetPath,
                      w: image.width,
                      h: image.height,
                    ));
                  } finally {
                    image.dispose();
                  }
                } finally {
                  codec.dispose();
                }
              } catch (e) {
                return (
                  error: 'Failed to load/decode $assetPath: $e',
                  items: results,
                );
              }
            }
            return (error: null, items: results);
          },
        );

        expect(decodedSummary, isNotNull);
        expect(decodedSummary!.error, isNull, reason: decodedSummary.error);
        expect(decodedSummary.items.length, 29);
        for (final item in decodedSummary.items) {
          expect(
            item.w,
            kExpectedImageWidth,
            reason: '${item.path} width mismatch',
          );
          expect(
            item.h,
            kExpectedImageHeight,
            reason: '${item.path} height mismatch',
          );
        }
      },
    );

    testWidgets(
      'T1-06: TrainingScreen renders decoded RawImage (1536x1024) with zero fallback for Legs & Glutes (mac1..mac10)',
      (WidgetTester tester) async {
        final machines = MasterData.machines
            .where((m) => m.category == MuscleGroup.legsGlutes)
            .toList();
        expect(machines.map((m) => m.id).toList(), <String>[
          'mac1',
          'mac2',
          'mac3',
          'mac4',
          'mac5',
          'mac6',
          'mac7',
          'mac8',
          'mac9',
          'mac10',
        ]);
        await _verifyTrainingScreenMachineSweep(tester, machines);
      },
    );

    testWidgets(
      'T1-07: TrainingScreen renders decoded RawImage (1536x1024) with zero fallback for Chest (mac11..mac15)',
      (WidgetTester tester) async {
        final machines = MasterData.machines
            .where((m) => m.category == MuscleGroup.chest)
            .toList();
        expect(machines.map((m) => m.id).toList(), <String>[
          'mac11',
          'mac12',
          'mac13',
          'mac14',
          'mac15',
        ]);
        await _verifyTrainingScreenMachineSweep(tester, machines);
      },
    );

    testWidgets(
      'T1-08: TrainingScreen renders decoded RawImage (1536x1024) with zero fallback for Back (mac16..mac20)',
      (WidgetTester tester) async {
        final machines = MasterData.machines
            .where((m) => m.category == MuscleGroup.back)
            .toList();
        expect(machines.map((m) => m.id).toList(), <String>[
          'mac16',
          'mac17',
          'mac18',
          'mac19',
          'mac20',
        ]);
        await _verifyTrainingScreenMachineSweep(tester, machines);
      },
    );

    testWidgets(
      'T1-09: TrainingScreen renders decoded RawImage (1536x1024) with zero fallback for Shoulders, Arms & Core (mac21..mac29)',
      (WidgetTester tester) async {
        final machines = MasterData.machines
            .where(
              (m) =>
                  m.category == MuscleGroup.shoulders ||
                  m.category == MuscleGroup.arms ||
                  m.category == MuscleGroup.core,
            )
            .toList();
        expect(machines.map((m) => m.id).toList(), <String>[
          'mac21',
          'mac22',
          'mac23',
          'mac24',
          'mac25',
          'mac26',
          'mac27',
          'mac28',
          'mac29',
        ]);
        await _verifyTrainingScreenMachineSweep(tester, machines);
      },
    );

    testWidgets(
      'T1-10: NoukinApp default workout flow (course_short -> btn_start_workout) decodes RawImage with zero fallback or overflow',
      (WidgetTester tester) async {
        final errors = FlutterErrorCollector.install(tester);
        await pumpNoukinApp(tester, clock: fixedClock(kClockDaytime1300));
        expectNoRenderOverflow(tester);

        await tapKey(tester, 'course_short');
        await tapKey(tester, 'btn_start_workout');

        final completed = await completeWorkoutVerifyingAllImages(
          tester,
          expectedCount: 2,
          errorCollector: errors,
        );
        expect(completed.length, 2);
        expect(completed.map((m) => m.id).toSet().length, 2);
      },
    );
  });
}
