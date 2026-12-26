import 'package:dhikrly_core/dhikrly_core.dart';
import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../data/watch_keys.dart';
import '../services/feedback.dart';
import '../theme/app_theme.dart';
import '../theme/tokens.dart';
import 'widgets.dart';

/// Jumuʿah: the sunnahs of Friday with their hadith, a ṣalawāt count and
/// al-Kahf, kept per Friday like the website's (dhikrly_jumuah_<date>).
class JumuahPage extends StatefulWidget {
  const JumuahPage({super.key, required this.storage, this.applied, this.onReadKahf});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  /// Opens Sūrat al-Kahf in the reader.
  final VoidCallback? onReadKahf;

  @override
  State<JumuahPage> createState() => _JumuahPageState();
}

class _JumuahPageState extends State<JumuahPage> {
  late final DateTime _friday = jumuahFriday(DateTime.now()) ?? nextFriday(DateTime.now());
  String get _key => '$jumuahPrefix${localDateKey(_friday)}';

  JumuahState get _state => JumuahState.fromStored(widget.storage.read(_key));

  void _save(JumuahState s) {
    widget.storage.write(_key, s.toStored());
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final isToday = jumuahFriday(DateTime.now()) != null;
    return WatchKeys(
      keys: {_key},
      applied: widget.applied,
      builder: (context) {
        final c = context.colors;
        final s = _state;
        final done = jumuahItems.where((i) => s.completed[i.id] == true).length;
        return SubPage(
          title: 'Jumuʿah',
          subtitle: isToday
              ? 'The sunnahs of Friday, $done of ${jumuahItems.length} kept'
              : 'For Friday ${_friday.day} ${_months[_friday.month - 1]}. It opens on Thursday evening.',
          children: [
            GreyCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Ṣalawāt today',
                    style: DhikrlyType.small.copyWith(color: c.ink2, fontWeight: FontWeight.w500),
                  ),
                  BigNumber('${s.salawat}', size: 44),
                  const SizedBox(height: 4),
                  Text(
                    'The best of your days is Friday, so send abundant blessings upon me on it. (Sunan Abī Dāwūd 1047)',
                    style: DhikrlyType.small.copyWith(color: c.ink2),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: BlockButton(label: '+1', onPressed: () => _save(s.withSalawat(s.salawat + 1))),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: BlockButton(
                          label: '+100',
                          kind: ButtonKind.secondary,
                          onPressed: () {
                            AppFeedback.medium();
                            _save(s.withSalawat(s.salawat + 100));
                          },
                        ),
                      ),
                    ],
                  ),
                  if (s.salawat > 0)
                    Align(
                      alignment: Alignment.centerRight,
                      child: QuietButton(
                        label: 'Undo one',
                        muted: true,
                        onPressed: () => _save(s.withSalawat(s.salawat - 1)),
                      ),
                    ),
                ],
              ),
            ),
            SectionHead('The sunnahs', trailing: Text('$done of ${jumuahItems.length}')),
            for (final i in jumuahItems)
              Container(
                padding: const EdgeInsets.fromLTRB(DhikrlyTokens.gutter, 14, DhikrlyTokens.gutter, 14),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: c.line)),
                ),
                child: InkWell(
                  onTap: withTap(() {
                    final next = s.toggled(i.id);
                    if (next.completed[i.id] == true) AppFeedback.light();
                    _save(next);
                  }),
                  enableFeedback: false,
                  child: Semantics(
                    label: '${i.title}, ${s.completed[i.id] == true ? 'kept' : 'not yet'}',
                    excludeSemantics: true,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        StateTile(state: s.completed[i.id] == true ? TileState.done : TileState.later, size: 24),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                i.title,
                                style: DhikrlyType.body.copyWith(
                                  color: c.ink,
                                  fontWeight: FontWeight.w600,
                                  fontSize: 15.5,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(i.desc, style: DhikrlyType.small.copyWith(color: c.ink2, fontSize: 13.5)),
                              const SizedBox(height: 6),
                              Text(i.hadith, style: DhikrlyType.small.copyWith(color: c.ink3, fontSize: 12.5)),
                              if (i.id == 'surah_kahf' && widget.onReadKahf != null)
                                QuietButton(
                                  label: 'Read al-Kahf',
                                  padding: EdgeInsets.zero,
                                  onPressed: widget.onReadKahf,
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

const _months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
