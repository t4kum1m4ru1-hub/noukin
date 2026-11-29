import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:noukin/controllers/training_session_controller.dart';
import 'package:noukin/data/master_data.dart';
import 'package:noukin/models/models.dart';
import 'package:noukin/screens/training_screen.dart';
import 'package:noukin/services/earphone_audio_service.dart';
import 'package:noukin/state/app_state.dart';
import 'package:noukin/theme/app_theme.dart';

import '../e2e_test_helpers.dart';

export '../e2e_test_helpers.dart';

// =============================================================================
// 1. Canonical Workout Illustration Asset Contract
// =============================================================================

const int kExpectedImageWidth = 1536;
const int kExpectedImageHeight = 1024;
const int kMinValidPngFileSizeBytes = 1024;

const List<int> kPngSignature = <int>[137, 80, 78, 71, 13, 10, 26, 10];

final List<String> kExpectedMachineIds = List<String>.unmodifiable(
  List<String>.generate(29, (i) => 'mac${i + 1}'),
);

const Map<String, String> kCanonicalWorkoutAssetPaths = <String, String>{
  'mac1': 'assets/images/workout/mac01_leg_press.png',
  'mac2': 'assets/images/workout/mac02_hack_squat.png',
  'mac3': 'assets/images/workout/mac03_pendulum_squat.png',
  'mac4': 'assets/images/workout/mac04_belt_squat.png',
  'mac5': 'assets/images/workout/mac05_leg_extension.png',
  'mac6': 'assets/images/workout/mac06_leg_curl.png',
  'mac7': 'assets/images/workout/mac07_abduction_adduction.png',
  'mac8': 'assets/images/workout/mac08_glute_hip_thrust.png',
  'mac9': 'assets/images/workout/mac09_multi_hip.png',
  'mac10': 'assets/images/workout/mac10_calf_raise.png',
  'mac11': 'assets/images/workout/mac11_chest_press.png',
  'mac12': 'assets/images/workout/mac12_incline_chest_press.png',
  'mac13': 'assets/images/workout/mac13_decline_chest_press.png',
  'mac14': 'assets/images/workout/mac14_pec_fly.png',
  'mac15': 'assets/images/workout/mac15_seated_dip.png',
  'mac16': 'assets/images/workout/mac16_lat_pulldown.png',
  'mac17': 'assets/images/workout/mac17_seated_row.png',
  'mac18': 'assets/images/workout/mac18_iso_lateral_row.png',
  'mac19': 'assets/images/workout/mac19_pullover.png',
  'mac20': 'assets/images/workout/mac20_chest_supported_t_bar_row.png',
  'mac21': 'assets/images/workout/mac21_shoulder_press.png',
  'mac22': 'assets/images/workout/mac22_rear_delt.png',
  'mac23': 'assets/images/workout/mac23_lateral_raise.png',
  'mac24': 'assets/images/workout/mac24_bicep_curl.png',
  'mac25': 'assets/images/workout/mac25_preacher_curl.png',
  'mac26': 'assets/images/workout/mac26_tricep_extension.png',
  'mac27': 'assets/images/workout/mac27_abdominal_crunch.png',
  'mac28': 'assets/images/workout/mac28_rotary_torso.png',
  'mac29': 'assets/images/workout/mac29_back_extension.png',
};

const Map<MuscleGroup, String> kRepresentativeMachineIdByCategory =
    <MuscleGroup, String>{
      MuscleGroup.legsGlutes: 'mac1',
      MuscleGroup.chest: 'mac11',
      MuscleGroup.back: 'mac16',
      MuscleGroup.shoulders: 'mac21',
      MuscleGroup.arms: 'mac24',
      MuscleGroup.core: 'mac27',
    };

Directory workoutAssetsDir() {
  final root = resolveProjectRoot();
  return Directory(
    '${root.path}${Platform.pathSeparator}assets${Platform.pathSeparator}images${Platform.pathSeparator}workout',
  );
}

File workoutAssetFile(String assetRelativePath) {
  final root = resolveProjectRoot();
  final normalized = assetRelativePath
      .replaceAll('/', Platform.pathSeparator)
      .replaceAll('\\', Platform.pathSeparator);
  return File('${root.path}${Platform.pathSeparator}$normalized');
}

