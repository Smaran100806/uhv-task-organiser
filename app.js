/* ============================================================
   UHV Flow — Application Logic
   ============================================================ */

'use strict';

// ============================================================
// CONSTANTS
// ============================================================

const EMOJIS = [
  '😊','🎯','🚀','💡','📚','📝','🏃','🛒','📞','🎨',
  '💪','🌟','🏠','💌','🔧','🍎','🎵','💻','📊','🌱',
  '✍️','🎉','🧘','💬','📦','🔑','❤️','⭐','🌈','🦋',
  '🐢','🏋️','🍵','📷','🧹','🌊','🎓','🌺','🔬','🏆',
];

const AFFIRMATIONS = [
  '"Progress, not perfection. Every small step counts."',
  '"Your brain works differently — and that\'s a superpower."',
  '"One task at a time. You\'ve got this."',
  '"Rest is productive. Be kind to yourself today."',
  '"You don\'t have to do everything. Pick one thing."',
  '"Showing up is the hardest part. You\'re already here."',
  '"Different brains create different brilliance."',
  '"Break it down. Tiny steps lead to big wins."',
  '"It\'s okay to need more time. Quality over speed."',
  '"You are capable of incredible things."',
  '"Focus on what you CAN do, not what you can\'t."',
  '"Every task you complete is a win worth celebrating."',
  '"Starting is the hardest step. Everything after is momentum."',
  '"You\'re not behind. You\'re on your own timeline."',
];

const CELEBRATIONS = [
  { emoji: '🎉', title: 'Task complete!',    sub: 'Amazing work!' },
  { emoji: '⭐', title: 'Nailed it!',         sub: 'You\'re on a roll!' },
  { emoji: '🚀', title: 'Done!',             sub: 'Look at you go!' },
  { emoji: '💪', title: 'Crushed it!',       sub: 'That\'s the way!' },
  { emoji: '🌟', title: 'Brilliant!',         sub: 'Your brain is unstoppable!' },
  { emoji: '🎊', title: 'Yes!',              sub: 'Another one down!' },
  { emoji: '🦋', title: 'Beautiful!',         sub: 'You make it look easy!' },
  { emoji: '✨', title: 'Sparkle!',           sub: 'Shining bright today!' },
  { emoji: '🎯', title: 'Bull\'s-eye!',      sub: 'Focused and fantastic!' },
];

const PRIORITY_META = {
  low:    { label: 'Low',        badge: 'badge-p-low' },
  medium: { label: 'Medium',     badge: 'badge-p-medium' },
  high:   { label: 'High',       badge: 'badge-p-high' },
  urgent: { label: '🚨 Urgent',  badge: 'badge-p-urgent' },
};

const ENERGY_META = {
  light: { label: '🚶 Light',      badge: 'badge-e-light' },
  quick: { label: '⚡ Quick Win',  badge: 'badge-e-quick' },
  brain: { label: '🧠 Brain Heavy',badge: 'badge-e-brain' },
};

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };
const ENERGY_ORDER   = { brain: 0, light: 1, quick: 2 };

// ============================================================
// STATE
// ============================================================

const state = {
  tasks: [],

  // UI toggles
  focusMode:   false,
  focusIndex:  0,

  // Form selections
  selectedEmoji:    '😊',
  selectedPriority: 'low',
  selectedEnergy:   'light',

  // Filters / sort
  currentFilter: 'all',
  currentSort:   'created',

  // Settings
  isDarkMode:       true,
  isSimplified:     false,
  isReducedMotion:  false,

  // Pomodoro
  pomo: {
    mode:          'work',
    running:       false,
    seconds:       25 * 60,
    totalSeconds:  25 * 60,
    sessionCount:  1,
    completedSessions: 0,
    intervalId:    null,
    workDuration:       25,
    shortBreakDuration: 5,
    longBreakDuration:  15,
  },
};

