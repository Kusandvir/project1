// dashboard.js — User dashboard: lookup registrations by email

document.getElementById('lookup-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('lookup-email').value.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast('יש להזין כתובת אימייל תקינה', 'error');
    return;
  }
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = 'מחפש...';
  try {
    const data = await getRegistrationsByEmail(email);
    btn.disabled = false; btn.textContent = 'חפש';
    if (!data || !data.length) {
      document.getElementById('no-results').classList.remove('hidden');
      document.getElementById('results-section').classList.add('hidden');
    } else {
      renderRegistrations(data);
      document.getElementById('results-section').classList.remove('hidden');
      document.getElementById('no-results').classList.add('hidden');
    }
  } catch (err) {
    showToast(err.message || 'שגיאה בחיפוש', 'error');
    btn.disabled = false; btn.textContent = 'חפש';
  }
});

document.getElementById('reset-btn')?.addEventListener('click', () => {
  document.getElementById('results-section').classList.add('hidden');
  document.getElementById('no-results').classList.add('hidden');
  document.getElementById('lookup-email').value = '';
  document.getElementById('lookup-form').querySelector('button').disabled = false;
  document.getElementById('lookup-form').querySelector('button').textContent = 'חפש';
});

function renderRegistrations(regs) {
  const statusLabels = { pending: 'ממתין לאישור', approved: 'אושר ✓', rejected: 'נדחה' };
  const list = document.getElementById('registrations-list');
  list.innerHTML = regs.map(r => `
    <div class="reg-card">
      <div class="flex items-start justify-between mb-3">
        <div>
          <h3 class="font-bold text-slate-800 text-base leading-tight">${escapeHtml(r.marathon_title)}</h3>
          <p class="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
            <i data-lucide="user" class="w-3.5 h-3.5"></i>${escapeHtml(r.lecturer_name)}
          </p>
        </div>
        <span class="status-${r.payment_status} flex-shrink-0">${statusLabels[r.payment_status] || r.payment_status}</span>
      </div>
      <div class="flex flex-wrap gap-4 text-sm text-slate-500 mb-4">
        <span class="flex items-center gap-1"><i data-lucide="calendar" class="w-3.5 h-3.5 text-indigo-400"></i>${formatDate(r.event_date)}</span>
        <span class="flex items-center gap-1"><i data-lucide="clock" class="w-3.5 h-3.5 text-indigo-400"></i>${formatTime(r.start_time)}</span>
        <span class="flex items-center gap-1 font-semibold text-slate-700"><i data-lucide="tag" class="w-3.5 h-3.5 text-orange-400"></i>${formatPrice(r.price)}</span>
      </div>
      ${r.payment_status === 'approved' && r.video_url ? `
        <div class="mt-3">
          <p class="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-2 flex items-center gap-1">
            <i data-lucide="play-circle" class="w-4 h-4"></i> חומר לימוד — זמין לצפייה
          </p>
          <div class="video-container">
            <iframe src="${sanitizeVideoUrl(r.video_url)}" allowfullscreen></iframe>
          </div>
        </div>` : ''}
      ${r.waitlist_status == 1 ? `
        <div class="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-700 text-xs flex items-center gap-2">
          <i data-lucide="clock" class="w-3.5 h-3.5"></i> ברשימת המתנה
        </div>` : ''}
    </div>
  `).join('');
  lucide.createIcons();
}

function sanitizeVideoUrl(url) {
  // Convert YouTube watch URLs to embed URLs for safe embedding
  if (!url) return '';
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return url; // return as-is for other URLs
}
