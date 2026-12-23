import { goal } from './mission.js';
export function feedback(s, t) {
  const easy = s.level === 'easy';
  const goals = {
    both: t(
      'C · Isolate the mill and D · Set the pump',
      'C · Отключите мельницу и D · Настройте насос',
    ),
    mill: t('C · Isolate mill west of the road', 'C · Отключить мельницу слева от спуска'),
    pump: t('D · Adjust the pump east of the road', 'D · Настроить насос справа от спуска'),
    feed: t('01 · Select one feeder at the main gate', '01 · Выбрать линию питания у главного шлюза'),
    lift: t('02 · Lift the gate', '02 · Поднять шлюз'),
    record: t(
      'F · Find the shift recorder in the far east bay',
      'F · Найти регистратор в дальнем восточном зале',
    ),
    security: t('G · Unlock the archive at west security', 'G · Открыть архив на западном посту охраны'),
    archive: t('H · Tune the receiver in the central room', 'H · Настроить приёмник в центральном зале'),
    exit: t(
      'I · Escape to the aerial uphill in the west yard',
      'I · Выбраться к антенне наверху западного двора',
    ),
  };
  const names = t(
    [
      'Shift log',
      '01 · Route power',
      '02 · Lift gate',
      'H · Receiver',
      'C · Mill',
      'D · Pump',
      'G · Security',
      'F · Read recorder',
      'I · Transmit',
      'Start compressor',
      'Vent air',
      'Vale’s tape',
      'Test siren',
    ],
    [
      'Журнал смены',
      '01 · Питание',
      '02 · Поднять шлюз',
      'H · Приёмник',
      'C · Мельница',
      'D · Насос',
      'G · Охрана',
      'F · Регистратор',
      'I · Передать',
      'Включить компрессор',
      'Стравить воздух',
      'Лента Вейла',
      'Проверить сирену',
    ],
  );
  if (s.mill) names[4] = t('C · Mill isolated', 'C · Мельница отключена');
  if (s.pump) names[5] = t('D · Pressure stable', 'D · Давление в норме');
  if (s.gate) names[2] = t('02 · Gate open', '02 · Шлюз открыт');
  if (s.access) names[6] = t('G · Archive unlocked', 'G · Архив открыт');
  const note = t(
    '40 A bus. Isolate MILL first. Cut the third contact, then the first, then the second. Pump rated 2.2 bar.',
    'Шина 40 А. Снять нагрузку мельницы. Разомкнуть третий контакт, затем первый и второй. Насос рассчитан на 2,2 бар.',
  );
  const record = t(
    'IN   05:17   /   OUT   05:24   ·   The return came seven minutes first. Security uses the incoming time.',
    'ВХ   05:17   /   ВЫХ   05:24   ·   Ответ пришёл на семь минут раньше. Код охраны — время входящего.',
  );
  const current = goal(s);
  const messages = {
    note,
    record,
    isolated: t('Already isolated.', 'Нагрузка уже снята.'),
    stable: t('Pressure stable.', 'Давление в норме.'),
    mill: t('Mill isolated. Something is following the sound.', 'Мельница отключена. Что-то идёт на звук.'),
    pump: t(
      'Pressure locked. Listen for the double click.',
      'Давление зафиксировано. Прислушайтесь к двойному щелчку.',
    ),
    drain: t('Water released. Enter through F on the east wall.', 'Сток осушен. Вход F справа от шлюза.'),
    power: t('Lift powered. Use 02.', 'Питание подано. Нажмите 02.'),
    door: t(
      'Gate latched. Follow the red line east, then north.',
      'Шлюз открыт. По красной полосе направо, затем вглубь.',
    ),
    security: t('Central archive released. Return to the centre.', 'Архив открыт. Вернитесь к центру узла.'),
    trace: t(
      'M. VALE   /   The second voice walked out. I stayed on the line.',
      'М. ВЕЙЛ   /   Второй голос вышел. Я остался на линии.',
    ),
    silent: t('Aerial offline. No carrier.', 'Нет несущей. Антенна молчит.'),
    open: t('Already open.', 'Уже открыто.'),
    log: goals.record,
    feed: goals.feed,
    locked: goals.security,
    blocked: goals[current],
    fault: t(
      'Rejected. The alarm carries. Check the diagram.',
      'Отказ. Сигнал слышен издалека. Сверьтесь со схемой.',
    ),
    decoy: t('Noise will draw it here. Move.', 'Шум привлечёт его сюда. Уходите.'),
    cooldown: t('Motor cooling down.', 'Двигатель остывает.'),
    escape: t(
      'It heard the transmission. Exit west or through drain F.',
      'Оно слышало передачу. Западный выход или сток F.',
    ),
    search: t('[Footsteps stop. It is searching.]', '[Шаги стихли. Оно ищет.]'),
    investigate: t('It heard you. Crouch and move away.', 'Он услышал шум. Присядьте и отойдите.'),
    hunt: t('Hunt · leave the noise quietly', 'Охота · тихо уйдите от источника шума'),
    reset: t('Reset.', 'Сброс.'),
    click: '',
  };
  function panel(id) {
    const reset = ['reset', '↺'];
    switch (id) {
      case 1:
        return [
          t('40 A · Return to zero before switching', '40 А · Переключать через ноль') +
            '   /   ' +
            { lift: '26 A', drain: '18 A', off: '0 A' }[s.power],
          [
            ['off', '0'],
            ['lift', t('Gate 26', 'Шлюз 26')],
            ['drain', t('Drain 18', 'Сток 18')],
          ],
        ];
      case 4:
        return [
          t('Disconnect', 'Разомкнуть') +
            '  ' +
            (easy ? '3 → 1 → 2' : t('III → I → II', 'III → I → II')) +
            '   /   ' +
            s.circuit.padEnd(3, '·'),
          [['1', '1'], ['2', '2'], ['3', '3'], reset],
        ];
      case 5:
        return [
          (s.pressure / 10).toFixed(1) +
            t(' bar   /   ', ' бар   /   ') +
            (easy ? '2.0 – 2.4' : t('Read the pump plate', 'Значение на баке D')),
          [
            ['-', '−'],
            ['+', '+'],
            ['set', t('Set', 'Пуск')],
          ],
        ];
      case 6:
        return [
          t('Incoming HHMM', 'Входящий ЧЧММ') + '   ' + s.code.padEnd(4, '·') + (easy ? '   05:17' : ''),
          [...'1234567890'].map((d) => [d, d]).concat([reset]),
        ];
      case 3:
        return [
          (s.frequency / 10).toFixed(1) + t(' MHz  /  Relay 07', ' МГц  /  Узел 07'),
          [
            ['-', '−'],
            ['+', '+'],
            ['set', t('Receive', 'Приём')],
          ],
        ];
    }
  }
  const hint = {
    both: t('Use the gaps in the roadside barriers. C left, D right.',
      'Идите до разрывов в ограде. C слева, D справа.'),
    mill: t('Cross the road through the barrier gap', 'Через разрыв в ограде перейдите дорогу'),
    pump: t('Cross the road through the barrier gap', 'Через разрыв в ограде перейдите дорогу'),
    feed: t('Gate → use 02 next. Drain → enter at F.', 'Шлюз → затем щит 02. Сток → вход F.'),
    record: s.drain
      ? t(
          'East drain → follow red pipes to the rear wall',
          'Восточный сток → вдоль красных труб к дальней стене',
        )
      : t(
          'First junction right, then follow the red pipe',
          'Первый поворот направо, затем вдоль красной трубы',
        ),
    security: t(
      'Cross the rear hall west, then follow amber',
      'Через дальний зал на запад, затем по жёлтой линии',
    ),
    archive: t('H has two entrances along the central axis', 'В H два входа вдоль центральной оси'),
    exit: t('West door → climb the side yard', 'Западная дверь → вверх вдоль ограды'),
  }[current];
  return {
    names,
    messages,
    panel,
    objective: !s.read && current === 'both'
      ? t('Read the outage board on your left', 'Прочтите табличку слева на спуске')
      : goals[current],
    hint: !s.read && current === 'both'
      ? t('Walk up, aim the dot at it and press E', 'Подойдите, наведите точку на табличку и нажмите E')
      : hint,
    journal: [s.read ? note : '', s.record ? record : ''].filter(Boolean).join('\n'),
  };
}
