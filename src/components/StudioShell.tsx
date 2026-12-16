"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { Sidebar, StudioTab } from "@/components/Sidebar";
import { OutreachView } from "@/components/OutreachView";
import { SettingsView } from "@/components/SettingsView";
import {
  DEFAULT_TEMPLATES,
  MessageTemplates,
  TEMPLATES_STORAGE_KEY,
  loadTemplatesFromStorage,
  resetTemplatesInStorage,
  saveTemplatesToStorage,
} from "@/lib/templates";
import {
  WHATSAPP_MODE_STORAGE_KEY,
  WhatsAppLaunchMode,
  loadLaunchModeFromStorage,
  saveLaunchModeToStorage,
} from "@/lib/whatsapp";

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: MessageTemplates = DEFAULT_TEMPLATES;
let cachedModeRaw: string | null = null;
let cachedModeSnapshot: WhatsAppLaunchMode = "web";

function emitTemplatesChange() {
  listeners.forEach((listener) => listener());
}

function subscribeStorage(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (
      e.key === TEMPLATES_STORAGE_KEY ||
      e.key === WHATSAPP_MODE_STORAGE_KEY ||
      e.key === null
    ) {
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getTemplatesSnapshot(): MessageTemplates {
  if (typeof window === "undefined") {
    return DEFAULT_TEMPLATES;
  }
  const raw = window.localStorage.getItem(TEMPLATES_STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSnapshot = loadTemplatesFromStorage();
  }
  return cachedSnapshot;
}

function getTemplatesServerSnapshot(): MessageTemplates {
  return DEFAULT_TEMPLATES;
}

function getLaunchModeSnapshot(): WhatsAppLaunchMode {
  if (typeof window === "undefined") {
    return "web";
  }
  const raw = window.localStorage.getItem(WHATSAPP_MODE_STORAGE_KEY);
  if (raw !== cachedModeRaw) {
    cachedModeRaw = raw;
    cachedModeSnapshot = loadLaunchModeFromStorage();
  }
  return cachedModeSnapshot;
}

function getLaunchModeServerSnapshot(): WhatsAppLaunchMode {
  return "web";
}

export function StudioShell() {
  const [activeTab, setActiveTab] = useState<StudioTab>("outreach");
  const templates = useSyncExternalStore(
    subscribeStorage,
    getTemplatesSnapshot,
    getTemplatesServerSnapshot
  );
  const launchMode = useSyncExternalStore(
    subscribeStorage,
    getLaunchModeSnapshot,
    getLaunchModeServerSnapshot
  );

  const handleSaveTemplates = useCallback(
    (updated: MessageTemplates): boolean => {
      const ok = saveTemplatesToStorage(updated);
      emitTemplatesChange();
      return ok;
    },
    []
  );

  const handleResetTemplates = useCallback(() => {
    resetTemplatesInStorage();
    emitTemplatesChange();
  }, []);

  const handleChangeLaunchMode = useCallback((mode: WhatsAppLaunchMode) => {
    saveLaunchModeToStorage(mode);
    emitTemplatesChange();
  }, []);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-on-background">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 max-w-7xl mx-auto w-full">
        {activeTab === "outreach" ? (
          <OutreachView templates={templates} launchMode={launchMode} />
        ) : (
          <SettingsView
            templates={templates}
            launchMode={launchMode}
            onChangeLaunchMode={handleChangeLaunchMode}
            onSaveTemplates={handleSaveTemplates}
            onResetTemplates={handleResetTemplates}
          />
        )}
      </main>
    </div>
  );
}
