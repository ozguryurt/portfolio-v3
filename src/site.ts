import { createContext, useContext, useSyncExternalStore } from "react";
import type { Language, SiteRoute } from "./localeRouting";
import type { Translations } from "./translations";
export type SiteState = {
  route: SiteRoute;
  language: Language;
  copy: Translations;
  homePath: string;
  projectsPath: string;
  setLanguage: (language: Language) => void;
  restoreScroll: () => boolean;
};
export const SiteContext = createContext<SiteState | null>(null);
declare const __BUILD_YEAR__: number;
const neverChanges = () => () => {};
// Hydrates with the year in the prerendered HTML, then shows the real one.
export function useCurrentYear() {
  return useSyncExternalStore(
    neverChanges,
    () => new Date().getFullYear(),
    () => __BUILD_YEAR__,
  );
}
export function useSite() {
  const context = useContext(SiteContext);
  if (!context) throw new Error("SiteProvider is required.");
  return context;
}