// =============================================================================
// 2. Pure-Dart PNG Header, Chunk & Scanline Decoder (Filter Types 0-4)
// =============================================================================

class PngHeaderInfo {
  final int width;
  final int height;
  final int bitDepth;
  final int colorType;
  final int compressionMethod;
  final int filterMethod;
  final int interlaceMethod;
  final List<String> chunkTypes;
  final Uint8List compressedIdat;

  const PngHeaderInfo({
    required this.width,
    required this.height,
    required this.bitDepth,
    required this.colorType,
    required this.compressionMethod,
    required this.filterMethod,
    required this.interlaceMethod,
    required this.chunkTypes,
    required this.compressedIdat,
  });

  int get bytesPerPixel {
    switch (colorType) {
      case 2:
        return 3; // 24-bit RGB
      case 6:
        return 4; // 32-bit RGBA
      default:
        throw FormatException('Unsupported PNG colorType: $colorType');
    }
  }
}

class ParsedPngImage {
  final PngHeaderInfo header;
  final Uint8List rgbaBytes;

  const ParsedPngImage({required this.header, required this.rgbaBytes});

  int get width => header.width;
  int get height => header.height;

  ({int r, int g, int b, int a}) pixelAt(int x, int y) {
    final idx = (y * width + x) * 4;
    return (
      r: rgbaBytes[idx],
      g: rgbaBytes[idx + 1],
      b: rgbaBytes[idx + 2],
      a: rgbaBytes[idx + 3],
    );
  }
}

PngHeaderInfo parsePngHeader(Uint8List bytes, {String label = 'PNG'}) {
  if (bytes.length < 33) {
    throw FormatException('$label is too short (${bytes.length} bytes)');
  }
  for (var i = 0; i < kPngSignature.length; i++) {
    if (bytes[i] != kPngSignature[i]) {
      throw FormatException(
        '$label has invalid PNG signature byte at index $i: ${bytes[i]}',
      );
    }
  }

  final bd = ByteData.sublistView(bytes);
  final chunkTypes = <String>[];
  final idatBuilder = BytesBuilder(copy: false);

  int? width;
  int? height;
  int? bitDepth;
  int? colorType;
  int? compressionMethod;
  int? filterMethod;
  int? interlaceMethod;
  var sawIend = false;

  var offset = 8;
  while (offset < bytes.length) {
    if (offset + 12 > bytes.length) {
      throw FormatException('$label truncated chunk header at offset $offset');
    }
    final length = bd.getUint32(offset, Endian.big);
    final type = String.fromCharCodes(bytes.sublist(offset + 4, offset + 8));
    final dataStart = offset + 8;
    final dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) {
      throw FormatException(
        '$label truncated chunk "$type" (length=$length) at offset $offset',
      );
    }

    chunkTypes.add(type);

    if (chunkTypes.length == 1 && type != 'IHDR') {
      throw FormatException('$label first chunk must be IHDR, got $type');
    }

    if (type == 'IHDR') {
      if (length != 13) {
        throw FormatException('$label IHDR length must be 13, got $length');
      }
      final ihdrBd = ByteData.sublistView(bytes, dataStart, dataEnd);
      width = ihdrBd.getUint32(0, Endian.big);
      height = ihdrBd.getUint32(4, Endian.big);
      bitDepth = bytes[dataStart + 8];
      colorType = bytes[dataStart + 9];
      compressionMethod = bytes[dataStart + 10];
      filterMethod = bytes[dataStart + 11];
      interlaceMethod = bytes[dataStart + 12];
    } else if (type == 'IDAT') {
      idatBuilder.add(bytes.sublist(dataStart, dataEnd));
    } else if (type == 'IEND') {
      sawIend = true;
      offset = dataEnd + 4;
      break;
    }

    offset = dataEnd + 4;
  }

  if (width == null || height == null || !sawIend) {
    throw FormatException('$label missing IHDR or IEND chunk');
  }

  return PngHeaderInfo(
    width: width,
    height: height,
    bitDepth: bitDepth!,
    colorType: colorType!,
    compressionMethod: compressionMethod!,
    filterMethod: filterMethod!,
    interlaceMethod: interlaceMethod!,
    chunkTypes: chunkTypes,
    compressedIdat: idatBuilder.takeBytes(),
  );
}

