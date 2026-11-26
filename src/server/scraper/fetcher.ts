import * as cheerio from "cheerio";

export interface FetchedPageContent {
  normalizedUrl: string;
  title: string;
  ogImage: string | null;
  jsonLdBlocks: string[];
  cleanText: string;
  fetchMethod: "direct" | "jina";
}

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^::1$/,
];

export function normalizeAndValidateUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Solo se permiten URLs HTTP o HTTPS.");
  }
  if (BLOCKED_HOST_PATTERNS.some((pattern) => pattern.test(parsed.hostname))) {
    throw new Error("Host no permitido por seguridad.");
  }

  // Limpiar parámetros de tracking comunes para mejorar hits de caché
  const trackingParams = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"];
  for (const key of trackingParams) {
    parsed.searchParams.delete(key);
  }
  return parsed.toString();
}

function extractCleanHtml(html: string, normalizedUrl: string): FetchedPageContent {
  const $ = cheerio.load(html);
  const title = $("title").first().text().trim() || $("h1").first().text().trim();
  const ogImage = $('meta[property="og:image"]').attr("content") ?? null;

  const jsonLdBlocks: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html()?.trim();
    if (raw) jsonLdBlocks.push(raw.slice(0, 4000));
  });

  // Remover ruido que infla tokens
  $("script, style, noscript, svg, iframe, nav, footer, header").remove();

  const cleanText = $("body")
    .text()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14000);

  return {
    normalizedUrl,
    title,
    ogImage,
    jsonLdBlocks,
    cleanText,
    fetchMethod: "direct",
  };
}

async function fetchViaJinaReader(normalizedUrl: string): Promise<FetchedPageContent> {
  const headers: Record<string, string> = {
    Accept: "text/plain",
  };
  if (process.env.JINA_API_KEY) {
    headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  }

  const res = await fetch(`https://r.jina.ai/${normalizedUrl}`, {
    headers,
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`Jina Reader respondió ${res.status}`);
  }

  const markdown = await res.text();
  return {
    normalizedUrl,
    title: "",
    ogImage: null,
    jsonLdBlocks: [],
    cleanText: markdown.slice(0, 14000),
    fetchMethod: "jina",
  };
}

/**
 * Obtiene contenido limpio de una página de motocicleta con fallback automático para SPAs o bloqueos.
 */
export async function fetchBikePage(rawUrl: string): Promise<FetchedPageContent> {
  const normalizedUrl = normalizeAndValidateUrl(rawUrl);

  try {
    const res = await fetch(normalizedUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "es-419,es;q=0.9,en;q=0.8",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const html = await res.text();
      const parsed = extractCleanHtml(html, normalizedUrl);
      if (parsed.cleanText.length >= 250 || parsed.jsonLdBlocks.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Caer al fallback SPA/antibot
  }

  return fetchViaJinaReader(normalizedUrl);
}
