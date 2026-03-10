// main.js — Homepage logic
let allMarathons = [];
let activeFormat = 'all';
let searchQuery = '';
let maxPrice = 1000;

async function init() {
  try {
    allMarathons = await getMarathons();
    applyFilters();
  } catch (err) {
    showToast('שגיאה בטעינת המרתונים. נסה שוב מאוחר יותר.', 'error');
    document.getElementById('marathon-grid').innerHTML = '';
    document.getElementById('empty-state').classList.remove('hidden');
  }
}

function applyFilters() {
  let filtered = allMarathons;
  if (activeFormat !== 'all') filtered = filtered.filter(m => m.format_type === activeFormat);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(m =>
      m.title.toLowerCase().includes(q) || m.lecturer_name.toLowerCase().includes(q)
    );
  }
  filtered = filtered.filter(m => parseFloat(m.price) <= maxPrice);
  renderGrid(filtered);
}

function renderGrid(marathons) {
  const grid = document.getElementById('marathon-grid');
  const empty = document.getElementById('empty-state');
  const count = document.getElementById('results-count');
  if (count) count.textContent = marathons.length ? `${marathons.length} מרתונים` : '';
  if (!marathons.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    lucide.createIcons();
    return;
  }
  empty.classList.add('hidden');
  grid.innerHTML = marathons.map(m => buildCard(m)).join('');
  lucide.createIcons();
}

function buildCard(m) {
  const isFull = m.format_type === 'physical' && m.is_full;
  const formatLabel = m.format_type === 'zoom' ? 'זום' : 'פיזי';
  const formatClass = m.format_type === 'zoom' ? 'badge-zoom' : 'badge-physical';
  const formatIcon  = m.format_type === 'zoom' ? 'video' : 'map-pin';
  return `
    <div class="marathon-card" onclick="window.location='marathon.html?id=${m.id}'">
      <div class="bg-gradient-to-l from-indigo-50 to-slate-50 px-5 pt-5 pb-4">
        <div class="flex items-start justify-between mb-3">
          <span class="format-badge ${formatClass}">
            <i data-lucide="${formatIcon}" class="w-3 h-3"></i>${formatLabel}
          </span>
          ${isFull ? '<span class="format-badge badge-full">מלא</span>' : ''}
        </div>
        <h3 class="font-bold text-base text-slate-800 leading-snug mb-1">${escapeHtml(m.title)}</h3>
        <p class="text-sm text-slate-500 flex items-center gap-1">
          <i data-lucide="user" class="w-3.5 h-3.5"></i>${escapeHtml(m.lecturer_name)}
        </p>
      </div>
      <div class="px-5 py-4">
        <div class="space-y-2 text-sm text-slate-600 mb-4">
          <div class="flex items-center gap-2"><i data-lucide="calendar" class="w-4 h-4 text-indigo-400"></i>${formatDate(m.event_date)}</div>
          <div class="flex items-center gap-2"><i data-lucide="clock" class="w-4 h-4 text-indigo-400"></i>${formatTime(m.start_time)}</div>
          <div class="flex items-center gap-2 font-semibold text-slate-800"><i data-lucide="tag" class="w-4 h-4 text-orange-400"></i>${formatPrice(m.price)}</div>
        </div>
        <button onclick="event.stopPropagation(); window.location='marathon.html?id=${m.id}'"
          class="w-full btn-primary text-sm py-2 ${isFull ? 'opacity-50 cursor-not-allowed' : ''}"
          ${isFull ? 'disabled' : ''}>
          ${isFull ? 'המרתון מלא' : 'להרשמה ←'}
        </button>
      </div>
    </div>
  `;
}

// Filter buttons (sidebar + mobile)
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active-filter'));
    // activate same data-filter on both sidebar and mobile
    document.querySelectorAll(`.filter-btn[data-filter="${btn.dataset.filter}"]`)
      .forEach(b => b.classList.add('active-filter'));
    activeFormat = btn.dataset.filter;
    applyFilters();
  });
});

// Live search
let searchTimeout;
const searchInput = document.getElementById('search-input');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchQuery = searchInput.value.trim();
      applyFilters();
    }, 220);
  });
}

// Price filter
const priceFilter = document.getElementById('price-filter');
const priceDisplay = document.getElementById('price-display');
if (priceFilter) {
  priceFilter.addEventListener('input', () => {
    maxPrice = parseInt(priceFilter.value);
    priceDisplay.textContent = maxPrice;
    applyFilters();
  });
}

init();
