'use strict';

const form = document.querySelector('#calculator');
const dateField = form.elements.date;
const commentField = form.elements.comment;
const intervalFields = [form.elements.years, form.elements.months, form.elements.weeks, form.elements.days];
const expressionForm = document.querySelector('#expression-calculator');
const expressionField = expressionForm.elements.expression;
const expressionComment = expressionForm.elements.comment;
const expressionError = document.querySelector('#expression-error');
const dateError = document.querySelector('#date-error');
const intervalError = document.querySelector('#interval-error');
const storageError = document.querySelector('#storage-error');
const resultPanel = document.querySelector('.result');
const resultDate = document.querySelector('#result-date');
const resultDetail = document.querySelector('#result-detail');
const historyList = document.querySelector('#history-list');
const emptyHistory = document.querySelector('#empty-history');
const clearHistoryButton = document.querySelector('#clear-history');
const clearHistoryDialog = document.querySelector('#clear-history-dialog');
const historyStatus = document.querySelector('#history-status');
const historyKey = 'date-expirator.history.v1';
const intervalUnits = ['y', 'm', 'w', 'd'];
const dateRangeError = 'Результат выходит за диапазон дат от 0001 до 9999 года.';

const calculatorTabs = Array.from(document.querySelectorAll('.calculator-tabs button'));

function selectCalculatorTab(selectedTab) {
  for (const tab of calculatorTabs) {
    const active = tab === selectedTab;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const [index, tab] of calculatorTabs.entries()) {
  tab.addEventListener('click', () => selectCalculatorTab(tab));
  tab.addEventListener('keydown', (event) => {
    const last = calculatorTabs.length - 1;
    const destinations = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    const next = calculatorTabs[destinations[event.key]];
    if (!next) return;

    event.preventDefault();
    selectCalculatorTab(next);
    next.focus();
  });
}

function calendarDate(year, month, day) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setFullYear(year, month, day);
  return date;
}

function readDate(value) {
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(value)) return null;

  const [day, month, year] = value.split('.').map(Number);
  const date = calendarDate(year, month - 1, day);
  if (year < 1 || date.getFullYear() !== year ||
      date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

function dateText(date) {
  return formatDate(date).replace(/\d+$/, (year) => year.padStart(4, '0'));
}

function maskDate(value, shouldPad) {
  const parts = [''];

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    const part = parts.length - 1;
    if (part === 2 && parts[part].length === 4) break;

    if (character === '.' || character === ',') {
      if (part < 2 && parts[part]) {
        if (shouldPad(index)) parts[part] = parts[part].padStart(2, '0');
        parts.push('');
      }
    } else if (character >= '0' && character <= '9') {
      if (part < 2 && parts[part].length === 2) {
        parts.push(character);
      } else {
        parts[part] += character;
      }
    }
  }

  return parts.join('.');
}

dateField.addEventListener('input', (event) => {
  const { value, selectionStart } = dateField;
  const shouldPad = (index) => event.inputType === 'insertFromPaste' ||
    (event.inputType === 'insertText' && index === selectionStart - 1);
  const masked = maskDate(value, shouldPad);
  if (value !== masked) {
    const caret = maskDate(value.slice(0, selectionStart), shouldPad).length;
    dateField.value = masked;
    dateField.setSelectionRange(caret, caret);
  }
  clearError(dateError, [dateField]);
});

function updateOperationLabels() {
  const countsForward = form.elements.operation.value === '+';
  document.querySelector('#date-label').textContent = countsForward ? 'Начальная дата' : 'Дата окончания';
  commentField.placeholder = countsForward ? 'Например, гарантия на ноутбук' : 'Например, отмена подписки';
}

form.addEventListener('change', (event) => {
  if (event.target.name === 'operation') updateOperationLabels();
});
window.addEventListener('pageshow', updateOperationLabels);

for (const field of intervalFields) {
  field.addEventListener('input', () => clearError(intervalError, intervalFields));
}

function clearError(message, fields) {
  message.hidden = true;
  for (const field of fields) field.removeAttribute('aria-invalid');
}

function showError(message, field, text) {
  message.textContent = text;
  message.hidden = false;
  field.setAttribute('aria-invalid', 'true');
  field.focus();
}

function readHistory() {
  const stored = JSON.parse(localStorage.getItem(historyKey));
  if (!Array.isArray(stored)) return [];

  return stored.filter((entry) => entry &&
    ['date', 'detail', 'comment'].every((field) => typeof entry[field] === 'string'));
}

let historyEntries = [];

