// mock-sources/src/partner.js
// Simulated third-party Partner Privacy Console for LoanLeadsHub (`loan-leads`).
// Serves the dark UI at GET /partner and JSON endpoints at /partner/api/*.
// Persists runtime listing edits and inbox notifications to ../data/partner-state.json.

import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PEOPLE_FILE = path.join(__dirname, 'people.json');
// Store inbox & reset tracking in OS temp dir so `node --watch` does not loop on inbox writes
const STATE_FILE = path.join(os.tmpdir(), 'exposureguard-partner-state.json');

const PARTNER_SECRET =
  process.env.PARTNER_WEBHOOK_SECRET || 'dev_partner_webhook_secret_exposureguard';
const DEFAULT_CALLBACK_URL = 'http://localhost:5000/api/v1/webhooks/partner-decision';

function readPeopleFile() {
  return JSON.parse(fs.readFileSync(PEOPLE_FILE, 'utf8'));
}

function writePeopleFile(people) {
  fs.writeFileSync(PEOPLE_FILE, JSON.stringify(people, null, 2) + '\n', 'utf8');
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (Array.isArray(parsed.inbox)) {
        return {
          inbox: parsed.inbox,
          removedPhones: Array.isArray(parsed.removedPhones) ? parsed.removedPhones : [],
        };
      }
    }
  } catch {
    // Fall back to empty state if corrupt
  }
  return { inbox: [], removedPhones: [] };
}

let state = loadState();

function saveState() {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export function getRuntimePeople() {
  return readPeopleFile();
}

function maskPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(-10);
  if (digits.length < 3) return '+91 XXXXX XXXXX';
  return `+91 XXXXX XX${digits.slice(-3)}`;
}

function signPayload(payloadStr) {
  return crypto.createHmac('sha256', PARTNER_SECRET).update(payloadStr).digest('hex');
}

function verifySignature(req) {
  const headerSig = String(req.get('X-Signature') || '').trim();
  if (!headerSig) return false;
  const raw = typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body || {});
  const expected = signPayload(raw);
  const a = Buffer.from(headerSig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function sanitizeInboxItem(item) {
  return {
    ref: item.ref,
    maskedPhone: item.maskedPhone,
    requestedAt: item.requestedAt,
    receivedAt: item.receivedAt,
    status: item.status,
    decision: item.decision,
    reason: item.reason,
    decidedAt: item.decidedAt,
  };
}

function removeFromLoanLeads(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '').slice(-10);
  const people = readPeopleFile();
  let modified = false;
  for (const person of people) {
    if (person.phone === digits && Array.isArray(person.sites) && person.sites.includes('loan-leads')) {
      person.sites = person.sites.filter((slug) => slug !== 'loan-leads');
      modified = true;
    }
  }
  if (modified) {
    writePeopleFile(people);
    if (!state.removedPhones.includes(digits)) {
      state.removedPhones.push(digits);
    }
  }
  return modified;
}

