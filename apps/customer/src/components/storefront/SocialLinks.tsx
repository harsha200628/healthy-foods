"use client";

import { Download } from "lucide-react";
import { usePwaInstall } from "@/components/providers/PwaProvider";

export const WHATSAPP_NUMBER = "8296196499";
export const WHATSAPP_URL = `https://wa.me/91${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi House Of Bowls! I would like to order or ask about your bowls and meal plans.",
)}`;
export const WHATSAPP_CUSTOMISE_URL = `https://wa.me/91${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  "Hi House Of Bowls! I would like to customise my meal subscription plan.",
)}`;
export const INSTAGRAM_HANDLE = "houseofbowls_hob";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

export function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.24-1.64a11.92 11.92 0 0 0 5.82 1.49h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.2-1.25-6.2-3.51-8.41ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.7.97.99-3.61-.24-.37a9.89 9.89 0 0 1-1.52-5.23c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.84-9.91 9.84Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function InstagramIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function SocialIconButtons({ className = "" }: { className?: string }) {
  const { triggerInstall, isInstalled } = usePwaInstall();

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => void triggerInstall()}
        aria-label={
          isInstalled
            ? "House Of Bowls app installed"
            : "Save House Of Bowls app to home screen"
        }
        title={isInstalled ? "App installed" : "Add App to Home Screen"}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-accent-soft)] text-[var(--accent-primary)] transition-all hover:scale-105 hover:bg-[var(--accent-primary)] hover:text-[var(--accent-ink)] active:scale-95 md:h-10 md:w-10"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
      </button>
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with House Of Bowls on WhatsApp (${WHATSAPP_NUMBER})`}
        title={`WhatsApp: +91 ${WHATSAPP_NUMBER}`}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#25D366]/45 bg-[#25D366]/14 text-[#25D366] transition-all hover:scale-105 hover:bg-[#25D366] hover:text-[#06140b] active:scale-95 md:h-10 md:w-10"
      >
        <WhatsAppIcon className="h-4 w-4" />
      </a>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
        title={`Instagram: @${INSTAGRAM_HANDLE}`}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E1306C]/45 bg-[#E1306C]/14 text-[#f06292] transition-all hover:scale-105 hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:text-white active:scale-95 md:h-10 md:w-10"
      >
        <InstagramIcon className="h-4 w-4" />
      </a>
    </div>
  );
}

export function FloatingSocialDock({
  hideOnMobile = false,
}: {
  hideOnMobile?: boolean;
}) {
  const { triggerInstall, isInstalled } = usePwaInstall();

  return (
    <div
      className={`fixed bottom-[82px] right-3.5 z-30 flex flex-col gap-2.5 md:bottom-6 md:right-6 ${
        hideOnMobile ? "hidden md:flex" : "flex"
      }`}
    >
      <button
        type="button"
        onClick={() => void triggerInstall()}
        aria-label={
          isInstalled
            ? "House Of Bowls app installed"
            : "Add House Of Bowls app to home screen"
        }
        title={isInstalled ? "App installed" : "Add App to Home Screen"}
        className="lime-glow flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--accent-primary)] text-[var(--accent-ink)] transition-transform duration-150 hover:scale-110 active:scale-95 md:h-12 md:w-12"
      >
        <Download className="h-5 w-5" aria-hidden="true" />
      </button>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
        title={`Instagram: @${INSTAGRAM_HANDLE}`}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E1306C]/50 bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white shadow-[0_8px_24px_rgba(225,48,108,0.4)] transition-transform duration-150 hover:scale-110 active:scale-95 md:h-12 md:w-12"
      >
        <InstagramIcon className="h-5 w-5" />
      </a>
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat on WhatsApp (${WHATSAPP_NUMBER})`}
        title={`WhatsApp: +91 ${WHATSAPP_NUMBER}`}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-[#05180c] shadow-[0_8px_26px_rgba(37,211,102,0.5)] transition-transform duration-150 hover:scale-110 active:scale-95 md:h-12 md:w-12"
      >
        <WhatsAppIcon className="h-5 w-5" />
      </a>
    </div>
  );
}
