import 'package:flutter/material.dart';

import '../models/models.dart';
import '../state/app_state.dart';
import '../theme/app_colors.dart';

/// 画面: 記録タブ（記録日数・前回からのブランク・コンディション別印付き月間カレンダー）
class RecordsScreen extends StatefulWidget {
  final AppState appState;

  const RecordsScreen({super.key, required this.appState});

  @override
  State<RecordsScreen> createState() => _RecordsScreenState();
}

class _RecordsScreenState extends State<RecordsScreen> {
  late DateTime _displayedMonth;
  DateTime? _selectedDate;

  @override
  void initState() {
    super.initState();
    final now = widget.appState.now();
    _displayedMonth = DateTime(now.year, now.month);
    _selectedDate = _resolveInitialSelectedDate(now);
  }

  DateTime? _resolveInitialSelectedDate(DateTime now) {
    final sessions = widget.appState.sessionHistory;
    if (sessions.isEmpty) return null;
    final today = DateTime(now.year, now.month, now.day);
    final hasToday = sessions.any((s) {
      final d = s.completedAt.toLocal();
      return DateTime(d.year, d.month, d.day) == today;
    });
    if (hasToday) return today;
    final latest = sessions
        .map((s) => s.completedAt.toLocal())
        .reduce((a, b) => a.isAfter(b) ? a : b);
    return DateTime(latest.year, latest.month, latest.day);
  }

  static DateTime _dateOnly(DateTime dt) {
    final local = dt.toLocal();
    return DateTime(local.year, local.month, local.day);
  }

  static Color conditionColor(WorkoutCondition condition) {
    return switch (condition) {
      WorkoutCondition.great => AppColors.success,
      WorkoutCondition.normal => AppColors.primaryAccent,
      WorkoutCondition.tired => AppColors.amberAccent,
    };
  }

  Map<DateTime, List<WorkoutSessionRecord>> _groupSessionsByDate(
    List<WorkoutSessionRecord> sessions,
  ) {
    final grouped = <DateTime, List<WorkoutSessionRecord>>{};
    for (final session in sessions) {
      final day = _dateOnly(session.completedAt);
      grouped.putIfAbsent(day, () => <WorkoutSessionRecord>[]).add(session);
    }
    for (final list in grouped.values) {
      list.sort((a, b) => a.completedAt.compareTo(b.completedAt));
    }
    return grouped;
  }

  String _computeBlankDisplay(
    Map<DateTime, List<WorkoutSessionRecord>> grouped,
    DateTime now,
  ) {
    if (grouped.isEmpty) return '―';
    final latestDay = grouped.keys.reduce((a, b) => a.isAfter(b) ? a : b);
    final today = DateTime(now.year, now.month, now.day);
    final diffDays = today.difference(latestDay).inDays;
    if (diffDays <= 0) return '今日';
    return '$diffDays日';
  }

