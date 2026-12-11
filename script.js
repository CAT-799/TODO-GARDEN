// ToDoの追加・完了・削除
// 保存先は、このブラウザ内のlocalStorageです。

// タスクの追加・完了・削除と、期日・重要度・カレンダーの管理
// 保存先は、このブラウザ内のlocalStorageです。
// タスクの追加・完了・削除と、期日・重要度・カレンダーの管理
// 保存先は、このブラウザ内のlocalStorageです。

const STORAGE_KEY = 'class-todo-items-v1';

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const dateInput = document.getElementById('todo-date');
const priorityInput = document.getElementById('todo-priority');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const calendarGrid = document.getElementById('calendar-grid');
const calendarMonth = document.getElementById('calendar-month');
const listDescription = document.getElementById('list-description');
const taskTotal = document.getElementById('task-total');
const completedCount = document.getElementById('completed-count');
const snakeMessage = document.getElementById('snake-message');

const today = startOfDay(new Date());

let todos = loadTodos();
let calendarCursor = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
);
let selectedDate = '';

document.getElementById('today-label').textContent =
  formatDate(today);

document.getElementById('prev-month').addEventListener(
  'click',
  () => changeMonth(-1)
);

document.getElementById('next-month').addEventListener(
  'click',
  () => changeMonth(1)
);

document.getElementById('clear-date-filter').addEventListener(
  'click',
  () => {
    selectedDate = '';
    render();
  }
);

// タスクを追加する
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  todos.push({
    id: makeId(),
    text: text,
    completed: false,
    dueDate: dateInput.value,
    priority: priorityInput.value
  });

  input.value = '';
  dateInput.value = '';
  priorityInput.value = 'normal';
  selectedDate = '';

  saveAndRender();
  input.focus();
});

// 保存されたタスクを読み込む
function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored.map(todo => ({
      ...todo,
      dueDate: todo.dueDate || '',
      priority: ['high', 'normal', 'low'].includes(
        todo.priority
      ) ? todo.priority : 'normal'
    }));

  } catch {
    return [];
  }
}

// IDを作る
function makeId() {
  return (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// 保存して画面を更新する
function saveAndRender() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(todos)
  );

  render();
}

// 画面全体を更新する
function render() {
  renderCalendar();
  renderTasks();
  renderSnake();
}

// カレンダーを表示する
function renderCalendar() {
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();

  calendarMonth.textContent =
    `${year}年 ${month + 1}月`;

  calendarGrid.replaceChildren();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  const previousMonthDays =
    new Date(year, month, 0).getDate();

  // カレンダーを6週間分作る
  for (let index = 0; index < 42; index += 1) {
    let date;
    let isOutside = false;

    if (index < firstDay) {
      date = new Date(
        year,
        month - 1,
        previousMonthDays - firstDay + index + 1
      );
      isOutside = true;

    } else if (index >= firstDay + daysInMonth) {
      date = new Date(
        year,
        month + 1,
        index - firstDay - daysInMonth + 1
      );
      isOutside = true;

    } else {
      date = new Date(
        year,
        month,
        index - firstDay + 1
      );
    }

    const dateKey = toDateKey(date);

    const dueTasks = todos.filter(todo =>
      todo.dueDate === dateKey && !todo.completed
    );

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';

    if (isOutside) {
      button.classList.add('outside');
    }

    if (dateKey === toDateKey(today)) {
      button.classList.add('today');
    }

    if (dateKey === selectedDate) {
      button.classList.add('selected');
    }

    button.setAttribute(
      'aria-label',
      `${formatDate(date)}、未完了タスク${dueTasks.length}件`
    );

    const number = document.createElement('span');
    number.className = 'day-number';
    number.textContent = String(date.getDate());

    button.append(number);

    const dots = document.createElement('span');
    dots.className = 'day-dots';

    const dotCount = Math.min(dueTasks.length, 4);

    for (let dotIndex = 0; dotIndex < dotCount; dotIndex += 1) {
      const dot = document.createElement('i');
      dot.className = 'day-dot';

      if (dueTasks.some(todo => isUrgent(todo.dueDate))) {
        dot.classList.add('urgent');
      }

      dots.append(dot);
    }

    button.append(dots);

    // 日付をクリックしたとき
    button.addEventListener('click', () => {
      selectedDate =
        selectedDate === dateKey ? '' : dateKey;

      if (date.getMonth() !== calendarCursor.getMonth()) {
        calendarCursor = new Date(
          date.getFullYear(),
          date.getMonth(),
          1
        );
      }

      render();
    });

    calendarGrid.append(button);
  }
}