export function createPartnerRouter() {
  const router = express.Router();

  // Polished dark UI matching main app design tokens
  router.get('/', (_req, res) => {
    res.type('html').send(renderPartnerConsoleHtml());
  });

  // Receive signed notification from ExposureGuard server
  router.post('/api/inbox', (req, res) => {
    if (!verifySignature(req)) {
      return res.status(401).json({ ok: false, error: 'Invalid HMAC signature' });
    }

    const { ref, phone, callbackUrl, requestedAt } = req.body || {};
    const cleanRef = String(ref || '').trim();
    const digits = String(phone || '').replace(/\D/g, '').slice(-10);

    if (!/^ER-\d+$/.test(cleanRef) || !/^\d{10}$/.test(digits)) {
      return res.status(400).json({ ok: false, error: 'Invalid ref or 10-digit phone' });
    }

    const existing = state.inbox.find((item) => item.ref === cleanRef);
    if (existing) {
      return res.status(200).json({ ok: true, item: sanitizeInboxItem(existing), duplicate: true });
    }

    const item = {
      ref: cleanRef,
      phone: digits, // internal only; stripped from GET /api/inbox
      maskedPhone: maskPhone(digits),
      callbackUrl: callbackUrl || DEFAULT_CALLBACK_URL,
      requestedAt: requestedAt || new Date().toISOString(),
      receivedAt: new Date().toISOString(),
      status: 'unread',
      decision: null,
      reason: null,
      decidedAt: null,
    };

    state.inbox.unshift(item);
    saveState();

    return res.status(201).json({ ok: true, item: sanitizeInboxItem(item) });
  });

  // List inbox notifications (masked phone only)
  router.get('/api/inbox', (_req, res) => {
    const unreadCount = state.inbox.filter((item) => item.status === 'unread').length;
    res.json({
      ok: true,
      unreadCount,
      items: state.inbox.map(sanitizeInboxItem),
    });
  });

  // Partner DPO approves or rejects a notification, then sends signed webhook callback
  router.post('/api/inbox/:ref/decision', async (req, res) => {
    const ref = String(req.params.ref || '').trim();
    const { decision, reason } = req.body || {};

    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ ok: false, error: 'decision must be approved or rejected' });
    }
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    if (decision === 'rejected' && !cleanReason) {
      return res.status(400).json({ ok: false, error: 'A rejection reason is required' });
    }

    const item = state.inbox.find((entry) => entry.ref === ref);
    if (!item) {
      return res.status(404).json({ ok: false, error: `Notification ${ref} not found` });
    }

    // Idempotent if already decided
    if (item.decision) {
      return res.json({
        ok: true,
        alreadyDecided: true,
        item: sanitizeInboxItem(item),
      });
    }

    let listingRemoved = false;
    if (decision === 'approved') {
      listingRemoved = removeFromLoanLeads(item.phone);
    }

    item.decision = decision;
    item.status = 'decided';
    item.reason = decision === 'rejected' ? cleanReason : null;
    item.decidedAt = new Date().toISOString();
    saveState();

    // Notify ExposureGuard webhook
    const webhookPayload = JSON.stringify({
      ref: item.ref,
      decision: item.decision,
      reason: item.reason || undefined,
    });
    const sig = signPayload(webhookPayload);

    let webhookStatus = null;
    let webhookError = null;
    try {
      const cbRes = await fetch(item.callbackUrl || DEFAULT_CALLBACK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Signature': sig,
        },
        body: webhookPayload,
        signal: AbortSignal.timeout(4000),
      });
      webhookStatus = cbRes.status;
    } catch (err) {
      webhookError = err.message;
    }

    return res.json({
      ok: true,
      listingRemoved,
      webhookStatus,
      webhookError,
      item: sanitizeInboxItem(item),
    });
  });

  // Restore removed loan-leads entries into people.json and clear partner inbox
  router.post('/api/reset', (_req, res) => {
    const people = readPeopleFile();
    if (state.removedPhones.length > 0) {
      let restored = false;
      for (const person of people) {
        if (
          state.removedPhones.includes(person.phone) &&
          Array.isArray(person.sites) &&
          !person.sites.includes('loan-leads')
        ) {
          person.sites.push('loan-leads');
          restored = true;
        }
      }
      if (restored) {
        writePeopleFile(people);
      }
    }
    state = {
      inbox: [],
      removedPhones: [],
    };
    saveState();
    res.json({
      ok: true,
      peopleCount: people.length,
      inboxCount: 0,
    });
  });

  return router;
}

function renderPartnerConsoleHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LoanLeadsHub · Partner Privacy Console</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Sora:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #F6F8FC;
      --surface: #FFFFFF;
      --surface-2: #F1F4F9;
      --line: #E3E8F0;
      --text: #0F172A;
      --muted: #5B677A;
      --primary: #2F5BFF;
      --primary-soft: #EAF0FF;
      --success: #027A48;
      --success-soft: #E7F6EE;
      --warn: #B54708;
      --warn-soft: #FFF4E5;
      --danger: #C92519;
      --danger-soft: #FDECEA;
      --shadow-sm: 0 1px 2px rgba(15,23,42,0.06), 0 1px 3px rgba(15,23,42,0.06);
    }
    * { box-sizing: border-box; }
    :focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    body {
      margin: 0;
      min-height: 100dvh;
      background: var(--bg);
      color: var(--text);
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 16px;
      line-height: 1.5;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      background: var(--surface);
      border-bottom: 1px solid var(--line);
    }
    .nav {
      max-width: 1040px;
      margin: 0 auto;
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-mark {
      width: 38px; height: 38px; border-radius: 10px;
      background: #FFF4E5;
      border: 1px solid #F6D09B;
      color: #B54708;
      display: grid; place-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700; font-size: 13px;
    }
    .brand h1 {
      margin: 0; font-family: 'Sora', sans-serif;
      font-size: 18px; letter-spacing: -0.01em; color: var(--text);
    }
    .sub-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; color: var(--muted);
      letter-spacing: 0.06em; text-transform: uppercase;
    }
    .actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .bell-pill {
      position: relative;
      display: inline-flex; align-items: center; gap: 8px;
      min-height: 44px;
      padding: 8px 14px; border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--line);
      font-size: 13px; font-weight: 500; color: var(--text);
    }
    .badge {
      min-width: 22px; height: 22px; padding: 0 6px;
      border-radius: 999px;
      display: inline-grid; place-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; font-weight: 600;
      background: #E2E8F0; color: #334155;
    }
    .badge.unread { background: var(--primary); color: #FFFFFF; }
    .btn {
      border: 1px solid var(--line);
      background: var(--surface);
      color: var(--text);
      border-radius: 999px;
      min-height: 44px;
      padding: 9px 18px;
      font-size: 13px; font-weight: 500;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease;
    }
    .btn:hover { background: var(--surface-2); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: var(--success); color: #FFFFFF; border-color: transparent; font-weight: 600;
    }
    .btn-primary:hover { background: #02633B; }
    .btn-danger {
      border-color: var(--danger);
      color: var(--danger);
      background: var(--surface);
      font-weight: 600;
    }
    .btn-danger:hover { background: var(--danger-soft); }
    main { max-width: 1040px; margin: 0 auto; padding: 28px 20px 56px; }
    .hero { margin-bottom: 24px; }
    .eyebrow {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase;
      color: var(--warn); margin: 0 0 8px; font-weight: 600;
    }
    .hero h2 {
      margin: 0 0 8px;
      font-family: 'Sora', sans-serif;
      font-size: clamp(1.5rem, 4vw, 2rem); letter-spacing: -0.02em; color: var(--text);
    }
    .hero p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.6; max-width: 720px; }
    .list { display: grid; gap: 14px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 20px;
      box-shadow: var(--shadow-sm);
      animation: cardIn 0.25s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }
    @keyframes cardIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .card-top {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    }
    .meta-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
    .ref-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px; font-weight: 600; color: var(--primary);
      padding: 3px 9px; border-radius: 6px;
      background: var(--primary-soft);
      border: 1px solid #D0DFFF;
    }
    .status-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em;
      padding: 3px 10px; border-radius: 999px;
    }
    .status-unread { color: var(--warn); background: var(--warn-soft); }
    .status-approved { color: var(--success); background: var(--success-soft); }
    .status-rejected { color: var(--danger); background: var(--danger-soft); }
    .phone { font-family: 'JetBrains Mono', monospace; font-size: 18px; font-weight: 600; margin: 4px 0; color: var(--text); }
    .time { font-size: 13px; color: var(--muted); }
    .decision-box {
      margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    select {
      background: var(--surface); color: var(--text);
      border: 1px solid var(--line); border-radius: 10px;
      min-height: 44px; padding: 8px 12px; font-size: 13px; max-width: 100%;
    }
    .empty {
      text-align: center; padding: 52px 24px;
      background: var(--surface);
      border: 1px dashed var(--line); border-radius: 14px;
      box-shadow: var(--shadow-sm);
    }
    .toast {
      margin-bottom: 18px; padding: 12px 16px; border-radius: 12px;
      background: var(--success-soft);
      border: 1px solid #A7E3C6;
      color: var(--success); font-size: 13px; font-weight: 500; display: none;
    }
    .toast.show { display: block; }
    @media (prefers-reduced-motion: reduce) {
      .card { animation: none; }
    }
  </style>
</head>
<body>
  <header>
    <div class="nav">
      <div class="brand">
        <div class="brand-mark">LH</div>
        <div>
          <h1>LoanLeadsHub · Partner Console</h1>
          <div class="sub-tag">Simulated Data Protection Officer Desk · Port 5001</div>
        </div>
      </div>
      <div class="actions">
        <div class="bell-pill" aria-live="polite">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <span>Inbox</span>
          <span id="unreadBadge" class="badge">0</span>
        </div>
        <button id="resetBtn" class="btn" type="button">Reset demo data</button>
      </div>
    </div>
  </header>

  <main>
    <section class="hero">
      <p class="eyebrow">Third-party webhook simulation</p>
      <h2>Incoming Erasure Notifications</h2>
      <p>
        When a user authorises removal on <strong>LoanLeadsHub</strong>, ExposureGuard sends a signed HMAC-SHA256 notification here instead of an email.
        Approving removes the phone number from LoanLeadsHub's directory and fires a signed callback to ExposureGuard.
      </p>
    </section>

    <div id="toast" class="toast" role="status" aria-live="polite"></div>
    <div id="inboxList" class="list"></div>
  </main>

  <script>
    const REASONS = [
      'Active legal / statutory retention requirement',
      'Pending dispute or verification mismatch',
      'Third-party syndicated cache (out of scope)'
    ];
    let pendingConfirm = null; // { ref, mode: 'approve' | 'reject' }
    let latestItems = [];

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      setTimeout(() => el.classList.remove('show'), 4500);
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));
    }

    function render() {
      const container = document.getElementById('inboxList');
      if (!latestItems.length) {
        container.innerHTML =
          '<div class="empty">' +
            '<p style="margin:0 0 6px;font-weight:600;">No removal notices in inbox</p>' +
            '<p style="margin:0;color:var(--muted);font-size:13px;">Authorise removal on a LoanLeadsHub finding in ExposureGuard to see it appear within ~2 seconds.</p>' +
          '</div>';
        return;
      }

      container.innerHTML = latestItems.map((item) => {
        const badgeClass = item.decision === 'approved'
          ? 'status-approved'
          : item.decision === 'rejected'
          ? 'status-rejected'
          : 'status-unread';
        const statusText = item.decision ? item.decision : 'unread';
        const isConfirming = pendingConfirm && pendingConfirm.ref === item.ref;

        let controls = '';
        if (item.decision) {
          controls = '<div class="time">' +
            (item.decision === 'approved'
              ? 'Removed from LoanLeadsHub directory · Webhook notified'
              : 'Rejected: ' + escapeHtml(item.reason || '')) +
            '</div>';
        } else if (isConfirming && pendingConfirm.mode === 'approve') {
          controls =
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span style="font-size:13px;color:var(--success);font-weight:500;">Delete listing & notify ExposureGuard?</span>' +
              '<button class="btn btn-primary" onclick="submitDecision(\\'' + escapeHtml(item.ref) + '\\', \\'approved\\')">Confirm approve</button>' +
              '<button class="btn" onclick="cancelConfirm()">Cancel</button>' +
            '</div>';
        } else if (isConfirming && pendingConfirm.mode === 'reject') {
          const opts = REASONS.map((r) => '<option value="' + escapeHtml(r) + '">' + escapeHtml(r) + '</option>').join('');
          controls =
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;">' +
              '<select id="reason-' + escapeHtml(item.ref) + '">' + opts + '</select>' +
              '<button class="btn btn-danger" onclick="submitDecision(\\'' + escapeHtml(item.ref) + '\\', \\'rejected\\')">Confirm reject</button>' +
              '<button class="btn" onclick="cancelConfirm()">Cancel</button>' +
            '</div>';
        } else {
          controls =
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<button class="btn btn-primary" onclick="startConfirm(\\'' + escapeHtml(item.ref) + '\\', \\'approve\\')">Approve removal</button>' +
              '<button class="btn btn-danger" onclick="startConfirm(\\'' + escapeHtml(item.ref) + '\\', \\'reject\\')">Reject</button>' +
            '</div>';
        }

        return (
          '<article class="card">' +
            '<div class="card-top">' +
              '<div>' +
                '<div class="meta-row">' +
                  '<span class="ref-chip">' + escapeHtml(item.ref) + '</span>' +
                  '<span class="status-pill ' + badgeClass + '">' + escapeHtml(statusText) + '</span>' +
                '</div>' +
                '<div class="phone">' + escapeHtml(item.maskedPhone) + '</div>' +
                '<div class="time">Received ' + new Date(item.receivedAt).toLocaleString() + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="decision-box">' + controls + '</div>' +
          '</article>'
        );
      }).join('');
    }

    window.startConfirm = function(ref, mode) {
      pendingConfirm = { ref, mode };
      render();
    };

    window.cancelConfirm = function() {
      pendingConfirm = null;
      render();
    };

    window.submitDecision = async function(ref, decision) {
      let reason = '';
      if (decision === 'rejected') {
        const sel = document.getElementById('reason-' + ref);
        reason = sel ? sel.value : REASONS[0];
      }
      const res = await fetch('/partner/api/inbox/' + encodeURIComponent(ref) + '/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason }),
      });
      const data = await res.json();
      pendingConfirm = null;
      if (!res.ok) {
        showToast(data.error || 'Decision failed');
        return;
      }
      showToast(ref + ' ' + decision + (data.webhookStatus ? ' (webhook HTTP ' + data.webhookStatus + ')' : ''));
      await refreshInbox();
    };

    async function refreshInbox() {
      // Do not overwrite active confirmation UI mid-selection unless item changed
      const res = await fetch('/partner/api/inbox');
      const data = await res.json();
      if (!data.ok) return;
      const badge = document.getElementById('unreadBadge');
      badge.textContent = String(data.unreadCount || 0);
      badge.className = 'badge' + (data.unreadCount > 0 ? ' unread' : '');
      latestItems = data.items || [];
      render();
    }

    document.getElementById('resetBtn').addEventListener('click', async () => {
      const res = await fetch('/partner/api/reset', { method: 'POST' });
      if (res.ok) {
        pendingConfirm = null;
        showToast('Demo listings and partner inbox restored.');
        await refreshInbox();
      }
    });

    refreshInbox();
    setInterval(refreshInbox, 2000);
  </script>
</body>
</html>`;
}
