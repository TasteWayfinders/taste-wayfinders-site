// netlify/functions/submit-review.js
// Saves a client review into the "Reviews" Airtable table with status "Pending".
exports.handler = async (event) => {
  const json = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Invalid request.' }); }
  if (d.website) return json(200, { ok: true }); // honeypot
  const name = String(d.name || '').trim().slice(0, 120);
  const service = String(d.service || '').trim().slice(0, 120);
  const comment = String(d.comment || '').trim().slice(0, 1500);
  const rating = parseInt(d.rating, 10);
  if (name.length < 2) return json(400, { error: 'Please enter your name.' });
  if (!(rating >= 1 && rating <= 5)) return json(400, { error: 'Please choose a star rating.' });
  if (comment.length < 10) return json(400, { error: 'Please write a short comment (at least 10 characters).' });
  if (!d.consent) return json(400, { error: 'Please tick the box to allow us to show your review.' });
  const baseId = process.env.AIRTABLE_BASE_ID;
  const token = process.env.AIRTABLE_TOKEN;
  if (!baseId || !token) return json(500, { error: 'Server is not configured yet.' });
  const url = 'https://api.airtable.com/v0/' + baseId + '/' + encodeURIComponent('Reviews');
  try {
    const fields = { name, service, rating, comment, consent: 'Yes', status: 'Pending', submitted_at: new Date().toISOString() };
    const res = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ records: [{ fields }], typecast: true }) });
    if (!res.ok) return json(res.status, { error: 'Could not save your review. Please try again.' });
    return json(200, { ok: true });
  } catch (err) {
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};
