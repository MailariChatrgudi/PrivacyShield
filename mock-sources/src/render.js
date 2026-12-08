// mock-sources/src/render.js
// HTML template-literal renderers for the 8 fake public listing websites.
// Escapes all dynamic values with esc() to prevent HTML injection.

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layoutHtml({ title, accent = '#5CC8FF', allSites = [], bodyHtml }) {
  const navLinks = allSites
    .map(
      (s) =>
        `<a href="/site/${esc(s.slug)}" style="color:#94a3b8;text-decoration:none;font-size:13px;padding:4px 8px;border-radius:6px;">${esc(s.name)}</a>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #0b0e14;
      color: #e2e8f0;
      line-height: 1.5;
    }
    .topbar {
      background: #111622;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      padding: 12px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .container { max-width: 900px; margin: 40px auto; padding: 0 20px; }
    .hero {
      background: #131926;
      border: 1px solid rgba(255,255,255,0.08);
      border-top: 3px solid ${esc(accent)};
      border-radius: 14px;
      padding: 28px;
      margin-bottom: 24px;
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(255,255,255,0.07);
      color: ${esc(accent)};
      margin-bottom: 10px;
    }
    h1 { margin: 0 0 8px; font-size: 28px; }
    .muted { color: #94a3b8; font-size: 14px; }
    .search-box {
      display: flex;
      gap: 10px;
      margin-top: 20px;
      flex-wrap: wrap;
    }
    input[type="text"] {
      flex: 1;
      min-width: 220px;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.14);
      background: #0b0e14;
      color: #f8fafc;
      font-size: 15px;
    }
    button {
      padding: 11px 20px;
      border-radius: 10px;
      border: none;
      background: ${esc(accent)};
      color: #07080c;
      font-weight: 600;
      cursor: pointer;
      font-size: 14px;
    }
    .listing-card {
      background: #131926;
      border: 1px solid rgba(255,255,255,0.09);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 14px;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
    }
    .listing-card .name { font-weight: 600; font-size: 17px; color: #f8fafc; }
    .listing-card .phone { font-family: ui-monospace, monospace; color: ${esc(accent)}; font-size: 15px; }
    .listing-card .city { color: #94a3b8; font-size: 13px; }
    .no-results {
      background: #131926;
      border: 1px dashed rgba(255,255,255,0.14);
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      color: #94a3b8;
    }
    footer {
      max-width: 900px;
      margin: 48px auto 24px;
      padding: 16px 20px 0;
      border-top: 1px solid rgba(255,255,255,0.08);
      color: #64748b;
      font-size: 12px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <strong style="font-size:14px;color:#e2e8f0;">Mock Internet · Demo Sources</strong>
    <nav>${navLinks}</nav>
  </header>
  <main class="container">
    ${bodyHtml}
  </main>
  <footer>
    <span>Fictional Mock Listing Website · Academic Project Demo</span>
    <span>All phone numbers (90000000xx) and .test emails are synthetic</span>
  </footer>
</body>
</html>`;
}

/** Styled landing page for one fake listing site: GET /site/:slug */
export function renderSiteHome(site, totalEntries, allSites) {
  const contactInfo = site.contactEmail
    ? `Removal requests: <code>${esc(site.contactEmail)}</code>`
    : 'Removal contact: <em>None published (unmoderated source)</em>';

  const bodyHtml = `
    <section class="hero">
      <span class="badge">${esc(site.category)}</span>
      <h1>${esc(site.name)}</h1>
      <p class="muted">${esc(site.tagline)}</p>
      <p class="muted" style="margin-top:8px;">
        Indexed records: <strong>${esc(totalEntries)}</strong> · ${contactInfo}
      </p>

      <form class="search-box" action="/site/${esc(site.slug)}/directory" method="get">
        <input
          type="text"
          name="phone"
          placeholder="Enter 10-digit fictional phone (e.g. 9000000001)"
          pattern="\\d{10}"
          required
        />
        <button type="submit">Search Directory</button>
      </form>
      <p class="muted" style="margin-top:12px;font-size:12px;">
        Quick test:
        <a href="/site/${esc(site.slug)}/directory?phone=9000000001" style="color:${esc(site.accent)};">9000000001 (Demo A)</a> ·
        <a href="/site/${esc(site.slug)}/directory?phone=9000000002" style="color:${esc(site.accent)};">9000000002 (Demo B)</a> ·
        <a href="/site/${esc(site.slug)}/directory?phone=9000000003" style="color:${esc(site.accent)};">9000000003 (Demo C)</a>
      </p>
    </section>
  `;

  return layoutHtml({
    title: `${site.name} – Mock Directory`,
    accent: site.accent,
    allSites,
    bodyHtml,
  });
}

/** Directory search HTML results: GET /site/:slug/directory?phone=... */
export function renderDirectory(site, phone, matches, allSites) {
  const cardsHtml =
    matches.length > 0
      ? matches
          .map(
            (person) => `
      <article class="listing-card" data-id="${esc(person.id)}">
        <div>
          <div class="name">${esc(person.name)}</div>
          <div class="city">${esc(person.city)} · Listed on ${esc(site.name)}</div>
        </div>
        <div class="phone">${esc(person.phone)}</div>
      </article>`
          )
          .join('\n')
      : `<p class="no-results">No public listings found on ${esc(site.name)} for <code>${esc(phone)}</code>.</p>`;

  const bodyHtml = `
    <section class="hero">
      <span class="badge">${esc(site.name)} · Directory Search</span>
      <h1>Search results for ${esc(phone)}</h1>
      <p class="muted">
        Found <strong>${esc(matches.length)}</strong> record(s).
        <a href="/site/${esc(site.slug)}" style="color:${esc(site.accent)};">Back to ${esc(site.name)} home</a>
      </p>
    </section>
    <section aria-label="Search results">
      ${cardsHtml}
    </section>
  `;

  return layoutHtml({
    title: `Results on ${site.name}`,
    accent: site.accent,
    allSites,
    bodyHtml,
  });
}

/** Styled 404 page for unknown site slug */
export function renderNotFound(slug, allSites) {
  const bodyHtml = `
    <section class="hero">
      <span class="badge">404 · Not Found</span>
      <h1>Unknown mock site: ${esc(slug)}</h1>
      <p class="muted">Choose one of the available mock sites from the header bar.</p>
    </section>
  `;
  return layoutHtml({
    title: 'Site Not Found – Mock Sources',
    allSites,
    bodyHtml,
  });
}
