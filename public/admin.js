'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CONFIG = {
  experience: { title: 'Experience', cols: ['role', 'org', 'period'] },
  education: { title: 'Education', cols: ['degree', 'institute', 'period', 'score'] },
  skills: { title: 'Skills', cols: ['name', 'category'] },
  languages: { title: 'Languages', cols: ['name', 'level'] },
};

let D = null;

async function api(url, method = 'GET', body) {
  const r = await fetch(url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, ok: r.ok, data: await r.json() };
}

function showDash() {
  $('#loginView').style.display = 'none';
  $('#dashView').style.display = 'block';
}

async function load() {
  const r = await api('/api/admin/data');
  if (r.status === 401) { $('#dashView').style.display = 'none'; $('#loginView').style.display = 'block'; return false; }
  D = r.data;
  showDash();
  $('#statViews').textContent = D.views;
  $('#statMessages').textContent = D.messages.length;
  const p = D.profile;
  for (const k of ['name', 'title', 'tagline', 'about', 'location', 'phone', 'email']) {
    $(`#profileForm [name="${k}"]`).value = p[k] || '';
  }
  for (const key of Object.keys(CONFIG)) renderList(key);
  renderMessages();
  return true;
}

function renderList(key) {
  const { title, cols } = CONFIG[key];
  const el = $(`#panel-${key}`);
  const rows = D[key].map(item => `
    <div class="item-row">
      <div><strong>${esc(item[cols[0]])}</strong> — ${esc(item[cols[1]])}
        <small>${cols.slice(2).map(c => esc(item[c])).join(' · ')}</small></div>
      <button class="danger" data-del="${key}" data-id="${item.id}">Delete</button>
    </div>`).join('');
  const inputs = cols.map(c => `<input name="${c}" placeholder="${esc(c)}" required>`).join('');
  el.innerHTML = `<div class="card"><h3 style="margin-bottom:16px">${title}</h3>${rows || '<p style="color:var(--muted)">No entries yet.</p>'}
    <form class="add-form" id="add-${key}">${inputs}<button class="btn btn-primary" type="submit">+ Add</button></form>
    <div class="form-status" id="addStatus-${key}"></div></div>`;

  $(`#add-${key}`).addEventListener('submit', async e => {
    e.preventDefault();
    const obj = Object.fromEntries(new FormData(e.target));
    const res = await api(`/api/admin/${key}`, 'POST', obj);
    const st = $(`#addStatus-${key}`);
    st.textContent = res.ok ? 'Added ✓' : (res.data.error || 'Error');
    st.className = 'form-status ' + (res.ok ? 'ok' : 'err');
    if (res.ok) { e.target.reset(); await load(); }
  });
  el.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('Delete this entry?')) return;
    await api(`/api/admin/${btn.dataset.del}/${btn.dataset.id}`, 'DELETE');
    await load();
  }));
}

function renderMessages() {
  const el = $('#panel-messages');
  el.innerHTML = `<div class="card"><h3 style="margin-bottom:16px">Contact Messages (${D.messages.length})</h3>
    ${D.messages.length ? D.messages.map(m => `
      <div class="item-row msg">
        <div><strong>${esc(m.name)}</strong> &lt;${esc(m.email)}&gt; <small>${esc(m.created_at)}</small>
          <p style="margin-top:8px;white-space:pre-wrap">${esc(m.body)}</p></div>
        <button class="danger" data-delmsg="${m.id}">Delete</button>
      </div>`).join('') : '<p style="color:var(--muted)">No messages yet.</p>'}</div>`;
  el.querySelectorAll('[data-delmsg]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('Delete this message?')) return;
    await api(`/api/admin/messages/${btn.dataset.delmsg}`, 'DELETE');
    await load();
  }));
}

$('#showPass').addEventListener('change', e => {
  $('#adminPass').type = e.target.checked ? 'text' : 'password';
});

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const res = await api('/api/admin/login', 'POST', Object.fromEntries(new FormData(e.target)));
  const st = $('#loginStatus');
  if (res.ok) { await load(); }
  else { st.textContent = res.data.error || 'Error'; st.className = 'form-status err'; }
});

$('#profileForm').addEventListener('submit', async e => {
  e.preventDefault();
  const res = await api('/api/admin/profile', 'PUT', Object.fromEntries(new FormData(e.target)));
  const st = $('#profileSaved');
  st.textContent = res.ok ? 'Saved ✓' : (res.data.error || 'Error');
  if (res.ok) await load();
});

$('#logoutBtn').addEventListener('click', async () => {
  await api('/api/admin/logout', 'POST', {});
  $('#dashView').style.display = 'none';
  $('#loginView').style.display = 'block';
});

document.querySelectorAll('.tabs .tab').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.tabs .tab').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  $(`#panel-${t.dataset.panel}`).classList.add('active');
}));

load();