int _paethPredictor(int a, int b, int c) {
  final p = a + b - c;
  final pa = (p - a).abs();
  final pb = (p - b).abs();
  final pc = (p - c).abs();
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

ParsedPngImage decodePngFully(Uint8List bytes, {String label = 'PNG'}) {
  final header = parsePngHeader(bytes, label: label);
  if (header.bitDepth != 8) {
    throw FormatException('$label bitDepth must be 8, got ${header.bitDepth}');
  }
  if (header.compressionMethod != 0 || header.filterMethod != 0) {
    throw FormatException(
      '$label unsupported compression/filter (${header.compressionMethod}/${header.filterMethod})',
    );
  }
  if (header.interlaceMethod != 0) {
    throw FormatException(
      '$label must be non-interlaced, got ${header.interlaceMethod}',
    );
  }

  final bpp = header.bytesPerPixel;
  final width = header.width;
  final height = header.height;
  final stride = width * bpp;

  final raw = Uint8List.fromList(zlib.decode(header.compressedIdat));
  final expectedRawLen = height * (1 + stride);
  if (raw.length != expectedRawLen) {
    throw FormatException(
      '$label IDAT length mismatch: expected $expectedRawLen, got ${raw.length}',
    );
  }

  final rgba = Uint8List(width * height * 4);
  var prevRow = Uint8List(stride);
  var currRow = Uint8List(stride);

  for (var y = 0; y < height; y++) {
    final rowOffset = y * (1 + stride);
    final filterType = raw[rowOffset];
    for (var x = 0; x < stride; x++) {
      final rawByte = raw[rowOffset + 1 + x];
      final a = x >= bpp ? currRow[x - bpp] : 0;
      final b = y > 0 ? prevRow[x] : 0;
      final c = (y > 0 && x >= bpp) ? prevRow[x - bpp] : 0;

      final int recon;
      switch (filterType) {
        case 0:
          recon = rawByte;
          break;
        case 1:
          recon = (rawByte + a) & 0xFF;
          break;
        case 2:
          recon = (rawByte + b) & 0xFF;
          break;
        case 3:
          recon = (rawByte + ((a + b) >> 1)) & 0xFF;
          break;
        case 4:
          recon = (rawByte + _paethPredictor(a, b, c)) & 0xFF;
          break;
        default:
          throw FormatException(
            '$label unsupported scanline filter $filterType at row $y',
          );
      }
      currRow[x] = recon;
    }

    final dstRowOffset = y * width * 4;
    if (bpp == 3) {
      for (var px = 0; px < width; px++) {
        final s = px * 3;
        final d = dstRowOffset + px * 4;
        rgba[d] = currRow[s];
        rgba[d + 1] = currRow[s + 1];
        rgba[d + 2] = currRow[s + 2];
        rgba[d + 3] = 255;
      }
    } else {
      rgba.setRange(dstRowOffset, dstRowOffset + stride, currRow);
    }

    final swap = prevRow;
    prevRow = currRow;
    currRow = swap;
  }

  return ParsedPngImage(header: header, rgbaBytes: rgba);
}

void expectPngOuterBorderWhite(ParsedPngImage png, {required String label}) {
  bool isWhite(int x, int y) {
    final p = png.pixelAt(x, y);
    return p.r == 255 && p.g == 255 && p.b == 255 && p.a == 255;
  }

  for (final corner in <(int, int)>[
    (0, 0),
    (png.width - 1, 0),
    (0, png.height - 1),
    (png.width - 1, png.height - 1),
  ]) {
    final p = png.pixelAt(corner.$1, corner.$2);
    expect(
      isWhite(corner.$1, corner.$2),
      isTrue,
      reason:
          '$label corner (${corner.$1}, ${corner.$2}) must be #FFFFFFFF, got rgba(${p.r},${p.g},${p.b},${p.a})',
    );
  }

  for (var x = 0; x < png.width; x++) {
    expect(
      isWhite(x, 0),
      isTrue,
      reason: '$label top border ($x, 0) must be #FFFFFF',
    );
    expect(
      isWhite(x, png.height - 1),
      isTrue,
      reason: '$label bottom border ($x, ${png.height - 1}) must be #FFFFFF',
    );
  }

  for (var y = 0; y < png.height; y++) {
    expect(
      isWhite(0, y),
      isTrue,
      reason: '$label left border (0, $y) must be #FFFFFF',
    );
    expect(
      isWhite(png.width - 1, y),
      isTrue,
      reason: '$label right border (${png.width - 1}, $y) must be #FFFFFF',
    );
  }
}

void expectPngInteriorNotBlank(ParsedPngImage png, {required String label}) {
  final startX = png.width ~/ 8;
  final endX = (png.width * 7) ~/ 8;
  final startY = png.height ~/ 8;
  final endY = (png.height * 7) ~/ 8;

  var nonWhiteCount = 0;
  for (var y = startY; y < endY; y += 2) {
    for (var x = startX; x < endX; x += 2) {
      final p = png.pixelAt(x, y);
      if (p.a > 10 && (p.r < 245 || p.g < 245 || p.b < 245)) {
        nonWhiteCount++;
      }
    }
  }

  expect(
    nonWhiteCount,
    greaterThan(250),
    reason:
        '$label interior bounding box must contain rendered illustration content (nonWhiteCount=$nonWhiteCount)',
  );
}

Future<({int width, int height, Uint8List rgbaBytes})> decodeBundlePngRgba(
  WidgetTester tester,
  String assetPath,
) async {
  final result = await tester.runAsync<
      ({String? error, int width, int height, Uint8List rgbaBytes})>(() async {
    try {
      final data = await rootBundle.load(assetPath);
      final bytes = data.buffer.asUint8List(
        data.offsetInBytes,
        data.lengthInBytes,
      );
      final codec = await ui.instantiateImageCodec(bytes);
      try {
        final frame = await codec.getNextFrame();
        final image = frame.image;
        try {
          final byteData = await image.toByteData(
            format: ui.ImageByteFormat.rawRgba,
          );
          if (byteData == null) {
            return (
              error: 'Failed to extract rawRgba bytes for $assetPath',
              width: 0,
              height: 0,
              rgbaBytes: Uint8List(0),
            );
          }
          return (
            error: null,
            width: image.width,
            height: image.height,
            rgbaBytes: byteData.buffer.asUint8List(
              byteData.offsetInBytes,
              byteData.lengthInBytes,
            ),
          );
        } finally {
          image.dispose();
        }
      } finally {
        codec.dispose();
      }
    } catch (e) {
      return (
        error: 'Failed to load/decode $assetPath: $e',
        width: 0,
        height: 0,
        rgbaBytes: Uint8List(0),
      );
    }
  });

  expect(result, isNotNull, reason: 'runAsync returned null for $assetPath');
  expect(result!.error, isNull, reason: result.error);
  return (
    width: result.width,
    height: result.height,
    rgbaBytes: result.rgbaBytes,
  );
}

void expectRgbaFourCornersWhite(
  Uint8List rgba,
  int width,
  int height, {
  required String label,
}) {
  final corners = <(int, int)>[
    (0, 0),
    (width - 1, 0),
    (0, height - 1),
    (width - 1, height - 1),
  ];

  for (final corner in corners) {
    final idx = (corner.$2 * width + corner.$1) * 4;
    final r = rgba[idx];
    final g = rgba[idx + 1];
    final b = rgba[idx + 2];
    final a = rgba[idx + 3];
    expect(
      r == 255 && g == 255 && b == 255 && a == 255,
      isTrue,
      reason:
          '$label corner (${corner.$1}, ${corner.$2}) expected #FFFFFFFF, got rgba($r,$g,$b,$a)',
    );
  }
}

// =============================================================================
// 3. TrainingScreen & Asset-Decode Widget Harness Helpers
// =============================================================================

class FlutterErrorCollector {
  final WidgetTester _tester;

  FlutterErrorCollector._(this._tester);

  static FlutterErrorCollector install(WidgetTester tester) {
    return FlutterErrorCollector._(tester);
  }

  void expectEmpty({String? contextLabel}) {
    final exception = _tester.takeException();
    expect(
      exception,
      isNull,
      reason:
          '${contextLabel ?? 'Widget tree'} produced unexpected FlutterError: '
          '$exception',
    );
  }
}

class CorruptPngTestAssetBundle extends CachingAssetBundle {
  final Set<String> corruptAssetKeys;
  final Set<String> requestedKeys = <String>{};

  static final Uint8List _corruptPngBytes = Uint8List.fromList(<int>[
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, // truncated IHDR
    0x49, 0x48, 0x44, 0x52,
    0xFF, 0xFE, 0x00, 0x00,
  ]);

  CorruptPngTestAssetBundle(this.corruptAssetKeys);

  @override
  Future<ByteData> load(String key) async {
    requestedKeys.add(key);
    if (corruptAssetKeys.contains(key)) {
      return ByteData.sublistView(_corruptPngBytes);
    }
    return rootBundle.load(key);
  }
}

PrescribedExercise buildTestPrescribedExercise(
  Machine machine, {
  double? weightKg,
  int? reps,
  int sets = 3,
}) {
  final primaryNames = machine.primaryMuscleIds
      .map((id) => MasterData.muscleById[id]?.name ?? id)
      .toList();
  final synergistNames = machine.synergistMuscleIds
      .map((id) => MasterData.muscleById[id]?.name ?? id)
      .toList();
  return PrescribedExercise(
    machine: machine,
    weightKg: weightKg ?? machine.baseWeight,
    reps: reps ?? machine.baseReps,
    sets: sets,
    primaryMuscleNames: primaryNames.isEmpty ? const <String>['対象筋'] : primaryNames,
    synergistMuscleNames: synergistNames,
  );
}

Future<TrainingSessionController> pumpTrainingScreenWithMachines(
  WidgetTester tester,
  List<Machine> machines, {
  Size viewportSize = const Size(390, 844),
  AssetBundle? assetBundle,
  FakeTtsService? ttsService,
  FakeSoundEffectService? soundEffectService,
}) async {
  PaintingBinding.instance.imageCache.clear();
  addTearDown(() => PaintingBinding.instance.imageCache.clear());

  tester.view.physicalSize = viewportSize;
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });

  final controller = TrainingSessionController.fromExercises(
    exercises: machines.map(buildTestPrescribedExercise).toList(),
    ttsService: ttsService ?? FakeTtsService(),
    soundEffectService: soundEffectService ?? FakeSoundEffectService(),
  );
  addTearDown(controller.dispose);

  final screen = TrainingScreen(controller: controller);
  await tester.pumpWidget(
    MaterialApp(
      theme: AppTheme.darkTheme,
      home: assetBundle != null
          ? DefaultAssetBundle(bundle: assetBundle, child: screen)
          : screen,
    ),
  );
  await tester.pump();
  return controller;
}

