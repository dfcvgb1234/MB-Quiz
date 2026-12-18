"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { isLanguage, type Language } from "@/lib/i18n";

/**
 * The language picked on the start page, kept in this browser. It is used
 * before a game exists and becomes the language of a game hosted from here.
 * With no choice saved, a Danish browser gets Danish.
 */
const KEY = "mbquiz-language";
const listeners = new Set<() => void>();

function read(): Language {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    // storage blocked: fall through to the browser language
  }
  return navigator.language.toLowerCase().startsWith("da") ? "da" : "en";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function usePreferredLanguage(): [Language, (language: Language) => void] {
  const language = useSyncExternalStore(subscribe, read, () => "en" as Language);
  const setLanguage = useCallback((next: Language) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // not saved, but still applied below for this page
    }
    listeners.forEach((l) => l());
  }, []);
  return [language, setLanguage];
}

/** Keeps the page's lang attribute in step with the language shown. */
export function useDocumentLanguage(language: Language) {
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
