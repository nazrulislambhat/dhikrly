import 'package:flutter/material.dart';

import '../data/app_storage.dart';
import '../services/daily_list.dart';
import '../theme/app_theme.dart';
import 'widgets.dart';

/// The daily list on Today: the website's six practices and your own, ticked
/// off each day and the same on every device when signed in.
class DailyListView extends StatefulWidget {
  const DailyListView({super.key, required this.storage, this.applied});

  final AppStorage storage;
  final Stream<Set<String>>? applied;

  @override
  State<DailyListView> createState() => _DailyListViewState();
}

class _DailyListViewState extends State<DailyListView> {
  late final DailyList _list = DailyList(widget.storage, applied: widget.applied);

  @override
  void dispose() {
    _list.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    final controller = TextEditingController();
    final title = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Add to your list'),
        content: TextField(
          controller: controller,
          autofocus: true,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(hintText: 'Visit a relative'),
          onSubmitted: (v) => Navigator.of(context).pop(v),
        ),
        actions: [
          QuietButton(label: 'Cancel', muted: true, onPressed: () => Navigator.of(context).pop()),
          QuietButton(label: 'Add', onPressed: () => Navigator.of(context).pop(controller.text)),
        ],
      ),
    );
    controller.dispose();
    if (title != null && title.trim().isNotEmpty) _list.add(title);
  }

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    return ListenableBuilder(
      listenable: _list,
      builder: (context, _) {
        final l = _list.list;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SectionHead('Today’s list', trailing: Text('${l.done} of ${l.items.length}')),
            for (final i in l.items)
              RowTile(
                title: i.title,
                leading: StateTile(state: i.completed ? TileState.done : TileState.later, size: 24),
                semanticLabel: '${i.title}, ${i.completed ? 'done' : 'not yet'}',
                onTap: () => _list.toggle(i.id),
                trailing: i.isCustom
                    ? QuietButton(label: 'Remove', muted: true, onPressed: () => _list.remove(i.id))
                    : null,
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 0),
              child: Row(
                children: [
                  QuietButton(label: 'Add your own', onPressed: _add),
                  const Spacer(),
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: Text('Starts fresh each day', style: DhikrlyType.small.copyWith(color: c.ink3)),
                  ),
                ],
              ),
            ),
          ],
        );
      },
    );
  }
}
