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
const INITIAL_PEOPLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'people.json'), 'utf8'));
// Store runtime JSON in OS temp dir so `node --watch` on mock-sources never restarts on state writes
const STATE_FILE = path.join(os.tmpdir(), 'exposureguard-partner-state.json');

const PARTNER_SECRET =
  process.env.PARTNER_WEBHOOK_SECRET || 'dev_partner_webhook_secret_exposureguard';
const DEFAULT_CALLBACK_URL = 'http://localhost:5000/api/v1/webhooks/partner-decision';

function clonePeople() {
  return JSON.parse(JSON.stringify(INITIAL_PEOPLE));
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (Array.isArray(parsed.people) && Array.isArray(parsed.inbox)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to pristine seed copy if state file is corrupt
  }
  return { people: clonePeople(), inbox: [] };
}

let state = loadState();

function saveState() {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export function getRuntimePeople() {
  return state.people;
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
  let modified = false;
  for (const person of state.people) {
    if (person.phone === digits && Array.isArray(person.sites) && person.sites.includes('loan-leads')) {
      person.sites = person.sites.filter((slug) => slug !== 'loan-leads');
      modified = true;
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

  // Restore pristine mock listings and clear partner inbox
  router.post('/api/reset', (_req, res) => {
    state = {
      people: clonePeople(),
      inbox: [],
    };
    saveState();
    res.json({
      ok: true,
      peopleCount: state.people.length,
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
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Syne:wght@700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #07080C;
      --bg-raised: #0F1219;
      --bg-card: #141824;
      --text: #F2F4F8;
      --muted: #9AA3B5;
      --line: rgba(255,255,255,0.10);
      --signal: #7CF5C8;
      --signal-2: #5CC8FF;
      --warn: #FFC857;
      --alert: #F87171;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background:
        radial-gradient(60% 45% at 85% 0%, rgba(92,200,255,0.08), transparent 70%),
        radial-gradient(50% 40% at 15% 0%, rgba(124,245,200,0.06), transparent 70%),
        var(--bg);
      color: var(--text);
      font-family: 'Inter', system-ui, sans-serif;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      backdrop-filter: blur(12px);
      background: rgba(7,8,12,0.82);
      border-bottom: 1px solid var(--line);
    }
    .nav {
      max-width: 960px;
      margin: 0 auto;
      padding: 16px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-mark {
      width: 34px; height: 34px; border-radius: 10px;
      background: rgba(255,200,87,0.14);
      border: 1px solid rgba(255,200,87,0.35);
      color: var(--warn);
      display: grid; place-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 600; font-size: 13px;
    }
    .brand h1 {
      margin: 0; font-family: 'Syne', sans-serif;
      font-size: 18px; letter-spacing: -0.01em;
    }
    .sub-tag {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; color: var(--muted);
      letter-spacing: 0.08em; text-transform: uppercase;
    }
    .actions { display: flex; align-items: center; gap: 12px; }
    .bell-pill {
      position: relative;
      display: inline-flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 999px;
      background: var(--bg-raised);
      border: 1px solid var(--line);
      font-size: 13px; color: var(--text);
    }
    .badge {
      min-width: 22px; height: 22px; padding: 0 6px;
      border-radius: 999px;
      display: inline-grid; place-items: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; font-weight: 600;
      background: rgba(154,163,181,0.16); color: var(--muted);
    }
    .badge.unread { background: var(--signal); color: #07080C; }
    .btn {
      border: 1px solid var(--line);
      background: var(--bg-raised);
      color: var(--text);
      border-radius: 999px;
      padding: 8px 16px;
      font-size: 13px; font-weight: 500;
      cursor: pointer;
      transition: border-color 0.15s ease, transform 0.15s ease, background 0.15s ease;
    }
    .btn:hover { border-color: rgba(255,255,255,0.28); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: var(--signal); color: #07080C; border-color: transparent; font-weight: 600;
    }
    .btn-primary:hover { filter: brightness(0.95); }
    .btn-danger {
      border-color: rgba(248,113,113,0.45);
      color: var(--alert);
      background: rgba(248,113,113,0.08);
    }
    main { max-width: 960px; margin: 0 auto; padding: 36px 24px 64px; }
    .hero { margin-bottom: 28px; }
    .eyebrow {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase;
      color: var(--signal); margin: 0 0 8px;
    }
    .hero h2 {
      margin: 0 0 8px;
      font-family: 'Syne', sans-serif;
      font-size: 30px; letter-spacing: -0.02em;
    }
    .hero p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.6; }
    .list { display: grid; gap: 14px; }
    .card {
      background: var(--bg-card);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 20px;
      animation: cardIn 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }
    @keyframes cardIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .card-top {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    }
    .meta-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
    .ref-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px; color: var(--signal-2);
      padding: 3px 9px; border-radius: 6px;
      background: rgba(92,200,255,0.10);
      border: 1px solid rgba(92,200,255,0.28);
    }
    .status-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;
      padding: 3px 10px; border-radius: 999px;
      border: 1px solid var(--line);
    }
    .status-unread { color: var(--warn); background: rgba(255,200,87,0.12); border-color: rgba(255,200,87,0.3); }
    .status-approved { color: var(--signal); background: rgba(124,245,200,0.12); border-color: rgba(124,245,200,0.3); }
    .status-rejected { color: var(--alert); background: rgba(248,113,113,0.12); border-color: rgba(248,113,113,0.3); }
    .phone { font-family: 'JetBrains Mono', monospace; font-size: 18px; font-weight: 600; margin: 4px 0; }
    .time { font-size: 12px; color: var(--muted); }
    .decision-box {
      margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    select {
      background: var(--bg); color: var(--text);
      border: 1px solid var(--line); border-radius: 10px;
      padding: 8px 12px; font-size: 13px; max-width: 100%;
    }
    .empty {
      text-align: center; padding: 56px 24px;
      background: var(--bg-raised);
      border: 1px dashed var(--line); border-radius: 16px;
    }
    .toast {
      margin-bottom: 18px; padding: 12px 16px; border-radius: 12px;
      background: rgba(124,245,200,0.10);
      border: 1px solid rgba(124,245,200,0.28);
      color: var(--signal); font-size: 13px; display: none;
    }
    .toast.show { display: block; }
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

    <div id="toast" class="toast" role="status"></div>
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
              '<span style="font-size:13px;color:var(--signal);">Delete listing & notify ExposureGuard?</span>' +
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
