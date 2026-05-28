import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const { text } = await req.json()

    if (!text) {
      return NextResponse.json(
        { error: 'Missing rule text' },
        { status: 400 }
      )
    }

    const apiKey = process.env.DEEPSEEK_API_KEY

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Missing DEEPSEEK_API_KEY' },
        { status: 500 }
      )
    }

    const prompt = `
You are a professional exhibition project rule-reading agent for cross-border MICE projects.

Read the following official exhibitor manual / venue rule / service kit text.

Extract practical project execution rules for:
- deadlines
- booth height
- rigging / hanging sign
- EAC / labor
- shipping / material handling
- cost-related items
- risk flags
- project manager notes

Important:
- Do not copy long original paragraphs.
- Summarize in your own words.
- If information is not found, return an empty array.
- Output valid JSON only.

Return this exact JSON structure:

{
  "summary": "",
  "deadlines": [],
  "boothHeight": [],
  "rigging": [],
  "eac": [],
  "shipping": [],
  "costRelated": [],
  "riskFlags": [],
  "projectNotes": []
}

Source text:
${text}
`

    const aiRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content:
              'You are a strict JSON extraction agent. Always return valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.2,
      }),
    })

    if (!aiRes.ok) {
      const errorText = await aiRes.text()
      return NextResponse.json(
        { error: errorText },
        { status: aiRes.status }
      )
    }

    const data = await aiRes.json()
    const content = data.choices?.[0]?.message?.content || '{}'

    const cleaned = content
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim()

    const result = JSON.parse(cleaned)

    return NextResponse.json({ result })
  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { error: 'Rule extraction failed' },
      { status: 500 }
    )
  }
}