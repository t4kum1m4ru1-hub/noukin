import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noukin/data/master_data.dart';

import 'illustrations_test_helpers.dart';

void main() {
  group(
    'Tier 2 — PNG Format, Background Hygiene, Fallbacks & Viewport Boundaries',
    () {
      test(
        'T2-01: All 29 canonical PNG files have valid PNG signature, IHDR 1536x1024 (3:2), 8-bit non-interlaced RGB/RGBA, >1KB',
        () {
          for (final id in kExpectedMachineIds) {
            final assetPath = kCanonicalWorkoutAssetPaths[id]!;
            final file = workoutAssetFile(assetPath);
            expect(
              file.existsSync(),
              isTrue,
              reason: 'Missing canonical PNG file for $id at $assetPath',
            );

            final bytes = file.readAsBytesSync();
            expect(
              bytes.length,
              greaterThan(kMinValidPngFileSizeBytes),
              reason: '$assetPath file size must exceed 1 KB',
            );

            final header = parsePngHeader(bytes, label: assetPath);
            expect(header.chunkTypes.first, 'IHDR');
            expect(header.chunkTypes.last, 'IEND');
            expect(
              header.width,
              kExpectedImageWidth,
              reason: '$assetPath width must be $kExpectedImageWidth',
            );
            expect(
              header.height,
              kExpectedImageHeight,
              reason: '$assetPath height must be $kExpectedImageHeight',
            );
            expect(
              header.width * 2,
              header.height * 3,
              reason: '$assetPath must have exact 3:2 aspect ratio',
            );
            expect(
              header.bitDepth,
              8,
              reason: '$assetPath bitDepth must be 8',
            );
            expect(
              header.colorType == 2 || header.colorType == 6,
              isTrue,
              reason:
                  '$assetPath colorType must be 2 (RGB) or 6 (RGBA), got ${header.colorType}',
            );
            expect(
              header.interlaceMethod,
              0,
              reason: '$assetPath must be non-interlaced',
            );
          }
        },
      );

      test(
        'T2-02: Pure-Dart scanline decoder confirms all 4 corners and 1px outer border are #FFFFFF across all 29 PNGs',
        () {
          for (final id in kExpectedMachineIds) {
            final assetPath = kCanonicalWorkoutAssetPaths[id]!;
            final file = workoutAssetFile(assetPath);
            expect(
              file.existsSync(),
              isTrue,
              reason: 'Missing canonical PNG file for $id at $assetPath',
            );

            final png = decodePngFully(
              file.readAsBytesSync(),
              label: assetPath,
            );
            expectPngOuterBorderWhite(png, label: assetPath);
          }
        },
      );

      test(
        'T2-03: Pure-Dart scanline decoder confirms interior bounding box is non-blank across all 29 PNGs',
        () {
          for (final id in kExpectedMachineIds) {
            final assetPath = kCanonicalWorkoutAssetPaths[id]!;
            final file = workoutAssetFile(assetPath);
            expect(
              file.existsSync(),
              isTrue,
              reason: 'Missing canonical PNG file for $id at $assetPath',
            );

            final png = decodePngFully(
              file.readAsBytesSync(),
              label: assetPath,
            );
            expectPngInteriorNotBlank(png, label: assetPath);
          }
        },
      );

      testWidgets(
        'T2-04: Flutter rootBundle + ui.instantiateImageCodec confirms #FFFFFFFF 4-corner pixels for all 29 assets',
        (WidgetTester tester) async {
          for (final id in kExpectedMachineIds) {
            final assetPath = kCanonicalWorkoutAssetPaths[id]!;
            final decoded = await decodeBundlePngRgba(tester, assetPath);
            expect(decoded.width, kExpectedImageWidth);
            expect(decoded.height, kExpectedImageHeight);
            expectRgbaFourCornersWhite(
              decoded.rgbaBytes,
              decoded.width,
              decoded.height,
              label: assetPath,
            );
          }
        },
      );

      test(
        'T2-05: Zero .avif files remain anywhere under assets/',
        () {
          final avifFiles = listProjectFiles('assets', extension: '.avif');
          expect(
            avifFiles,
            isEmpty,
            reason:
                'Legacy .avif files must be removed from assets/, found: '
                '${avifFiles.map((f) => f.path).toList()}',
          );

          for (final legacyName in const <String>[
            'leg_press.avif',
            'bench_press.avif',
            'dead_lift.avif',
          ]) {
            expect(
              projectFileExists('assets/images/workout/$legacyName'),
              isFalse,
              reason: 'Legacy asset $legacyName must not exist on disk',
            );
          }
        },
      );

      test(
        'T2-06: Zero .avif references remain in MasterData.machines or lib/data/master_data.dart',
        () {
          for (final machine in MasterData.machines) {
            expect(
              machine.imageAssetPath?.toLowerCase().contains('.avif') ?? false,
              isFalse,
              reason:
                  '${machine.id} still references .avif: ${machine.imageAssetPath}',
            );
          }

          final masterDataSource = readProjectFile('lib/data/master_data.dart');
          expect(
            masterDataSource.toLowerCase().contains('.avif'),
            isFalse,
            reason: 'lib/data/master_data.dart must contain zero .avif references',
          );
        },
      );

      testWidgets(
        'T2-07: Synthetic Machine.copyWith(clearImageAssetPath: true) renders Icons.fitness_center fallback cleanly',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          final nullMachine = MasterData.machines.first.copyWith(
            clearImageAssetPath: true,
          );
          expect(nullMachine.imageAssetPath, isNull);

          await pumpTrainingScreenWithMachines(tester, [nullMachine]);
          await pumpUntilExerciseImageSettled(
            tester,
            expectFallback: true,
            expectedMachineName: nullMachine.name,
          );

          expectExerciseImageFallback(
            tester,
            expectedMachineName: nullMachine.name,
            errorCollector: errors,
            contextLabel: 'clearImageAssetPath: true',
          );
          expectNoRenderOverflow(tester);
        },
      );

      testWidgets(
        'T2-08: Synthetic Machine.copyWith(imageAssetPath: "") renders Icons.fitness_center fallback cleanly',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          final emptyMachine = MasterData.machines.first.copyWith(
            imageAssetPath: '',
          );

          await pumpTrainingScreenWithMachines(tester, [emptyMachine]);
          await pumpUntilExerciseImageSettled(
            tester,
            expectFallback: true,
            expectedMachineName: emptyMachine.name,
          );

          expectExerciseImageFallback(
            tester,
            expectedMachineName: emptyMachine.name,
            errorCollector: errors,
            contextLabel: 'empty imageAssetPath',
          );
          expectNoRenderOverflow(tester);
        },
      );

      testWidgets(
        'T2-09: Synthetic Machine with non-existent asset path renders Icons.fitness_center fallback with path caption',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          const missingPath = 'assets/images/workout/non_existent_999.png';
          final missingMachine = MasterData.machines.first.copyWith(
            imageAssetPath: missingPath,
          );

          await pumpTrainingScreenWithMachines(tester, [missingMachine]);
          await pumpUntilExerciseImageSettled(
            tester,
            expectFallback: true,
            expectedMachineName: missingMachine.name,
          );

          expectExerciseImageFallback(
            tester,
            expectedMachineName: missingMachine.name,
            expectedAssetPath: missingPath,
            errorCollector: errors,
            contextLabel: 'non-existent asset path',
          );
          expectNoRenderOverflow(tester);
        },
      );

      testWidgets(
        'T2-10: CorruptPngTestAssetBundle via DefaultAssetBundle renders Icons.fitness_center with zero uncaught errors',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          final mac1 = MasterData.machineById['mac1']!;
          final targetAssetPath =
              mac1.imageAssetPath ?? kCanonicalWorkoutAssetPaths['mac1']!;
          final corruptMachine = mac1.copyWith(imageAssetPath: targetAssetPath);
          final corruptBundle = CorruptPngTestAssetBundle(<String>{
            targetAssetPath,
          });

          await pumpTrainingScreenWithMachines(
            tester,
            [corruptMachine],
            assetBundle: corruptBundle,
          );
          await pumpUntilExerciseImageSettled(
            tester,
            expectFallback: true,
            expectedMachineName: corruptMachine.name,
          );

          expect(
            corruptBundle.requestedKeys.contains(targetAssetPath),
            isTrue,
            reason:
                'CorruptPngTestAssetBundle must actually intercept $targetAssetPath',
          );
          expectExerciseImageFallback(
            tester,
            expectedMachineName: corruptMachine.name,
            expectedAssetPath: targetAssetPath,
            errorCollector: errors,
            contextLabel: 'corrupt PNG bytes',
          );
          expectNoRenderOverflow(tester);
        },
      );

      testWidgets(
        'T2-11: Compact viewports (360x560 and 360x640, body maxHeight < 600) cap exercise_image height <= 150.0 with zero overflow',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          final mac1 = MasterData.machineById['mac1']!;
          final fallbackMac = mac1.copyWith(clearImageAssetPath: true);

          for (final viewport in const <Size>[Size(360, 560), Size(360, 640)]) {
            await pumpTrainingScreenWithMachines(
              tester,
              [mac1, fallbackMac],
              viewportSize: viewport,
            );
            await pumpUntilExerciseImageSettled(tester, expectFallback: false);

            expectExerciseImageDecoded(
              tester,
              machineId: mac1.id,
              errorCollector: errors,
              contextLabel: 'Compact ${viewport.width}x${viewport.height} mac1',
            );
            final validHeight = tester
                .getSize(find.byKey(const Key('exercise_image')))
                .height;
            expect(
              validHeight,
              lessThanOrEqualTo(150.0),
              reason:
                  'Compact viewport $viewport must cap exercise_image <= 150.0, got $validHeight',
            );
            expectNoRenderOverflow(tester);

            // Tap twice ("開始" -> "次へ") to advance to fallback machine.
            await tapKey(tester, 'btn_next_workout');
            await tapKey(tester, 'btn_next_workout');
            await pumpUntilExerciseImageSettled(
              tester,
              expectFallback: true,
              expectedMachineName: fallbackMac.name,
            );

            expectExerciseImageFallback(
              tester,
              expectedMachineName: fallbackMac.name,
              errorCollector: errors,
              contextLabel:
                  'Compact ${viewport.width}x${viewport.height} fallback',
            );
            final fallbackHeight = tester
                .getSize(find.byKey(const Key('exercise_image')))
                .height;
            expect(
              fallbackHeight,
              lessThanOrEqualTo(150.0),
              reason:
                  'Compact viewport $viewport fallback must cap <= 150.0, got $fallbackHeight',
            );
            expectNoRenderOverflow(tester);
          }
        },
      );

      testWidgets(
        'T2-12: Normal and wide viewports (390x844 and 1280x800, body maxHeight >= 600) cap exercise_image height <= 220.0 with zero overflow',
        (WidgetTester tester) async {
          final errors = FlutterErrorCollector.install(tester);
          final mac1 = MasterData.machineById['mac1']!;
          final fallbackMac = mac1.copyWith(clearImageAssetPath: true);

          for (final viewport in const <Size>[
            Size(390, 844),
            Size(1280, 800),
          ]) {
            await pumpTrainingScreenWithMachines(
              tester,
              [mac1, fallbackMac],
              viewportSize: viewport,
            );
            await pumpUntilExerciseImageSettled(tester, expectFallback: false);

            expectExerciseImageDecoded(
              tester,
              machineId: mac1.id,
              errorCollector: errors,
              contextLabel: 'Normal ${viewport.width}x${viewport.height} mac1',
            );
            final validHeight = tester
                .getSize(find.byKey(const Key('exercise_image')))
                .height;
            expect(
              validHeight,
              lessThanOrEqualTo(220.0),
              reason:
                  'Normal viewport $viewport must cap exercise_image <= 220.0, got $validHeight',
            );
            expectNoRenderOverflow(tester);

            await tapKey(tester, 'btn_next_workout');
            await tapKey(tester, 'btn_next_workout');
            await pumpUntilExerciseImageSettled(
              tester,
              expectFallback: true,
              expectedMachineName: fallbackMac.name,
            );

            expectExerciseImageFallback(
              tester,
              expectedMachineName: fallbackMac.name,
              errorCollector: errors,
              contextLabel:
                  'Normal ${viewport.width}x${viewport.height} fallback',
            );
            final fallbackHeight = tester
                .getSize(find.byKey(const Key('exercise_image')))
                .height;
            expect(
              fallbackHeight,
              lessThanOrEqualTo(220.0),
              reason:
                  'Normal viewport $viewport fallback must cap <= 220.0, got $fallbackHeight',
            );
            expectNoRenderOverflow(tester);
          }
        },
      );
    },
  );
}
