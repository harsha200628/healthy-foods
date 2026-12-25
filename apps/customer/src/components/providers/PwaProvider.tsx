"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, PlusSquare, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __hobInstallPrompt?: BeforeInstallPromptEvent | null;
  }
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
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isIos, setIsIos] = useState(false);

  const syncPrompt = useCallback((evt: BeforeInstallPromptEvent | null) => {
    promptRef.current = evt;
    setDeferredPrompt(evt);
  }, []);

  useEffect(() => {
    setIsIos(detectIos());

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    // Grab any event captured by the inline <head> script before hydration
    if (window.__hobInstallPrompt) {
      syncPrompt(window.__hobInstallPrompt);
    }

    const handleReady = () => {
      if (window.__hobInstallPrompt) {
        syncPrompt(window.__hobInstallPrompt);
      }
    };

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const bipe = e as BeforeInstallPromptEvent;
      window.__hobInstallPrompt = bipe;
      syncPrompt(bipe);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      window.__hobInstallPrompt = null;
      syncPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener("hob:installready", handleReady);
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("hob:installready", handleReady);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, [syncPrompt]);

  const waitForPrompt = useCallback(async (timeoutMs: number) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ready = promptRef.current ?? window.__hobInstallPrompt ?? null;
      if (ready) {
        promptRef.current = ready;
        return ready;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return promptRef.current ?? window.__hobInstallPrompt ?? null;
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) {
      setShowGuideModal(true);
      return;
    }

    // Use native Install / Cancel dialog immediately on 1st click (waiting briefly
    // only on non-iOS browsers in case the SW is still finishing activation).
    let activePrompt = promptRef.current ?? window.__hobInstallPrompt ?? null;
    if (!activePrompt && !detectIos()) {
      activePrompt = await waitForPrompt(1200);
    }

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        window.__hobInstallPrompt = null;
        syncPrompt(null);
      } catch {
        setShowGuideModal(true);
      }
      return;
    }

    // Apple iOS Safari & browsers without native prompt support
    setShowGuideModal(true);
  }, [isInstalled, syncPrompt, waitForPrompt]);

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
            className="w-full max-w-sm rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-elevated)] sm:p-6"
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
                      ? "App Already Installed"
                      : "Install House Of Bowls?"}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isInstalled
                      ? "Saved on your home screen"
                      : "Save the HOB app icon to your home screen"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isInstalled ? (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] p-3.5 text-xs font-semibold text-[var(--text-primary)]">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>House Of Bowls is already saved on your home screen.</span>
              </div>
            ) : isIos ? (
              <div className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
                <p className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
                  <Share
                    className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>
                    iPhone/iPad Safari requires 1 extra tap: press{" "}
                    <strong className="text-[var(--text-primary)]">Share</strong>{" "}
                    below, then{" "}
                    <strong className="text-[var(--text-primary)]">
                      Add to Home Screen
                    </strong>{" "}
                    <PlusSquare
                      className="inline h-3.5 w-3.5 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    .
                  </span>
                </p>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 text-xs text-[var(--text-secondary)]">
                <Smartphone
                  className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>
                  Open browser menu{" "}
                  <strong className="text-[var(--text-primary)]">(⋮)</strong> →{" "}
                  <strong className="text-[var(--text-primary)]">
                    Install app / Add to Home screen
                  </strong>
                  .
                </span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-11 cursor-pointer rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="lime-glow min-h-11 cursor-pointer rounded-full bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-primary-hover)]"
              >
                {isInstalled ? "OK" : "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}
