"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Phone,
  Send,
  Store,
  X,
} from "lucide-react";
import {
  MessageTemplates,
  StepNumber,
  TEMPLATE_METADATA,
  TOTAL_STEPS,
  renderTemplate,
} from "@/lib/templates";
import {
  COUNTRY_CODES,
  WhatsAppLaunchMode,
  buildWhatsAppUrl,
  validateOutreachInputs,
} from "@/lib/whatsapp";

type SequencePhase = "idle" | "awaiting_send";

interface OutreachViewProps {
  templates: MessageTemplates;
  launchMode: WhatsAppLaunchMode;
}

export function OutreachView({ templates, launchMode }: OutreachViewProps) {
  const [brandName, setBrandName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ brandName?: string; phone?: string }>(
    {}
  );

  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  const [phase, setPhase] = useState<SequencePhase>("idle");
  const [activeFullNumber, setActiveFullNumber] = useState<string | null>(null);
  const [activeDisplayNumber, setActiveDisplayNumber] = useState<string | null>(
    null
  );
  const [copiedStep, setCopiedStep] = useState<StepNumber | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);

  const brandInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLeftPageRef = useRef(false);
  const openedAtRef = useRef<number>(0);
  const lastAdvanceAtRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearTimeout(cooldownRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isSequenceActive = phase !== "idle";

  const triggerCooldown = useCallback(() => {
    setIsOpening(true);
    if (cooldownRef.current) clearTimeout(cooldownRef.current);
    cooldownRef.current = setTimeout(() => {
      setIsOpening(false);
    }, 500);
  }, []);

  const openWhatsAppForStep = useCallback(
    (step: StepNumber, fullNumber: string) => {
      const rendered = renderTemplate(templates[step], brandName);
      const url = buildWhatsAppUrl(fullNumber, rendered, launchMode);
      hasLeftPageRef.current = false;
      openedAtRef.current = Date.now();
      if (launchMode === "desktop") {
        window.location.href = url;
        return;
      }
      const win = window.open(url, "afterthought-whatsapp-chat");
      if (win) {
        win.opener = null;
      }
    },
    [templates, brandName, launchMode]
  );

  const handleStartOrSend = () => {
    if (isOpening) return;

    const validation = validateOutreachInputs(brandName, countryCode, phone);
    if (!validation.valid || !validation.fullNumber) {
      setErrors(validation.errors);
      if (validation.errors.brandName) {
        brandInputRef.current?.focus();
      } else if (validation.errors.phone) {
        phoneInputRef.current?.focus();
      }
      return;
    }

    setErrors({});
    triggerCooldown();

    setActiveFullNumber(validation.fullNumber);
    setActiveDisplayNumber(validation.formattedDisplay ?? null);
    setCurrentStep(1);
    setPhase("awaiting_send");
    openWhatsAppForStep(1, validation.fullNumber);
  };

  const handleCancelOrRestart = useCallback((clearInputs = false) => {
    setPhase("idle");
    setCurrentStep(1);
    setActiveFullNumber(null);
    setActiveDisplayNumber(null);
    setErrors({});
    if (clearInputs) {
      setBrandName("");
      setPhone("");
      brandInputRef.current?.focus();
    }
  }, []);

  const handleContinueSequence = useCallback(() => {
    const now = Date.now();
    if (
      isOpening ||
      phase !== "awaiting_send" ||
      !activeFullNumber ||
      now - lastAdvanceAtRef.current < 1500
    ) {
      return;
    }

    lastAdvanceAtRef.current = now;
    triggerCooldown();

    if (currentStep === 1) {
      setCurrentStep(2);
      openWhatsAppForStep(2, activeFullNumber);
    } else if (currentStep === 2) {
      setCurrentStep(3);
      openWhatsAppForStep(3, activeFullNumber);
    } else if (currentStep === 3) {
      setCurrentStep(4);
      openWhatsAppForStep(4, activeFullNumber);
    } else if (currentStep === 4) {
      handleCancelOrRestart(true);
    }
  }, [
    isOpening,
    phase,
    activeFullNumber,
    triggerCooldown,
    currentStep,
    openWhatsAppForStep,
    handleCancelOrRestart,
  ]);

  // Auto-advance to the next message when the user returns from WhatsApp
  useEffect(() => {
    if (!autoAdvance || phase !== "awaiting_send" || !activeFullNumber) {
      return;
    }

    const markLeft = () => {
      if (Date.now() - openedAtRef.current > 400) {
        hasLeftPageRef.current = true;
      }
    };

    const tryAutoAdvance = () => {
      const now = Date.now();
      const elapsedSinceOpen = now - openedAtRef.current;
      const elapsedSinceAdvance = now - lastAdvanceAtRef.current;
      if (
        hasLeftPageRef.current &&
        elapsedSinceOpen > 1200 &&
        elapsedSinceAdvance > 1500
      ) {
        hasLeftPageRef.current = false;
        handleContinueSequence();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hasLeftPageRef.current = true;
      } else if (document.visibilityState === "visible") {
        tryAutoAdvance();
      }
    };

    window.addEventListener("blur", markLeft);
    window.addEventListener("focus", tryAutoAdvance);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("blur", markLeft);
      window.removeEventListener("focus", tryAutoAdvance);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [autoAdvance, phase, activeFullNumber, handleContinueSequence]);

  const handleReopenCurrentStep = () => {
    if (isOpening || !activeFullNumber) return;
    triggerCooldown();
    openWhatsAppForStep(currentStep, activeFullNumber);
  };

  const handleCopy = async (step: StepNumber) => {
    const text = renderTemplate(templates[step], brandName);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStep(step);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedStep(null);
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <motion.section
      key="outreach-view"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="space-y-8"
    >
      {/* Header intro */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/20 pb-6">
        <div>
          <h2 className="text-[26px] md:text-[32px] leading-[34px] md:leading-[40px] tracking-[-0.02em] font-semibold text-on-surface">
            WhatsApp Campaign Studio
          </h2>
          <p className="text-[14px] leading-[20px] text-on-surface-variant mt-1">
            Target potential clients seamlessly with personalized messaging
            sequences.
          </p>
        </div>

        {isSequenceActive && (
          <button
            type="button"
            onClick={() => handleCancelOrRestart(false)}
            className="self-start md:self-auto px-3 py-2 rounded-xl bg-surface-container-high hover:bg-surface-variant border border-outline-variant/25 text-[12px] font-medium text-on-surface flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Cancel current sequence"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      {/* Input Controls Card */}
      <div className="bg-surface-container/60 backdrop-blur-md p-5 md:p-6 rounded-xl border border-outline-variant/20 shadow-lg grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Brand Name Input */}
        <div className="space-y-2">
          <label
            htmlFor="brand-input"
            className="block text-[13px] leading-[16px] tracking-[0.01em] text-on-surface font-medium"
          >
            Brand Name
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
              <Store className="w-4 h-4" />
            </span>
            <input
              ref={brandInputRef}
              id="brand-input"
              type="text"
              value={brandName}
              disabled={isSequenceActive}
              onChange={(e) => {
                setBrandName(e.target.value);
                if (errors.brandName) {
                  setErrors((prev) => ({ ...prev, brandName: undefined }));
                }
              }}
              placeholder="e.g. Acme Coffee Roasters"
              className={`w-full pl-10 pr-4 py-2.5 bg-surface-container-low border rounded-lg text-[14px] text-on-surface placeholder:text-outline focus:outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.brandName
                  ? "border-error focus:border-error"
                  : "border-outline-variant/30 focus:border-on-surface"
              }`}
            />
          </div>
          {errors.brandName && (
            <p className="text-[12px] leading-[16px] text-error flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.brandName}</span>
            </p>
          )}
        </div>

        {/* WhatsApp Phone Input */}
        <div className="space-y-2">
          <label
            htmlFor="phone-input"
            className="block text-[13px] leading-[16px] tracking-[0.01em] text-on-surface font-medium"
          >
            WhatsApp Number
          </label>
          <div className="flex gap-2">
            <select
              id="country-code"
              aria-label="Country code"
              value={countryCode}
              disabled={isSequenceActive}
              onChange={(e) => {
                setCountryCode(e.target.value);
                if (errors.phone) {
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }
              }}
              className="bg-surface-container-low border border-outline-variant/30 rounded-lg px-3 py-2.5 text-on-surface focus:outline-none focus:border-on-surface transition-all text-[13px] shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                <Phone className="w-4 h-4" />
              </span>
              <input
                ref={phoneInputRef}
                id="phone-input"
                type="tel"
                inputMode="tel"
                value={phone}
                disabled={isSequenceActive}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) {
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                placeholder="9876543210"
                className={`w-full pl-10 pr-4 py-2.5 bg-surface-container-low border rounded-lg text-[14px] text-on-surface placeholder:text-outline focus:outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                  errors.phone
                    ? "border-error focus:border-error"
                    : "border-outline-variant/30 focus:border-on-surface"
                }`}
              />
            </div>
          </div>
          {errors.phone && (
            <p className="text-[12px] leading-[16px] text-error flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.phone}</span>
            </p>
          )}
        </div>
      </div>

      {/* Active Sending State / Sequence Banner */}
      <AnimatePresence mode="wait">
        {phase === "awaiting_send" && (
          <motion.div
            key={`banner-step-${currentStep}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="bg-surface-container-high/80 backdrop-blur-md border border-on-surface/40 rounded-xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-on-surface animate-pulse" />
                <span className="text-[13px] font-semibold text-on-surface">
                  Step {currentStep}/{TOTAL_STEPS} — Waiting for manual send in WhatsApp
                </span>
              </div>
              <p className="text-[13px] leading-[18px] text-on-surface-variant">
                WhatsApp opened for{" "}
                <span className="text-on-surface font-medium">
                  {brandName.trim()}
                </span>{" "}
                ({activeDisplayNumber}). Press{" "}
                <span className="text-on-surface font-medium">Send</span> inside
                WhatsApp, then{" "}
                {autoAdvance
                  ? currentStep < TOTAL_STEPS
                    ? "switch back to this tab to auto-open the next message (or click Continue)."
                    : "switch back to this tab to finish."
                  : `return here and click ${
                      currentStep < TOTAL_STEPS ? "Continue" : "Finish Sequence"
                    }.`}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleReopenCurrentStep}
                disabled={isOpening}
                className="px-3 py-2 rounded-lg bg-surface-container-low hover:bg-surface-variant border border-outline-variant/30 text-[12px] font-medium text-on-surface flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Re-open</span>
              </button>
              <button
                type="button"
                onClick={handleContinueSequence}
                disabled={isOpening}
                className="px-4 py-2 rounded-lg bg-on-surface text-background hover:bg-inverse-surface text-[13px] font-semibold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                <span>
                  {currentStep < TOTAL_STEPS ? "Continue" : "Finish Sequence"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Predefined Message Cards */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[18px] leading-[24px] tracking-[-0.01em] font-medium text-on-surface">
              Sequence Messages
            </h3>
            <span className="text-[11px] leading-[14px] tracking-[0.02em] font-medium text-on-surface-variant">
              {launchMode === "desktop"
                ? "Opens 4 separate messages in WhatsApp Desktop — press Enter to send each"
                : "Reuses a single WhatsApp Web tab for 4 separate messages"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAutoAdvance((prev) => !prev)}
            aria-pressed={autoAdvance}
            className={`self-start sm:self-auto px-3 py-1.5 rounded-full border text-[11px] font-medium flex items-center gap-2 transition-colors cursor-pointer ${
              autoAdvance
                ? "bg-surface-container-high border-on-surface/50 text-on-surface"
                : "bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:text-on-surface"
            }`}
            title="Automatically open the next message when you switch back from WhatsApp"
          >
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                autoAdvance ? "bg-on-surface" : "bg-outline"
              }`}
            />
            <span>Auto-advance on return: {autoAdvance ? "ON" : "OFF"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {TEMPLATE_METADATA.map((meta) => {
            const step = meta.step;
            const renderedMessage = renderTemplate(templates[step], brandName);
            const isActiveCard =
              (phase === "idle" && step === 1) ||
              (phase === "awaiting_send" && step === currentStep);
            const isPastCard =
              phase === "awaiting_send" && step < currentStep;

            let badgeLabel = `Step ${step}`;
            if (isPastCard) {
              badgeLabel = "Opened in WhatsApp";
            } else if (phase === "awaiting_send" && step === currentStep) {
              badgeLabel = "Awaiting Manual Send";
            }

            return (
              <motion.div
                key={step}
                layout
                transition={{ duration: 0.2 }}
                className={`bg-surface-container/40 backdrop-blur-md p-5 md:p-6 rounded-xl border transition-all relative ${
                  isActiveCard
                    ? "border-on-surface shadow-lg opacity-100"
                    : isPastCard
                    ? "border-outline-variant/25 opacity-65"
                    : "border-outline-variant/20 opacity-75 hover:border-outline-variant/50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 bg-surface-variant text-on-surface text-[11px] leading-[14px] tracking-[0.02em] rounded font-mono font-medium">
                      {meta.code}
                    </span>
                    <span className="text-[13px] leading-[16px] tracking-[0.01em] text-on-surface font-semibold">
                      {meta.title}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] leading-[14px] tracking-[0.02em] font-medium flex items-center gap-1 ${
                      isActiveCard
                        ? "bg-on-surface/15 text-on-surface border border-on-surface/30"
                        : isPastCard
                        ? "bg-surface-variant/60 text-on-surface-variant"
                        : "bg-surface-variant/40 text-on-surface-variant"
                    }`}
                  >
                    {isPastCard && <Check className="w-3 h-3" />}
                    <span>{badgeLabel}</span>
                  </span>
                </div>

                <p className="text-[15px] md:text-[16px] leading-[24px] tracking-[-0.01em] text-on-surface/90 font-light mb-4 whitespace-pre-wrap">
                  {renderedMessage}
                </p>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-outline-variant/10">
                  <button
                    type="button"
                    onClick={() => handleCopy(step)}
                    className="px-3 py-1.5 rounded-md bg-surface-container-high hover:bg-surface-variant text-[13px] font-medium text-on-surface flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedStep === step ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {/* Primary action button on the active step */}
                  {phase === "idle" && step === 1 && (
                    <button
                      type="button"
                      onClick={handleStartOrSend}
                      disabled={isOpening}
                      className="px-4 py-1.5 rounded-md bg-on-surface text-background hover:bg-inverse-surface text-[13px] font-semibold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {autoAdvance ? "Send All 4 Messages" : "Send Message"}
                      </span>
                    </button>
                  )}

                  {phase === "awaiting_send" && step === currentStep && (
                    <button
                      type="button"
                      onClick={handleContinueSequence}
                      disabled={isOpening}
                      className="px-4 py-1.5 rounded-md bg-on-surface text-background hover:bg-inverse-surface text-[13px] font-semibold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
                    >
                      <span>
                        {step < TOTAL_STEPS ? "Continue" : "Finish Sequence"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
