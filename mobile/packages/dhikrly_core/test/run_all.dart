// Runs every test in this package: `dart run test/run_all.dart`.

import 'core_test.dart' as core;
import 'support.dart';
import 'web_parity_test.dart' as web;

void main() {
  core.run();
  web.run();
  report();
}
