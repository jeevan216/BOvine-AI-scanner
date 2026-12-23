export interface BreedData {
  type: "Cattle" | "Buffalo";
  breed: string;
  confidence: number;
  characteristics: string[];
}

export interface PhysicalParameter {
  name: string;
  value: number;
  unit: string;
  score: number;
  ideal: string;
}

export interface AnalyzeResponse {
  breedData: BreedData;
  parameters: PhysicalParameter[];
}

const MAX_DIMENSION = 1600;

function extractBase64(dataUrl: string): { imageBase64: string; mimeType: string } {
  const [header, data] = dataUrl.split(",");
  if (!header || !data) {
    throw new Error("Invalid image data URL");
  }
  const mimeMatch = header.match(/:(.*?);/);
  return {
    imageBase64: data,
    mimeType: mimeMatch?.[1] || "image/jpeg",
  };
}

/**
 * Resizes oversized images on a canvas so uploads stay well below Vercel's 4.5 MB body limit.
 */
async function compressDataUrl(
  dataUrl: string
): Promise<{ imageBase64: string; mimeType: string }> {
  const raw = extractBase64(dataUrl);
  // Skip re-encoding if already small (~1.5 MB base64)
  if (raw.imageBase64.length < 1_500_000) {
    return raw;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(raw);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", 0.85);
      resolve(extractBase64(compressed));
    };
    img.onerror = () => resolve(raw);
    img.src = dataUrl;
  });
}

/**
 * Sends a captured or uploaded animal image to the serverless /api/analyze endpoint.
 */
export async function analyzeAnimalImage(imageData: string): Promise<AnalyzeResponse> {
  const payload = await compressDataUrl(imageData);
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || "Failed to analyze the image. Please try again.");
  }

  return data as AnalyzeResponse;
}
