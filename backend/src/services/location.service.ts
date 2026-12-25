import { one, query } from "../config/db";
import { invalid } from "../utils/errors";

export const listStates = () => query<{ code: string; name: string }>("select code, name from states order by name");

export async function listDistricts(state: string) {
  const rows = await query<{ name: string }>(
    `select d.name from districts d join states s on s.code = d.state_code
     where lower(s.name) = lower($1) or s.code = upper($1) order by d.name`,
    [state.trim()]
  );
  return rows.map((r) => r.name);
}

export async function listPoliceStations(state: string, district: string) {
  const rows = await query<{ name: string }>(
    `select p.name from police_stations p join districts d on d.id = p.district_id join states s on s.code = d.state_code
     where (lower(s.name) = lower($1) or s.code = upper($1)) and lower(d.name) = lower($2) order by p.name`,
    [state.trim(), district.trim()]
  );
  return rows.map((r) => r.name);
}

export const listCaseTypes = () =>
  query(
    `select code, name_en as "nameEn", name_hi as "nameHi", grp as "group", is_sensitive as "isSensitive"
     from case_types order by (code in ('Other','Other crime')), grp, name_en`
  );

/** Turns the names the apps send into database ids. A district typed by hand has no id. */
export async function resolvePlace(state: string, district: string) {
  const s = await one<{ code: string }>("select code from states where lower(name) = lower($1) or code = upper($1)", [state.trim()]);
  if (!s) throw invalid("Choose a state from the list");
  const d = await one<{ id: number }>("select id from districts where state_code = $1 and lower(name) = lower($2)", [
    s.code,
    district.trim(),
  ]);
  return { stateCode: s.code, districtId: d?.id ?? null, districtOther: d ? null : district.trim() };
}

/** "Agra Division" holds several districts, Mathura among them, so a division never names the district. */
const districtCandidates = (names: string[]) =>
  names
    .map((name) => name.trim().toLowerCase())
    .filter((name) => !/\bdivision$/.test(name))
    .map((name) => name.replace(/ district$/, ""));

/** The district for the names a phone gives to its place. Nothing is refused: a place we cannot name is left empty. */
export async function findPlace(state: string | undefined, districtNames: string[]) {
  const found = await one<{ code: string; id: number | null }>(
    `select s.code, d.id from states s
     left join districts d on d.state_code = s.code and lower(d.name) = any($2::text[])
     where lower(s.name) = lower($1)
     order by array_position($2::text[], lower(d.name)) nulls last limit 1`,
    [state?.trim() ?? "", districtCandidates(districtNames)]
  );
  return { stateCode: found?.code ?? null, districtId: found?.id ?? null, districtOther: null };
}
