import 'dart:async';

import 'package:flutter/widgets.dart';

/// Builds again when another device changes one of [keys], so a dhikr ticked
/// or a count made on the website shows here without leaving the screen.
class WatchKeys extends StatefulWidget {
  const WatchKeys({super.key, required this.keys, required this.applied, required this.builder});

  final Set<String> keys;
  final Stream<Set<String>>? applied;
  final WidgetBuilder builder;

  @override
  State<WatchKeys> createState() => _WatchKeysState();
}

class _WatchKeysState extends State<WatchKeys> {
  StreamSubscription<Set<String>>? _sub;

  @override
  void initState() {
    super.initState();
    _listen();
  }

  @override
  void didUpdateWidget(WatchKeys old) {
    super.didUpdateWidget(old);
    if (old.applied != widget.applied) {
      unawaited(_sub?.cancel());
      _listen();
    }
  }

  void _listen() {
    _sub = widget.applied?.listen((changed) {
      if (mounted && changed.any(widget.keys.contains)) setState(() {});
    });
  }

  @override
  void dispose() {
    unawaited(_sub?.cancel());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context);
}
