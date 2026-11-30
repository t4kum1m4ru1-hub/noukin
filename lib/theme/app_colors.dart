import 'package:flutter/material.dart';

/// アプリ全体の色定数を一元管理するクラス（GymAI ダークモード準拠）
abstract final class AppColors {
  // 背景色・サーフェス色
  static const Color background = Color(0xFF000000);
  static const Color surface = Color(0xFF1C1C1E);
  static const Color surfaceVariant = Color(0xFF252528);
  static const Color border = Color(0xFF2C2C2E);
  static const Color trackInactive = Color(0xFF3A3A3C);

  // 状態ハイライト用サーフェス色
  static const Color highlightEditingSurface = Color(0xFF2A2110);
  static const Color highlightSelectedSurface = Color(0xFF0D2340);

  // テキスト色
  static const Color textPrimary = Color(0xFFF5F5F7);
  static const Color textSecondary = Color(0xFF98989D);
  static const Color textTertiary = Color(0xFF636366);

  // 基本アクセントカラー（GymAI ダークブルー・アンバー・グリーン）
  static const Color tealAccent = Color(0xFF409CFF);
  static const Color amberAccent = Color(0xFFFFB340);
  static const Color success = Color(0xFF30D158);

  // 主要アクション用アクセントカラー（「開始 / 次へ」ボタン等）
  static const Color primaryAccent = Color(0xFF409CFF);
  static const Color onPrimaryAccent = Colors.white;

  // ステータス色（ケガ部位・バリデーションエラー等）
  static const Color error = Color(0xFFFF453A);
  static const Color onError = Colors.white;
}