// ============================================================
// UTILS
// ============================================================

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function esc(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str)));
  return d.innerHTML;
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(ds) {
  if (!ds) return '';
  const t = today();
  if (ds === t) return 'Today';
  const tom = new Date(); tom.setDate(tom.getDate() + 1);
  if (ds === tom.toISOString().split('T')[0]) return 'Tomorrow';
  const d = new Date(ds + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ============================================================
// STORAGE
// ============================================================

function saveTasks() {
  localStorage.setItem('uhvflow_tasks', JSON.stringify(state.tasks));
}

function loadTasks() {
  try {
    const raw = localStorage.getItem('uhvflow_tasks');
    state.tasks = raw ? JSON.parse(raw) : [];
  } catch { state.tasks = []; }
}

function saveSettings() {
  localStorage.setItem('uhvflow_settings', JSON.stringify({
    isDarkMode: state.isDarkMode,
    isSimplified: state.isSimplified,
    isReducedMotion: state.isReducedMotion,
  }));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem('uhvflow_settings');
    if (!raw) return;
    const s = JSON.parse(raw);
    state.isDarkMode      = s.isDarkMode !== undefined ? s.isDarkMode : true;
    state.isSimplified    = !!s.isSimplified;
    state.isReducedMotion = !!s.isReducedMotion;
  } catch {}
}

// ============================================================
// TASK CRUD
// ============================================================

function createTask(title, emoji, priority, energy, dueDate) {
  return {
    id:          uid(),
    title:       title.trim(),
    emoji:       emoji   || '😊',
    priority:    priority || 'low',
    energy:      energy  || 'light',
    dueDate:     dueDate || null,
    subtasks:    [],
    completed:   false,
    createdAt:   Date.now(),
    completedAt: null,
  };
}

function addTask(title, emoji, priority, energy, dueDate) {
  if (!title.trim()) return null;
  const task = createTask(title, emoji, priority, energy, dueDate);
  state.tasks.unshift(task);
  saveTasks();
  render();
  return task;
}

function toggleTask(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  task.completed   = !task.completed;
  task.completedAt = task.completed ? Date.now() : null;
  saveTasks();

  if (task.completed && !state.isReducedMotion) {
    celebrate();
  } else if (task.completed && state.isReducedMotion) {
    showToast('✅ Task complete! Great work!');
  }

  render();

  // If in focus mode and this task was completed, advance to next
  if (state.focusMode && task.completed) {
    const remaining = state.tasks.filter(t => !t.completed);
    if (remaining.length === 0) {
      exitFocusMode();
    } else {
      state.focusIndex = Math.min(state.focusIndex, remaining.length - 1);
      updateFocusDisplay();
    }
  }
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveTasks();
  render();
  showToast('Task removed');
}

function clearAllTasks() {
  if (!confirm('Remove all tasks? This cannot be undone.')) return;
  state.tasks = [];
  saveTasks();
  render();
  showToast('All tasks cleared.');
}

// Subtasks
function addSubtask(taskId, title) {
  if (!title.trim()) return;
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  task.subtasks.push({ id: uid(), title: title.trim(), completed: false });
  saveTasks();
  render();
  if (state.focusMode) updateFocusDisplay();
}

function toggleSubtask(taskId, subtaskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  const sub = task.subtasks.find(s => s.id === subtaskId);
  if (!sub) return;
  sub.completed = !sub.completed;
  saveTasks();
  render();
  if (state.focusMode) updateFocusDisplay();
}

function deleteSubtask(taskId, subtaskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
  saveTasks();
  render();
  if (state.focusMode) updateFocusDisplay();
}

// ============================================================
// FILTERING & SORTING
// ============================================================

function getFilteredTasks() {
  const t = today();
  let tasks = [...state.tasks];

  switch (state.currentFilter) {
    case 'today':
      tasks = tasks.filter(x => !x.completed && (!x.dueDate || x.dueDate <= t));
      break;
    case 'quick':
      tasks = tasks.filter(x => !x.completed && x.energy === 'quick');
      break;
    case 'brain':
      tasks = tasks.filter(x => !x.completed && x.energy === 'brain');
      break;
    case 'completed':
      tasks = tasks.filter(x => x.completed);
      break;
    default: // 'all'
      tasks = tasks.filter(x => !x.completed);
      break;
  }

  return sortTasks(tasks);
}

function sortTasks(tasks) {
  switch (state.currentSort) {
    case 'priority':
      return tasks.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
    case 'energy':
      return tasks.sort((a, b) => ENERGY_ORDER[a.energy] - ENERGY_ORDER[b.energy]);
    case 'due':
      return tasks.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    default: // 'created'
      return tasks.sort((a, b) => b.createdAt - a.createdAt);
  }
}

function getCounts() {
  const t = today();
  return {
    all:       state.tasks.filter(x => !x.completed).length,
    today:     state.tasks.filter(x => !x.completed && (!x.dueDate || x.dueDate <= t)).length,
    quick:     state.tasks.filter(x => !x.completed && x.energy === 'quick').length,
    brain:     state.tasks.filter(x => !x.completed && x.energy === 'brain').length,
    completed: state.tasks.filter(x => x.completed).length,
  };
}

// ============================================================
// RENDER
// ============================================================

function render() {
  renderTaskList();
  renderSidebar();
}

function renderSidebar() {
  const counts = getCounts();
  document.getElementById('count-all').textContent       = counts.all;
  document.getElementById('count-today').textContent     = counts.today;
  document.getElementById('count-quick').textContent     = counts.quick;
  document.getElementById('count-brain').textContent     = counts.brain;
  document.getElementById('count-completed').textContent = counts.completed;

  // Progress ring
  const total = state.tasks.length;
  const done  = state.tasks.filter(t => t.completed).length;
  const pct   = total > 0 ? Math.round((done / total) * 100) : 0;

  const circ   = 2 * Math.PI * 34; // 213.63
  const offset = circ - (pct / 100) * circ;
  const ring   = document.getElementById('progress-ring-fill');
  ring.style.strokeDashoffset = offset;
  ring.style.stroke = pct === 100 ? 'var(--success)' : pct > 50 ? 'var(--accent-light)' : 'var(--accent)';

  const wrap = document.getElementById('progress-ring-wrap');
  wrap.setAttribute('aria-valuenow', pct);

  document.getElementById('progress-text').textContent = pct + '%';
  document.getElementById('stats-done').textContent    = done;
  document.getElementById('stats-left').textContent    = total - done;
}

function renderTaskList() {
  const list       = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const tasks      = getFilteredTasks();

  if (tasks.length === 0) {
    list.innerHTML = '';
    emptyState.classList.add('visible');
    emptyState.setAttribute('aria-hidden', 'false');
    return;
  }

  emptyState.classList.remove('visible');
  emptyState.setAttribute('aria-hidden', 'true');
  list.innerHTML = tasks.map(taskCardHTML).join('');

  // Attach event listeners to rendered tasks
  tasks.forEach(task => attachTaskEvents(task));
}

function taskCardHTML(task) {
  const t        = today();
  const overdue  = task.dueDate && task.dueDate < t && !task.completed;

  const dueBadge = task.dueDate ? `
    <span class="badge ${overdue ? 'badge-overdue' : 'badge-date'}">
      ${overdue ? '⚠️ ' : '📅 '}${esc(formatDate(task.dueDate))}
    </span>` : '';

  const subtasksHTML = task.subtasks.length > 0 ? `
    <div class="subtask-list" role="list" aria-label="Subtasks for ${esc(task.title)}">
      ${task.subtasks.map(sub => `
        <div class="subtask-item ${sub.completed ? 'done' : ''}" role="listitem">
          <button class="subtask-check" data-subtask-check="${sub.id}"
                  aria-label="${sub.completed ? 'Uncheck' : 'Check'} subtask: ${esc(sub.title)}">✓</button>
          <span class="subtask-label">${esc(sub.title)}</span>
          <button class="subtask-del-btn" data-subtask-del="${sub.id}"
                  aria-label="Remove subtask: ${esc(sub.title)}">✕</button>
        </div>
      `).join('')}
    </div>` : '';

  return `
    <div class="task-card ${task.completed ? 'completed' : ''}"
         id="task-${task.id}"
         data-id="${task.id}"
         data-priority="${task.priority}"
         role="listitem"
         aria-label="Task: ${esc(task.title)}">
      <div class="task-check-wrap">
        <button class="task-check" data-check="${task.id}"
                aria-label="${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${esc(task.title)}">
          ${task.completed ? '✓' : ''}
        </button>
      </div>
      <div class="task-body">
        <div class="task-header-row">
          <span class="task-emoji" aria-hidden="true">${task.emoji}</span>
          <span class="task-title">${esc(task.title)}</span>
        </div>
        <div class="task-badges">
          <span class="badge ${PRIORITY_META[task.priority].badge}">${PRIORITY_META[task.priority].label}</span>
          <span class="badge ${ENERGY_META[task.energy].badge}">${ENERGY_META[task.energy].label}</span>
          ${dueBadge}
        </div>
        ${subtasksHTML}
        <form class="add-subtask-form" data-subtask-form="${task.id}" aria-label="Add subtask to ${esc(task.title)}">
          <input type="text" class="subtask-input"
                 placeholder="+ Add a step…"
                 aria-label="New subtask"
                 maxlength="250">
          <button type="submit" class="subtask-submit-btn">Add</button>
        </form>
      </div>
      <div class="task-actions" aria-label="Task actions">
        <button class="task-act-btn focus-act" data-focus-task="${task.id}"
                title="Focus on this task" aria-label="Enter focus mode for: ${esc(task.title)}">🎯</button>
        <button class="task-act-btn del" data-del="${task.id}"
                title="Delete task" aria-label="Delete: ${esc(task.title)}">🗑️</button>
      </div>
    </div>`;
}

function attachTaskEvents(task) {
  const card = document.getElementById(`task-${task.id}`);
  if (!card) return;

  // Complete toggle
  card.querySelector(`[data-check="${task.id}"]`)
      .addEventListener('click', () => toggleTask(task.id));

  // Delete
  card.querySelector(`[data-del="${task.id}"]`)
      .addEventListener('click', () => deleteTask(task.id));

  // Focus
  card.querySelector(`[data-focus-task="${task.id}"]`)
      .addEventListener('click', () => enterFocusMode(task.id));

  // Add subtask form
  const subForm = card.querySelector(`[data-subtask-form="${task.id}"]`);
  subForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = subForm.querySelector('.subtask-input');
    if (inp.value.trim()) {
      addSubtask(task.id, inp.value);
      inp.value = '';
    }
  });

  // Subtask toggles & deletes
  task.subtasks.forEach(sub => {
    const chk = card.querySelector(`[data-subtask-check="${sub.id}"]`);
    if (chk) chk.addEventListener('click', () => toggleSubtask(task.id, sub.id));

    const del = card.querySelector(`[data-subtask-del="${sub.id}"]`);
    if (del) del.addEventListener('click', () => deleteSubtask(task.id, sub.id));
  });
}

