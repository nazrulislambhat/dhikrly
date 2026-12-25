// The daily list from the website's adhkār page (components/DailyTodoWidget.tsx):
// six practices and any of the person's own, ticked off each day. Kept in
// dhikrly_daily_todos_v1 and, when signed in, in the account's user metadata
// as daily_todos, which is how the website shares it between devices.

const dailyTodosKey = 'dhikrly_daily_todos_v1';

class DailyTodo {
  const DailyTodo({
    required this.id,
    required this.title,
    required this.category,
    this.completed = false,
    this.isCustom = false,
    this.linkHref,
  });

  final String id;
  final String title;

  /// salah, adhkar, quran, salawat, charity or custom.
  final String category;
  final bool completed;
  final bool isCustom;
  final String? linkHref;

  static DailyTodo? fromJson(Object? v) {
    if (v is! Map) return null;
    final id = v['id'];
    final title = v['title'];
    if (id is! String || title is! String || id.isEmpty) return null;
    return DailyTodo(
      id: id,
      title: title,
      category: v['category'] is String ? v['category'] as String : 'custom',
      completed: v['completed'] == true,
      isCustom: v['isCustom'] == true,
      linkHref: v['linkHref'] is String ? v['linkHref'] as String : null,
    );
  }

  Map<String, Object?> toJson() => {
        'id': id,
        'title': title,
        'category': category,
        'completed': completed,
        if (isCustom) 'isCustom': true,
        if (linkHref != null) 'linkHref': linkHref,
      };

  DailyTodo withCompleted(bool v) =>
      DailyTodo(id: id, title: title, category: category, completed: v, isCustom: isCustom, linkHref: linkHref);
}

/// The website's DEFAULT_ITEMS, word for word.
const defaultDailyTodos = [
  DailyTodo(id: 'salah_5', title: 'Pray 5 daily prayers on time', category: 'salah', linkHref: '/salah'),
  DailyTodo(id: 'adhkar_morning', title: 'Morning Adhkār (Ḥiṣn al-Muslim)', category: 'adhkar', linkHref: '/adhkar'),
  DailyTodo(id: 'adhkar_evening', title: 'Evening Adhkār (Ḥiṣn al-Muslim)', category: 'adhkar', linkHref: '/adhkar'),
  DailyTodo(id: 'quran_daily', title: 'Read daily Qur’ān (1 Ruku / 20 Ayahs)', category: 'quran', linkHref: '/quran'),
  DailyTodo(
      id: 'salawat_daily', title: 'Send 100 Salawāt upon the Prophet ﷺ', category: 'salawat', linkHref: '/tasbeeh'),
  DailyTodo(id: 'sadaqah_daily', title: 'Give Sadaqah or share kindness', category: 'charity'),
];

class DailyTodos {
  const DailyTodos(this.date, this.items);

  /// yyyy-mm-dd, the phone's own day.
  final String date;
  final List<DailyTodo> items;

  int get done => items.where((i) => i.completed).length;

  static DailyTodos? parse(Object? v) {
    if (v is! Map || v['date'] is! String || v['items'] is! List) return null;
    return DailyTodos(
        v['date'] as String, (v['items'] as List).map(DailyTodo.fromJson).whereType<DailyTodo>().toList());
  }

  /// What the list shows on [today]: the defaults the first time, and a new
  /// day's list with nothing ticked but the person's own items kept.
  static DailyTodos forDay(Object? stored, String today) {
    final s = parse(stored);
    if (s == null) return DailyTodos(today, defaultDailyTodos);
    if (s.date != today) return DailyTodos(today, [for (final i in s.items) i.withCompleted(false)]);
    return s;
  }

  /// The website's merge on sign-in: when the account's list is for today, a
  /// tick on either side counts and items only the account has are added.
  DailyTodos mergedWith(Object? remote) {
    final r = parse(remote);
    if (r == null || r.date != date) return this;
    final byId = <String, DailyTodo>{for (final i in items) i.id: i};
    for (final ri in r.items) {
      final local = byId[ri.id];
      byId[ri.id] = local == null ? ri : local.withCompleted(local.completed || ri.completed);
    }
    return DailyTodos(date, byId.values.toList());
  }

  DailyTodos toggled(String id) =>
      DailyTodos(date, [for (final i in items) i.id == id ? i.withCompleted(!i.completed) : i]);

  DailyTodos withCustom(String title, {required String id}) {
    final t = title.trim();
    if (t.isEmpty) return this;
    return DailyTodos(date, [...items, DailyTodo(id: id, title: t, category: 'custom', isCustom: true)]);
  }

  DailyTodos without(String id) => DailyTodos(date, [
        for (final i in items)
          if (!(i.id == id && i.isCustom)) i,
      ]);

  Map<String, Object?> toJson() => {
        'date': date,
        'items': [for (final i in items) i.toJson()],
      };
}
