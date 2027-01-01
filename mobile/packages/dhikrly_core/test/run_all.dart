// Runs every test in this package: `dart run test/run_all.dart`.

import 'core_test.dart' as core;
import 'engine_test.dart' as engine;
import 'daily_todos_test.dart' as daily;
import 'dua_test.dart' as dua;
import 'my_duas_test.dart' as mydua;
import 'more_features_test.dart' as morefeat;
import 'halal_test.dart' as halal;
import 'seasons_test.dart' as seasons;
import 'ramadan_test.dart' as ramadan;
import 'salah_log_test.dart' as salah;
import 'juz_test.dart' as juz;
import 'mushaf_test.dart' as mushaf;
import 'words_test.dart' as words;
import 'more_test.dart' as more;
import 'practice_test.dart' as practice;
import 'support.dart';
import 'sync_parity_test.dart' as sync;
import 'today_test.dart' as today;
import 'web_parity_test.dart' as web;

Future<void> main() async {
  core.run();
  await engine.runEngine();
  web.run();
  sync.run();
  today.run();
  practice.run();
  more.run();
  halal.run();
  seasons.run();
  ramadan.run();
  salah.run();
  dua.run();
  daily.run();
  mydua.run();
  morefeat.run();
  juz.run();
  mushaf.run();
  words.run();
  report();
}