Future<void> pumpUntilExerciseImageSettled(
  WidgetTester tester, {
  Duration timeout = const Duration(seconds: 3),
  bool? expectFallback,
  String? expectedMachineName,
}) async {
  final deadline = DateTime.now().add(timeout);
  final imageBox = find.byKey(const Key('exercise_image'));

  while (DateTime.now().isBefore(deadline)) {
    if (imageBox.evaluate().isNotEmpty) {
      final hasFallback = find
          .descendant(
            of: imageBox,
            matching: find.byIcon(Icons.fitness_center),
          )
          .evaluate()
          .isNotEmpty;
      final hasImageWidget = find
          .descendant(
            of: imageBox,
            matching: find.byType(Image),
          )
          .evaluate()
          .isNotEmpty;
      final rawImages = find.descendant(
        of: imageBox,
        matching: find.byType(RawImage),
      );
      final hasDecodedRawImage =
          rawImages.evaluate().isNotEmpty &&
          tester.widget<RawImage>(rawImages.first).image != null;

      if (expectFallback == false) {
        if (hasDecodedRawImage) {
          break;
        }
        // When assetPath is null or empty, TrainingScreen builds the fallback
        // container directly with no Image widget, so no async decode runs.
        if (hasFallback && !hasImageWidget) {
          break;
        }
      } else if (expectFallback == true) {
        if (hasFallback) {
          if (expectedMachineName == null ||
              find
                  .descendant(
                    of: imageBox,
                    matching: find.text(expectedMachineName),
                  )
                  .evaluate()
                  .isNotEmpty) {
            break;
          }
        }
      } else {
        if (hasFallback || hasDecodedRawImage) {
          break;
        }
      }
    }
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 25)),
    );
    await tester.pump();
  }

  await tester.pumpAndSettle();
}

