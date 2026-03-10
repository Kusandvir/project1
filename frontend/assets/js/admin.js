// admin.js — Admin dashboard logic

// ── Login page ──────────────────────────────────────────────
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email    = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errEl    = document.getElementById('login-error');
    errEl.classList.add('hidden');
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'נכנס...';
    try {
      await adminLogin(email, password);
      window.location.href = 'index.html';
    } catch (err) {
      errEl.textContent = err.message || 'פרטי הכניסה שגויים';
      errEl.classList.remove('hidden');
      btn.disabled = false; btn.textContent = 'כניסה למערכת';
    }
  });
}

// ── Dashboard page ───────────────────────────────────────────
const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  // Session check
  (async () => {
    try {
      await request(`${API_BASE}/auth.php?action=check`);
    } catch {
      window.location.href = 'login.html';
    }
  })();

  logoutBtn.addEventListener('click', async () => {
    await adminLogout();
    window.location.href = 'login.html';
  });

  // Tab switching
  document.querySelectorAll('.admin-nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav-item[data-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-marathons').classList.add('hidden');
      document.getElementById('tab-registrations').classList.add('hidden');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove('hidden');
      const titleEl = document.getElementById('page-title');
      if (titleEl) titleEl.textContent = btn.dataset.tab === 'marathons' ? 'ניהול מרתונים' : 'ניהול רישומים';
      const addBtn = document.getElementById('add-marathon-btn');
      if (addBtn) addBtn.classList.toggle('hidden', btn.dataset.tab !== 'marathons');
      if (btn.dataset.tab === 'registrations') loadMarathonSelect();
    });
  });

  loadMarathons();
  bindModalEvents();
}

// ── Marathons ────────────────────────────────────────────────

async function loadMarathons() {
  try {
    const marathons = await getMarathons();
    renderMarathonsList(marathons);
  } catch (err) {
    document.getElementById('marathons-list').innerHTML = `<p class="text-red-500 text-sm">${escapeHtml(err.message)}</p>`;
  }
}

function renderMarathonsList(marathons) {
  const list = document.getElementById('marathons-list');
  if (!marathons.length) {
    list.innerHTML = `
      <div class="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-400">
        <i data-lucide="inbox" class="w-10 h-10 mx-auto mb-3"></i>
        <p>אין מרתונים עדיין. הוסף את המרתון הראשון.</p>
      </div>`;
    lucide.createIcons();
    return;
  }
  list.innerHTML = marathons.map(m => `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between hover:shadow-md transition-shadow">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 mb-1">
          <span class="format-badge ${m.format_type === 'zoom' ? 'badge-zoom' : 'badge-physical'}">${m.format_type === 'zoom' ? 'זום' : 'פיזי'}</span>
          <h3 class="font-bold text-slate-800 truncate">${escapeHtml(m.title)}</h3>
        </div>
        <p class="text-sm text-slate-500">${escapeHtml(m.lecturer_name)} • ${formatDate(m.event_date)} • ${formatTime(m.start_time)} • ${formatPrice(m.price)}</p>
      </div>
      <div class="flex gap-2 mr-4 flex-shrink-0">
        <button data-id="${m.id}" data-action="edit" class="btn-outline text-xs px-3 py-1.5">
          <span class="flex items-center gap-1"><i data-lucide="edit-2" class="w-3.5 h-3.5"></i>עריכה</span>
        </button>
        <button data-id="${m.id}" data-action="delete" class="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors">
          <span class="flex items-center gap-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i>מחיקה</span>
        </button>
      </div>
    </div>
  `).join('');

  window._marathonMap = Object.fromEntries(marathons.map(m => [m.id, m]));
  list.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      if (btn.dataset.action === 'edit')   openEditModal(window._marathonMap[id]);
      if (btn.dataset.action === 'delete') handleDelete(id);
    });
  });
  lucide.createIcons();
}

