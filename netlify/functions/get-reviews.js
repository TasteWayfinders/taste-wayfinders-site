// netlify/functions/get-reviews.js
// Returns APPROVED reviews only, with first name only, for public display.
exports.handler = async () => {
  const out = (code, obj) => ({ statusCode: code, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' }, body: JSON.stringify(obj) });
  const baseId = process.env.AIRTABLE_BASE_ID;
  const token = process.env.AIRTABLE_TOKEN;
  if (!baseId || !token) return out(200, { reviews: [] });
  const url = 'https://api.airtable.com/v0/' + baseId + '/' + encodeURIComponent('Reviews') +
    '?maxRecords=12&filterByFormula=' + encodeURIComponent("{status}='Approved'") + '&sort%5B0%5D%5Bfield%5D=submitted_at&sort%5B0%5D%5Bdirection%5D=desc';
  try {
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) return out(200, { reviews: [] });
    const j = await res.json();
    const reviews = (j.records || []).map(r => {
      const f = r.fields || {};
      const first = String(f.name || '').trim().split(/\s+/)[0] || 'Client';
      return { name: first, service: f.service || '', rating: Math.max(1, Math.min(5, parseInt(f.rating, 10) || 5)), comment: String(f.comment || '') };
    }).filter(r => r.comment);
    return out(200, { reviews });
  } catch (e) { return out(200, { reviews: [] }); }
};
