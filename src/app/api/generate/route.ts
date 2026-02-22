import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { name, goal } = await req.json();

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
// Replace the model line with one of these (ordered by reliability):
"model": "stepfun/step-3.5-flash:free",
        "messages": [
          {
            "role": "user",
            "content": `You are a Burmese pro gym coach.Create a 1-day meal plan and 1-day workout for ${name}. Goal: ${goal}. Use emojis, bold headers, and keep it under 150 words.`
          }
        ]
      })
    });

    const data = await response.json();

    // --- SAFETY CHECK START ---
    if (!response.ok || data.error) {
      console.error("OpenRouter Error Message:", data.error || data);
      return NextResponse.json({ error: "OpenRouter rejected the request" }, { status: response.status });
    }

    if (!data.choices || !data.choices[0]) {
      console.error("OpenRouter returned no choices:", data);
      return NextResponse.json({ error: "AI returned no data" }, { status: 500 });
    }
    // --- SAFETY CHECK END ---

    const text = data.choices[0].message.content;
    return NextResponse.json({ plan: text });
    
  } catch (error) {
    console.error("System Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}