  void _shiftMonth(int delta) {
    setState(() {
      _displayedMonth = DateTime(
        _displayedMonth.year,
        _displayedMonth.month + delta,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.appState,
      builder: (context, _) {
        final now = widget.appState.now();
        final grouped = _groupSessionsByDate(widget.appState.sessionHistory);
        final totalDays = grouped.length;
        final blankDisplay = _computeBlankDisplay(grouped, now);

        return Scaffold(
          backgroundColor: AppColors.background,
          body: SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 480),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildStatsGrid(
                        totalDays: totalDays,
                        blankDisplay: blankDisplay,
                      ),
                      const SizedBox(height: 12),
                      Expanded(
                        child: _buildCalendarCard(grouped: grouped, now: now),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildStatsGrid({
    required int totalDays,
    required String blankDisplay,
  }) {
    return Row(
      children: [
        Expanded(
          child: Container(
            key: const Key('stat_record_days'),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              children: [
                Text(
                  '$totalDays',
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                const Text(
                  '記録日数',
                  style: TextStyle(
                    fontSize: 11,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Container(
            key: const Key('stat_blank_days'),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 14),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: Column(
              children: [
                Text(
                  blankDisplay,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                const Text(
                  '前回からのブランク',
                  style: TextStyle(
                    fontSize: 11,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildCalendarCard({
    required Map<DateTime, List<WorkoutSessionRecord>> grouped,
    required DateTime now,
  }) {
    final year = _displayedMonth.year;
    final month = _displayedMonth.month;
    final firstDay = DateTime(year, month, 1);
    final daysInMonth = DateTime(year, month + 1, 0).day;
    final leadingEmpty = firstDay.weekday % 7; // 日曜=0 .. 土曜=6
    final totalCells = ((leadingEmpty + daysInMonth + 6) ~/ 7) * 7;
    final today = DateTime(now.year, now.month, now.day);

    return Container(
      key: const Key('records_calendar_card'),
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              IconButton(
                key: const Key('btn_prev_month'),
                visualDensity: VisualDensity.compact,
                icon: const Icon(
                  Icons.chevron_left,
                  color: AppColors.textPrimary,
                ),
                onPressed: () => _shiftMonth(-1),
              ),
              Text(
                '$year年$month月',
                key: const Key('calendar_month_label'),
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: AppColors.textPrimary,
                ),
              ),
              IconButton(
                key: const Key('btn_next_month'),
                visualDensity: VisualDensity.compact,
                icon: const Icon(
                  Icons.chevron_right,
                  color: AppColors.textPrimary,
                ),
                onPressed: () => _shiftMonth(1),
              ),
            ],
          ),
          const SizedBox(height: 6),
          const Row(
            children: [
              _WeekdayHeader('日', isSunday: true),
              _WeekdayHeader('月'),
              _WeekdayHeader('火'),
              _WeekdayHeader('水'),
              _WeekdayHeader('木'),
              _WeekdayHeader('金'),
              _WeekdayHeader('土', isSaturday: true),
            ],
          ),
          const SizedBox(height: 6),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              mainAxisSpacing: 4,
              crossAxisSpacing: 4,
              childAspectRatio: 1.15,
            ),
            itemCount: totalCells,
            itemBuilder: (context, index) {
              final dayNumber = index - leadingEmpty + 1;
              if (dayNumber < 1 || dayNumber > daysInMonth) {
                return const SizedBox.shrink();
              }

              final cellDate = DateTime(year, month, dayNumber);
              final daySessions = grouped[cellDate];
              final hasRecord = daySessions != null && daySessions.isNotEmpty;
              final markColor = hasRecord
                  ? conditionColor(daySessions.last.condition)
                  : null;
              final isSelected = _selectedDate == cellDate;
              final isToday = cellDate == today;

              return InkWell(
                key: Key('calendar_day_${year}_${month}_$dayNumber'),
                borderRadius: BorderRadius.circular(20),
                onTap: hasRecord
                    ? () {
                        setState(() {
                          _selectedDate = cellDate;
                        });
                        _showDayDetailsSheet(cellDate, daySessions);
                      }
                    : null,
                child: Container(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: hasRecord
                        ? markColor!.withValues(alpha: isSelected ? 0.34 : 0.18)
                        : Colors.transparent,
                    border: Border.all(
                      color: isSelected
                          ? (markColor ?? AppColors.primaryAccent)
                          : (hasRecord
                                ? markColor!
                                : (isToday
                                      ? AppColors.textTertiary
                                      : Colors.transparent)),
                      width: isSelected ? 2.0 : 1.2,
                    ),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        '$dayNumber',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: (hasRecord || isToday)
                              ? FontWeight.bold
                              : FontWeight.normal,
                          color: hasRecord
                              ? AppColors.textPrimary
                              : AppColors.textSecondary,
                        ),
                      ),
                      if (hasRecord) ...[
                        const SizedBox(height: 2),
                        Container(
                          key: Key('calendar_mark_${year}_${month}_$dayNumber'),
                          width: 6,
                          height: 6,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: markColor,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            },
          ),
          const SizedBox(height: 14),
          const Divider(color: AppColors.border),
          const SizedBox(height: 10),
          const Wrap(
            alignment: WrapAlignment.center,
            spacing: 16,
            runSpacing: 6,
            children: [
              _ConditionLegendItem(
                label: '絶好調',
                color: AppColors.success,
              ),
              _ConditionLegendItem(
                label: '普通',
                color: AppColors.primaryAccent,
              ),
              _ConditionLegendItem(
                label: '疲労気味',
                color: AppColors.amberAccent,
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showDayDetailsSheet(
    DateTime day,
    List<WorkoutSessionRecord> sessions,
  ) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.surface,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(context).size.height * 0.7,
            ),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
              child: _buildSelectedDayDetails(day, sessions),
            ),
          ),
        );
      },
    );
  }

  Widget _buildSelectedDayDetails(
    DateTime day,
    List<WorkoutSessionRecord> sessions,
  ) {
    return Container(
      key: const Key('selected_day_details'),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            '${day.year}年${day.month}月${day.day}日の記録',
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          for (var i = 0; i < sessions.length; i++) ...[
            _buildSessionDetailItem(sessions[i]),
            if (i < sessions.length - 1) ...[
              const SizedBox(height: 12),
              const Divider(color: AppColors.border),
              const SizedBox(height: 12),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildSessionDetailItem(WorkoutSessionRecord session) {
    final condColor = conditionColor(session.condition);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: condColor.withValues(alpha: 0.18),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: condColor),
              ),
              child: Text(
                '体調: ${session.condition.label}',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: condColor,
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: AppColors.surfaceVariant,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                '${session.durationCourse.label} / ${session.timeSlot.label}',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppColors.textSecondary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        for (final ex in session.exercises) ...[
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 3),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    ex.machineName,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
                Text(
                  '${_formatWeight(ex.weightKg)} kg × ${ex.reps}回 × ${ex.sets}セット',
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  static String _formatWeight(double weight) {
    if (weight == weight.roundToDouble()) {
      return weight.toInt().toString();
    }
    return weight.toStringAsFixed(1);
  }
}

class _WeekdayHeader extends StatelessWidget {
  final String label;
  final bool isSunday;
  final bool isSaturday;

  const _WeekdayHeader(
    this.label, {
    this.isSunday = false,
    this.isSaturday = false,
  });

  @override
  Widget build(BuildContext context) {
    final color = isSunday
        ? AppColors.error
        : (isSaturday ? AppColors.primaryAccent : AppColors.textSecondary);
    return Expanded(
      child: Center(
        child: Text(
          label,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: color,
          ),
        ),
      ),
    );
  }
}

class _ConditionLegendItem extends StatelessWidget {
  final String label;
  final Color color;

  const _ConditionLegendItem({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(shape: BoxShape.circle, color: color),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}