// ============================================================
// FOCUS MODE
// ============================================================

function enterFocusMode(taskId) {
  const incomplete = state.tasks.filter(t => !t.completed);
  if (incomplete.length === 0) {
    showToast('No tasks to focus on! Add some tasks first.');
    return;
  }

  state.focusMode  = true;
  state.focusIndex = taskId
    ? Math.max(0, incomplete.findIndex(t => t.id === taskId))
    : 0;

  document.getElementById('focus-overlay').classList.add('active');
  const focusBtn = document.getElementById('btn-focus');
  focusBtn.classList.add('active');
  focusBtn.setAttribute('aria-pressed', 'true');

  updateFocusDisplay();
}

function exitFocusMode() {
  state.focusMode = false;
  document.getElementById('focus-overlay').classList.remove('active');
  const focusBtn = document.getElementById('btn-focus');
  focusBtn.classList.remove('active');
  focusBtn.setAttribute('aria-pressed', 'false');
}

function updateFocusDisplay() {
  const incomplete = state.tasks.filter(t => !t.completed);
  if (incomplete.length === 0) { exitFocusMode(); return; }

  state.focusIndex = Math.min(state.focusIndex, incomplete.length - 1);
  const task       = incomplete[state.focusIndex];
  const card       = document.getElementById('focus-task-card');

  const subtasksHTML = task.subtasks.length > 0 ? `
    <div class="focus-task-subtasks">
      <div class="subtask-list" role="list">
        ${task.subtasks.map(sub => `
          <div class="subtask-item ${sub.completed ? 'done' : ''}" role="listitem">
            <button class="subtask-check" onclick="toggleSubtask('${task.id}','${sub.id}')"
                    aria-label="${sub.completed ? 'Uncheck' : 'Check'}: ${esc(sub.title)}">✓</button>
            <span class="subtask-label">${esc(sub.title)}</span>
          </div>`).join('')}
      </div>
    </div>` : '';

  card.innerHTML = `
    <span class="focus-task-emoji" aria-hidden="true">${task.emoji}</span>
    <div class="focus-task-title">${esc(task.title)}</div>
    <div class="focus-task-badges">
      <span class="badge ${PRIORITY_META[task.priority].badge}">${PRIORITY_META[task.priority].label}</span>
      <span class="badge ${ENERGY_META[task.energy].badge}">${ENERGY_META[task.energy].label}</span>
    </div>
    ${subtasksHTML}
    <button class="focus-complete-btn" onclick="toggleTask('${task.id}')">✓ Mark Complete</button>`;

  document.getElementById('focus-task-count').textContent =
    `${state.focusIndex + 1} of ${incomplete.length}`;
}

