import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import {
  UrlExtractionSchema,
  type UrlExtractionResult,
} from "../../core/schemas/motorcycle";
import type { FetchedPageContent } from "../scraper/fetcher";

export interface AiExtractionOutput {
  data: UrlExtractionResult;
  providerUsed: "gemini" | "groq";
}

function uniqueModels(candidates: Array<string | undefined>): string[] {
  return Array.from(
    new Set(candidates.map((m) => m?.trim()).filter((m): m is string => Boolean(m)))
  );
}

function formatError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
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
  const schema = z.toJSONSchema(UrlExtractionSchema);
  const models = uniqueModels([
    process.env.GEMINI_MODEL,
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
  ]);

  const errors: string[] = [];
  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          temperature: 0.1,
          httpOptions: { timeout: 12000 },
        },
      });

      if (!response.text) {
        throw new Error("respuesta vacía");
      }
      return UrlExtractionSchema.parse(JSON.parse(response.text));
    } catch (err) {
      errors.push(`${model}: ${formatError(err)}`);
    }
  }

  throw new Error(`Gemini falló (${errors.join(" | ")})`);
}

async function extractWithGroq(prompt: string): Promise<UrlExtractionResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY no configurada");

  const groq = new Groq({ apiKey, timeout: 12000 });
  const jsonSchema = JSON.stringify(z.toJSONSchema(UrlExtractionSchema));
  const models = uniqueModels([
    process.env.GROQ_MODEL,
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
  ]);

  const errors: string[] = [];
  for (const model of models) {
    try {
      const completion = await groq.chat.completions.create({
        model,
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
        throw new Error("respuesta vacía");
      }
      return UrlExtractionSchema.parse(JSON.parse(content));
    } catch (err) {
      errors.push(`${model}: ${formatError(err)}`);
    }
  }

  throw new Error(`Groq falló (${errors.join(" | ")})`);
}

/**
 * Extrae ficha estructurada usando cascada de Gemini Flash con fallback automático a Groq.
 */
export async function extractMotorcycleWithAi(
  page: FetchedPageContent
): Promise<AiExtractionOutput> {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());

  if (!hasGemini && !hasGroq) {
    throw new Error(
      "No hay proveedores LLM configurados (GEMINI_API_KEY o GROQ_API_KEY)."
    );
  }

  const prompt = buildExtractionPrompt(page);
  const providerErrors: string[] = [];

  if (hasGemini) {
    try {
      const data = await extractWithGemini(prompt);
      return { data, providerUsed: "gemini" };
    } catch (err) {
      providerErrors.push(formatError(err));
    }
  }

  if (hasGroq) {
    try {
      const data = await extractWithGroq(prompt);
      return { data, providerUsed: "groq" };
    } catch (err) {
      providerErrors.push(formatError(err));
    }
  }

  throw new Error(
    `No se pudo extraer la ficha con los proveedores LLM: ${providerErrors.join(" ; ")}`
  );
}