function renderHistory() {
  historyList.replaceChildren();
  historyList.hidden = historyEntries.length === 0;
  emptyHistory.hidden = historyEntries.length > 0;
  clearHistoryButton.disabled = historyEntries.length === 0;
  if (historyEntries.length > 0) historyStatus.textContent = '';

  for (const entry of historyEntries) {
    const item = document.createElement('li');
    item.className = 'history-entry';
    const date = document.createElement('strong');
    date.textContent = entry.date;
    const detail = document.createElement('p');
    detail.textContent = entry.detail;
    item.append(date, detail);

    if (entry.comment) {
      const comment = document.createElement('p');
      comment.className = 'entry-comment';
      comment.textContent = entry.comment;
      item.append(comment);
    }

    historyList.append(item);
  }
}

function loadHistory() {
  try {
    historyEntries = readHistory();
    renderHistory();
    storageError.hidden = true;
  } catch {
    storageError.textContent = 'Не удалось загрузить сохранённую историю.';
    storageError.hidden = false;
  }
}

loadHistory();
window.addEventListener('storage', (event) => {
  if (event.key === historyKey || event.key === null) loadHistory();
});

clearHistoryButton.addEventListener('click', () => clearHistoryDialog.showModal());

document.querySelector('#confirm-clear-history').addEventListener('click', () => {
  try {
    localStorage.removeItem(historyKey);
  } catch {
    clearHistoryDialog.close();
    historyStatus.textContent = 'Не удалось очистить историю в браузере.';
    return;
  }

  clearHistoryDialog.close();
  historyEntries = [];
  renderHistory();
  storageError.hidden = true;
  document.querySelector('#history-title').focus();
  historyStatus.textContent = 'История очищена.';
});

function saveCalculation(entry) {
  try {
    const entries = [entry, ...readHistory()];
    localStorage.setItem(historyKey, JSON.stringify(entries));
    historyEntries = entries;
    storageError.hidden = true;
  } catch {
    historyEntries.unshift(entry);
    storageError.textContent = 'Не удалось сохранить расчёт в браузере.';
    storageError.hidden = false;
  }
  renderHistory();
}

function revealResult() {
  const { top, bottom } = resultPanel.getBoundingClientRect();
  const visibleTop = window.visualViewport?.offsetTop ?? 0;
  const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
  if (top < visibleTop || bottom > visibleTop + visibleHeight) {
    resultPanel.focus({ preventScroll: true });
    resultPanel.scrollIntoView({ block: 'nearest' });
  }
}

function calculateDate(start, operation, [years, months, weeks, days]) {
  const direction = operation === '+' ? 1 : -1;
  const totalDays = weeks * 7 + days;
  const interval = `${years * direction}y ${months * direction}m ${totalDays * direction}d`;
  const result = addInterval(start, interval);
  const year = result.getFullYear();
  return year >= 1 && year <= 9999 ? result : null;
}

function showCalculation(entry, fields) {
  resultDate.textContent = entry.date;
  resultDetail.textContent = entry.detail;
  saveCalculation(entry);

  for (const field of fields) field.value = '';
  revealResult();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearError(dateError, [dateField]);
  clearError(intervalError, intervalFields);

  const start = readDate(dateField.value);
  if (!start) {
    showError(dateError, dateField, 'Введите существующую дату в формате ДД.ММ.ГГГГ.');
    return;
  }

  const invalidInterval = intervalFields.find((field) => !field.validity.valid);
  if (invalidInterval) {
    showError(intervalError, invalidInterval, 'Введите целое число от 0 до 999 999.');
    return;
  }

  if (intervalFields.every((field) => field.value === '')) {
    showError(intervalError, intervalFields[0], 'Заполните хотя бы одно поле интервала.');
    return;
  }

  const operation = form.elements.operation.value;
  const labels = ['г.', 'мес.', 'нед.', 'дн.'];
  const amounts = intervalFields.map((field) => Number(field.value));
  const result = calculateDate(start, operation, amounts);
  if (!result) {
    showError(intervalError, intervalFields[0], dateRangeError);
    return;
  }

  const description = amounts.map((amount, index) => amount ? `${amount} ${labels[index]}` : '')
    .filter(Boolean).join(' ') || '0 дн.';
  showCalculation({
    date: dateText(result),
    detail: `${dateField.value} ${operation === '-' ? '−' : '+'} ${description}`,
    comment: commentField.value.trim(),
  }, [dateField, ...intervalFields, commentField]);
});

expressionField.addEventListener('input', () => clearError(expressionError, [expressionField]));

expressionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearError(expressionError, [expressionField]);

  const expression = expressionField.value.trim();
  if (expression.length > 120) {
    showError(expressionError, expressionField, 'Выражение должно быть не длиннее 120 символов.');
    return;
  }

  const match = /^(\d{2}\.\d{2}\.\d{4})\s*([+−-])\s*((?:\d{1,6}\s*[ymwd]\s*)+)$/i.exec(expression);
  if (!match) {
    showError(expressionError, expressionField, 'Введите дату, знак + или − и интервал. Например, 20.12.2026 − 3w.');
    return;
  }

  const [, date, operation, interval] = match;
  const start = readDate(date);
  if (!start) {
    showError(expressionError, expressionField, 'Введите существующую дату в формате ДД.ММ.ГГГГ.');
    return;
  }

  const amounts = [0, 0, 0, 0];
  for (const [, value, unit] of interval.toLowerCase().matchAll(/(\d+)\s*([ymwd])/g)) {
    amounts[intervalUnits.indexOf(unit)] += Number(value);
  }
  if (amounts.some((amount) => amount > 999999)) {
    showError(expressionError, expressionField, 'Сумма по каждой единице интервала должна быть от 0 до 999 999.');
    return;
  }

  const result = calculateDate(start, operation, amounts);
  if (!result) {
    showError(expressionError, expressionField, dateRangeError);
    return;
  }

  showCalculation({
    date: dateText(result),
    detail: expression,
    comment: expressionComment.value.trim(),
  }, [expressionField, expressionComment]);
});

const calendar = document.querySelector('#calendar');
const monthInput = document.querySelector('#calendar-month');
const yearInput = document.querySelector('#calendar-year');
const calendarDays = document.querySelector('#calendar-days');
const previousMonth = document.querySelector('#previous-month');
const nextMonth = document.querySelector('#next-month');
const monthFormat = new Intl.DateTimeFormat('ru', { month: 'long' });
const dayFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'long' });
let visibleMonth;

for (let month = 0; month < 12; month += 1) {
  monthInput.add(new Option(monthFormat.format(calendarDate(2026, month, 1)), month));
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const count = calendarDate(year, month + 1, 0).getDate();
  const offset = (visibleMonth.getDay() + 6) % 7;
  const today = dateText(new Date());

  previousMonth.disabled = year === 1 && month === 0;
  nextMonth.disabled = year === 9999 && month === 11;
  calendarDays.replaceChildren();

  for (let day = 1; day <= count; day += 1) {
    const date = calendarDate(year, month, day);
    const value = dateText(date);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.textContent = day;
    button.dataset.date = value;
    button.setAttribute('aria-label', dayFormat.format(date));
    button.setAttribute('aria-pressed', String(value === dateField.value));
    if (day === 1) button.style.gridColumnStart = offset + 1;
    if (value === today) button.setAttribute('aria-current', 'date');
    calendarDays.append(button);
  }
}

function showMonth(date) {
  visibleMonth = calendarDate(date.getFullYear(), date.getMonth(), 1);
  monthInput.value = visibleMonth.getMonth();
  yearInput.value = visibleMonth.getFullYear();
  renderCalendar();
}

document.querySelector('#open-calendar').addEventListener('click', () => {
  showMonth(readDate(dateField.value) || new Date());
  calendar.showModal();
  const activeDay = calendarDays.querySelector('[aria-pressed="true"]') ||
    calendarDays.querySelector('[aria-current="date"]');
  (activeDay || monthInput).focus();
});

previousMonth.addEventListener('click', () => {
  showMonth(calendarDate(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1));
  if (previousMonth.disabled) monthInput.focus();
});

nextMonth.addEventListener('click', () => {
  showMonth(calendarDate(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1));
  if (nextMonth.disabled) monthInput.focus();
});

monthInput.addEventListener('change', () => {
  showMonth(calendarDate(visibleMonth.getFullYear(), Number(monthInput.value), 1));
});

yearInput.addEventListener('input', () => {
  const year = yearInput.valueAsNumber;
  if (Number.isInteger(year) && year >= 1 && year <= 9999) {
    visibleMonth = calendarDate(year, visibleMonth.getMonth(), 1);
    renderCalendar();
  }
});

yearInput.addEventListener('blur', () => {
  yearInput.value = visibleMonth.getFullYear();
});

calendarDays.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-date]');
  if (!button) return;

  dateField.value = button.dataset.date;
  clearError(dateError, [dateField]);
  calendar.close();
});
