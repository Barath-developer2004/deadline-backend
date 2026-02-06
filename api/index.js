export const config = {
  runtime: 'edge', // This makes it fast and cheap
};

export default async function handler(request) {
  // 1. Handle CORS (Allow your extension to talk to this server)
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  try {
    // 2. Get the email text from the request
    const { emailText } = await request.json();
    
    // 3. Get the API Key from Vercel's secure vault (Environment Variables)
    const API_KEY = process.env.GEMINI_API_KEY;

    if (!API_KEY) {
      return new Response(JSON.stringify({ error: 'Server misconfigured' }), { status: 500 });
    }

    // 4. Call Google Gemini
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
    
    const prompt = `
      Analyze this email text and find any tasks with deadlines.
      Current Date: ${new Date().toDateString()}.
      Rules: Return ONLY a JSON array. Format: [{"task": "Short Title", "date": "YYYYMMDD", "time": "HHMM"}]. If no task, return [].
      Email: "${emailText}"
    `;

    const geminiResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await geminiResponse.json();
    
    // 5. Send the result back to the extension
    return new Response(JSON.stringify(data), {
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*' // Crucial for extensions
      },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500,
      headers: { 'Access-Control-Allow-Origin': '*' }
    });
  }
}
