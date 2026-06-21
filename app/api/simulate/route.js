import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const REPLICATE_API = "https://api.replicate.com/v1";

// PhotoMaker: preserves face identity while applying new hairstyle
// https://replicate.com/tencentarc/photomaker
const PHOTOMAKER_MODEL = "tencentarc/photomaker";

export async function POST(req) {
  const key = process.env.REPLICATE_API_TOKEN;
  if (!key) {
    return NextResponse.json(
      { error: "REPLICATE_API_TOKEN manquant dans .env.local" },
      { status: 500 }
    );
  }

  let image, mediaType, cutName;
  try {
    ({ image, mediaType, cutName } = await req.json());
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  if (!image || !cutName) {
    return NextResponse.json({ error: "image et cutName sont requis." }, { status: 400 });
  }

  const dataUrl = `data:${mediaType || "image/jpeg"};base64,${image}`;

  // Prompt uses "img" token — required by PhotoMaker to reference the input person
  const prompt = `img, realistic portrait photograph, man with ${cutName} haircut, professional studio lighting, photorealistic, sharp focus, same person`;
  const negativePrompt = "blurry, distorted face, different person, unrealistic, bad quality, deformed, ugly, cartoon";

  try {
    // Create prediction
    const createRes = await fetch(`${REPLICATE_API}/models/${PHOTOMAKER_MODEL}/predictions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: {
          input_image: dataUrl,
          prompt,
          negative_prompt: negativePrompt,
          style_strength_ratio: 15, // Low = preserve face, High = follow style
          num_outputs: 1,
          guidance_scale: 5,
          num_inference_steps: 50,
        },
      }),
    });

    if (!createRes.ok) {
      const detail = await createRes.text();
      return NextResponse.json({ error: "Erreur Replicate.", detail }, { status: 502 });
    }

    let prediction = await createRes.json();

    // Poll until done (max 55s)
    const deadline = Date.now() + 55_000;

    while (!["succeeded", "failed", "canceled"].includes(prediction.status)) {
      if (Date.now() > deadline) {
        return NextResponse.json(
          { error: "Délai dépassé — la génération prend trop de temps. Réessaie." },
          { status: 504 }
        );
      }
      await new Promise((r) => setTimeout(r, 2_000));

      const pollRes = await fetch(`${REPLICATE_API}/predictions/${prediction.id}`, {
        headers: { Authorization: `Bearer ${key}` },
      });

      if (!pollRes.ok) continue;
      prediction = await pollRes.json();
    }

    if (prediction.status !== "succeeded") {
      return NextResponse.json(
        { error: prediction.error || "Génération échouée." },
        { status: 500 }
      );
    }

    const imageUrl = Array.isArray(prediction.output)
      ? prediction.output[0]
      : prediction.output;

    return NextResponse.json({ imageUrl });
  } catch (e) {
    return NextResponse.json({ error: e.message || "Erreur serveur." }, { status: 500 });
  }
}
