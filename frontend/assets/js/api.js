// api.js — All fetch() wrappers for backend communication

const API_BASE = '/backend/api';

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'שגיאה בשרת');
  return data;
}

// --- Public ---

function getMarathons(format = '') {
  const query = format ? `?format=${format}` : '';
  return request(`${API_BASE}/marathons.php${query}`);
}

function getMarathon(id) {
  return request(`${API_BASE}/marathons.php?id=${id}`);
}

function registerStudent(payload) {
  return request(`${API_BASE}/register.php`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// --- Admin Auth ---

function adminLogin(email, password) {
  return request(`${API_BASE}/auth.php`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

function adminLogout() {
  return request(`${API_BASE}/auth.php?action=logout`, { method: 'POST' });
}

// --- Admin: Marathons ---

function createMarathon(data) {
  return request(`${API_BASE}/marathons.php`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

function updateMarathon(id, data) {
  return request(`${API_BASE}/marathons.php?id=${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

function deleteMarathon(id) {
  return request(`${API_BASE}/marathons.php?id=${id}`, { method: 'DELETE' });
}

// --- Admin: Registrations ---

function getRegistrations(marathonId) {
  return request(`${API_BASE}/admin.php?action=registrations&marathon_id=${marathonId}`);
}

function approvePayment(registrationId) {
  return request(`${API_BASE}/admin.php?action=approve_payment`, {
    method: 'POST',
    body: JSON.stringify({ registration_id: registrationId }),
  });
}

function rejectPayment(registrationId) {
  return request(`${API_BASE}/admin.php?action=reject_payment`, {
    method: 'POST',
    body: JSON.stringify({ registration_id: registrationId }),
  });
}

function deleteRegistration(registrationId) {
  return request(`${API_BASE}/admin.php?action=delete_registration`, {
    method: 'POST',
    body: JSON.stringify({ registration_id: registrationId }),
  });
}

// --- Dashboard: lookup by email ---
function getRegistrationsByEmail(email) {
  return request(`${API_BASE}/register.php?email=${encodeURIComponent(email)}`);
}
