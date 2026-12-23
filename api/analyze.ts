const MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
];

interface BreedData {
  type: "Cattle" | "Buffalo";
  breed: string;
  confidence: number;
  characteristics: string[];
}

interface PhysicalParameter {
  name: string;
  value: number;
  unit: string;
  score: number;
  ideal: string;
}

function parseModelJson<T>(rawText: string): T {
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("Model response did not contain valid JSON");
    }
    return JSON.parse(match[0]) as T;
  }
}

async function generateWithFallback(
  apiKey: string,
  prompt: string,
  imageBase64: string,
  mimeType: string
): Promise<string> {
  const body = JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: imageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
    },
  });

  let lastError = "Failed to call Gemini API";

  for (const model of MODELS) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body,
      }
    );

    if (response.ok) {
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error(`Empty response returned by ${model}`);
      }
      return text;
    }

    const errText = await response.text();
    lastError = `${model} (${response.status}): ${errText}`;
    console.error("Gemini upstream error:", lastError);

    // Retry on temporary overload / rate limit; abort immediately on auth/bad-request errors
    if (response.status !== 503 && response.status !== 429) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError);
}

/**
 * Analyzes an uploaded bovine image for breed recognition and ATC scoring via Gemini.
 */
export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY environment variable is missing");
    return Response.json(
      { error: "Server API key is not configured on Vercel." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const imageBase64 = body?.imageBase64;
    const mimeType = body?.mimeType || "image/jpeg";

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return Response.json(
        { error: "Missing imageBase64 in request body." },
        { status: 400 }
      );
    }

    const breedPrompt =
      'Analyze the image of the animal and identify its breed. Return a JSON object with the following structure: { "type": "Cattle" | "Buffalo", "breed": "string", "confidence": number (0-100), "characteristics": ["string"] }.';

    const breedRaw = await generateWithFallback(
      apiKey,
      breedPrompt,
      imageBase64,
      mimeType
    );
    const breedData = parseModelJson<BreedData>(breedRaw);

    const atcPrompt = `Analyze the image of the ${breedData.breed} and provide ATC scoring. Return a JSON object with a 'parameters' key, which holds an array of physical parameters with the following structure: { "parameters": [ { "name": "string", "value": number, "unit": "string", "score": number (0-100), "ideal": "string" } ] }. The parameters should include Body Length, Height at Withers, Chest Width, and Rump Angle.`;

    const atcRaw = await generateWithFallback(
      apiKey,
      atcPrompt,
      imageBase64,
      mimeType
    );
    const atcParsed = parseModelJson<{ parameters: PhysicalParameter[] }>(atcRaw);

    if (!Array.isArray(atcParsed?.parameters)) {
      throw new Error("ATC scoring response did not include a parameters array");
    }

    return Response.json({
      breedData,
      parameters: atcParsed.parameters,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to analyze the image.";
    console.error("Analyze API failed:", message);
    return Response.json({ error: message }, { status: 500 });
  }
}