async function handleDelete(id) {
  if (!confirm('האם למחוק מרתון זה?')) return;
  try {
    await deleteMarathon(id);
    showToast('המרתון נמחק בהצלחה', 'success');
    loadMarathons();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ── Modal ────────────────────────────────────────────────────

function bindModalEvents() {
  document.getElementById('add-marathon-btn').addEventListener('click', openAddModal);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn-2').addEventListener('click', closeModal);
  document.getElementById('f-format').addEventListener('change', toggleFormatFields);
  document.getElementById('marathon-form').addEventListener('submit', handleMarathonSubmit);
}

function openAddModal() {
  document.getElementById('modal-title').textContent = 'הוסף מרתון';
  document.getElementById('marathon-form').reset();
  document.getElementById('marathon-id').value = '';
  document.getElementById('f-video-url').value = '';
  toggleFormatFields();
  document.getElementById('marathon-modal').classList.remove('hidden');
}

function openEditModal(m) {
  document.getElementById('modal-title').textContent = 'עריכת מרתון';
  document.getElementById('marathon-id').value  = m.id;
  document.getElementById('f-title').value      = m.title;
  document.getElementById('f-lecturer').value   = m.lecturer_name;
  document.getElementById('f-date').value       = m.event_date;
  document.getElementById('f-time').value       = m.start_time;
  document.getElementById('f-price').value      = m.price;
  document.getElementById('f-format').value     = m.format_type;
  document.getElementById('f-location').value   = m.location || '';
  document.getElementById('f-zoom-link').value  = m.zoom_link || '';
  document.getElementById('f-capacity').value   = m.max_capacity || '';
  document.getElementById('f-video-url').value  = m.video_url || '';
  toggleFormatFields();
  document.getElementById('marathon-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('marathon-modal').classList.add('hidden');
  document.getElementById('modal-error').classList.add('hidden');
  const submitBtn = document.querySelector('#marathon-form button[type="submit"]');
  if (submitBtn) submitBtn.disabled = false;
}

function toggleFormatFields() {
  const format = document.getElementById('f-format').value;
  document.getElementById('f-location-wrapper').classList.toggle('hidden', format === 'zoom');
  document.getElementById('f-zoom-wrapper').classList.toggle('hidden', format === 'physical');
  document.getElementById('f-capacity-wrapper').classList.toggle('hidden', format === 'zoom');
}

async function handleMarathonSubmit(e) {
  e.preventDefault();
  const errEl = document.getElementById('modal-error');
  errEl.classList.add('hidden');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  const id = document.getElementById('marathon-id').value;
  const data = {
    title:         document.getElementById('f-title').value.trim(),
    lecturer_name: document.getElementById('f-lecturer').value.trim(),
    event_date:    document.getElementById('f-date').value,
    start_time:    document.getElementById('f-time').value,
    price:         document.getElementById('f-price').value,
    format_type:   document.getElementById('f-format').value,
    location:      document.getElementById('f-location').value.trim(),
    zoom_link:     document.getElementById('f-zoom-link').value.trim(),
    max_capacity:  document.getElementById('f-capacity').value || null,
    video_url:     document.getElementById('f-video-url').value.trim() || null,
  };
  try {
    if (id) {
      await updateMarathon(id, data);
      showToast('המרתון עודכן בהצלחה', 'success');
    } else {
      await createMarathon(data);
      showToast('המרתון נוסף בהצלחה', 'success');
    }
    closeModal();
    loadMarathons();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
    submitBtn.disabled = false;
  }
}

// ── Registrations ────────────────────────────────────────────

async function loadMarathonSelect() {
  const select = document.getElementById('marathon-select');
  let marathons;
  try {
    marathons = await getMarathons();
  } catch (err) {
    select.innerHTML = `<option value="">שגיאה בטעינת מרתונים</option>`;
    return;
  }
  select.innerHTML = '<option value="">-- בחר מרתון --</option>' +
    marathons.map(m => `<option value="${m.id}">${escapeHtml(m.title)}</option>`).join('');

  const newSelect = select.cloneNode(true);
  select.parentNode.replaceChild(newSelect, select);
  newSelect.addEventListener('change', () => {
    if (newSelect.value) loadRegistrations(newSelect.value);
  });
}

async function loadRegistrations(marathonId) {
  try {
    const data = await getRegistrations(marathonId);
    renderRegistrations(data);
  } catch (err) {
    document.getElementById('registrations-tbody').innerHTML =
      `<tr><td colspan="6" class="p-4 text-red-500">${escapeHtml(err.message)}</td></tr>`;
  }
}

function renderRegistrations(registrations) {
  const tbody = document.getElementById('registrations-tbody');
  if (!registrations.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center text-slate-400 text-sm">אין רישומים עדיין.</td></tr>';
    return;
  }
  tbody.innerHTML = registrations.map(r => `
    <tr class="hover:bg-slate-50 transition-colors">
      <td class="p-4 font-medium text-slate-800">${escapeHtml(r.name)}</td>
      <td class="p-4 text-slate-600">${escapeHtml(r.email)}</td>
      <td class="p-4 text-slate-600">${escapeHtml(r.phone)}</td>
      <td class="p-4"><span class="status-${r.payment_status}">${statusLabel(r.payment_status)}</span></td>
      <td class="p-4 text-slate-500 text-sm">${r.waitlist_status == 1 ? '<span class="text-amber-600 font-medium">כן</span>' : 'לא'}</td>
      <td class="p-4">
        <div class="flex gap-2 flex-wrap">
          ${r.payment_status !== 'approved' ? `<button data-reg-id="${r.id}" data-action="approve" class="text-xs px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors font-medium">אשר</button>` : ''}
          ${r.payment_status !== 'rejected' ? `<button data-reg-id="${r.id}" data-action="reject" class="text-xs px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium">דחה</button>` : ''}
          <button data-reg-id="${r.id}" data-action="delete" class="text-xs px-3 py-1.5 bg-slate-50 text-slate-500 border border-slate-200 rounded-lg hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-colors font-medium">מחק</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.regId);
      if (btn.dataset.action === 'approve') handleApprove(id);
      if (btn.dataset.action === 'reject')  handleReject(id);
      if (btn.dataset.action === 'delete')  handleDeleteRegistration(id);
    });
  });
}

function statusLabel(status) {
  return { pending: 'ממתין', approved: 'מאושר', rejected: 'נדחה' }[status] || status;
}

function getSelectedMarathonId() {
  return document.getElementById('marathon-select').value;
}

async function handleApprove(id) {
  try {
    await approvePayment(id);
    showToast('התשלום אושר ואימייל נשלח', 'success');
    loadRegistrations(getSelectedMarathonId());
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleReject(id) {
  try {
    await rejectPayment(id);
    showToast('התשלום נדחה', 'info');
    loadRegistrations(getSelectedMarathonId());
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleDeleteRegistration(id) {
  if (!confirm('האם למחוק רישום זה לצמיתות?')) return;
  try {
    await deleteRegistration(id);
    showToast('הרישום נמחק', 'success');
    loadRegistrations(getSelectedMarathonId());
  } catch (err) {
    showToast(err.message, 'error');
  }
}