// ============================================================
// BRAIN DUMP
// ============================================================

function openBrainDump() {
  document.getElementById('brain-dump-overlay').classList.add('open');
  setTimeout(() => document.getElementById('brain-dump-textarea').focus(), 50);
}

function closeBrainDump() {
  document.getElementById('brain-dump-overlay').classList.remove('open');
}

function convertBrainDump() {
  const text = document.getElementById('brain-dump-textarea').value.trim();
  if (!text) { showToast('Nothing to convert! Write something first.'); return; }

  const lines = text.split('\n')
    .map(l => l.replace(/^[\s\-*•✓✗>→]+/, '').trim())
    .filter(l => l.length > 0);

  if (lines.length === 0) { showToast('No valid lines found.'); return; }

  lines.forEach(line => addTask(line, '📝', 'medium', 'light', null));

  // Don't call render() again — addTask already called it for each
  document.getElementById('brain-dump-textarea').value = '';
  closeBrainDump();
  showToast(`✨ Added ${lines.length} task${lines.length !== 1 ? 's' : ''} from your brain dump!`);
}

// ============================================================
// POMODORO TIMER
// ============================================================

function pomoDuration(mode) {
  const p = state.pomo;
  return mode === 'work' ? p.workDuration * 60
       : mode === 'short-break' ? p.shortBreakDuration * 60
       : p.longBreakDuration * 60;
}

