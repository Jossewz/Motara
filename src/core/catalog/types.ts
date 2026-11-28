import type { OnRoadCostBreakdown } from "../countries/types";
import type { ErgonomicsEvaluation } from "../ergonomics/calculator";
import type { RecommendationScore } from "../recommendation/scorer";
import type {
  CountryCode,
  CurrencyCode,
  MotorcycleSpecs,
} from "../schemas/motorcycle";

export interface CatalogListing {
  countryCode: CountryCode;
  basePrice: number;
  currency: CurrencyCode;
  officialUrl: string;
  isAvailable: boolean;
  lastVerifiedAt?: string;
}

export interface CatalogMotorcycle extends MotorcycleSpecs {
  id: number | string;
  sourceType: "curated" | "url_submission";
  listing: CatalogListing;
  sourcePrice?: number | null;
  sourceCurrency?: CurrencyCode | null;
  missingFields?: string[];
  providerUsed?: string;
}

export interface EnrichedMotorcycle extends CatalogMotorcycle {
  costs: OnRoadCostBreakdown;
  ergonomics: ErgonomicsEvaluation;
  recommendation: RecommendationScore;
}