// タスク一覧を表示する
function renderTasks() {
  list.replaceChildren();

  const visibleTodos = selectedDate
    ? todos.filter(todo => todo.dueDate === selectedDate)
    : [...todos].sort(compareTodos);

  listDescription.textContent = selectedDate
    ? `${formatDate(parseDateKey(selectedDate))} のタスク`
    : '期日が近いもの・重要度が高いものを確認しよう。';

  taskTotal.textContent = `${visibleTodos.length}件`;

  emptyMessage.hidden = visibleTodos.length > 0;

  emptyMessage.textContent = selectedDate
    ? 'この日のタスクはありません。'
    : 'タスクはまだありません。最初のひとつを追加してみよう。';

  for (const todo of visibleTodos) {
    const item = document.createElement('li');

    item.className =
      'todo-item' + (todo.completed ? ' completed' : '');

    // 完了チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.className = 'todo-check';
    check.checked = Boolean(todo.completed);

    check.setAttribute(
      'aria-label',
      `${todo.text}を完了にする`
    );

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    // タスクの内容
    const main = document.createElement('div');
    main.className = 'todo-main';

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    main.append(text);

    // 重要度と期日
    const meta = document.createElement('div');
    meta.className = 'todo-meta';

    const priority = document.createElement('span');
    priority.className = 'meta-chip';

    priority.textContent =
      `重要度：${priorityLabel(todo.priority)}`;

    if (todo.priority === 'high') {
      priority.classList.add('priority-high');
    }

    if (todo.priority === 'low') {
      priority.classList.add('priority-low');
    }

    meta.append(priority);

    if (todo.dueDate) {
      const due = document.createElement('span');

      due.className = 'meta-chip';
      due.textContent =
        `期日：${formatDate(parseDateKey(todo.dueDate))}`;

      if (!todo.completed) {
        const difference = dayDifference(todo.dueDate);

        if (difference < 0) {
          due.classList.add('due-over');
          due.textContent += '（期限切れ）';

        } else if (difference === 0) {
          due.classList.add('due-today');
          due.textContent += '（今日！）';

        } else if (difference <= 3) {
          due.classList.add('due-soon');
          due.textContent += `（あと${difference}日）`;
        }
      }

      meta.append(due);

    } else {
      const noDate = document.createElement('span');

      noDate.className = 'meta-chip';
      noDate.textContent = '期日なし';

      meta.append(noDate);
    }

    main.append(meta);

    // 削除ボタン
    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';

    deleteButton.setAttribute(
      'aria-label',
      `${todo.text}を削除`
    );

    deleteButton.addEventListener('click', () => {
      todos = todos.filter(
        itemTodo => itemTodo.id !== todo.id
      );

      saveAndRender();
    });

    item.append(check, main, deleteButton);
    list.append(item);
  }
}

// ヘビのメッセージと完了数を更新する
function renderSnake() {
  const count = todos.filter(
    todo => todo.completed
  ).length;

  completedCount.textContent = String(count);

  // ヘビの大きさは変えず、メッセージだけを更新する
  if (count > 0) {
    snakeMessage.textContent = count % 5 === 0
      ? 'すごい！コツコツ進んでいるね！'
      : 'タスク完了！その調子！';

  } else {
    snakeMessage.textContent =
      '今日も自分のペースでいこう！';
  }
}

// タスクの並び順を決める
function compareTodos(a, b) {
  if (a.completed !== b.completed) {
    return a.completed ? 1 : -1;
  }

  const aDate = a.dueDate || '9999-12-31';
  const bDate = b.dueDate || '9999-12-31';

  if (aDate !== bDate) {
    return aDate.localeCompare(bDate);
  }

  const rank = {
    high: 0,
    normal: 1,
    low: 2
  };

  return rank[a.priority] - rank[b.priority];
}

// 重要度の表示名
function priorityLabel(priority) {
  return ({
    high: '高い',
    normal: 'ふつう',
    low: '低い'
  })[priority] || 'ふつう';
}

// 期日が近いかどうか
function isUrgent(dateKey) {
  if (!dateKey) return false;

  const difference = dayDifference(dateKey);
  return difference <= 3;
}

// 今日から期日までの日数
function dayDifference(dateKey) {
  return Math.round(
    (startOfDay(parseDateKey(dateKey)) - today) / 86400000
  );
}

// 時刻を除いた日付を作る
function startOfDay(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

// 日付を YYYY-MM-DD にする
function toDateKey(date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// YYYY-MM-DD から日付を作る
function parseDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);

  return new Date(year, month - 1, day);
}

// 日付を日本語で表示する
function formatDate(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

// カレンダーの月を変更する
function changeMonth(amount) {
  calendarCursor = new Date(
    calendarCursor.getFullYear(),
    calendarCursor.getMonth() + amount,
    1
  );

  selectedDate = '';

  renderCalendar();
  renderTasks();
}

// 最初の画面を表示する
render();