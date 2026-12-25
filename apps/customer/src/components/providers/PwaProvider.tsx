"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { resolveAssetUrl } from "@/lib/format";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaInstallContextValue {
  canInstallNatively: boolean;
  isInstalled: boolean;
  triggerInstall: () => Promise<void>;
}

const PwaInstallContext = createContext<PwaInstallContextValue>({
  canInstallNatively: false,
  isInstalled: false,
  triggerInstall: async () => {},
});

export function usePwaInstall() {
  return useContext(PwaInstallContext);
}

function detectIos(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1)
  );
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setIsIos(detectIos());

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    if ("serviceWorker" in navigator) {
      const swUrl = resolveAssetUrl("/sw.js");
      navigator.serviceWorker.register(swUrl).catch(() => {
        // Ignore SW registration errors on unsupported contexts
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) {
      setShowGuideModal(true);
      return;
    }
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
      } catch {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  }, [deferredPrompt, isInstalled]);

  return (
    <PwaInstallContext.Provider
      value={{
        canInstallNatively: Boolean(deferredPrompt),
        isInstalled,
        triggerInstall,
      }}
    >
      {children}

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="lime-glow flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                  HOB
                </span>
                <div>
                  <h2
                    id="pwa-install-title"
                    className="font-display text-lg font-extrabold text-[var(--text-primary)]"
                  >
                    {isInstalled
                      ? "House Of Bowls Installed"
                      : "Save App to Home Screen"}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Quick 1-tap access like a native app
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isInstalled ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] p-4 text-sm font-semibold text-[var(--text-primary)]">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>
                  House Of Bowls is already saved on your home screen!
                </span>
              </div>
            ) : isIos ? (
              <ol className="mt-4 space-y-2.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                <li className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                    1
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap the <strong className="text-[var(--text-primary)]">Share</strong> icon
                    <Share className="inline h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                    2
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Scroll down and tap{" "}
                    <strong className="text-[var(--text-primary)]">
                      Add to Home Screen
                    </strong>
                    <PlusSquare className="inline h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />.
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                    3
                  </span>
                  <span>
                    Tap <strong className="text-[var(--text-primary)]">Add</strong> — the{" "}
                    <strong className="text-[var(--accent-primary)]">HOB</strong> app icon will
                    appear on your home screen!
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                <li className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                    1
                  </span>
                  <span>
                    Open your browser menu{" "}
                    <strong className="text-[var(--text-primary)]">(⋮)</strong> or
                    click the install icon in the address bar.
                  </span>
                </li>
                <li className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-extrabold text-[var(--accent-ink)]">
                    2
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Choose{" "}
                    <strong className="text-[var(--text-primary)]">
                      Install app / Add to Home screen
                    </strong>
                    <Smartphone className="inline h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="lime-glow mt-5 min-h-11 w-full cursor-pointer rounded-full bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}
