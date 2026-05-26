"use client";

import { createContext, useContext, useEffect, useState } from "react";
import en from "../lib/translations/en";
import vi from "../lib/translations/vi";

export type Language = "vi" | "en";

type LanguageContextValue = {
  lang: Language;
  t: typeof vi;
  toggleLang: () => void;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "vi",
  t: vi,
  toggleLang: () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>("vi");

  useEffect(() => {
    const saved = localStorage.getItem("lang") as Language | null;
    if (saved === "en" || saved === "vi") setLang(saved);
  }, []);

  function toggleLang() {
    setLang((prev) => {
      const next = prev === "vi" ? "en" : "vi";
      localStorage.setItem("lang", next);
      return next;
    });
  }

  const t = lang === "vi" ? vi : (en as unknown as typeof vi);

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
