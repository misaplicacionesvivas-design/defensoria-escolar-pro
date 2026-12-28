exports.handler = async (event) => {
if (event.httpMethod !== 'POST') {
return { statusCode: 405, body: 'Method Not Allowed' };
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
return {
statusCode: 500,
body: JSON.stringify({ error: 'Falta GEMINI_API_KEY en Netlify' }),
};
}

try {const body = JSON.parse(event.body || '{}');  
const host = 'generativelanguage.googleapis.com';
const path = '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=';
const url = 'https://' + host + path + encodeURIComponent(apiKey);  
const resp = await fetch(url, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(body),
});

const data = await resp.json();
return {
statusCode: resp.status,
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(data),
};
} catch (err) {
return {
statusCode: 500,
body: JSON.stringify({ error: err.message || 'Error interno' }),
};
}
}; 