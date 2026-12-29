/**
 * Elamthottam Pally — Parish Directory (Mock Local Mode, no Firebase)
 *
 * Notes:
 * - Uses hardcoded mock logins:
 *     Admin:  +917034863808 (full directory + Admin Panel)
 *     Member: +917034863809 (read-only directory view)
 *   with demo OTP "123456".
 * - Stores directory entries and allowed phone numbers in browser localStorage
 *   and the current login session in sessionStorage.
 * - Zero real parishioner data is committed to this public repository.
 *   Admins can import their private local directory-seed.local.json directly
 *   in the browser via Admin Panel -> Import Seed JSON.
 * - This mock mode is for preview/local testing only and is NOT real server-side
 *   authentication.
 */
(function () {
  'use strict';

  var MOCK_ADMIN_PHONE = '+917034863808';
  var MOCK_MEMBER_PHONE = '+917034863809';
  var MOCK_OTP = '123456';
  var STORAGE_ENTRIES_KEY = 'elamthottam_dir_entries_v1';
  var STORAGE_AUTH_KEY = 'elamthottam_dir_auth_v1';
  var SESSION_PHONE_KEY = 'elamthottam_dir_session_v1';

  var DEFAULT_AUTH = [
    {
      phone: MOCK_ADMIN_PHONE,
      role: 'admin',
      active: true,
      name: 'Parish Admin'
    },
    {
      phone: MOCK_MEMBER_PHONE,
      role: 'member',
      active: true,
      name: 'Sample Member',
      ward: '1'
    }
  ];

  // Clearly fictional placeholder entries shown before importing a local seed file.
  var DEFAULT_ENTRIES = [
    {
      id: 'sample-important-1',
      type: 'important',
      ward: '',
      serial: '1',
      name: 'Parish Office & Vicar',
      houseOrOrg: 'St. Antony the Abbot Church, Elamthottam',
      phone: '+91 94471 35059',
      phones: ['+919447135059'],
      email: 'babbapallyelamthottam@gmail.com',
      address: 'Elamthottam, Pala, Kerala – 686651',
      notes: 'Official parish office contact (public website number).'
    },
    {
      id: 'sample-important-2',
      type: 'important',
      ward: '',
      serial: '2',
      name: 'Sample Parish Trustee / Kaikaran',
      houseOrOrg: 'Parish Administration (Mock)',
      phone: '9000000001',
      phones: ['+919000000001'],
      email: 'trustee.demo@example.com',
      address: 'Elamthottam, Pala (Demo)',
      notes: 'Placeholder important contact — replace with real office bearer.'
    },
    {
      id: 'sample-important-3',
      type: 'important',
      ward: '',
      serial: '3',
      name: 'Sample Sexton / Parish Hall Booking',
      houseOrOrg: 'Church Hall & Facilities (Mock)',
      phone: '9000000002',
      phones: ['+919000000002'],
      email: '',
      address: 'Parish Campus, Elamthottam (Demo)',
      notes: 'Placeholder important contact — replace with real number.'
    },
    {
      id: 'sample-religious-1',
      type: 'religious',
      ward: '',
      serial: '1',
      name: 'Rev. Fr. Sample Thomas',
      houseOrOrg: 'Congregation of St. Antony (Mock)',
      phone: '7034863808',
      phones: [MOCK_ADMIN_PHONE],
      email: 'admin.demo@example.com',
      address: 'Elamthottam, Pala, Kerala 686651 (Demo)',
      notes: 'Mock admin entry for preview mode.'
    },
    {
      id: 'sample-religious-2',
      type: 'religious',
      ward: '',
      serial: '2',
      name: 'Sr. Sample Mary Grace',
      houseOrOrg: 'Convent of Hope (Mock)',
      phone: '9000000003',
      phones: ['+919000000003'],
      email: 'sister.demo@example.com',
      address: 'Mission House, Ernakulam (Demo)',
      notes: 'Placeholder entry for mock preview mode.'
    },
    {
      id: 'sample-family-1',
      type: 'family',
      ward: '1',
      serial: '1',
      name: 'Sample Member Head',
      houseOrOrg: 'Demo House, Elamthottam',
      phone: '7034863809',
      phones: [MOCK_MEMBER_PHONE],
      email: 'member.demo@example.com',
      address: 'Ward 1, Near Parish Hall, Elamthottam (Demo)',
      notes: 'Mock member login (7034863809) — read-only view.',
      members: [
        { name: 'Sample Mary', relation: 'Wife', phone: '' },
        { name: 'Sample Joseph', relation: 'Son', phone: '9000000011' },
        { name: 'Sample Anna', relation: 'Daughter', phone: '' }
      ]
    },
    {
      id: 'sample-family-2',
      type: 'family',
      ward: '1',
      serial: '2',
      name: 'Sample Joseph Head',
      houseOrOrg: 'Hill View House (Mock)',
      phone: '9000000004, 9000000005',
      phones: ['+919000000004', '+919000000005'],
      email: '',
      address: 'Ward 1, Elamthottam, Pala 686651 (Demo)',
      notes: 'Demo card showing multiple direct-call numbers.',
      members: [
        { name: 'Sample Elsy', relation: 'Wife', phone: '' },
        { name: 'Sample Tom', relation: 'Son', phone: '9000000012' },
        { name: 'Sample Lissy', relation: 'Daughter-in-law', phone: '' },
        { name: 'Sample Baby', relation: 'Grandson', phone: '' }
      ]
    },
    {
      id: 'sample-family-3',
      type: 'family',
      ward: '2',
      serial: '1',
      name: 'Sample Kurian Head',
      houseOrOrg: 'Green Valley House (Mock)',
      phone: '9000000006',
      phones: ['+919000000006'],
      email: '',
      address: 'Ward 2, Elamthottam, Pala 686651 (Demo)',
      notes: 'Placeholder entry for mock preview mode.',
      members: [
        { name: 'Sample Gracy', relation: 'Wife', phone: '' },
        { name: 'Sample Mathew', relation: 'Father', phone: '' },
        { name: 'Sample Rosamma', relation: 'Mother', phone: '' }
      ]
    },
    {
      id: 'sample-family-4',
      type: 'family',
      ward: '3',
      serial: '1',
      name: 'Sample Mathew Head',
      houseOrOrg: 'Palm Grove House (Mock)',
      phone: '9000000007',
      phones: ['+919000000007'],
      email: '',
      address: 'Ward 3, Elamthottam, Pala 686651 (Demo)',
      notes: 'Placeholder entry for mock preview mode.',
      members: [
        { name: 'Sample Tessy', relation: 'Wife', phone: '' },
        { name: 'Sample Riya', relation: 'Daughter', phone: '9000000013' }
      ]
    },
    {
      id: 'sample-cooperating-1',
      type: 'cooperating',
      ward: '5',
      serial: '1',
      name: 'Sample George Head',
      houseOrOrg: 'City Residence (Mock)',
      phone: '9000000008',
      phones: ['+919000000008'],
      email: 'george.demo@example.com',
      address: 'Kakkanad, Kochi, Kerala (Outside / Demo)',
      notes: 'Placeholder cooperating family entry.',
      members: [
        { name: 'Sample Mini', relation: 'Wife', phone: '' },
        { name: 'Sample Kevin', relation: 'Son', phone: '' }
      ]
    }
  ];

  var el = function (id) { return document.getElementById(id); };

  var cards = {
    auth: el('dir-auth-card'),
    denied: el('dir-denied-card'),
    dashboard: el('dir-dashboard')
  };

  function showOnly(name) {
    Object.keys(cards).forEach(function (k) {
      if (cards[k]) cards[k].hidden = k !== name;
    });
  }

  function setStatus(id, msg, type) {
    var node = el(id);
    if (!node) return;
    node.textContent = msg;
    node.classList.remove('is-success', 'is-error');
    if (type === 'error') node.classList.add('is-error');
    if (type === 'success') node.classList.add('is-success');
  }

  function safeParseArray(raw) {
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function readEntries() {
    try {
      var saved = safeParseArray(localStorage.getItem(STORAGE_ENTRIES_KEY));
      if (saved) {
        // Upgrade older placeholder-only caches automatically while leaving real imports untouched.
        var onlySamples = saved.length > 0 && saved.every(function (item) {
          return item && typeof item.id === 'string' && item.id.indexOf('sample-') === 0;
        });
        var hasMembersSample = saved.some(function (item) {
          return item && Array.isArray(item.members) && item.members.length > 0;
        });
        if (!onlySamples || (saved.length >= DEFAULT_ENTRIES.length && hasMembersSample)) return saved;
      }
    } catch { /* ignore storage errors */ }
    return DEFAULT_ENTRIES.slice();
  }

  function writeEntries(list) {
    try {
      localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(list));
    } catch { /* ignore storage errors */ }
  }

  function ensureAdminInAuth(list) {
    var out = Array.isArray(list) ? list.slice() : [];
    var idx = out.findIndex(function (item) { return item && item.phone === MOCK_ADMIN_PHONE; });
    if (idx === -1) {
      out.unshift({
        phone: MOCK_ADMIN_PHONE,
        role: 'admin',
        active: true,
        name: 'Parish Admin'
      });
    } else {
      out[idx] = Object.assign({}, out[idx], {
        phone: MOCK_ADMIN_PHONE,
        role: 'admin',
        active: true
      });
    }
    if (!out.some(function (item) { return item && item.phone === MOCK_MEMBER_PHONE; })) {
      out.push({
        phone: MOCK_MEMBER_PHONE,
        role: 'member',
        active: true,
        name: 'Sample Member',
        ward: '1'
      });
    }
    return out;
  }

  function readAuthList() {
    try {
      var saved = safeParseArray(localStorage.getItem(STORAGE_AUTH_KEY));
      if (saved) return ensureAdminInAuth(saved);
    } catch { /* ignore storage errors */ }
    return ensureAdminInAuth(DEFAULT_AUTH);
  }

  function writeAuthList(list) {
    var next = ensureAdminInAuth(list);
    try {
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(next));
    } catch { /* ignore storage errors */ }
    return next;
  }

  function getSessionPhone() {
    try {
      return sessionStorage.getItem(SESSION_PHONE_KEY) || '';
    } catch {
      return '';
    }
  }

  function setSessionPhone(phone) {
    try {
      if (phone) sessionStorage.setItem(SESSION_PHONE_KEY, phone);
      else sessionStorage.removeItem(SESSION_PHONE_KEY);
    } catch { /* ignore storage errors */ }
  }

  function toE164List(rawPhone, defaultCc) {
    var cc = defaultCc || '+91';
    var parts = String(rawPhone || '').split(/[,;/]+/);
    var out = [];
    parts.forEach(function (p) {
      var trimmed = p.trim();
      if (!trimmed || /e\+/i.test(trimmed)) return; // skip Excel scientific notation
      var hasPlus = trimmed.charAt(0) === '+';
      var digits = trimmed.replace(/\D/g, '');
      if (hasPlus && digits.length >= 7 && digits.length <= 15) {
        out.push('+' + digits);
      } else if (digits.length === 10) {
        out.push(cc + digits);
      } else if (digits.length === 11 && digits.charAt(0) === '0') {
        out.push(cc + digits.slice(1));
      } else if (digits.length === 12 && digits.indexOf('91') === 0) {
        out.push('+' + digits);
      }
    });
    return out.filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 5);
  }

  function buildFullE164(cc, raw) {
    var trimmed = String(raw || '').trim();
    if (trimmed.charAt(0) === '+') {
      var d = trimmed.replace(/\D/g, '');
      return d.length >= 7 && d.length <= 15 ? '+' + d : '';
    }
    var digits = trimmed.replace(/\D/g, '');
    if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
    if (digits.length === 12 && digits.indexOf('91') === 0 && cc === '+91') return '+' + digits;
    if (digits.length < 6 || digits.length > 14) return '';
    return cc + digits;
  }

  function sortEntries(list) {
    var rank = { important: 0, religious: 1, family: 2, cooperating: 3 };
    return list.slice().sort(function (a, b) {
      var ra = rank[a.type] !== undefined ? rank[a.type] : 2;
      var rb = rank[b.type] !== undefined ? rank[b.type] : 2;
      if (ra !== rb) return ra - rb;
      var wa = Number(a.ward) || 99;
      var wb = Number(b.ward) || 99;
      if (wa !== wb) return wa - wb;
      return (Number(a.serial) || 999) - (Number(b.serial) || 999);
    });
  }

  function extractCallablePhones(item) {
    var results = [];
    var seen = {};
    var add = function (display, tel, waDigits) {
      var key = tel.replace(/\s+/g, '');
      if (!key || seen[key]) return;
      seen[key] = true;
      results.push({ display: display, tel: key, waDigits: waDigits });
    };

    var rawParts = String(item.phone || '').split(/[,;/]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var e164s = Array.isArray(item.phones) && item.phones.length ? item.phones : toE164List(item.phone, '+91');

    rawParts.forEach(function (part) {
      if (/e\+/i.test(part)) return; // skip Excel scientific notation
      var hasPlus = part.charAt(0) === '+';
      var digits = part.replace(/\D/g, '');
      if (digits.length < 6) return;
      var tel = hasPlus ? ('+' + digits) : (digits.length === 10 ? '+91' + digits : digits);
      var wa = '';
      if (hasPlus && digits.length >= 10 && digits.length <= 15) wa = digits;
      else if (digits.length === 10) wa = '91' + digits;
      else if (digits.length === 12 && digits.indexOf('91') === 0) wa = digits;
      add(part, tel, wa);
    });

    e164s.forEach(function (ph) {
      var digits = String(ph || '').replace(/\D/g, '');
      if (digits.length >= 7) add(ph, ph.charAt(0) === '+' ? ph : '+' + digits, digits.length >= 10 ? digits : '');
    });

    return results;
  }

  function init() {
    var pendingPhone = '';
    var currentPhone = '';
    var isAdmin = false;
    var allEntries = sortEntries(readEntries());
    var authList = readAuthList();
    var activeFilter = 'all';
    var selectedWard = '';

    // Populate ward dropdowns 1–17
    var wardSelect = el('dir-ward-select');
    var quickWardSelect = el('dir-quick-ward');
    [wardSelect, quickWardSelect].forEach(function (sel) {
      if (!sel) return;
      for (var w = 1; w <= 17; w++) {
        var opt = document.createElement('option');
        opt.value = String(w);
        opt.textContent = 'Ward ' + w;
        sel.appendChild(opt);
      }
    });

    function findMember(phone) {
      return authList.find(function (m) { return m.phone === phone; }) || null;
    }

    function applySession(phone) {
      currentPhone = phone || '';
      setSessionPhone(currentPhone);
      if (!currentPhone) {
        isAdmin = false;
        showOnly('auth');
        return;
      }
      var member = findMember(currentPhone);
      if (!member || member.active !== true) {
        isAdmin = false;
        el('dir-denied-phone').textContent = currentPhone;
        showOnly('denied');
        return;
      }
      isAdmin = member.role === 'admin';
      el('dir-role-badge').textContent = isAdmin ? 'Administrator (Mock)' : 'Member (Mock)';
      el('dir-welcome').textContent = member.name ? 'Welcome, ' + member.name : 'Parish Directory';
      el('dir-phone-display').textContent = currentPhone + (member.ward ? ' • Ward ' + member.ward : '');
      el('dir-admin-toggle').hidden = !isAdmin;
      el('dir-admin-panel').hidden = !isAdmin;
      isHubView = true;
      activeFilter = 'all';
      selectedWard = '';
      if (el('dir-search')) el('dir-search').value = '';
      if (wardSelect) wardSelect.value = '';
      showOnly('dashboard');
      updateView();
      if (isAdmin) renderAuthList();
    }

    document.querySelectorAll('[data-dir-signout]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        pendingPhone = '';
        el('dir-otp-form').hidden = true;
        el('dir-phone-form').hidden = false;
        setStatus('dir-auth-status', '', '');
        applySession('');
      });
    });

    el('dir-admin-toggle')?.addEventListener('click', function () {
      var panel = el('dir-admin-panel');
      if (!panel) return;
      panel.hidden = !panel.hidden;
      if (!panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    el('dir-phone-form')?.addEventListener('submit', function (e) {
      e.preventDefault();
      var cc = el('dir-phone-cc').value || '+91';
      var e164 = buildFullE164(cc, el('dir-phone-input').value);
      if (!e164) {
        setStatus('dir-auth-status', 'Enter a valid mobile number (e.g., 7034863808).', 'error');
        return;
      }
      pendingPhone = e164;
      el('dir-otp-phone').textContent = e164;
      el('dir-phone-form').hidden = true;
      el('dir-otp-form').hidden = false;
      el('dir-otp-input').focus();
      setStatus('dir-auth-status', 'Mock OTP sent! Enter demo code: ' + MOCK_OTP, 'success');
    });

    el('dir-change-phone')?.addEventListener('click', function () {
      pendingPhone = '';
      el('dir-otp-form').hidden = true;
      el('dir-phone-form').hidden = false;
      setStatus('dir-auth-status', '', '');
    });

    el('dir-otp-form')?.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = String(el('dir-otp-input').value || '').replace(/\D/g, '');
      if (code !== MOCK_OTP) {
        setStatus('dir-auth-status', 'Incorrect demo OTP. Use ' + MOCK_OTP + '.', 'error');
        return;
      }
      var target = pendingPhone;
      pendingPhone = '';
      el('dir-otp-form').reset();
      el('dir-otp-form').hidden = true;
      el('dir-phone-form').hidden = false;
      setStatus('dir-auth-status', '', '');
      applySession(target);
    });

    var RELATION_OPTIONS = [
      'Wife', 'Husband', 'Son', 'Daughter',
      'Father', 'Mother', 'Brother', 'Sister',
      'Daughter-in-law', 'Son-in-law', 'Grandson', 'Granddaughter', 'Other'
    ];
    var isHubView = true;

    function normalizeMembers(raw) {
      if (!Array.isArray(raw)) return [];
      return raw
        .map(function (m) {
          if (!m || typeof m !== 'object') return null;
          var name = String(m.name || '').trim().slice(0, 120);
          if (!name) return null;
          return {
            name: name,
            relation: String(m.relation || 'Member').trim().slice(0, 60),
            phone: String(m.phone || '').trim().slice(0, 30)
          };
        })
        .filter(Boolean);
    }

    function addMemberEditorRow(member) {
      var editor = el('dir-members-editor');
      if (!editor) return;
      var m = member || { name: '', relation: 'Wife', phone: '' };
      var row = document.createElement('div');
      row.className = 'dir-member-edit-row';

      var nameInp = document.createElement('input');
      nameInp.type = 'text';
      nameInp.placeholder = 'Member name';
      nameInp.maxLength = 120;
      nameInp.value = m.name || '';
      nameInp.setAttribute('data-mem-name', '1');

      var relSel = document.createElement('select');
      relSel.setAttribute('data-mem-rel', '1');
      RELATION_OPTIONS.forEach(function (optText) {
        var o = document.createElement('option');
        o.value = optText;
        o.textContent = optText;
        if (m.relation === optText) o.selected = true;
        relSel.appendChild(o);
      });
      if (m.relation && RELATION_OPTIONS.indexOf(m.relation) === -1) {
        var customOpt = document.createElement('option');
        customOpt.value = m.relation;
        customOpt.textContent = m.relation;
        customOpt.selected = true;
        relSel.appendChild(customOpt);
      }

      var phoneInp = document.createElement('input');
      phoneInp.type = 'tel';
      phoneInp.placeholder = 'Phone (optional)';
      phoneInp.maxLength = 30;
      phoneInp.value = m.phone || '';
      phoneInp.setAttribute('data-mem-phone', '1');
      phoneInp.style.gridColumn = '1 / -1';

      var acts = document.createElement('div');
      acts.className = 'dir-member-edit-actions';
      var rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'members-del-btn';
      rmBtn.textContent = 'Remove';
      rmBtn.addEventListener('click', function () { row.remove(); });
      acts.appendChild(rmBtn);

      row.appendChild(nameInp);
      row.appendChild(relSel);
      row.appendChild(phoneInp);
      row.appendChild(acts);
      editor.appendChild(row);
    }

    function readMemberEditorRows() {
      var editor = el('dir-members-editor');
      if (!editor) return [];
      var out = [];
      editor.querySelectorAll('.dir-member-edit-row').forEach(function (row) {
        var n = String((row.querySelector('[data-mem-name]') || {}).value || '').trim();
        if (!n) return;
        var r = String((row.querySelector('[data-mem-rel]') || {}).value || 'Member').trim();
        var p = String((row.querySelector('[data-mem-phone]') || {}).value || '').trim();
        out.push({ name: n, relation: r, phone: p });
      });
      return out;
    }

    el('dir-add-member-row')?.addEventListener('click', function () {
      addMemberEditorRow();
    });

    function syncFilterPills() {
      document.querySelectorAll('[data-dir-filter]').forEach(function (b) {
        b.classList.toggle('active', (b.getAttribute('data-dir-filter') || 'all') === activeFilter);
      });
      if (wardSelect) wardSelect.value = selectedWard || '';
      if (quickWardSelect) quickWardSelect.value = selectedWard || '';
    }

    function openResults(filter, ward) {
      isHubView = false;
      activeFilter = filter || 'all';
      selectedWard = ward || '';
      syncFilterPills();
      updateView();
    }

    function renderHub() {
      var specialGrid = el('dir-hub-special');
      var wardGrid = el('dir-hub-wards');
      if (!specialGrid || !wardGrid) return;
      specialGrid.textContent = '';
      wardGrid.textContent = '';

      var importantCount = allEntries.filter(function (i) { return i.type === 'important'; }).length;
      var religiousCount = allEntries.filter(function (i) { return i.type === 'religious'; }).length;
      var coopCount = allEntries.filter(function (i) { return i.type === 'cooperating'; }).length;

      var specials = [
        { title: 'Full Directory', meta: allEntries.length + ' total entries', icon: 'bi-grid-3x3-gap', filter: 'all', ward: '', primary: true },
        { title: 'Important Contacts', meta: importantCount + (importantCount === 1 ? ' contact' : ' contacts'), icon: 'bi-telephone-inbound', filter: 'important', ward: '' },
        { title: 'Consecrated & Religious', meta: religiousCount + (religiousCount === 1 ? ' entry' : ' entries'), icon: 'bi-star', filter: 'religious', ward: '' },
        { title: 'Outside / Cooperating', meta: coopCount + (coopCount === 1 ? ' family' : ' families'), icon: 'bi-globe2', filter: 'cooperating', ward: '' }
      ];

      specials.forEach(function (s) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dir-hub-tile' + (s.primary ? ' dir-hub-tile--primary' : '');
        btn.innerHTML = '<i class="bi ' + s.icon + '" aria-hidden="true"></i>';
        var t = document.createElement('span');
        t.className = 'dir-hub-tile-title';
        t.textContent = s.title;
        var m = document.createElement('span');
        m.className = 'dir-hub-tile-meta';
        m.textContent = s.meta;
        btn.appendChild(t);
        btn.appendChild(m);
        btn.addEventListener('click', function () { openResults(s.filter, s.ward); });
        specialGrid.appendChild(btn);
      });

      for (var w = 1; w <= 17; w++) {
        (function (wardNum) {
          var wStr = String(wardNum);
          var count = allEntries.filter(function (i) {
            return (i.type === 'family' || !i.type) && String(i.ward || '') === wStr;
          }).length;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'dir-hub-tile' + (count === 0 ? ' dir-hub-tile--empty' : '');
          btn.innerHTML = '<i class="bi bi-house-heart" aria-hidden="true"></i>';
          var t = document.createElement('span');
          t.className = 'dir-hub-tile-title';
          t.textContent = 'Ward ' + wardNum;
          var m = document.createElement('span');
          m.className = 'dir-hub-tile-meta';
          m.textContent = count === 0 ? 'No entries yet' : (count + (count === 1 ? ' family' : ' families'));
          btn.appendChild(t);
          btn.appendChild(m);
          btn.addEventListener('click', function () { openResults('family', wStr); });
          wardGrid.appendChild(btn);
        })(w);
      }
    }

    function updateView() {
      var q = String((el('dir-search') && el('dir-search').value) || '').trim();
      var hubEl = el('dir-ward-hub');
      var resEl = el('dir-results-wrap');
      var activeLabel = el('dir-active-label');
      var countEl = el('dir-count');

      if (q) {
        isHubView = false;
      }

      if (isHubView && !q) {
        if (hubEl) hubEl.hidden = false;
        if (resEl) resEl.hidden = true;
        if (countEl) countEl.textContent = allEntries.length + ' total entries';
        renderHub();
        return;
      }

      if (hubEl) hubEl.hidden = true;
      if (resEl) resEl.hidden = false;

      var isFocusedSection = !q && (Boolean(selectedWard) || activeFilter !== 'all');
      var filtersEl = el('dir-filters');
      if (filtersEl) filtersEl.hidden = isFocusedSection;
      if (quickWardSelect) {
        quickWardSelect.hidden = !(isFocusedSection && activeFilter === 'family' && selectedWard);
        if (!quickWardSelect.hidden) quickWardSelect.value = selectedWard;
      }

      if (activeLabel) {
        if (q) activeLabel.textContent = 'Search results for "' + q + '"';
        else if (selectedWard && activeFilter === 'family') activeLabel.textContent = 'Ward ' + selectedWard + ' Families';
        else if (selectedWard) activeLabel.textContent = 'Ward ' + selectedWard;
        else if (activeFilter === 'important') activeLabel.textContent = 'Important Parish Contacts';
        else if (activeFilter === 'religious') activeLabel.textContent = 'Consecrated & Religious';
        else if (activeFilter === 'family') activeLabel.textContent = 'All Parish Wards (1–17)';
        else if (activeFilter === 'cooperating') activeLabel.textContent = 'Outside / Cooperating Families';
        else activeLabel.textContent = 'Full Parish Directory';
      }

      renderGrid();
    }

    el('dir-back-hub')?.addEventListener('click', function () {
      isHubView = true;
      activeFilter = 'all';
      selectedWard = '';
      if (el('dir-search')) el('dir-search').value = '';
      syncFilterPills();
      updateView();
    });

    function buildCard(item) {
      var card = document.createElement('article');
      card.className = 'dir-card';
      var isFamily = item.type === 'family' || item.type === 'cooperating' || !item.type;

      var meta = document.createElement('div');
      meta.className = 'members-item-meta';
      var badge = document.createElement('span');
      badge.className = 'feast-tag';
      if (item.type === 'important') badge.textContent = 'Important Contact';
      else if (item.type === 'religious') badge.textContent = 'Consecrated / Religious';
      else if (item.type === 'cooperating') badge.textContent = 'Ward ' + (item.ward || '—') + ' • Cooperating';
      else badge.textContent = 'Ward ' + (item.ward || '—');
      meta.appendChild(badge);
      if (item.serial) {
        var ser = document.createElement('span');
        ser.className = 'news-date';
        ser.textContent = '#' + item.serial;
        meta.appendChild(ser);
      }
      card.appendChild(meta);

      if (isFamily) {
        var headLbl = document.createElement('span');
        headLbl.className = 'dir-head-label';
        headLbl.textContent = 'Family Head';
        card.appendChild(headLbl);
      }

      var name = document.createElement('h3');
      name.textContent = item.name || '';
      card.appendChild(name);

      if (item.houseOrOrg) {
        var house = document.createElement('p');
        house.className = 'dir-house';
        if (isFamily) {
          house.innerHTML = '<i class="bi bi-house-door" aria-hidden="true"></i> ';
        }
        house.appendChild(document.createTextNode(item.houseOrOrg));
        card.appendChild(house);
      }
      if (item.address) {
        var addr = document.createElement('p');
        addr.className = 'dir-addr';
        addr.textContent = item.address;
        card.appendChild(addr);
      }
      if (item.notes) {
        var note = document.createElement('p');
        note.className = 'dir-note';
        note.textContent = item.notes;
        card.appendChild(note);
      }

      var actions = document.createElement('div');
      actions.className = 'dir-card-actions';
      var callable = extractCallablePhones(item);
      if (callable.length) {
        callable.forEach(function (ph) {
          var call = document.createElement('a');
          call.className = 'dir-action-pill dir-action-pill--call';
          call.href = 'tel:' + ph.tel;
          call.setAttribute('aria-label', 'Call ' + (item.name || '') + ' at ' + ph.display);
          call.innerHTML = '<i class="bi bi-telephone-fill" aria-hidden="true"></i> ';
          call.appendChild(document.createTextNode('Call ' + ph.display));
          actions.appendChild(call);

          if (ph.waDigits) {
            var wa = document.createElement('a');
            wa.className = 'dir-action-pill dir-action-pill--wa';
            wa.href = 'https://wa.me/' + ph.waDigits;
            wa.target = '_blank';
            wa.rel = 'noopener noreferrer';
            wa.setAttribute('aria-label', 'WhatsApp ' + (item.name || '') + ' at ' + ph.display);
            wa.innerHTML = '<i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp';
            actions.appendChild(wa);
          }
        });
      } else if (item.phone) {
        var rawPh = document.createElement('span');
        rawPh.className = 'dir-action-pill';
        rawPh.textContent = item.phone;
        actions.appendChild(rawPh);
      }

      if (item.email) {
        var em = document.createElement('a');
        em.className = 'dir-action-pill';
        em.href = 'mailto:' + item.email;
        em.innerHTML = '<i class="bi bi-envelope" aria-hidden="true"></i> ';
        em.appendChild(document.createTextNode(item.email));
        actions.appendChild(em);
      }
      if (actions.childNodes.length) card.appendChild(actions);

      var members = normalizeMembers(item.members);
      if (members.length) {
        var memWrap = document.createElement('div');
        memWrap.className = 'dir-family-members';
        var memHead = document.createElement('p');
        memHead.className = 'dir-family-members-title';
        memHead.innerHTML = '<i class="bi bi-people" aria-hidden="true"></i> ';
        memHead.appendChild(document.createTextNode('Family Members (' + members.length + ')'));
        memWrap.appendChild(memHead);

        var ul = document.createElement('ul');
        ul.className = 'dir-member-list';
        members.forEach(function (m) {
          var li = document.createElement('li');
          li.className = 'dir-member-item';
          var info = document.createElement('div');
          info.className = 'dir-member-info';
          var mName = document.createElement('span');
          mName.className = 'dir-member-name';
          mName.textContent = m.name;
          var mRel = document.createElement('span');
          mRel.className = 'dir-member-rel';
          mRel.textContent = m.relation;
          info.appendChild(mName);
          info.appendChild(mRel);
          li.appendChild(info);

          if (m.phone) {
            var mPhones = extractCallablePhones({ phone: m.phone });
            if (mPhones.length) {
              var mCall = document.createElement('a');
              mCall.className = 'dir-member-call';
              mCall.href = 'tel:' + mPhones[0].tel;
              mCall.title = 'Call ' + m.name + ' (' + mPhones[0].display + ')';
              mCall.setAttribute('aria-label', 'Call ' + m.name + ' at ' + mPhones[0].display);
              mCall.innerHTML = '<i class="bi bi-telephone-fill" aria-hidden="true"></i>';
              li.appendChild(mCall);
            }
          }
          ul.appendChild(li);
        });
        memWrap.appendChild(ul);
        card.appendChild(memWrap);
      }

      if (isAdmin) {
        var admRow = document.createElement('div');
        admRow.className = 'dir-admin-row';
        var editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'dir-edit-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', function () { populateEditForm(item); });
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'members-del-btn';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', function () {
          if (!confirm('Delete "' + item.name + '" from the directory?')) return;
          allEntries = allEntries.filter(function (entry) { return entry.id !== item.id; });
          writeEntries(allEntries);
          updateView();
        });
        admRow.appendChild(editBtn);
        admRow.appendChild(delBtn);
        card.appendChild(admRow);
      }

      return card;
    }

    function renderGrid() {
      var container = el('dir-grid');
      var emptyEl = el('dir-empty');
      var countEl = el('dir-count');
      var q = String((el('dir-search') && el('dir-search').value) || '').trim().toLowerCase();
      container.textContent = '';

      var filtered = allEntries.filter(function (item) {
        if (!q) {
          if (activeFilter === 'important' && item.type !== 'important') return false;
          if (activeFilter === 'religious' && item.type !== 'religious') return false;
          if (activeFilter === 'family' && item.type !== 'family') return false;
          if (activeFilter === 'cooperating' && item.type !== 'cooperating') return false;
          if (selectedWard && String(item.ward || '') !== selectedWard) return false;
          return true;
        }
        // Global search always checks across full directory, including family members & relationships
        var memText = normalizeMembers(item.members).map(function (m) {
          return m.name + ' ' + m.relation + ' ' + m.phone;
        }).join(' ');
        var hay = [item.name, item.houseOrOrg, item.address, item.phone, item.email, item.type, item.ward ? 'ward ' + item.ward : '', memText]
          .join(' ')
          .toLowerCase();
        if (hay.indexOf(q) === -1) return false;
        if (activeFilter === 'important' && item.type !== 'important') return false;
        if (activeFilter === 'religious' && item.type !== 'religious') return false;
        if (activeFilter === 'family' && item.type !== 'family') return false;
        if (activeFilter === 'cooperating' && item.type !== 'cooperating') return false;
        if (selectedWard && String(item.ward || '') !== selectedWard) return false;
        return true;
      });

      if (countEl) countEl.textContent = filtered.length + ' of ' + allEntries.length + ' entries';
      if (emptyEl) emptyEl.hidden = filtered.length > 0;
      if (!filtered.length) return;

      // Group entries cleanly: Important Contacts -> Consecrated & Religious -> Ward 1..17 -> Cooperating
      var groups = [];
      var importantItems = filtered.filter(function (i) { return i.type === 'important'; });
      if (importantItems.length) {
        groups.push({ title: 'Important Parish Contacts', icon: 'bi-telephone-inbound', items: importantItems });
      }

      var religiousItems = filtered.filter(function (i) { return i.type === 'religious'; });
      if (religiousItems.length) {
        groups.push({ title: 'Consecrated & Religious', icon: 'bi-star', items: religiousItems });
      }

      var wardMap = {};
      filtered.filter(function (i) { return i.type === 'family' || (!i.type); }).forEach(function (item) {
        var key = String(item.ward || '').trim() || 'Other';
        if (!wardMap[key]) wardMap[key] = [];
        wardMap[key].push(item);
      });
      Object.keys(wardMap)
        .sort(function (a, b) {
          var na = Number(a);
          var nb = Number(b);
          if (!isNaN(na) && !isNaN(nb)) return na - nb;
          if (!isNaN(na)) return -1;
          if (!isNaN(nb)) return 1;
          return a.localeCompare(b);
        })
        .forEach(function (wardKey) {
          groups.push({
            title: wardKey === 'Other' ? 'Other Parish Families' : 'Ward ' + wardKey,
            icon: 'bi-house-heart',
            items: wardMap[wardKey]
          });
        });

      var coopItems = filtered.filter(function (i) { return i.type === 'cooperating'; });
      if (coopItems.length) {
        groups.push({ title: 'Outside / Cooperating Families', icon: 'bi-globe2', items: coopItems });
      }

      var singleFocusedGroup = groups.length === 1 && !q && (Boolean(selectedWard) || activeFilter !== 'all');
      groups.forEach(function (g) {
        var section = document.createElement('section');
        section.className = 'dir-group';

        if (!singleFocusedGroup) {
          var head = document.createElement('div');
          head.className = 'dir-group-head';
          var h3 = document.createElement('h3');
          h3.className = 'dir-group-title';
          h3.innerHTML = '<i class="bi ' + g.icon + '" aria-hidden="true"></i> ';
          h3.appendChild(document.createTextNode(g.title));
          var count = document.createElement('span');
          count.className = 'dir-group-count';
          count.textContent = g.items.length + (g.items.length === 1 ? ' entry' : ' entries');
          head.appendChild(h3);
          head.appendChild(count);
          section.appendChild(head);
        }

        var grid = document.createElement('div');
        grid.className = 'dir-grid';
        g.items.forEach(function (item) { grid.appendChild(buildCard(item)); });
        section.appendChild(grid);

        container.appendChild(section);
      });
    }

    function populateEditForm(item) {
      el('dir-entry-id').value = item.id || '';
      el('dir-entry-form-title').textContent = 'Edit Directory Entry';
      el('dir-entry-type').value = item.type || 'family';
      el('dir-entry-ward').value = item.ward || '';
      el('dir-entry-serial').value = item.serial || '';
      el('dir-entry-name').value = item.name || '';
      el('dir-entry-house').value = item.houseOrOrg || '';
      el('dir-entry-phone').value = item.phone || '';
      el('dir-entry-address').value = item.address || '';
      el('dir-entry-email').value = item.email || '';
      var editor = el('dir-members-editor');
      if (editor) {
        editor.textContent = '';
        normalizeMembers(item.members).forEach(addMemberEditorRow);
      }
      el('dir-admin-panel').hidden = false;
      el('dir-entry-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    el('dir-entry-reset')?.addEventListener('click', function () {
      el('dir-entry-form').reset();
      el('dir-entry-id').value = '';
      el('dir-entry-form-title').textContent = 'Add Directory Entry';
      var editor = el('dir-members-editor');
      if (editor) editor.textContent = '';
    });

    el('dir-search')?.addEventListener('input', function () {
      if (!String(el('dir-search').value || '').trim() && !selectedWard && activeFilter === 'all') {
        isHubView = true;
      }
      updateView();
    });
    document.querySelectorAll('[data-dir-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        isHubView = false;
        activeFilter = btn.getAttribute('data-dir-filter') || 'all';
        syncFilterPills();
        updateView();
      });
    });
    wardSelect?.addEventListener('change', function () {
      isHubView = false;
      selectedWard = wardSelect.value || '';
      if (quickWardSelect) quickWardSelect.value = selectedWard;
      updateView();
    });
    quickWardSelect?.addEventListener('change', function () {
      isHubView = false;
      activeFilter = 'family';
      selectedWard = quickWardSelect.value || '';
      syncFilterPills();
      updateView();
    });

    function renderAuthList() {
      var list = el('dir-auth-list');
      if (!list) return;
      list.textContent = '';
      authList.forEach(function (d) {
        var row = document.createElement('div');
        row.className = 'members-mini-row';
        var label = document.createElement('span');
        label.textContent = d.phone + (d.name ? ' — ' + d.name : '') + ' (' + d.role + (d.active ? '' : ', off') + ')';
        row.appendChild(label);
        if (d.phone !== MOCK_ADMIN_PHONE && d.phone !== MOCK_MEMBER_PHONE && d.phone !== currentPhone) {
          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'members-del-btn';
          rm.textContent = 'Remove';
          rm.addEventListener('click', function () {
            authList = writeAuthList(authList.filter(function (item) { return item.phone !== d.phone; }));
            renderAuthList();
          });
          row.appendChild(rm);
        }
        list.appendChild(row);
      });
    }

    function upsertAuth(record) {
      var next = authList.slice();
      var idx = next.findIndex(function (m) { return m.phone === record.phone; });
      if (idx === -1) {
        next.push(record);
      } else {
        var existing = next[idx];
        next[idx] = Object.assign({}, existing, record, {
          role: record.preserveAdmin && existing.role === 'admin' ? 'admin' : record.role
        });
      }
      authList = writeAuthList(next);
    }

    // Add / edit directory entry (+ auto-register phone for mock OTP login)
    el('dir-entry-form')?.addEventListener('submit', function (e) {
      e.preventDefault();
      var editId = String(el('dir-entry-id').value || '').trim();
      var name = String(el('dir-entry-name').value || '').trim();
      if (!name) {
        setStatus('dir-admin-status', 'Full Name is required.', 'error');
        return;
      }
      var rawPhone = String(el('dir-entry-phone').value || '').trim();
      var phones = toE164List(rawPhone, '+91');
      var entry = {
        id: editId || ('local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
        type: String(el('dir-entry-type').value || 'family'),
        ward: String(el('dir-entry-ward').value || '').trim(),
        serial: String(el('dir-entry-serial').value || '').trim(),
        name: name,
        houseOrOrg: String(el('dir-entry-house').value || '').trim(),
        phone: rawPhone,
        phones: phones,
        address: String(el('dir-entry-address').value || '').trim(),
        email: String(el('dir-entry-email').value || '').trim(),
        members: readMemberEditorRows()
      };

      var idx = allEntries.findIndex(function (item) { return item.id === entry.id; });
      if (idx === -1) allEntries.push(entry);
      else allEntries[idx] = Object.assign({}, allEntries[idx], entry);
      allEntries = sortEntries(allEntries);
      writeEntries(allEntries);

      phones.forEach(function (ph) {
        upsertAuth({
          phone: ph,
          role: 'member',
          active: true,
          name: entry.name,
          ward: entry.ward,
          preserveAdmin: true
        });
      });

      el('dir-entry-form').reset();
      el('dir-entry-id').value = '';
      el('dir-entry-form-title').textContent = 'Add Directory Entry';
      var memEd = el('dir-members-editor');
      if (memEd) memEd.textContent = '';
      setStatus(
        'dir-admin-status',
        'Saved "' + entry.name + '" locally' + (phones.length ? ' & enabled mock login for ' + phones.join(', ') : '') + '.',
        'success'
      );
      updateView();
      renderAuthList();
    });

    el('dir-auth-manage-form')?.addEventListener('submit', function (e) {
      e.preventDefault();
      var ph = String(el('dir-auth-phone').value || '').trim().replace(/\s+/g, '');
      if (!/^\+[1-9][0-9]{6,14}$/.test(ph)) {
        setStatus('dir-admin-status', 'Phone must be in E.164 format (e.g., +917034863808).', 'error');
        return;
      }
      upsertAuth({
        phone: ph,
        name: String(el('dir-auth-name').value || '').trim(),
        role: ph === MOCK_ADMIN_PHONE ? 'admin' : String(el('dir-auth-role').value || 'member'),
        active: ph === MOCK_ADMIN_PHONE ? true : Boolean(el('dir-auth-active').checked),
        preserveAdmin: false
      });
      el('dir-auth-manage-form').reset();
      el('dir-auth-active').checked = true;
      setStatus('dir-admin-status', 'Updated local access for ' + ph + '.', 'success');
      renderAuthList();
    });

    // Bulk import private local seed JSON into browser localStorage
    el('dir-import-file')?.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || '{}'));
          var entries = Array.isArray(parsed) ? parsed : (parsed.entries || []);
          if (!entries.length) {
            setStatus('dir-admin-status', 'No entries found in JSON file.', 'error');
            return;
          }
          var adminPhones = Array.isArray(parsed.adminPhones) ? parsed.adminPhones : [];
          var importedEntries = [];
          var nextAuth = ensureAdminInAuth(DEFAULT_AUTH);
          var seenPhones = {};
          nextAuth.forEach(function (a) { seenPhones[a.phone] = true; });

          entries.forEach(function (raw, idx) {
            var phones = toE164List(raw.phone || '', '+91');
            var docId = [raw.type || 'family', raw.ward || '0', raw.serial || idx].join('-').replace(/[^a-zA-Z0-9_-]/g, '');
            importedEntries.push({
              id: docId || ('imp-' + idx),
              type: raw.type || 'family',
              ward: String(raw.ward || ''),
              serial: String(raw.serial || ''),
              name: String(raw.name || '').slice(0, 200),
              houseOrOrg: String(raw.houseOrOrg || '').slice(0, 300),
              phone: String(raw.phone || '').slice(0, 60),
              phones: phones,
              email: String(raw.email || '').slice(0, 150),
              address: String(raw.address || '').slice(0, 500),
              notes: String(raw.notes || '').slice(0, 300),
              members: normalizeMembers(raw.members)
            });
            phones.forEach(function (ph) {
              if (!seenPhones[ph]) {
                seenPhones[ph] = true;
                nextAuth.push({
                  phone: ph,
                  role: adminPhones.indexOf(ph) !== -1 || ph === MOCK_ADMIN_PHONE ? 'admin' : 'member',
                  active: true,
                  name: String(raw.name || '').slice(0, 120),
                  ward: String(raw.ward || '').slice(0, 40)
                });
              }
            });
          });

          allEntries = sortEntries(importedEntries);
          writeEntries(allEntries);
          authList = writeAuthList(nextAuth);
          setStatus(
            'dir-admin-status',
            'Imported ' + allEntries.length + ' entries & ' + authList.length + ' allowed numbers into this browser!',
            'success'
          );
          updateView();
          renderAuthList();
        } catch (err) {
          setStatus('dir-admin-status', 'Import failed: ' + (err && err.message ? err.message : err), 'error');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });

    el('dir-export-btn')?.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), entries: allEntries }, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'elamthottam-directory-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    el('dir-reset-btn')?.addEventListener('click', function () {
      if (!confirm('Reset local directory data back to the sample placeholder entries?')) return;
      allEntries = sortEntries(DEFAULT_ENTRIES.slice());
      authList = writeAuthList(DEFAULT_AUTH);
      writeEntries(allEntries);
      setStatus('dir-admin-status', 'Reset to sample demo data.', 'success');
      updateView();
      renderAuthList();
    });

    applySession(getSessionPhone());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
