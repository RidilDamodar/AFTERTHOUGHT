"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Send, Settings, X } from "lucide-react";

export type StudioTab = "outreach" | "settings";

interface SidebarProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
}

const NAV_ITEMS: { id: StudioTab; label: string; icon: typeof Send }[] = [
  { id: "outreach", label: "Outreach", icon: Send },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({ activeTab, onSelectTab }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: StudioTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Top App Bar for Mobile */}
      <header className="md:hidden bg-surface flex justify-between items-center w-full px-4 py-3 sticky top-0 z-50 border-b border-outline-variant/20 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="text-on-surface p-1.5 rounded-lg hover:bg-surface-container-high transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-on-surface"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-[20px] leading-[28px] tracking-[-0.02em] font-semibold text-on-surface">
            AFTERTHOUGHT
          </span>
        </div>
        <div className="text-[11px] leading-[14px] tracking-[0.02em] font-medium text-on-surface-variant">
          Outreach Studio
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col justify-between h-screen sticky top-0 w-64 shrink-0 bg-surface-container border-r border-outline-variant/20 p-4">
        <div>
          <div className="flex items-center justify-between mb-8 px-2 pt-2">
            <div>
              <h1 className="text-[18px] leading-[24px] tracking-[-0.01em] font-semibold text-on-surface">
                AFTERTHOUGHT
              </h1>
              <p className="text-[11px] leading-[14px] tracking-[0.02em] font-medium text-on-surface-variant mt-0.5">
                Outreach Studio
              </p>
            </div>
          </div>

          <nav className="space-y-1" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] leading-[16px] tracking-[0.01em] transition-all duration-200 relative ${
                    isActive
                      ? "text-primary font-bold bg-surface-container-high"
                      : "text-on-surface-variant font-medium hover:bg-surface-variant/70 hover:text-on-surface"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-2 pb-2">
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant/15 px-3 py-2.5">
            <p className="text-[11px] leading-[14px] tracking-[0.02em] font-medium text-on-surface-variant">
              WhatsApp Click-to-Chat
            </p>
            <p className="text-[11px] leading-[15px] text-outline mt-0.5">
              Manual send via personal account
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Off-canvas Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed inset-y-0 left-0 z-50 w-64 bg-surface-container border-r border-outline-variant/20 p-4 flex flex-col justify-between md:hidden shadow-2xl"
              aria-label="Mobile Navigation"
            >
              <div>
                <div className="flex items-center justify-between mb-8 px-2 pt-2">
                  <div>
                    <h2 className="text-[18px] leading-[24px] tracking-[-0.01em] font-semibold text-on-surface">
                      AFTERTHOUGHT
                    </h2>
                    <p className="text-[11px] leading-[14px] tracking-[0.02em] font-medium text-on-surface-variant mt-0.5">
                      Outreach Studio
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg transition-colors"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] leading-[16px] tracking-[0.01em] transition-all duration-200 ${
                          isActive
                            ? "text-primary font-bold bg-surface-container-high"
                            : "text-on-surface-variant font-medium hover:bg-surface-variant/70 hover:text-on-surface"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
