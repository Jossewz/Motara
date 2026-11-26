import type { CountryCode } from "../schemas/motorcycle";
import { chileProfile } from "./cl";
import { colombiaProfile } from "./co";
import { mexicoProfile } from "./mx";
import { peruProfile } from "./pe";
import type { CountryProfile } from "./types";

export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
  CO: colombiaProfile,
  MX: mexicoProfile,
  PE: peruProfile,
  CL: chileProfile,
};

export const SUPPORTED_COUNTRIES = Object.values(COUNTRY_PROFILES);

export function getCountryProfile(code: CountryCode): CountryProfile {
  return COUNTRY_PROFILES[code] ?? colombiaProfile;
}