void expectExerciseImageDecoded(
  WidgetTester tester, {
  int expectedImageWidth = kExpectedImageWidth,
  int expectedImageHeight = kExpectedImageHeight,
  bool requireCanonicalPng = true,
  String? expectedAssetPath,
  String? machineId,
  FlutterErrorCollector? errorCollector,
  String? contextLabel,
}) {
  final label = contextLabel ?? 'TrainingScreen exercise_image';
  if (errorCollector != null) {
    errorCollector.expectEmpty(contextLabel: label);
  } else {
    final exception = tester.takeException();
    expect(
      exception,
      isNull,
      reason: '$label threw uncaught exception: $exception',
    );
  }
  expect(find.byType(ErrorWidget), findsNothing);

  final imageBox = find.byKey(const Key('exercise_image'));
  expect(imageBox, findsOneWidget, reason: '$label container must exist');

  expect(
    find.descendant(
      of: imageBox,
      matching: find.byIcon(Icons.fitness_center),
    ),
    findsNothing,
    reason: '$label must not render fallback Icons.fitness_center',
  );

  final rawImages = find.descendant(
    of: imageBox,
    matching: find.byType(RawImage),
  );
  expect(
    rawImages,
    findsOneWidget,
    reason: '$label must render a RawImage widget',
  );

  final raw = tester.widget<RawImage>(rawImages.first);
  expect(
    raw.image,
    isNotNull,
    reason: '$label RawImage.image must be decoded and non-null',
  );
  expect(
    raw.image!.width,
    expectedImageWidth,
    reason: '$label decoded image width mismatch',
  );
  expect(
    raw.image!.height,
    expectedImageHeight,
    reason: '$label decoded image height mismatch',
  );

  String? resolvedExpectedPath = expectedAssetPath;
  if (resolvedExpectedPath == null && machineId != null) {
    resolvedExpectedPath = kCanonicalWorkoutAssetPaths[machineId];
    expect(
      resolvedExpectedPath,
      isNotNull,
      reason: '$label unknown canonical machineId: $machineId',
    );
  }

  if (requireCanonicalPng || resolvedExpectedPath != null) {
    final displayedAssetPath = readDisplayedAssetImageName(tester);
    expect(
      displayedAssetPath,
      isNotNull,
      reason: '$label must render an AssetImage inside exercise_image',
    );
    if (requireCanonicalPng) {
      expect(
        displayedAssetPath!.startsWith('assets/images/workout/'),
        isTrue,
        reason:
            '$label asset path must start with assets/images/workout/, got $displayedAssetPath',
      );
      expect(
        displayedAssetPath.endsWith('.png'),
        isTrue,
        reason:
            '$label must render a .png illustration, got $displayedAssetPath',
      );
      expect(
        displayedAssetPath.toLowerCase().contains('.avif'),
        isFalse,
        reason:
            '$label must not render legacy .avif asset: $displayedAssetPath',
      );
    }
    if (resolvedExpectedPath != null) {
      expect(
        displayedAssetPath,
        resolvedExpectedPath,
        reason:
            '$label displayed asset path mismatch (expected $resolvedExpectedPath, got $displayedAssetPath)',
      );
    }
  }
}

