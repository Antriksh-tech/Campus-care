// Combined frontend script for CampusCare
// Handles: student/admin register & login, student complaint submit & list, admin list & status update, logout
(() => {
  const BASE_URL = "http://localhost:5500/api";

  const $ = sel => document.querySelector(sel);
  const $all = sel => Array.from(document.querySelectorAll(sel));

  // Helper: try several possible ids and return the first non-empty value
  function getVal(possibleIds) {
    for (const id of possibleIds) {
      const el = document.getElementById(id);
      if (el) return el.value.trim();
    }
    return "";
  }

  // Helper: try to find element by several ids
  function findEl(possibleIds) {
    for (const id of possibleIds) {
      const el = document.getElementById(id);
      if (el) return el;
    }
    return null;
  }

  // Generic fetch wrapper
  async function api(path, opts = {}) {
    const token = localStorage.getItem('token');
    const headers = opts.headers || {};
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    if (!headers['Authorization'] && token) {
      headers['Authorization'] = 'Bearer ' + token;
    }
    try {
      const res = await fetch(BASE_URL + path, {
        ...opts,
        headers,
      });
      const text = await res.text();
      // Try parse JSON if possible
      let data;
      try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { raw: text }; }
      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      console.error("Network/API error:", err);
      return { ok: false, status: 0, data: { error: 'Network error' } };
    }
  }

  // Alerts
  function show(msg) { alert(msg); }

  // Save token + user (flexible: server may return token or just user)
  function saveAuth(result, role) {
    // result.data might contain token and user or just user
    const body = result.data || {};
    if (body.token) localStorage.setItem('token', body.token);
    if (body.user) {
      localStorage.setItem('currentUser', JSON.stringify({ ...body.user, role }));
    } else if (body._id || body.id || body.email) {
      // if server returns the user object directly
      const u = body;
      localStorage.setItem('currentUser', JSON.stringify({ _id: u._id || u.id, name: u.name || u.username || u.email, email: u.email, role }));
    } else if (result.data.userId && result.data.name) {
      localStorage.setItem('currentUser', JSON.stringify({ _id: result.data.userId, name: result.data.name, role }));
    }
  }

  // Logout
  function logoutAndRedirect() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    // try redirect to portal or index
    if (location.pathname.includes('admin')) location.href = '/portal.html';
    else location.href = '/portal.html';
  }

  /* ===========================
     Registration & Login Handlers
     (Handles multiple id variations for forms/inputs)
     =========================== */

  // STUDENT REGISTER
  (function studentRegister() {
    const form = findEl(['studentRegisterForm', 'student-register-form', 'student-register-form', 'studentRegisterForm']);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = getVal(['studentName', 'name', 'fullName']);
      const email = getVal(['studentEmail', 'email', 'student-email']);
      const username = getVal(['studentUsername', 'username']);
      const password = getVal(['studentPassword', 'password', 'student-password']);

      if (!name || !email || !username || !password) { show('Please fill all fields'); return; }

      const payload = { name, email, username, password };

      const res = await api('/students/register', { method: 'POST', body: JSON.stringify(payload) });
      if (res.ok) {
        show('Student registered successfully — please login.');
        // redirect to login page (try common paths)
        if (location.pathname.includes('student-register')) location.href = 'student-login.html';
        else location.href = 'student-login.html';
      } else {
        show(res.data?.error || 'Registration failed');
      }
    });
  })();

  // STUDENT LOGIN
  (function studentLogin() {
    const form = findEl(['studentLoginForm', 'student-login-form', 'studentLoginForm']);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // login form in many versions used email or username. We'll try both.
      const email = getVal([
        'studentLoginEmail',
        'studentEmail',
        'email',
        'student-login-email',
        'studentLoginUsername',
        'studentLoginUsername',
        'studentLoginUsername'
      ]);
      const password = getVal(['studentLoginPassword', 'studentPassword', 'password', 'student-login-password']);

      if (!email || !password) { show('Please enter email/username and password'); return; }

      // Some backends expect email, others username. Try email first.
      let res = await api('/students/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!res.ok && email && email.indexOf('@') === -1) {
        // maybe user provided username: try username login field name 'username'
        res = await api('/students/login', { method: 'POST', body: JSON.stringify({ username: email, password }) });
      }
      console.log("res is",res);
      if (res.ok) {
        saveAuth(res, 'student');
        if (res.data && res.data._id) {
          localStorage.setItem('studentId', res.data._id);
        }
        show('Student login successful');
        location.href = 'student-dashboard.html';
      } else {
        show(res.data?.error || 'Invalid credentials');
      }
    });
  })();

  // ADMIN REGISTER
  (function adminRegister() {
    const form = findEl(['adminRegisterForm', 'admin-register-form', 'adminRegisterForm']);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = getVal(['adminName', 'name']);
      const email = getVal(['adminEmail', 'email']);
      const username = getVal(['adminUsername', 'username']);
      const password = getVal(['adminPassword', 'password']);

      if (!name || !email || !password) { show('Please fill all fields'); return; }

      const payload = { name, email, username, password };
      const res = await api('/admins/register', { method: 'POST', body: JSON.stringify(payload) });
      if (res.ok) {
        show('Admin registered successfully — please login.');
        location.href = 'admin-login.html';
      } else {
        show(res.data?.error || 'Admin registration failed');
      }
    });
  })();

  // ADMIN LOGIN
  (function adminLogin() {
    const form = document.getElementById('adminLoginForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const identifier = document.getElementById('adminLoginIdentifier').value.trim(); // email or username
      const password = document.getElementById('adminLoginPassword').value.trim();

      if (!identifier || !password) {
        alert('Please fill all fields');
        return;
      }

      try {
        // Try login by email first
        let res = await fetch('http://localhost:5500/api/admins/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: identifier, password })
        });

        let data = await res.json();

        // If not OK and identifier is probably username
        if (!res.ok && identifier.indexOf('@') === -1) {
          res = await fetch('http://localhost:5500/api/admins/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: identifier, password })
          });
          data = await res.json();
        }

        if (!res.ok) {
          alert(data.error || 'Invalid credentials');
        } else {
          localStorage.setItem('currentAdmin', JSON.stringify(data));
          if (data && data._id) {
            localStorage.setItem('adminId', data._id);
          }


          alert('Admin login successful');
          window.location.href = 'admin-dashboard.html';


        }

      } catch (err) {
        console.error(err);
        alert('Network error. Please try again.');
      }
    });
  })();


  (function studentSubmitComplaint() {
    const form = findEl(['complaintForm', 'complaint-form', 'complaintSubmitForm']);
    console.log("form is: ", form);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = getVal(['cTitle', 'complaintTitle', 'subject', 'title']);
      const description = getVal(['cDetails', 'complaintDesc', 'description', 'details']);
      const categoryEl = findEl(['cCategory', 'complaintCategory', 'category']);
      const category = categoryEl ? categoryEl.value : 'General';

      if (!title || !description) { show('Please fill all fields'); return; }

      // const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

      const studentId = localStorage.getItem('studentId');
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    console.log("current user is", currentUser);
      // console.log("current user is", currentUser);
      const body = {
        title,
        description,
        category,
      };
      if (studentId) {
        body.studentId = studentId;
        body.studentName = currentUser?.name || currentUser?.username || currentUser?.email || 'Student';
      } else {
        // fallback: allow anonymous? but server may require studentId
      }

      const res = await api('/complaints', { method: 'POST', body: JSON.stringify(body) });
      if (res.ok) {
        show('Complaint submitted successfully');
        form.reset();
        renderStudentComplaints(); // refresh
      } else {
        show(res.data?.error || 'Error submitting complaint');
      }
    });
  })();

  // RENDER STUDENT COMPLAINTS
  async function renderStudentComplaints() {
    const container = findEl(['studentComplaintsList', 'student-complaints-list', 'studentComplaints', 'studentComplaintsList']);
    if (!container) return;
    container.innerHTML = '<div>Loading...</div>';

    const res = await api('/complaints', { method: 'GET' });
    if (!res.ok) {
      container.innerHTML = '<div>Error loading complaints</div>';
      return;
    }
    const complaints = res.data || [];
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    const mine = currentUser ? complaints.filter(c => (c.studentId && (c.studentId === currentUser._id || c.studentId === String(currentUser._id))) || (c.studentName && (c.studentName === currentUser.name))) : [];

    if (mine.length === 0) {
      container.innerHTML = '<div>No complaints yet.</div>';
      return;
    }

    container.innerHTML = '';
    mine.forEach(c => {
      const div = document.createElement('div');
      div.className = 'complaint card';
      div.innerHTML = `
        <div class="meta">
          <span class="title">${escapeHtml(c.title)}</span>
          <span class="sub">${escapeHtml(c.description)}</span>
          <span class="sub"><strong>Category:</strong> ${escapeHtml(c.category)}</span>
        </div>
        <span class="status ${escapeHtml((c.status || 'Pending').replace(/\s/g, ''))}">${escapeHtml(c.status)}</span>
      `;
      container.appendChild(div);
    });
  }

  /* ===========================
     Admin: Render complaints & update status
     =========================== */

  async function renderAdminComplaints() {
    const container = findEl(['adminComplaintsContainer', 'admin-complaints-list', 'adminComplaints', 'adminComplaintsList']);
    if (!container) return;
    container.innerHTML = '<div>Loading...</div>';

    const res = await api('/complaints', { method: 'GET' });
    if (!res.ok) { container.innerHTML = '<div>Error loading complaints</div>'; return; }
    const complaints = res.data || [];

    if (!complaints.length) {
      container.innerHTML = '<div>No complaints found.</div>';
      return;
    }

    container.innerHTML = '';
    complaints.forEach(c => {
      const div = document.createElement('div');
      div.className = 'complaint card';
      div.innerHTML = `
        <div class="meta">
          <span class="title">${escapeHtml(c.title)}</span>
          <span class="sub"><strong>Student:</strong> ${escapeHtml(c.studentName || (c.student && c.student.name) || '')}</span>
          <span class="sub"><strong>Category:</strong> ${escapeHtml(c.category)}</span>
          <span class="sub">${escapeHtml(c.description)}</span>
        </div>
        <select class="status-select">
          <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="Accepted" ${c.status === 'Accepted' ? 'selected' : ''}>Accepted</option>
          <option value="Processing" ${c.status === 'Processing' ? 'selected' : ''}>Processing</option>
          <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
          <option value="Rejected" ${c.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
        </select>
      `;
      container.appendChild(div);

      const select = div.querySelector('.status-select');
      select.addEventListener('change', async (e) => {
        const newStatus = e.target.value;
        const resp = await api(`/complaints/${c._id || c.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus })
        });
        if (resp.ok) {
          show('Status updated');
          renderAdminComplaints();
        } else {
          show(resp.data?.error || 'Failed to update status');
        }
      });
    });
  }

  /* ===========================
     Welcome text & Logout hookups
     =========================== */
  (function attachWelcomeAndLogout() {
    const studentWelcome = findEl(['studentWelcome', 'student-welcome', 'studentWelcomeSpan']);
    const adminWelcome = findEl(['adminWelcome', 'admin-welcome', 'adminWelcomeSpan']);
    const logoutBtns = $all('button[id="studentLogout"], button[id="adminLogout"], button.logout, .logout-btn');

    const user = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (user) {
      if (user.role === 'student' && studentWelcome) studentWelcome.textContent = `Hi, ${user.name || user.username || user.email}`;
      if (user.role === 'admin' && adminWelcome) adminWelcome.textContent = `Hi, ${user.name || user.username || user.email}`;
    }

    logoutBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        logoutAndRedirect();
      });
    });
  })();

  // Auto render dashboards where applicable
  document.addEventListener('DOMContentLoaded', () => {
    // student dashboard
    if (findEl(['studentComplaintsList', 'student-complaints-list', 'studentComplaints'])) renderStudentComplaints();
    if (findEl(['complaintForm', 'complaint-form'])) {
      // ensure render also after possible submission
      renderStudentComplaints();
    }

    // admin dashboard
    if (findEl(['adminComplaintsContainer', 'admin-complaints-list'])) renderAdminComplaints();
  });

  /* ===========================
     Utilities
     =========================== */

  function escapeHtml(text) {
    if (!text && text !== 0) return '';
    return String(text)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  // Expose a manual function for logout in case HTML uses onclick="logout()"
  window.logout = logoutAndRedirect;

  // expose render functions for debugging/testing
  window.__CampusCare = { renderStudentComplaints, renderAdminComplaints, api };
})();
