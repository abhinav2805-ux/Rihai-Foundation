import type { LanguageCode } from "@/constants/languages";
import { bgc } from "@/i18n/bgc";
import { bho } from "@/i18n/bho";
import { en, type Messages } from "@/i18n/en";
import { gbm } from "@/i18n/gbm";
import { gu } from "@/i18n/gu";
import { hi } from "@/i18n/hi";
import { hne } from "@/i18n/hne";
import { mai } from "@/i18n/mai";
import { mr } from "@/i18n/mr";
import { pa } from "@/i18n/pa";
import { raj } from "@/i18n/raj";
import { ur } from "@/i18n/ur";

/** Some sections, and some texts of a section. */
export type SomeMessages = { [Section in keyof Messages]?: Partial<Messages[Section]> };

const PARTS: Partial<Record<LanguageCode, SomeMessages>> = { mr, gu, pa, ur, mai, bho, raj, bgc, hne, gbm };
const ready: Partial<Record<LanguageCode, Messages>> = { en, hi };

/**
 * All texts in one language. What is not translated yet comes from Hindi, which is read in every state the foundation
 * works in. Terms, privacy and consent stay in Hindi on purpose until the foundation approves a translation.
 */
export function messagesFor(language: LanguageCode): Messages {
  const made = ready[language];
  if (made) return made;
  const part = PARTS[language] ?? {};
  const all = Object.fromEntries(
    Object.entries(hi).map(([section, texts]) => [section, { ...texts, ...part[section as keyof Messages] }])
  ) as Messages;
  ready[language] = all;
  return all;
}
