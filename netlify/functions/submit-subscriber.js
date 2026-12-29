// netlify/functions/submit-subscriber.js
// Saves a website email sign-up into the "Subscribers" Airtable table.
exports.handler = async (event) => {
  const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });
  let data;
  try { data = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Invalid request.' }); }
  if (data.website) return json(200, { ok: true }); // honeypot: bots fill this
  const email = String(data.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json(400, { error: 'Please enter a valid email address.' });
  const baseId = process.env.AIRTABLE_BASE_ID;
  const token = process.env.AIRTABLE_TOKEN;
  if (!baseId || !token) return json(500, { error: 'Server is not configured yet.' });
  const url = 'https://api.airtable.com/v0/' + baseId + '/' + encodeURIComponent('Subscribers');
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  try {
    const formula = "LOWER({email})='" + email.replace(/'/g, "\\'") + "'";
    const chk = await fetch(url + '?maxRecords=1&filterByFormula=' + encodeURIComponent(formula), { headers });
    if (chk.ok) {
      const found = await chk.json();
      if (found.records && found.records.length) return json(200, { ok: true, existing: true });
    }
    const fields = {
      email: email,
      source: String(data.source || 'website').slice(0, 100),
      status: 'Subscribed',
      subscribed_at: new Date().toISOString(),
    };
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ records: [{ fields }], typecast: true }) });
    const out = await res.json();
    if (!res.ok) return json(res.status, { error: 'Could not save your sign-up. Please try again.' });
    return json(200, { ok: true });
  } catch (err) {
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
