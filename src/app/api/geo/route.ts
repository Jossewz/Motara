import { NextRequest, NextResponse } from "next/server";
import { CountryCodeSchema } from "@/core/schemas/motorcycle";

export async function GET(req: NextRequest) {
  const headerCountry = req.headers.get("x-vercel-ip-country")?.toUpperCase();
  const parsedCountry = CountryCodeSchema.safeParse(headerCountry);

  const acceptLanguage = req.headers.get("accept-language") ?? "";
  const locale = acceptLanguage.toLowerCase().startsWith("en") ? "en" : "es";

  return NextResponse.json({
    country: parsedCountry.success ? parsedCountry.data : "CO",
    detectedFromVercel: parsedCountry.success,
    locale,
  });
}
