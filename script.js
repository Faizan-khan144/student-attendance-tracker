// ─── State ──────────────────────────────────────────────────────
let students = [];
let currentFilter = 'all';
let searchQuery = '';
let toastTimer = null;

// ─── Init ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setCurrentDate();
  loadFromStorage();
  render();

  // Allow Enter key to add student
  document.getElementById('student-name-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') addStudent();
  });
  document.getElementById('student-id-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') addStudent();
  });
});

function setCurrentDate() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
  document.getElementById('current-date').textContent = now.toLocaleDateString('en-US', opts);
}

// ─── Storage ─────────────────────────────────────────────────────
function saveToStorage() {
  localStorage.setItem('attendance_students', JSON.stringify(students));
}

function loadFromStorage() {
  const saved = localStorage.getItem('attendance_students');
  if (saved) {
    try { students = JSON.parse(saved); } catch { students = []; }
  } else {
    // Default demo students
    students = [
      { id: 'S001', name: 'Ayesha Khan',    status: 'unmarked' },
      { id: 'S002', name: 'Bilal Ahmed',    status: 'unmarked' },
      { id: 'S003', name: 'Sara Malik',     status: 'unmarked' },
      { id: 'S004', name: 'Usman Tariq',    status: 'unmarked' },
      { id: 'S005', name: 'Fatima Noor',    status: 'unmarked' },
    ];
  }
}

// ─── Add Student ─────────────────────────────────────────────────
function addStudent() {
  const nameInput = document.getElementById('student-name-input');
  const idInput   = document.getElementById('student-id-input');

  const name = nameInput.value.trim();
  const roll = idInput.value.trim();

  if (!name) {
    nameInput.focus();
    showToast('Please enter a student name.');
    nameInput.classList.add('shake');
    setTimeout(() => nameInput.classList.remove('shake'), 400);
    return;
  }

  // Prevent duplicates by name (case-insensitive)
  const duplicate = students.find(s => s.name.toLowerCase() === name.toLowerCase());
  if (duplicate) {
    showToast(`"${name}" is already in the list.`);
    return;
  }

  const id = roll || autoId();
  students.unshift({ id, name, status: 'unmarked' });

  nameInput.value = '';
  idInput.value = '';
  nameInput.focus();

  saveToStorage();
  render();
  showToast(`${name} added.`);
}

function autoId() {
  const max = students.reduce((acc, s) => {
    const n = parseInt(s.id.replace(/\D/g, '')) || 0;
    return n > acc ? n : acc;
  }, 0);
  return 'S' + String(max + 1).padStart(3, '0');
}

// ─── Mark Attendance ─────────────────────────────────────────────
function markStudent(id, status) {
  const student = students.find(s => s.id === id);
  if (student) {
    student.status = student.status === status ? 'unmarked' : status;
    saveToStorage();
    render();
  }
}

function removeStudent(id) {
  const student = students.find(s => s.id === id);
  if (!student) return;
  if (!confirm(`Remove "${student.name}" from the list?`)) return;
  students = students.filter(s => s.id !== id);
  saveToStorage();
  render();
  showToast(`${student.name} removed.`);
}

function markAll(status) {
  students.forEach(s => s.status = status);
  saveToStorage();
  render();
  showToast(`All students marked as ${status}.`);
}

function resetAll() {
  students.forEach(s => s.status = 'unmarked');
  saveToStorage();
  render();
  showToast('Attendance reset.');
}

// ─── Filter & Search ─────────────────────────────────────────────
function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  render();
}

function filterStudents() {
  searchQuery = document.getElementById('search-input').value.trim().toLowerCase();
  render();
}

function getVisible() {
  return students.filter(s => {
    const matchSearch = !searchQuery ||
      s.name.toLowerCase().includes(searchQuery) ||
      s.id.toLowerCase().includes(searchQuery);
    const matchFilter =
      currentFilter === 'all' ||
      s.status === currentFilter ||
      (currentFilter === 'unmarked' && s.status === 'unmarked');
    return matchSearch && matchFilter;
  });
}

// ─── Render ──────────────────────────────────────────────────────
function render() {
  updateStats();
  renderList();
}

function updateStats() {
  const total   = students.length;
  const present = students.filter(s => s.status === 'present').length;
  const absent  = students.filter(s => s.status === 'absent').length;
  const rate    = total > 0
    ? Math.round((present / (present + absent || 1)) * 100) + '%'
    : '—';

  document.getElementById('total-count').textContent   = total;
  document.getElementById('present-count').textContent = present;
  document.getElementById('absent-count').textContent  = absent;
  document.getElementById('rate-value').textContent    = rate;
}

function renderList() {
  const list      = document.getElementById('student-list');
  const empty     = document.getElementById('empty-state');
  const noResults = document.getElementById('no-results');
  const visible   = getVisible();

  list.innerHTML = '';

  if (students.length === 0) {
    empty.classList.remove('hidden');
    noResults.classList.add('hidden');
    return;
  }

  empty.classList.add('hidden');

  if (visible.length === 0) {
    noResults.classList.remove('hidden');
    return;
  }

  noResults.classList.add('hidden');

  visible.forEach(student => {
    const row = document.createElement('div');
    row.className = `student-row${student.status !== 'unmarked' ? ' is-' + student.status : ''}`;
    row.dataset.id = student.id;

    const initials = student.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

    const statusLabels = {
      present:  '<span class="student-status status-present">Present</span>',
      absent:   '<span class="student-status status-absent">Absent</span>',
      unmarked: '<span class="student-status status-unmarked">Unmarked</span>',
    };

    row.innerHTML = `
      <div class="student-avatar">${initials}</div>
      <div class="student-info">
        <div class="student-name">${escapeHtml(student.name)}</div>
        <div class="student-id">${escapeHtml(student.id)}</div>
      </div>
      ${statusLabels[student.status]}
      <div class="student-actions">
        <button class="action-btn present-btn" title="Mark Present" onclick="markStudent('${student.id}', 'present')">✓</button>
        <button class="action-btn absent-btn"  title="Mark Absent"  onclick="markStudent('${student.id}', 'absent')">✗</button>
        <button class="action-btn remove-btn"  title="Remove"       onclick="removeStudent('${student.id}')">🗑</button>
      </div>
    `;

    list.appendChild(row);
  });
}

// ─── Export CSV ──────────────────────────────────────────────────
function exportCSV() {
  if (students.length === 0) {
    showToast('No students to export.');
    return;
  }

  const date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const rows = [
    ['Roll No', 'Name', 'Status', 'Date'],
    ...students.map(s => [s.id, s.name, s.status, date])
  ];

  const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `attendance_${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported.');
}

// ─── Toast ───────────────────────────────────────────────────────
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 300);
  }, 2400);
}

// ─── Utility ─────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}