void expectExerciseImageFallback(
  WidgetTester tester, {
  String? expectedMachineName,
  String? expectedAssetPath,
  FlutterErrorCollector? errorCollector,
  String? contextLabel,
}) {
  final label = contextLabel ?? 'TrainingScreen fallback image';
  if (errorCollector != null) {
    errorCollector.expectEmpty(contextLabel: label);
  } else {
    final exception = tester.takeException();
    expect(
      exception,
      isNull,
      reason: '$label threw uncaught exception: $exception',
    );
  }
  expect(find.byType(ErrorWidget), findsNothing);

  final imageBox = find.byKey(const Key('exercise_image'));
  expect(imageBox, findsOneWidget, reason: '$label container must exist');

  expect(
    find.descendant(of: imageBox, matching: find.byType(RawImage)),
    findsNothing,
    reason: '$label fallback must not display RawImage',
  );

  expect(
    find.descendant(
      of: imageBox,
      matching: find.byIcon(Icons.fitness_center),
    ),
    findsOneWidget,
    reason: '$label fallback must render Icons.fitness_center',
  );

  if (expectedMachineName != null) {
    expect(
      find.descendant(of: imageBox, matching: find.text(expectedMachineName)),
      findsOneWidget,
      reason: '$label fallback must display machine name $expectedMachineName',
    );
  }

  if (expectedAssetPath != null) {
    expect(
      find.descendant(of: imageBox, matching: find.text(expectedAssetPath)),
      findsOneWidget,
      reason: '$label fallback must display asset path $expectedAssetPath',
    );
  }
}

