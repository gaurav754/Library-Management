const API = 'http://localhost:5000/api';

function getToken()  { return sessionStorage.getItem('token'); }
function getRole()   { return sessionStorage.getItem('role');  }
function getName()   { return sessionStorage.getItem('name') || sessionStorage.getItem('user'); }
function isAdmin()   { return getRole() === 'admin'; }

function guardPage(requiredRole) {
  const role = getRole();
  if (!role) { window.location.href = rootPath() + 'index.html'; return false; }
  if (requiredRole && role !== requiredRole) { window.location.href = rootPath() + 'index.html'; return false; }
  return true;
}

function rootPath() {
  // works from both root and /maintenance/ subfolder
  return window.location.pathname.includes('/maintenance/') ? '../' : '';
}

function logout() { sessionStorage.clear(); window.location.href = rootPath() + 'index.html'; }

function apiFetch(path, opts = {}) {
  return fetch(`${API}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
      ...(opts.headers || {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  }).then(r => r.json());
}

function buildSidebar(activePage) {
  const role = getRole();
  const root = rootPath();
  const adminLinks = `
    <div class="menu-section">Maintenance</div>
    <a href="${root}maintenance/add-book.html"        class="${activePage==='add-book'?'active':''}"><span class="icon">➕</span>Add Book</a>
    <a href="${root}maintenance/update-book.html"     class="${activePage==='update-book'?'active':''}"><span class="icon">✏️</span>Update Book</a>
    <a href="${root}maintenance/add-membership.html"  class="${activePage==='add-membership'?'active':''}"><span class="icon">🪪</span>Add Membership</a>
    <a href="${root}maintenance/update-membership.html" class="${activePage==='update-membership'?'active':''}"><span class="icon">🔄</span>Update Membership</a>
    <a href="${root}maintenance/user-management.html" class="${activePage==='user-management'?'active':''}"><span class="icon">👤</span>User Management</a>`;

  return `
    <div class="menu-section">Main</div>
    <a href="${root}${role==='admin'?'admin-dashboard.html':'student-dashboard.html'}" class="${activePage==='dashboard'?'active':''}"><span class="icon">🏠</span>Dashboard</a>
    <div class="menu-section">Transactions</div>
    <a href="${root}book-available.html"  class="${activePage==='book-available'?'active':''}"><span class="icon">🔍</span>Book Available</a>
    <a href="${root}book-issue.html"      class="${activePage==='book-issue'?'active':''}"><span class="icon">📤</span>Book Issue</a>
    <a href="${root}book-return.html"     class="${activePage==='book-return'?'active':''}"><span class="icon">📥</span>Return Book</a>
    <a href="${root}fine-pay.html"        class="${activePage==='fine-pay'?'active':''}"><span class="icon">💰</span>Fine Pay</a>
    ${role === 'admin' ? adminLinks : ''}
    <div class="menu-section">Account</div>
    <a href="#" onclick="logout()"><span class="icon">🚪</span>Logout</a>`;
}

function renderNav(activePage, pageTitle) {
  const navEl = document.getElementById('navbar-title');
  const sideEl = document.getElementById('sidebar');
  const userEl = document.getElementById('nav-user');
  if (navEl) navEl.textContent = pageTitle || 'Library Management System';
  if (userEl) userEl.textContent = '👤 ' + getName() + (isAdmin() ? ' (Admin)' : ' (Student)');
  if (sideEl) sideEl.innerHTML = buildSidebar(activePage);
}

function showAlert(id, msg, type = 'error') {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = `alert ${type} show`;
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function hideAlert(id) {
  const el = document.getElementById(id);
  if (el) el.className = 'alert';
}
