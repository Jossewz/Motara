import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import { UrlExtractionSchema, type UrlExtractionResult } from "../../core/schemas/motorcycle";
import type { FetchedPageContent } from "../scraper/fetcher";

export interface AiExtractionOutput {
  data: UrlExtractionResult;
  providerUsed: "gemini" | "groq";
}

function buildExtractionPrompt(page: FetchedPageContent): string {
  return [
    "Eres un experto en fichas técnicas de motocicletas en Latinoamérica.",
    "Extrae los datos técnicos y comerciales de la motocicleta desde el contenido web proporcionado.",
    "Reglas:",
    "- Convierte capacidad de tanque a litros si viene en galones (1 gal = 3.78541 L).",
    "- Convierte eficiencia de combustible a km/L si viene en km/gal o MPG.",
    "- Convierte altura de asiento a milímetros (ej. 78 cm = 780 mm).",
    "- Si un dato no aparece explícitamente en el texto, déjalo en null e inclúyelo en missingFields.",
    "- Detecta la moneda del precio publicado (COP, MXN, PEN, CLP, USD o EUR).",
    "",
    `URL: ${page.normalizedUrl}`,
    `Título: ${page.title}`,
    `Imagen OG: ${page.ogImage ?? "N/A"}`,
    page.jsonLdBlocks.length > 0 ? `JSON-LD:\n${page.jsonLdBlocks.join("\n")}` : "",
    `Contenido:\n${page.cleanText}`,
  ]
    .filter(Boolean)
    .join("\n");
}

async function extractWithGemini(prompt: string): Promise<UrlExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY no configurada");

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(UrlExtractionSchema),
      temperature: 0.1,
    },
  });

  if (!response.text) {
    throw new Error("Gemini devolvió una respuesta vacía.");
  }
  return UrlExtractionSchema.parse(JSON.parse(response.text));
}

async function extractWithGroq(prompt: string): Promise<UrlExtractionResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY no configurada");

  const groq = new Groq({ apiKey });
  const jsonSchema = JSON.stringify(z.toJSONSchema(UrlExtractionSchema));
  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    temperature: 0.1,
    messages: [
      {
        role: "system",
        content: `Responde únicamente con un objeto JSON válido que cumpla exactamente este JSON Schema: ${jsonSchema}`,
      },
      { role: "user", content: prompt },
    ],
    response_format: {
      type: "json_object",
    },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Groq devolvió una respuesta vacía.");
  }
  return UrlExtractionSchema.parse(JSON.parse(content));
}

/**
 * Extrae ficha estructurada usando Gemini Flash (Free Tier) con fallback automático a Groq.
 */
export async function extractMotorcycleWithAi(page: FetchedPageContent): Promise<AiExtractionOutput> {
  const prompt = buildExtractionPrompt(page);

  if (process.env.GEMINI_API_KEY) {
    try {
      const data = await extractWithGemini(prompt);
      return { data, providerUsed: "gemini" };
    } catch (geminiError) {
      if (!process.env.GROQ_API_KEY) throw geminiError;
    }
  }

  if (process.env.GROQ_API_KEY) {
    const data = await extractWithGroq(prompt);
    return { data, providerUsed: "groq" };
  }

  throw new Error("No hay proveedores LLM configurados (GEMINI_API_KEY o GROQ_API_KEY).");
}
