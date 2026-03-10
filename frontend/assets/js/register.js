// register.js — Multi-step registration flow

const marathonId = getQueryParam('id');

async function init() {
  if (!marathonId) {
    showError('לא נבחר מרתון. אנא חזור לדף הבית.');
    return;
  }

  try {
    const marathon = await getMarathon(marathonId);
    renderSummary(marathon);
  } catch (err) {
    showError('לא ניתן לטעון את פרטי המרתון. אנא נסה שוב.');
    return;
  }

  lucide.createIcons();
  bindFormSubmit();
}

function renderSummary(m) {
  const summary = document.getElementById('marathon-summary');
  const formatLabel = m.format_type === 'zoom' ? 'זום' : 'פיזי';
  const formatClass = m.format_type === 'zoom' ? 'badge-zoom' : 'badge-physical';
  summary.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <h2 class="text-lg font-bold">${escapeHtml(m.title)}</h2>
      <span class="format-badge ${formatClass}">${formatLabel}</span>
    </div>
    <div class="text-sm text-gray-600 space-y-1">
      <div class="flex items-center gap-1"><i data-lucide="calendar" class="w-4 h-4"></i> ${formatDate(m.event_date)}</div>
      <div class="flex items-center gap-1"><i data-lucide="clock" class="w-4 h-4"></i> ${formatTime(m.start_time)}</div>
      <div class="flex items-center gap-1"><i data-lucide="tag" class="w-4 h-4"></i> ${formatPrice(m.price)}</div>
    </div>
  `;
  lucide.createIcons();
}

function bindFormSubmit() {
  const form = document.getElementById('register-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('form-error');
    errEl.classList.add('hidden');

    const name  = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();

    if (!name || !email || !phone) {
      errEl.textContent = 'יש למלא את כל השדות';
      errEl.classList.remove('hidden');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errEl.textContent = 'כתובת אימייל לא תקינה';
      errEl.classList.remove('hidden');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'שולח...';

    try {
      const res = await registerStudent({ marathon_id: parseInt(marathonId), name, email, phone });
      showPaymentStep(res);
    } catch (err) {
      errEl.textContent = err.message || 'שגיאה בהרשמה. נסה שוב.';
      errEl.classList.remove('hidden');
      submitBtn.disabled = false;
      submitBtn.textContent = 'המשך לתשלום';
    }
  });
}

function showPaymentStep(res) {
  document.getElementById('step-form').classList.add('hidden');
  const paymentDiv = document.getElementById('step-payment');
  paymentDiv.classList.remove('hidden');

  const p = res.payment_instructions;
  document.getElementById('payment-details').innerHTML = `
    <p class="font-semibold mb-2">סכום לתשלום: ${escapeHtml(String(p.amount))} ₪</p>
    <p class="mb-1"><strong>Bit:</strong> ${escapeHtml(p.bit)}</p>
    <p class="mb-1"><strong>Paybox:</strong> ${escapeHtml(p.paybox)}</p>
    <p class="mt-2 text-gray-500">${escapeHtml(p.note)}</p>
  `;

  document.getElementById('confirm-payment-btn').addEventListener('click', () => {
    showConfirmationStep(res.waitlisted);
  });
}

function showConfirmationStep(isWaitlisted) {
  document.getElementById('step-payment').classList.add('hidden');
  const confirmDiv = document.getElementById('step-confirmation');
  confirmDiv.classList.remove('hidden');

  if (isWaitlisted) {
    document.getElementById('waitlist-notice').classList.remove('hidden');
  }

  lucide.createIcons();
}

function showError(msg) {
  document.getElementById('step-form').innerHTML =
    `<p class="text-red-500 text-sm">${escapeHtml(msg)}</p>`;
}

init();
