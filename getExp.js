/**
 * Парсит интервал, переводя недели в дни и прибавляя их к числу дней
 * @param {string} interval - строка интервала (например, "1y 2m 3w 4d" или "-1w -2d")
 * @returns {{years: number, months: number, days: number}}
 */
function parseInterval(interval) {
  const result = { years: 0, months: 0, days: 0 };

  const yearMatch = interval.match(/(-?\d+)y/);
  const monthMatch = interval.match(/(-?\d+)m/);
  const weekMatch = interval.match(/(-?\d+)w/);
  const dayMatch = interval.match(/(-?\d+)d/);

  if (yearMatch) result.years = parseInt(yearMatch[1], 10);
  if (monthMatch) result.months = parseInt(monthMatch[1], 10);
  if (dayMatch) result.days = parseInt(dayMatch[1], 10);
  if (weekMatch) result.days += parseInt(weekMatch[1], 10) * 7;

  return result;
}

/**
 * Добавляет интервал к дате
 * @param {Date} date - исходная дата
 * @param {string} interval - интервал в формате "1y 2m 3w 4d"
 * @returns {Date} новая дата
 */
function addInterval(date, interval) {
  const { years, months, days } = parseInterval(interval);
  const result = new Date(date);

  // Добавляем годы
  if (years) {
    result.setFullYear(result.getFullYear() + years);
  }

  // Добавляем месяцы
  if (months) {
    result.setMonth(result.getMonth() + months);
  }

  // Добавляем дни
  if (days) {
    result.setDate(result.getDate() + days);
  }

  return result;
}

/**
 * Парсит дату из строки формата DD.MM.YYYY
 * @param {string} dateStr - строка даты
 * @returns {Date}
 */
function parseDate(dateStr) {
  const [day, month, year] = dateStr.split('.').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Форматирует дату в строку DD.MM.YYYY
 * @param {Date} date - дата
 * @returns {string}
 */
function formatDate(date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

// Обработка аргументов командной строки
if (typeof module !== 'undefined' && require.main === module) {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.log('Использование: node getExp.js <дата> <операция> <интервал>');
    console.log('Пример: node getExp.js 01.01.2026 + 1y');
    console.log('Пример: node getExp.js 01.01.2026 - 1m 2w 1d');
    console.log('\nФормат даты: DD.MM.YYYY');
    console.log('Формат интервала: [число]y [число]m [число]w [число]d');
    console.log('  y - годы, m - месяцы, w - недели, d - дни');
    console.log('Операции: + (добавить), - (вычесть)');
    process.exit(1);
  }

  const dateStr = args[0];
  const operation = args[1];
  const interval = args.slice(2).join(' ');

  if (operation !== '+' && operation !== '-') {
    console.error('Ошибка: операция должна быть + или -');
    process.exit(1);
  }

  try {
    const startDate = parseDate(dateStr);

    // Для вычитания инвертируем интервал
    let finalInterval = interval;
    if (operation === '-') {
      const { years, months, days } = parseInterval(interval);
      finalInterval = `${-years}y ${-months}m ${-days}d`;
    }

    const endDate = addInterval(startDate, finalInterval);
    console.log(formatDate(endDate));
  } catch (error) {
    console.error('Ошибка при обработке даты:', error.message);
    process.exit(1);
  }
} else if (typeof module !== 'undefined') {
  // Примеры использования (показываются только при импорте как модуль)
  const examples = [
    { date: '01.01.2026', interval: '1y 1m 1d' },
    { date: '15.03.2026', interval: '2y 3m 10d' },
    { date: '31.01.2026', interval: '1m' },
    { date: '28.02.2026', interval: '1y' },
  ];

  console.log('Примеры работы со скриптом:\n');

  examples.forEach(({ date, interval }) => {
    const startDate = parseDate(date);
    const endDate = addInterval(startDate, interval);
    console.log(`${date} + ${interval} = ${formatDate(endDate)}`);
  });
}

// Экспорт функций для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { addInterval, parseDate, formatDate, parseInterval };
}
