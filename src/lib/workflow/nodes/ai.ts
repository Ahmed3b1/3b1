// Calls OpenAI or Gemini over plain HTTP (works on Vercel, no extra packages).
// Optional: set OLLAMA_URL to use a self-hosted Ollama server instead.

async function callOpenAI(model: string, system: string | undefined, prompt: string, temperature?: number, jsonMode?: boolean) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is not configured");

    const messages = [
        ...(system ? [{ role: "system", content: system }] : []),
        { role: "user", content: prompt },
    ];

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model,
            messages,
            ...(temperature !== undefined ? { temperature } : {}),
            ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
    });

    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
}

async function callGemini(model: string, system: string | undefined, prompt: string, temperature?: number, jsonMode?: boolean) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

    // "gemini-pro" in the node picker is a generic label, GEMINI_MODEL decides the real model.
    const realModel = model === "gemini-pro" ? process.env.GEMINI_MODEL || "gemini-2.0-flash" : model;

    const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${realModel}:generateContent`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
                ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: {
                    ...(temperature !== undefined ? { temperature } : {}),
                    ...(jsonMode ? { responseMimeType: "application/json" } : {}),
                },
            }),
        }
    );

    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
}

async function callOllama(model: string, system: string | undefined, prompt: string) {
    const res = await fetch(`${process.env.OLLAMA_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model,
            prompt,
            ...(system ? { system } : {}),
            stream: false,
        }),
    });

    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.response ?? "";
}

export async function executeAiNode(config: any) {
    // Templates use userPrompt/systemPrompt, the node panel uses prompt
    const prompt: string | undefined = config.userPrompt || config.prompt;
    const system: string | undefined = config.systemPrompt || undefined;
    const model: string = config.model || "gpt-4o";
    const temperature: number | undefined =
        typeof config.temperature === "number" ? config.temperature : undefined;
    const jsonMode = Boolean(config.jsonMode);

    if (!prompt) {
        throw new Error("AI node requires a prompt");
    }

    try {
        let text: string;
        if (process.env.OLLAMA_URL) {
            text = await callOllama(model, system, prompt);
        } else if (model.startsWith("gemini")) {
            text = await callGemini(model, system, prompt, temperature, jsonMode);
        } else {
            text = await callOpenAI(model, system, prompt, temperature, jsonMode);
        }

        let output: unknown = text;
        if (jsonMode) {
            try {
                output = JSON.parse(text);
            } catch {
                output = text;
            }
        }

        return {
            success: true,
            output,
        };
    } catch (error: any) {
        throw new Error(`AI Generation failed: ${error.message}`);
    }
}
