// Vercel Serverless Function: GET /api/sheet?u=<url google sheets>
// Meneruskan permintaan ke Google Sheets dari server sehingga tidak kena CORS.
// Hanya ID spreadsheet yang diizinkan yang bisa diakses (bukan open proxy).
const DEFAULT_ID = '1u0pUMVyJa43ZoUCYSGi6Skyx1ew3qhqsyTV7H_1EF5k';
const ALLOWED = (process.env.ALLOWED_SHEET_IDS || DEFAULT_ID).split(',').map(s => s.trim()).filter(Boolean);

module.exports = async (req, res) => {
  try {
    const raw = String(req.query.u || '');
    let url;
    try { url = new URL(raw); } catch { return res.status(400).send('URL tidak valid'); }

    const m = url.pathname.match(/^\/spreadsheets\/d\/([\w-]+)\/(export|gviz\/tq)$/);
    if (url.protocol !== 'https:' || url.hostname !== 'docs.google.com' || !m) {
      return res.status(400).send('Hanya endpoint export/gviz Google Sheets yang diizinkan');
    }
    if (!ALLOWED.includes(m[1])) return res.status(403).send(`Spreadsheet ID tidak diizinkan: ${m[1]}`);

    const upstream = await fetch(url.toString(), { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (CRO-Dashboard)' } });
    const body = await upstream.text();
    if (!upstream.ok) return res.status(502).send(`Google HTTP ${upstream.status} (cek: sheet dibagikan "Anyone with the link" dan nama tab benar)`);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(upstream.status).send(body);
  } catch (err) {
    return res.status(502).send('Gagal mengambil data: ' + (err && err.message ? err.message : 'unknown'));
  }
};