String? readDisplayedAssetImageName(WidgetTester tester) {
  final imageBox = find.byKey(const Key('exercise_image'));
  if (imageBox.evaluate().isEmpty) return null;
  final imageFinder = find.descendant(
    of: imageBox,
    matching: find.byType(Image),
  );
  if (imageFinder.evaluate().isEmpty) return null;
  final imageWidget = tester.widget<Image>(imageFinder.first);
  final provider = imageWidget.image;
  if (provider is AssetImage) {
    return provider.assetName;
  }
  return null;
}

// =============================================================================
// 4. NoukinApp Journey Helpers (Independent of Unrelated Audio Assertions)
// =============================================================================

String readWidgetTextByKey(WidgetTester tester, String key) {
  final root = find.byKey(Key(key));
  expect(root, findsOneWidget, reason: 'Widget "$key" must exist');
  final rootWidget = tester.widget(root);
  if (rootWidget is Text && rootWidget.data != null) {
    return rootWidget.data!;
  }
  final texts = find.descendant(of: root, matching: find.byType(Text));
  expect(
    texts,
    findsAtLeastNWidgets(1),
    reason: 'Widget "$key" must contain Text',
  );
  return texts
      .evaluate()
      .map((e) => (e.widget as Text).data ?? '')
      .where((s) => s.isNotEmpty)
      .join(' ');
}

double readCounterCardNumericValue(WidgetTester tester, String cardKey) {
  final card = find.byKey(Key(cardKey));
  expect(card, findsOneWidget, reason: 'Counter card "$cardKey" must exist');
  final texts = find.descendant(of: card, matching: find.byType(Text));
  for (final element in texts.evaluate()) {
    final text = (element.widget as Text).data ?? '';
    final match = RegExp(r'(\d+(?:\.\d+)?)').firstMatch(text);
    if (match != null) {
      return double.parse(match.group(1)!);
    }
  }
  fail('No numeric value found inside counter card "$cardKey"');
}

Machine matchMachineByTitle(String title) {
  for (final machine in MasterData.machines) {
    if (title == machine.name ||
        title.contains(machine.name) ||
        machine.name.contains(title)) {
      return machine;
    }
  }
  fail('Unable to match exercise title "$title" to MasterData.machines');
}

Future<void> advanceOneExerciseInTrainingScreen(WidgetTester tester) async {
  final badgeFinder = find.byKey(const Key('exercise_progress_badge'));
  final beforeBadge = badgeFinder.evaluate().isNotEmpty
      ? readWidgetTextByKey(tester, 'exercise_progress_badge')
      : null;

  await tapKey(tester, 'btn_next_workout');

  final reachedReview =
      find.byKey(const Key('btn_finish_workout')).evaluate().isNotEmpty ||
      find.byKey(const Key('feedback_just_right')).evaluate().isNotEmpty;
  if (reachedReview) {
    return;
  }

  if (beforeBadge != null && badgeFinder.evaluate().isNotEmpty) {
    final afterBadge = readWidgetTextByKey(tester, 'exercise_progress_badge');
    if (afterBadge == beforeBadge) {
      await tapKey(tester, 'btn_next_workout');
    }
  }
}

