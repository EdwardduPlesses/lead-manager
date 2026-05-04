import type { Lead, Product, ProductType } from "@/lib/leads/types";

type JsonObject = Record<string, unknown>;

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openrouter/auto";

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

async function callOpenRouter(messages: ChatMessage[], fallbackName: string): Promise<JsonObject> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  const model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "Foundra",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      response_format: { type: "json_object" },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `OpenRouter ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error(`OpenRouter returned no ${fallbackName}.`);
  return parseJson(content);
}

function parseJson(content: string): JsonObject {
  try {
    return JSON.parse(content) as JsonObject;
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return { text: content };
    return JSON.parse(match[0]) as JsonObject;
  }
}

function systemPrompt() {
  return [
    "You are Foundra, an internal Creator Product OS assistant.",
    "Help operators build simple, sellable digital products with creators.",
    "Return strict JSON only. Be concise, practical, and avoid hype.",
    "AI is assistive: include assumptions and validation notes when useful.",
  ].join(" ");
}

function creatorContext(creator?: Partial<Lead> | null) {
  if (!creator) return "Creator: not selected.";
  return [
    `Creator name: ${creator.name ?? ""}`,
    `Platform: ${creator.platform ?? ""}`,
    `Handle/link: ${creator.handleOrLink ?? ""}`,
    `Notes: ${creator.notes ?? ""}`,
    `Status: ${creator.status ?? ""}`,
  ].join("\n");
}

export async function generateProductIdea(input: {
  creator?: Partial<Lead> | null;
  audience: string;
  painPoints: string;
  contentStyle: string;
  monetizationLevel: string;
  productType: ProductType;
  desiredOutcome: string;
  priceRange: string;
}): Promise<JsonObject> {
  return callOpenRouter(
    [
      { role: "system", content: systemPrompt() },
      {
        role: "user",
        content: [
          "Given this creator and audience, suggest the best digital product idea that is simple, valuable, and sellable. Focus on solving one clear problem.",
          creatorContext(input.creator),
          `Audience: ${input.audience}`,
          `Pain points: ${input.painPoints}`,
          `Content style: ${input.contentStyle}`,
          `Monetization level: ${input.monetizationLevel}`,
          `Product type: ${input.productType}`,
          `Desired outcome: ${input.desiredOutcome}`,
          `Price range: ${input.priceRange}`,
          "Return JSON with: name, audience, corePromise, transformation, pricing, reason, risks, nextStep.",
        ].join("\n\n"),
      },
    ],
    "product idea",
  );
}

export async function generateBlueprint(input: {
  creator?: Partial<Lead> | null;
  product: Partial<Product>;
  definition: JsonObject;
}): Promise<JsonObject> {
  return callOpenRouter(
    [
      { role: "system", content: systemPrompt() },
      {
        role: "user",
        content: [
          "Generate a structured digital product blueprint.",
          creatorContext(input.creator),
          `Product: ${JSON.stringify(input.product)}`,
          `Definition: ${JSON.stringify(input.definition)}`,
          "Return JSON with: productName, tagline, targetAudience, corePromise, transformation, modules, deliverables, pricingSuggestion, validationChecklist.",
        ].join("\n\n"),
      },
    ],
    "blueprint",
  );
}

export async function generateContent(input: {
  creator?: Partial<Lead> | null;
  product: Partial<Product>;
  contentType: ProductType;
}): Promise<JsonObject> {
  return callOpenRouter(
    [
      { role: "system", content: systemPrompt() },
      {
        role: "user",
        content: [
          "Generate editable product content for the requested format.",
          creatorContext(input.creator),
          `Product: ${JSON.stringify(input.product)}`,
          `Content type: ${input.contentType}`,
          "For PDF return sections with title and body. For Notion return pages, databases, views, and instructions. For Prompt Pack return categories and prompts.",
        ].join("\n\n"),
      },
    ],
    "content",
  );
}

export async function generateAssets(input: {
  creator?: Partial<Lead> | null;
  product: Partial<Product>;
}): Promise<JsonObject> {
  return callOpenRouter(
    [
      { role: "system", content: systemPrompt() },
      {
        role: "user",
        content: [
          "Generate asset prompts and sales copy for this product. Do not generate images.",
          "Brand style: black background, gold accents (#D4AF37), minimal, high contrast, clean and premium.",
          creatorContext(input.creator),
          `Product: ${JSON.stringify(input.product)}`,
          "Return JSON with: thumbnailPrompt, iconPrompt, brandingPrompt, productDescription, salesCopy, launchPost.",
        ].join("\n\n"),
      },
    ],
    "assets",
  );
}

export async function generateOutreach(input: {
  creator: Partial<Lead>;
  goal: string;
}): Promise<JsonObject> {
  return callOpenRouter(
    [
      { role: "system", content: systemPrompt() },
      {
        role: "user",
        content: [
          "Generate concise creator outreach for a collaboration. Avoid spammy language.",
          creatorContext(input.creator),
          `Goal: ${input.goal}`,
          "Return JSON with: openingDm, followUp, angle, nextAction.",
        ].join("\n\n"),
      },
    ],
    "outreach",
  );
}
