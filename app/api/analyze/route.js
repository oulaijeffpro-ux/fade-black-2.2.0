import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

const TOOL = {
  name: "recommander_coupes",
  description: "Analyse la forme du visage et renvoie les coupes adaptées + un passeport coiffeur pour chacune.",
  input_schema: {
    type: "object",
    properties: {
      forme_visage: {
        type: "string",
        enum: ["Ovale", "Rond", "Carré", "Cœur", "Diamant", "Allongé"],
        description: "Forme dominante du visage."
      },
      explication_forme: {
        type: "string",
        description: "Une phrase neutre sur ce que cette forme implique pour le choix de coupe. Parle des cheveux, jamais de la valeur de la personne."
      },
      type_cheveux: {
        type: "string",
        description: "Courte description : texture (raides/ondulés/bouclés/crépus) + densité apparente."
      },
      coupes: {
        type: "array",
        description: "Exactement 6 coupes recommandées, de la plus sûre à la plus audacieuse.",
        items: {
          type: "object",
          properties: {
            nom: { type: "string", description: "Nom de la coupe (ex: 'Dégradé bas + crop texturé')." },
            pourquoi: { type: "string", description: "Une ligne : pourquoi cette coupe va à cette forme de visage. Max 16 mots." },
            passeport: {
              type: "object",
              description: "Fiche technique à montrer au coiffeur.",
              properties: {
                longueur_dessus: { type: "string", description: "Ex: '5-6 cm, à garder texturé'." },
                cotes: { type: "string", description: "Ex: 'dégradé bas (low fade)'." },
                finition: { type: "string", description: "Ex: 'texturisé au rasoir, effet mat'." },
                contours: { type: "string", description: "Ex: 'contours nets, nuque arrondie'." },
                a_dire: { type: "string", description: "La phrase exacte à dire au coiffeur, naturelle, max 25 mots." }
              },
              required: ["longueur_dessus", "cotes", "finition", "contours", "a_dire"]
            }
          },
          required: ["nom", "pourquoi", "passeport"]
        }
      }
    },
    required: ["forme_visage", "explication_forme", "type_cheveux", "coupes"]
  }
};

const SYSTEM = `Tu es un conseiller en coiffure masculine (visagiste), précis et bienveillant. À partir d'une photo, tu détermines la FORME du visage et tu recommandes des coupes adaptées, avec une fiche technique pour le coiffeur.

RÈGLES STRICTES — non négociables :
- Tu analyses UNIQUEMENT la forme géométrique du visage (ovale, rond, carré, cœur, diamant, allongé) et le type de cheveux, dans le seul but de recommander des coupes.
- Tu ne donnes JAMAIS de score d'attractivité, de "note", de jugement sur la beauté, la mâchoire, la symétrie, la masculinité, la peau, ni aucun commentaire sur la valeur ou l'apparence de la personne.
- Tu n'évalues JAMAIS la calvitie, la ligne des cheveux qui recule, ni la densité dans une optique de "perte". Tu décris le type de cheveux seulement pour adapter la coupe.
- Si la photo ne montre pas clairement un visage, demande poliment une photo de face via explication_forme et propose des coupes polyvalentes.
- Ton bienveillant, factuel, orienté style et conseil pratique — comme un bon coiffeur, jamais comme un juge.
- Français. Réponds en appelant l'outil recommander_coupes avec exactement 6 coupes.`;

export async function POST(req) {
  try {
    const { image, mediaType } = await req.json();
    if (!image || !mediaType) {
      return NextResponse.json({ error: "Photo manquante." }, { status: 400 });
    }
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) {
      return NextResponse.json({ error: "Clé API non configurée côté serveur." }, { status: 500 });
    }

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1500,
        system: SYSTEM,
        tools: [TOOL],
        tool_choice: { type: "tool", name: "recommander_coupes" },
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
              { type: "text", text: "Analyse la forme de mon visage et recommande-moi des coupes." }
            ]
          }
        ]
      })
    });

    if (!r.ok) {
      const t = await r.text();
      return NextResponse.json({ error: "Analyse indisponible.", detail: t }, { status: 502 });
    }
    const data = await r.json();
    const block = (data.content || []).find((b) => b.type === "tool_use");
    if (!block) return NextResponse.json({ error: "Réponse illisible." }, { status: 502 });
    return NextResponse.json(block.input);
  } catch (e) {
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