Future<List<Machine>> completeWorkoutVerifyingAllImages(
  WidgetTester tester, {
  int? expectedCount,
  double? maxImageHeight,
  FlutterErrorCollector? errorCollector,
  Future<void> Function(int index, Machine machine)? onExercise,
}) async {
  final seenMachines = <Machine>[];
  final maxSteps = (expectedCount ?? 10) + 2;

  for (var step = 0; step < maxSteps; step++) {
    if (find.byKey(const Key('btn_finish_workout')).evaluate().isNotEmpty &&
        find.byKey(const Key('feedback_just_right')).evaluate().isNotEmpty) {
      break;
    }

    expect(find.byKey(const Key('exercise_title')), findsOneWidget);
    expect(find.byKey(const Key('exercise_image')), findsOneWidget);
    expect(find.byKey(const Key('exercise_progress_badge')), findsOneWidget);
    expect(find.byKey(const Key('btn_next_workout')), findsOneWidget);

    PaintingBinding.instance.imageCache.clear();
    await pumpUntilExerciseImageSettled(tester, expectFallback: false);

    final title = readWidgetTextByKey(tester, 'exercise_title');
    final machine = matchMachineByTitle(title);
    expectExerciseImageDecoded(
      tester,
      expectedAssetPath: kCanonicalWorkoutAssetPaths[machine.id],
      machineId: machine.id,
      errorCollector: errorCollector,
      contextLabel: 'In-workout step ${step + 1} (${machine.id})',
    );
    expectNoRenderOverflow(tester);

    if (maxImageHeight != null) {
      final imageSize = tester.getSize(find.byKey(const Key('exercise_image')));
      expect(
        imageSize.height,
        lessThanOrEqualTo(maxImageHeight),
        reason:
            '${machine.id} image height ${imageSize.height} exceeded $maxImageHeight',
      );
    }

    if (onExercise != null) {
      await onExercise(step, machine);
      final updatedTitle = readWidgetTextByKey(tester, 'exercise_title');
      seenMachines.add(matchMachineByTitle(updatedTitle));
    } else {
      seenMachines.add(machine);
    }

    await advanceOneExerciseInTrainingScreen(tester);
  }

  expect(find.byKey(const Key('feedback_just_right')), findsOneWidget);
  expect(find.byKey(const Key('btn_finish_workout')), findsOneWidget);

  if (expectedCount != null) {
    expect(seenMachines.length, expectedCount);
  }
  return seenMachines;
}

Future<void> submitReviewAndReturnToPreScreen(
  WidgetTester tester,
  String feedbackKey,
) async {
  await tapKey(tester, feedbackKey);
  await tapKey(tester, 'btn_finish_workout');
  expect(
    find.byKey(const Key('btn_start_workout')),
    findsOneWidget,
    reason: 'Submitting review must return to TrainingPreScreen',
  );
}

Future<AppState> loadPersistedAppState(DateTime Function() clock) async {
  final state = AppState(clock: clock);
  await state.initialize();
  return state;
}

Future<void> configureEnabledMachinesViaSettingsUi(
  WidgetTester tester,
  Set<String> enabledMachineIds,
) async {
  expect(
    enabledMachineIds,
    isNotEmpty,
    reason: 'At least one machine must remain enabled',
  );
  await tapNavTab(tester, 'nav_tab_settings');
  await tapKey(tester, 'btn_select_machines');
  expect(find.byKey(const Key('machine_selection_list')), findsOneWidget);

  for (final group in MuscleGroup.values) {
    final groupMachines = MasterData.machines
        .where((m) => m.category == group)
        .toList();
    final wantInGroup = groupMachines
        .where((m) => enabledMachineIds.contains(m.id))
        .length;

    if (wantInGroup == 0) {
      await tapKey(
        tester,
        'machine_group_toggle_${group.name}',
        scrollable: find.byKey(const Key('machine_selection_list')),
      );
      continue;
    }

    for (final machine in groupMachines) {
      if (!enabledMachineIds.contains(machine.id)) {
        await tapKey(
          tester,
          'machine_toggle_${machine.id}',
          scrollable: find.byKey(const Key('machine_selection_list')),
        );
      }
    }
  }

  await tapKey(tester, 'btn_save_machines');
  expect(find.byKey(const Key('btn_select_machines')), findsOneWidget);
}
