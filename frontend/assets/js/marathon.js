// marathon.js — Single marathon page + registration flow

let currentMarathon = null;

async function initMarathonPage() {
  const id = getQueryParam('id');
  if (!id) { window.location.href = 'index.html'; return; }

  try {
    currentMarathon = await getMarathon(id);
    renderMarathonDetails(currentMarathon);
    document.title = currentMarathon.title + ' — מרתונים אקדמיים';
    lucide.createIcons();
  } catch (err) {
    document.getElementById('marathon-details').innerHTML = `
      <div class="p-10 text-center text-red-400">
        <i data-lucide="alert-circle" class="w-8 h-8 mx-auto mb-3"></i>
        <p>לא ניתן לטעון את פרטי המרתון</p>
        <a href="index.html" class="text-indigo-600 text-sm mt-3 inline-block">חזרה לדף הבית</a>
      </div>`;
    lucide.createIcons();
  }
}

function renderMarathonDetails(m) {
  const isFull = m.format_type === 'physical' && m.is_full;
  const formatLabel = m.format_type === 'zoom' ? 'זום' : 'פיזי';
  const formatClass = m.format_type === 'zoom' ? 'badge-zoom' : 'badge-physical';
  const locationText = m.format_type === 'zoom' ? 'מפגש זום (הקישור ישלח לפני האירוע)' : (m.location || '—');

  document.getElementById('marathon-details').innerHTML = `
    <div class="hero-gradient text-white px-7 py-8">
      <div class="flex flex-wrap items-center gap-2 mb-4">
        <span class="format-badge ${formatClass}">${formatLabel}</span>
        ${isFull ? '<span class="format-badge badge-full">המרתון מלא</span>' : ''}
      </div>
      <h1 class="text-2xl font-black leading-tight mb-2">${escapeHtml(m.title)}</h1>
      <p class="text-white/75 flex items-center gap-2 text-sm">
        <i data-lucide="user" class="w-4 h-4"></i>${escapeHtml(m.lecturer_name)}
      </p>
    </div>
    <div class="px-7 py-6 grid grid-cols-2 sm:grid-cols-4 gap-5">
      <div>
        <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">תאריך</p>
        <p class="font-bold text-slate-800 flex items-center gap-1.5">
          <i data-lucide="calendar" class="w-4 h-4 text-indigo-400"></i>${formatDate(m.event_date)}
        </p>
      </div>
      <div>
        <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">שעה</p>
        <p class="font-bold text-slate-800 flex items-center gap-1.5">
          <i data-lucide="clock" class="w-4 h-4 text-indigo-400"></i>${formatTime(m.start_time)}
        </p>
      </div>
      <div>
        <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">מחיר</p>
        <p class="font-bold text-orange-600 flex items-center gap-1.5">
          <i data-lucide="tag" class="w-4 h-4"></i>${formatPrice(m.price)}
        </p>
      </div>
      <div>
        <p class="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">מיקום</p>
        <p class="font-bold text-slate-800 flex items-center gap-1.5">
          <i data-lucide="map-pin" class="w-4 h-4 text-indigo-400"></i>${escapeHtml(locationText)}
        </p>
      </div>
    </div>
  `;

  if (isFull) {
    document.getElementById('registration-section').innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-2xl p-8 text-center">
        <i data-lucide="users" class="w-10 h-10 text-red-400 mx-auto mb-3"></i>
        <h3 class="font-bold text-red-700 text-lg mb-1">המרתון מלא</h3>
        <p class="text-red-500 text-sm">אין מקומות פנויים כרגע. חזור מאוחר יותר.</p>
        <a href="index.html" class="btn-outline mt-5 inline-block">מרתונים נוספים</a>
      </div>`;
  }
}

// Registration flow
document.getElementById('register-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name  = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();

  if (!name || !email || !phone) { showToast('יש למלא את כל השדות', 'error'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast('כתובת אימייל לא תקינה', 'error'); return; }

  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = 'שולח...';
  try {
    const result = await registerStudent({ marathon_id: currentMarathon.id, name, email, phone });
    document.getElementById('step-form').classList.add('hidden');
    document.getElementById('step-payment').classList.remove('hidden');
    const p = result.payment_instructions;
    if (p && typeof p === 'object') {
      document.getElementById('payment-details').innerHTML = `
        <p class="font-semibold mb-2">סכום לתשלום: ${escapeHtml(String(p.amount))} ₪</p>
        <p class="mb-1"><strong>Bit:</strong> ${escapeHtml(p.bit)}</p>
        <p class="mb-1"><strong>Paybox:</strong> ${escapeHtml(p.paybox)}</p>
        <p class="mt-2 text-slate-500 text-xs">${escapeHtml(p.note)}</p>
      `;
    } else {
      document.getElementById('payment-details').innerHTML = String(p || '');
    }

    // store waitlist status for step 3
    document.getElementById('confirm-payment-btn').dataset.waitlist = result.waitlisted ? 1 : 0;
    lucide.createIcons();
  } catch (err) {
    showToast(err.message || 'שגיאה בהרשמה, נסה שוב', 'error');
    btn.disabled = false; btn.textContent = 'המשך לתשלום ←';
  }
});

document.getElementById('confirm-payment-btn')?.addEventListener('click', () => {
  document.getElementById('step-payment').classList.add('hidden');
  document.getElementById('step-confirmation').classList.remove('hidden');
  if (document.getElementById('confirm-payment-btn').dataset.waitlist == 1) {
    document.getElementById('waitlist-notice').classList.remove('hidden');
  }
  lucide.createIcons();
});

initMarathonPage();
