exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Falta GEMINI_API_KEY en Netlify' }) };
  }
  const body = JSON.parse(event.body || '{}');
  const host = 'generativelanguage' + '.googleapis.com';
  const modelos = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
  let ultimoData = { error: { message: 'Sin respuesta del modelo' } };
  let ultimoStatus = 500;

  for (const modelo of modelos) {
    for (let intento = 0; intento < 2; intento++) {
      try {
        const url = 'https://' + host + '/v1beta/models/' + modelo + ':generateContent?key=' + encodeURIComponent(apiKey);
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await resp.json();
        if (resp.ok && data && data.candidates && data.candidates.length > 0) {
          return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
        }
        ultimoStatus = resp.status;
        ultimoData = data;
        if (resp.status !== 503 && resp.status !== 429) break;
        await new Promise((r) => setTimeout(r, 900));
      } catch (err) {
        ultimoData = { error: { message: err.message || 'Error de red' } };
      }
    }
  }
  return { statusCode: ultimoStatus, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ultimoData) };
};