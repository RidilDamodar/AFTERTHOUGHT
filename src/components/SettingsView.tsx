"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  ExternalLink,
  Globe,
  Monitor,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_TEMPLATES,
  MessageTemplates,
  StepNumber,
  TEMPLATE_METADATA,
} from "@/lib/templates";
import { WhatsAppLaunchMode } from "@/lib/whatsapp";

interface SettingsViewProps {
  templates: MessageTemplates;
  launchMode: WhatsAppLaunchMode;
  onChangeLaunchMode: (mode: WhatsAppLaunchMode) => void;
  onSaveTemplates: (updated: MessageTemplates) => boolean;
  onResetTemplates: () => void;
}

export function SettingsView({
  templates,
  launchMode,
  onChangeLaunchMode,
  onSaveTemplates,
  onResetTemplates,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<MessageTemplates>({ ...templates });
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle"
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const handleChange = (step: StepNumber, value: string) => {
    setDraft((prev) => ({ ...prev, [step]: value }));
    if (validationError) setValidationError(null);
    if (saveStatus !== "idle") setSaveStatus("idle");
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed: MessageTemplates = {
      1: draft[1].trim(),
      2: draft[2].trim(),
      3: draft[3].trim(),
      4: draft[4].trim(),
    };

    if (!trimmed[1] || !trimmed[2] || !trimmed[3] || !trimmed[4]) {
      setValidationError("All four message templates must be non-empty.");
      return;
    }

    const ok = onSaveTemplates(trimmed);
    setSaveStatus(ok ? "saved" : "error");
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setSaveStatus("idle");
    }, 2500);
  };

  const handleReset = () => {
    onResetTemplates();
    setDraft({ ...DEFAULT_TEMPLATES });
    setValidationError(null);
    setSaveStatus("saved");
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => {
      setSaveStatus("idle");
    }, 2500);
  };

  return (
    <motion.section
      key="settings-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="border-b border-outline-variant/20 pb-6">
        <h2 className="text-[26px] md:text-[32px] leading-[34px] md:leading-[40px] tracking-[-0.02em] font-semibold text-on-surface">
          Studio Settings
        </h2>
        <p className="text-[14px] leading-[20px] text-on-surface-variant mt-1">
          Customize default message templates and review WhatsApp connection
          guides.
        </p>
      </div>

      {/* Template Customizer */}
      <form
        onSubmit={handleSave}
        className="bg-surface-container/60 backdrop-blur-md p-5 md:p-6 rounded-xl border border-outline-variant/20 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-[18px] leading-[24px] tracking-[-0.01em] font-medium text-on-surface">
              Edit Predefined Templates
            </h3>
            <p className="text-[12px] leading-[16px] text-on-surface-variant mt-1">
              Use{" "}
              <code className="text-primary font-mono text-[11px] bg-surface-variant/60 px-1.5 py-0.5 rounded">
                {"{{brand_name}}"}
              </code>{" "}
              anywhere you want the target business name inserted. Changes are
              saved in your browser&apos;s localStorage.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {TEMPLATE_METADATA.map((meta) => {
            const step = meta.step;
            const rows = step === 4 ? 4 : step === 1 ? 1 : 2;
            return (
              <div key={step} className="space-y-2">
                <label
                  htmlFor={`edit-t${step}`}
                  className="block text-[13px] leading-[16px] tracking-[0.01em] text-on-surface font-medium"
                >
                  Template 0{step} ({meta.title})
                </label>
                <textarea
                  id={`edit-t${step}`}
                  rows={rows}
                  value={draft[step]}
                  onChange={(e) => handleChange(step, e.target.value)}
                  className="w-full p-3 bg-surface-container-low border border-outline-variant/30 rounded-lg text-on-surface text-[14px] leading-[20px] focus:outline-none focus:border-on-surface transition-all resize-y"
                />
              </div>
            );
          })}
        </div>

        {validationError && (
          <p className="text-[12px] leading-[16px] text-error flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{validationError}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 bg-on-surface text-background rounded-lg font-medium text-[13px] hover:bg-inverse-surface transition-all active:scale-[0.98] flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Template Changes</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2.5 bg-surface-container-high hover:bg-surface-variant border border-outline-variant/25 text-on-surface rounded-lg font-medium text-[13px] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>
          </div>

          {saveStatus === "saved" && (
            <span className="text-[13px] text-on-surface flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>Templates saved to localStorage</span>
            </span>
          )}
          {saveStatus === "error" && (
            <span className="text-[13px] text-error flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>Unable to save to browser storage</span>
            </span>
          )}
        </div>
      </form>

      {/* WhatsApp Launch Mode */}
      <div className="bg-surface-container/60 backdrop-blur-md p-5 md:p-6 rounded-xl border border-outline-variant/20 space-y-4">
        <div>
          <h3 className="text-[18px] leading-[24px] tracking-[-0.01em] font-medium text-on-surface">
            WhatsApp Launch Mode
          </h3>
          <p className="text-[12px] leading-[16px] text-on-surface-variant mt-1">
            Choose how outreach messages open when you click Send Message or
            Continue.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onChangeLaunchMode("web")}
            className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
              launchMode === "web"
                ? "bg-surface-container-high border-on-surface"
                : "bg-surface-container-low/70 border-outline-variant/25 hover:border-outline-variant"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-on-surface">
                <Globe className="w-4 h-4" />
                <span>WhatsApp Web (Single Tab)</span>
              </div>
              {launchMode === "web" && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-on-surface text-background">
                  Active
                </span>
              )}
            </div>
            <p className="text-[12px] leading-[18px] text-on-surface-variant">
              Uses official <code className="font-mono text-primary">wa.me</code>{" "}
              links and reuses one browser tab across all three steps instead of
              opening multiple tabs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChangeLaunchMode("desktop")}
            className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
              launchMode === "desktop"
                ? "bg-surface-container-high border-on-surface"
                : "bg-surface-container-low/70 border-outline-variant/25 hover:border-outline-variant"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-on-surface">
                <Monitor className="w-4 h-4" />
                <span>WhatsApp Desktop App</span>
              </div>
              {launchMode === "desktop" && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-on-surface text-background">
                  Active
                </span>
              )}
            </div>
            <p className="text-[12px] leading-[18px] text-on-surface-variant">
              Uses <code className="font-mono text-primary">whatsapp://</code>{" "}
              to jump straight into the native Windows WhatsApp app with no
              extra browser tabs.
            </p>
          </button>
        </div>
      </div>

      {/* WhatsApp Web Instructions */}
      <div className="bg-surface-container/60 backdrop-blur-md p-5 md:p-6 rounded-xl border border-outline-variant/20 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-[18px] leading-[24px] tracking-[-0.01em] font-medium text-on-surface">
            WhatsApp Web Connection Instructions
          </h3>
          <a
            href="https://web.whatsapp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[12px] font-medium text-on-surface hover:text-primary inline-flex items-center gap-1 underline underline-offset-4"
          >
            <span>Open WhatsApp Web</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <ol className="list-decimal list-inside space-y-2.5 text-[14px] leading-[22px] text-on-surface-variant">
          <li>
            Open{" "}
            <a
              className="text-on-surface underline underline-offset-4 hover:text-primary"
              href="https://web.whatsapp.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              web.whatsapp.com
            </a>{" "}
            in your default browser and log in using Bhadra&apos;s personal
            WhatsApp account (via{" "}
            <span className="text-on-surface font-medium">
              WhatsApp &rarr; Linked Devices &rarr; Link a Device
            </span>{" "}
            and scanning the QR code).
          </li>
          <li>
            In the <span className="text-on-surface font-medium">Outreach</span>{" "}
            tab, enter the target business brand name and WhatsApp phone number
            with the correct country code selected (default{" "}
            <span className="text-on-surface font-mono text-[13px]">+91</span>).
          </li>
          <li>
            Click{" "}
            <span className="text-on-surface font-semibold">Send Message</span>{" "}
            to open a direct WhatsApp Click-to-Chat (
            <code className="font-mono text-[12px] text-primary">wa.me</code>)
            tab with Message 1 prefilled.
          </li>
          <li>
            Manually press <span className="text-on-surface font-medium">Send</span>{" "}
            inside WhatsApp, then return to this studio and click{" "}
            <span className="text-on-surface font-medium">Continue</span> to
            open Message 2, and repeat through Message 4.
          </li>
        </ol>

        <div className="mt-4 pt-4 border-t border-outline-variant/15 flex items-start gap-2.5 text-[13px] leading-[19px] text-on-surface-variant">
          <ShieldCheck className="w-4 h-4 text-on-surface shrink-0 mt-0.5" />
          <p>
            <span className="text-on-surface font-medium">
              Privacy &amp; Session Notice:
            </span>{" "}
            No WhatsApp credentials, authentication tokens, or session data are
            stored or accessed by this application. Only your customized message
            templates are saved locally in browser{" "}
            <code className="font-mono text-[12px] text-primary">
              localStorage
            </code>
            .
          </p>
        </div>
      </div>
    </motion.section>
  );
}
