export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type Interval = [string, string];
export type WeekHours = Partial<Record<DayKey, Interval[]>>;
export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export const DAY_KEYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};

export type HoursException = { date: string; closed: boolean; hours?: Interval[]; note?: string | null };
export type Seasonal = { open_from: string; open_to: string } | null;

export type SourceEntry = { fields: string[]; source: string; as_of: string };

export type BusinessData = {
  id: string;
  name: string;
  category: string;
  subcategory?: string | null;
  schema_type?: string | null;
  description?: string | null;
  status: string;
  address?: { street?: string | null; neighbourhood?: string | null; town?: string | null; province?: string | null } | null;
  phone?: string | null;
  website?: string | null;
  images?: string[] | null;
  booking_url?: string | null;
  social?: Record<string, string> | null;
  hours?: WeekHours | null;
  hours_note?: string | null;
  hours_exceptions?: HoursException[] | null;
  seasonal?: Seasonal;
  price_level?: string | null;
  payment?: string[] | null;
  languages?: string[] | null;
  tags?: string[] | null;
  attributes?: Record<string, Json> | null;
  owner_content?: { text?: string | null; edited?: string | null; edited_by?: string | null } | null;
  deals?: Array<Record<string, Json>> | null;
  claim?: { status: string; owner_user_id?: string | null } | null;
  sources?: SourceEntry[] | null;
  last_updated?: string | null;
  data_note?: string | null;
  founded_year?: number | null;
  area_served?: string | null;
  credentials?: string[] | null;
  history?: Array<{ year: number; event: string }> | null;
};

export type OpenState = "open" | "closed" | "unknown" | "closed_permanently" | "out_of_season" | "closing_soon";
export type OpenStatus = { state: OpenState; label: string; detail?: string };
