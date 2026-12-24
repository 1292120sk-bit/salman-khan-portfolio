'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAT_COLORS = { Administration: '#4f46e5', Tools: '#06b6d4', Technical: '#10b981', Digital: '#f59e0b', 'Soft Skills': '#84cc16' };
const FLAGS = { Pashto: '🇵🇰', Urdu: '🇵🇰', English: '🌍' };

let DATA = null;
let activeCat = 'All';

function renderHero() {
  const p = DATA.profile;
  document.title = `${p.name} — Portfolio`;
  $('#heroName').textContent = p.name;
  $('#heroTitle').textContent = p.title;
  $('#heroTagline').textContent = p.tagline;
  $('#footerName').textContent = p.name;
  $('#footerViews').textContent = DATA.views;
  $('#year').textContent = new Date().getFullYear();
  const photo = $('#heroPhoto');
  if (p.photo) { photo.src = p.photo; photo.style.display = ''; }
  if (DATA.experience[0]) {
    $('#floatRole').textContent = DATA.experience[0].role;
    $('#floatRole').nextElementSibling.textContent = DATA.experience[0].org;
  }
  const cats = [...new Set(DATA.skills.map(s => s.category))];
  $('#heroStats').innerHTML = `
    <div class="stat"><strong class="gradient-text">${DATA.experience.length}+</strong><span>Roles</span></div>
    <div class="stat"><strong class="gradient-text">${DATA.skills.length}</strong><span>Skills</span></div>
    <div class="stat"><strong class="gradient-text">${DATA.education.length}</strong><span>Qualifications</span></div>
    <div class="stat"><strong class="gradient-text">${cats.length}</strong><span>Categories</span></div>`;
}

function renderAbout() {
  const p = DATA.profile;
  $('#aboutText').textContent = p.about;
  $('#aboutTags').innerHTML = ['BS Computer Science', 'Office Administration', 'Data & Record Keeping', 'Social Media']
    .map(t => `<span class="chip-tag">${esc(t)}</span>`).join('');
  $('#quickInfo').innerHTML = [
    ['📍', 'Location', p.location],
    ['📞', 'Phone', p.phone],
    ['✉️', 'Email', p.email],
  ].map(([i, k, v]) => `<div class="info-row"><span class="ico">${i}</span><div><small>${esc(k)}</small><strong>${esc(v)}</strong></div></div>`).join('');
}

function renderExperience() {
  $('#experienceList').innerHTML = DATA.experience.map(e => {
    const isNow = /present|continue|current/i.test(e.period);
    return `<div class="tl-item reveal"><div class="card tl-card">
      <div><h3>${esc(e.role)}</h3><div class="org">${esc(e.org)}</div></div>
      <span class="period ${isNow ? 'present' : ''}">${esc(e.period)}</span>
    </div></div>`;
  }).join('');
}

function renderEducation() {
  $('#educationList').innerHTML = DATA.education.map(e => `
    <div class="card edu-card reveal">
      <div class="year">${esc(e.period)}</div>
      <h3>${esc(e.degree)}</h3>
      <div class="inst">${esc(e.institute)}</div>
      ${e.score ? `<span class="score">${esc(e.score)}</span>` : ''}
    </div>`).join('');
}

function renderSkills() {
  const cats = ['All', ...new Set(DATA.skills.map(s => s.category))];
  $('#skillFilters').innerHTML = cats.map(c => `<button class="tab ${c === activeCat ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  $('#skillFilters').querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
    activeCat = btn.dataset.cat; renderSkills();
  }));
  const list = activeCat === 'All' ? DATA.skills : DATA.skills.filter(s => s.category === activeCat);
  $('#skillsList').innerHTML = list.map(s => `
    <div class="skill-pill"><span class="dot" style="--c:${CAT_COLORS[s.category] || '#8b5cf6'}"></span>
      ${esc(s.name)} <small>${esc(s.category)}</small></div>`).join('');
  $('#languagesList').innerHTML = DATA.languages.map(l => `
    <div class="card lang-card reveal"><div class="flag">${FLAGS[l.name] || '🗣️'}</div>
      <h3>${esc(l.name)}</h3><p>${esc(l.level)}</p></div>`).join('');
}

function renderContact() {
  const p = DATA.profile;
  $('#contactLinks').innerHTML = [
    ['✉️', 'Email', p.email, `mailto:${p.email}`],
    ['📞', 'Phone / WhatsApp', p.phone, `tel:${p.phone.replace(/\s/g, '')}`],
    ['📍', 'Location', p.location, null],
  ].map(([i, k, v, href]) => `
    <a class="contact-link" ${href ? `href="${esc(href)}"` : ''} ${href && href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>
      <span class="ico">${i}</span><div><strong>${esc(k)}</strong><span>${esc(v)}</span></div></a>`).join('');
}

async function postJSON(url, body) {
  const r = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
  });
  return { status: r.status, ok: r.ok, data: await r.json() };
}

function initUI() {
  // Theme
  const saved = localStorage.getItem('sk_theme') || 'light';
  document.documentElement.dataset.theme = saved;
  $('#themeToggle').textContent = saved === 'dark' ? '☀️' : '🌙';
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('sk_theme', next);
    $('#themeToggle').textContent = next === 'dark' ? '☀️' : '🌙';
  });

  // Mobile menu
  $('#menuBtn').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
  document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));

  // Contact form
  $('#contactForm').addEventListener('submit', async e => {
    e.preventDefault();
    const status = $('#formStatus');
    const btn = $('#submitBtn');
    status.textContent = 'Sending...'; status.className = 'form-status'; btn.disabled = true;
    try {
      const fd = new FormData(e.target);
      const res = await postJSON('/api/contact', Object.fromEntries(fd));
      status.textContent = res.data.message || res.data.error || 'Done';
      status.className = 'form-status ' + (res.ok ? 'ok' : 'err');
      if (res.ok) e.target.reset();
    } catch {
      status.textContent = 'Network error. Please try again.'; status.className = 'form-status err';
    } finally { btn.disabled = false; }
  });

  // Scroll reveal
  const obs = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('show'); obs.unobserve(en.target); }
  }), { threshold: .12 });
  const watch = () => document.querySelectorAll('.reveal:not(.show)').forEach(el => obs.observe(el));
  watch();
  return watch;
}

(async function init() {
  const watch = initUI();
  try {
    const r = await fetch('/api/portfolio');
    DATA = await r.json();
    renderHero(); renderAbout(); renderExperience(); renderEducation(); renderSkills(); renderContact();
    watch();
    await postJSON('/api/views').then(res => {
      if (res.ok) { DATA.views = res.data.views; $('#footerViews').textContent = res.data.views; }
    }).catch(() => {});
  } catch {
    document.body.insertAdjacentHTML('afterbegin', '<div style="padding:20px;background:#f43f5e;color:#fff;text-align:center">Could not load portfolio data from database.</div>');
  }
})();