function pomoSetMode(mode) {
  const p = state.pomo;
  if (p.intervalId) { clearInterval(p.intervalId); p.intervalId = null; }
  p.running      = false;
  p.mode         = mode;
  p.totalSeconds = pomoDuration(mode);
  p.seconds      = p.totalSeconds;

  // Update tabs
  document.querySelectorAll('.pomo-tab').forEach(t => {
    t.classList.remove('active');
    t.setAttribute('aria-selected', 'false');
  });
  const tabId = mode === 'short-break' ? 'pomo-tab-short'
               : mode === 'long-break'  ? 'pomo-tab-long'
               : 'pomo-tab-work';
  const tab = document.getElementById(tabId);
  tab.classList.add('active');
  tab.setAttribute('aria-selected', 'true');

  // Ring colour
  const ring = document.getElementById('pomo-ring-fill');
  ring.classList.toggle('break-mode', mode !== 'work');

  // Mode label
  const labels = { work: 'Focus Time', 'short-break': 'Short Break', 'long-break': 'Long Break' };
  document.getElementById('pomo-mode-label').textContent = labels[mode];
  document.getElementById('pomo-start').textContent = '▶ Start';
  document.getElementById('pomo-start').setAttribute('aria-label', 'Start timer');

  pomoUpdateDisplay();
}

function pomoStart() {
  const p = state.pomo;
  if (p.running) {
    // Pause
    clearInterval(p.intervalId);
    p.intervalId = null;
    p.running = false;
    const btn = document.getElementById('pomo-start');
    btn.textContent = '▶ Resume';
    btn.setAttribute('aria-label', 'Resume timer');
  } else {
    // Start / resume
    p.running = true;
    const btn = document.getElementById('pomo-start');
    btn.textContent = '⏸ Pause';
    btn.setAttribute('aria-label', 'Pause timer');

    p.intervalId = setInterval(() => {
      p.seconds--;
      if (p.seconds <= 0) {
        clearInterval(p.intervalId);
        p.intervalId = null;
        p.running    = false;
        pomoComplete();
      }
      pomoUpdateDisplay();
    }, 1000);
  }
}

function pomoComplete() {
  const p   = state.pomo;
  const was = p.mode;

  // Browser notification
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    const msg = was === 'work'
      ? { title: '🍅 Focus session complete!', body: 'Time for a well-earned break.' }
      : { title: '☕ Break over!',              body: 'Ready to focus again?' };
    new Notification(msg.title, { body: msg.body });
  }

  if (was === 'work') {
    p.completedSessions++;
    p.sessionCount = (p.sessionCount % 4) + 1;

    // Update session dots
    updatePomoDots();

    const nextMode = p.completedSessions % 4 === 0 ? 'long-break' : 'short-break';
    showToast('🍅 Focus session done! Time for a break.');
    pomoSetMode(nextMode);
  } else {
    showToast('☕ Break complete! Ready to focus.');
    pomoSetMode('work');
  }

  document.getElementById('pomo-session').textContent = p.sessionCount;
}

function updatePomoDots() {
  const dots = document.querySelectorAll('.pomo-dot');
  dots.forEach((dot, i) => {
    dot.classList.remove('active', 'done');
    if (i < state.pomo.sessionCount - 1)     dot.classList.add('done');
    else if (i === state.pomo.sessionCount - 1) dot.classList.add('active');
  });
}

