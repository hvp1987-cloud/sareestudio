exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'API key not configured on server.' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body.' }) };
  }

  const { base64, mediaType } = body;
  if (!base64 || !mediaType) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing base64 or mediaType.' }) };
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 400,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 }
            },
            {
              type: 'text',
              text: `You are an expert in Indian textiles. Look at this saree image carefully and produce a hyper-specific garment description optimised for AI video generation text prompts. Cover every visible detail:
- Primary colour(s) of the body fabric
- Fabric type/texture (silk, cotton, georgette, chanderi etc — infer from sheen and drape)
- Border: width, colour, pattern, motifs (temple, geometric, floral etc)
- Body patterns/butis: size, density, placement, motifs
- Pallu: colour, pattern, motifs
- Zari/embroidery: colour (gold, silver, copper), density, style
- Any contrast colours in threadwork
- Overall style feel (bridal, festive, casual, classical)

Return ONLY one flowing paragraph of 80–120 words. No bullet points, no preamble, no title. Be extremely specific with colours and motifs. Ready to paste directly into a video AI prompt.`
            }
          ]
        }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: data?.error?.message || 'Anthropic API error.' })
      };
    }

    const description = data?.content?.[0]?.text?.trim();
    if (!description) {
      return { statusCode: 500, body: JSON.stringify({ error: 'No description returned.' }) };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    };

  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Unknown server error.' })
    };
  }
};