function pomoReset() {
  const p = state.pomo;
  if (p.intervalId) { clearInterval(p.intervalId); p.intervalId = null; }
  p.running      = false;
  p.seconds      = pomoDuration(p.mode);
  p.totalSeconds = p.seconds;
  const btn = document.getElementById('pomo-start');
  btn.textContent = '▶ Start';
  btn.setAttribute('aria-label', 'Start timer');
  pomoUpdateDisplay();
}

function pomoSkip() {
  if (state.pomo.intervalId) {
    clearInterval(state.pomo.intervalId);
    state.pomo.intervalId = null;
    state.pomo.running    = false;
  }
  pomoComplete();
}

function pomoUpdateDisplay() {
  const p    = state.pomo;
  const mins = Math.floor(p.seconds / 60);
  const secs = p.seconds % 60;
  document.getElementById('pomo-time').textContent =
    `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;

  // Update ring
  const circ     = 2 * Math.PI * 85; // 534.07
  const progress = p.totalSeconds > 0 ? p.seconds / p.totalSeconds : 0;
  document.getElementById('pomo-ring-fill').style.strokeDashoffset =
    circ - progress * circ;
}

// ============================================================
// CELEBRATION / CONFETTI
// ============================================================

let confettiRaf   = null;
let confettiParts = [];

function celebrate() {
  const overlay = document.getElementById('celebration-overlay');
  const pick    = CELEBRATIONS[Math.floor(Math.random() * CELEBRATIONS.length)];

  document.getElementById('celebration-emoji').textContent = pick.emoji;
  document.getElementById('celebration-title').textContent = pick.title;
  document.getElementById('celebration-sub').textContent   = pick.sub;

  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');

  launchConfetti();

  setTimeout(() => {
    stopConfetti();
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
  }, 2600);
}

function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const cols = ['#7c6df0','#a78bfa','#34d399','#fbbf24','#f87171','#67e8f9','#fde68a','#c4b5fd'];

  confettiParts = Array.from({ length: 130 }, () => ({
    x:  Math.random() * canvas.width,
    y:  Math.random() * canvas.height - canvas.height,
    w:  Math.random() * 10 + 5,
    h:  Math.random() * 5  + 3,
    col: cols[Math.floor(Math.random() * cols.length)],
    vx:  (Math.random() - 0.5) * 5,
    vy:  Math.random() * 4.5 + 2,
    rot: Math.random() * Math.PI * 2,
    vr:  (Math.random() - 0.5) * 0.18,
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confettiParts.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.vr;
      p.vy  += 0.06;
      if (p.y > canvas.height) {
        p.y = -p.h;
        p.x = Math.random() * canvas.width;
        p.vy = Math.random() * 3 + 2;
      }
    });
    confettiRaf = requestAnimationFrame(draw);
  }
  draw();
}

function stopConfetti() {
  if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
  const canvas = document.getElementById('confetti-canvas');
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
}

// ============================================================
// TOASTS
// ============================================================

function showToast(message, duration = 3200) {
  const container = document.getElementById('toast-container');
  const toast     = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity   = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition= 'all 0.3s ease';
    setTimeout(() => toast.remove(), 320);
  }, duration);
}

// ============================================================
// GREETING & AFFIRMATION
// ============================================================

function updateGreeting() {
  const h = new Date().getHours();
  const g = h < 12 ? '☀️ Good morning' : h < 17 ? '👋 Good afternoon' : '🌙 Good evening';
  document.getElementById('greeting').textContent = g;
}

let affirmIdx = 0;
function rotateAffirmation() {
  const el = document.getElementById('affirmation-text');
  if (!el) return;
  el.style.opacity = '0';
  setTimeout(() => {
    affirmIdx = (affirmIdx + 1) % AFFIRMATIONS.length;
    el.textContent = AFFIRMATIONS[affirmIdx];
    el.style.opacity = '1';
    el.style.transition = 'opacity 0.6s ease';
  }, 400);
}

// ============================================================
// EMOJI PICKER
// ============================================================

function openEmojiPicker() {
  const picker = document.getElementById('emoji-picker-popup');
  const btn    = document.getElementById('emoji-picker-btn');

  if (picker.classList.contains('open')) {
    picker.classList.remove('open');
    picker.setAttribute('aria-hidden', 'true');
    return;
  }

  const rect = btn.getBoundingClientRect();
  picker.style.top  = `${rect.bottom + window.scrollY + 8}px`;
  picker.style.left = `${rect.left   + window.scrollX}px`;

  picker.innerHTML = EMOJIS.map(e =>
    `<button class="emoji-opt" data-e="${e}" role="option" aria-label="Select emoji ${e}">${e}</button>`
  ).join('');

  picker.querySelectorAll('.emoji-opt').forEach(b => {
    b.addEventListener('click', () => {
      state.selectedEmoji = b.dataset.e;
      document.getElementById('emoji-picker-btn').textContent = b.dataset.e;
      picker.classList.remove('open');
      picker.setAttribute('aria-hidden', 'true');
    });
  });

  picker.classList.add('open');
  picker.setAttribute('aria-hidden', 'false');
}

// ============================================================
// SETTINGS
// ============================================================

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.isDarkMode ? 'dark' : 'light');
  document.getElementById('toggle-theme').checked = state.isDarkMode;
}

function applySimplified() {
  document.documentElement.setAttribute('data-simplified', state.isSimplified ? 'true' : 'false');
  document.getElementById('toggle-simplified').checked = state.isSimplified;
}

function applyReducedMotion() {
  document.documentElement.setAttribute('data-reduced-motion', state.isReducedMotion ? 'true' : 'false');
  document.getElementById('toggle-motion').checked = state.isReducedMotion;
}

// ============================================================
// EVENT LISTENERS
// ============================================================

function setupEventListeners() {

  // --- Add Task Form ---
  document.getElementById('add-task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('task-input');
    const due = document.getElementById('due-date-input').value;

    if (!inp.value.trim()) {
      inp.focus();
      inp.style.borderColor = 'var(--danger)';
      setTimeout(() => { inp.style.borderColor = ''; }, 1200);
      return;
    }

    addTask(inp.value, state.selectedEmoji, state.selectedPriority, state.selectedEnergy, due || null);
    inp.value = '';
    document.getElementById('due-date-input').value = '';
    inp.focus();
  });

  // --- Priority Buttons ---
  document.querySelectorAll('[data-priority]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-priority]').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      state.selectedPriority = btn.dataset.priority;
    });
  });

  // --- Energy Buttons ---
  document.querySelectorAll('[data-energy]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-energy]').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      state.selectedEnergy = btn.dataset.energy;
    });
  });

  // --- Filter Buttons ---
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      state.currentFilter = btn.dataset.filter;
      render();
    });
  });

  // --- Sort ---
  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.currentSort = e.target.value;
    render();
  });

  // --- Brain Dump ---
  document.getElementById('btn-brain-dump').addEventListener('click', openBrainDump);
  document.getElementById('brain-dump-close').addEventListener('click', closeBrainDump);
  document.getElementById('brain-dump-convert').addEventListener('click', convertBrainDump);
  document.getElementById('brain-dump-clear').addEventListener('click', () => {
    document.getElementById('brain-dump-textarea').value = '';
  });
  document.getElementById('brain-dump-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeBrainDump();
  });

  // Ctrl+Enter to convert
  document.getElementById('brain-dump-textarea').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) convertBrainDump();
  });

  // --- Pomodoro ---
  document.getElementById('btn-pomodoro').addEventListener('click', () => {
    document.getElementById('pomodoro-overlay').classList.add('open');
  });
  document.getElementById('pomodoro-close').addEventListener('click', () => {
    document.getElementById('pomodoro-overlay').classList.remove('open');
  });
  document.getElementById('pomodoro-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget)
      document.getElementById('pomodoro-overlay').classList.remove('open');
  });
  document.getElementById('pomo-start').addEventListener('click', pomoStart);
  document.getElementById('pomo-reset').addEventListener('click', pomoReset);
  document.getElementById('pomo-skip').addEventListener('click', pomoSkip);

  document.querySelectorAll('.pomo-tab').forEach(tab => {
    tab.addEventListener('click', () => pomoSetMode(tab.dataset.mode));
  });

  ['pomo-work-duration', 'pomo-short-break', 'pomo-long-break'].forEach(id => {
    document.getElementById(id).addEventListener('change', (e) => {
      const val = Math.max(1, parseInt(e.target.value) || 1);
      e.target.value = val;
      if (id === 'pomo-work-duration')    state.pomo.workDuration       = val;
      if (id === 'pomo-short-break')      state.pomo.shortBreakDuration = val;
      if (id === 'pomo-long-break')       state.pomo.longBreakDuration  = val;
      if (!state.pomo.running) pomoReset();
    });
  });

  // --- Focus Mode ---
  document.getElementById('btn-focus').addEventListener('click', () => {
    state.focusMode ? exitFocusMode() : enterFocusMode(null);
  });
  document.getElementById('focus-exit').addEventListener('click', exitFocusMode);

  document.getElementById('focus-prev').addEventListener('click', () => {
    const incomplete = state.tasks.filter(t => !t.completed);
    state.focusIndex = (state.focusIndex - 1 + incomplete.length) % incomplete.length;
    updateFocusDisplay();
  });
  document.getElementById('focus-next').addEventListener('click', () => {
    const incomplete = state.tasks.filter(t => !t.completed);
    state.focusIndex = (state.focusIndex + 1) % incomplete.length;
    updateFocusDisplay();
  });

  // Keyboard navigation in focus mode
  document.addEventListener('keydown', (e) => {
    if (!state.focusMode) return;
    if (e.key === 'Escape') { exitFocusMode(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown')
      document.getElementById('focus-next').click();
    if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')
      document.getElementById('focus-prev').click();
  });

  // --- Emoji Picker ---
  document.getElementById('emoji-picker-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    openEmojiPicker();
  });
  document.addEventListener('click', (e) => {
    const picker = document.getElementById('emoji-picker-popup');
    if (!picker.contains(e.target) && e.target !== document.getElementById('emoji-picker-btn')) {
      picker.classList.remove('open');
      picker.setAttribute('aria-hidden', 'true');
    }
  });

  // --- Settings Menu ---
  document.getElementById('btn-settings').addEventListener('click', (e) => {
    e.stopPropagation();
    const dd = document.getElementById('settings-dropdown');
    const open = dd.classList.toggle('open');
    document.getElementById('btn-settings').setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', (e) => {
    const menu = document.querySelector('.settings-menu');
    if (!menu.contains(e.target)) {
      document.getElementById('settings-dropdown').classList.remove('open');
      document.getElementById('btn-settings').setAttribute('aria-expanded', 'false');
    }
  });

  // Settings toggles
  document.getElementById('toggle-theme').addEventListener('change', (e) => {
    state.isDarkMode = e.target.checked;
    applyTheme();
    saveSettings();
  });
  document.getElementById('toggle-simplified').addEventListener('change', (e) => {
    state.isSimplified = e.target.checked;
    applySimplified();
    saveSettings();
    render();
  });
  document.getElementById('toggle-motion').addEventListener('change', (e) => {
    state.isReducedMotion = e.target.checked;
    applyReducedMotion();
    saveSettings();
  });

  // Clear all
  document.getElementById('btn-clear-all').addEventListener('click', () => {
    document.getElementById('settings-dropdown').classList.remove('open');
    clearAllTasks();
  });

  // Request notification permission (for Pomodoro)
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    setTimeout(() => Notification.requestPermission(), 4000);
  }
}

// ============================================================
// SAMPLE TASKS (first visit only)
// ============================================================

function addSampleTasks() {
  const samples = [
    { title: 'Welcome! Try ticking this off 😊', emoji: '🌟', priority: 'low',    energy: 'quick' },
    { title: 'Use 🧠 Brain Dump to capture everything on your mind',  emoji: '🧠', priority: 'medium', energy: 'light' },
    { title: 'Press 🎯 Focus Mode to work on one task at a time',     emoji: '🎯', priority: 'low',    energy: 'quick' },
    { title: 'Try the 🍅 Pomodoro timer for focused work sessions',   emoji: '🍅', priority: 'medium', energy: 'light' },
    { title: 'Click "+ Add a step" below to break a task into subtasks', emoji: '📝', priority: 'low', energy: 'light' },
  ];

  samples.forEach(s => {
    state.tasks.push(createTask(s.title, s.emoji, s.priority, s.energy, null));
  });
  saveTasks();
}

// ============================================================
// INIT
// ============================================================

function init() {
  loadSettings();
  loadTasks();

  applyTheme();
  applySimplified();
  applyReducedMotion();

  updateGreeting();

  // Set first affirmation immediately
  const el = document.getElementById('affirmation-text');
  if (el) el.textContent = AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)];

  // Rotate affirmation every 35 seconds
  setInterval(rotateAffirmation, 35000);

  // Refresh greeting every minute (in case of midnight crossing)
  setInterval(updateGreeting, 60000);

  // Init Pomodoro display
  pomoUpdateDisplay();
  updatePomoDots();

  // Set emoji picker button
  document.getElementById('emoji-picker-btn').textContent = state.selectedEmoji;

  setupEventListeners();

  // Add sample tasks on first visit
  if (state.tasks.length === 0) {
    addSampleTasks();
  }

  render();
}

document.addEventListener('DOMContentLoaded', init);
