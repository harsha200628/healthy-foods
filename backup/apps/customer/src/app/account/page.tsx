"use client";

import Link from "next/link";
import {
  CalendarCheck2,
  ChevronRight,
  LogOut,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import { formatAddressOneLine } from "@/lib/addresses";
import { useCustomerAuth } from "@/components/providers/AuthProvider";
import { MobileTabBar } from "@/components/storefront/MobileTabBar";
import { Navbar } from "@/components/storefront/Navbar";
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  InstagramIcon,
  WHATSAPP_NUMBER,
  WHATSAPP_URL,
  WhatsAppIcon,
} from "@/components/storefront/SocialLinks";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function AccountPage() {
  const { user, profile, addresses, loading, logout } = useCustomerAuth();

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-32 md:pb-12">
      <Navbar />
      <main id="main-content" className="py-6 sm:py-12">
        <Container className="max-w-2xl space-y-5">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
              My Account
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Your personal profile, registered mobile number, and saved
              delivery locations.
            </p>
          </div>

          {loading ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
              Loading your account details...
            </div>
          ) : !user ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                  <UserCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                    Sign in to your account
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Access your saved addresses, mobile number, and order
                    updates.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--accent-primary)] px-6 text-sm font-bold text-[var(--accent-ink)] lime-glow hover:bg-[var(--accent-primary-hover)]"
                >
                  Sign In with Password
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Create Account
                </Link>
              </div>
              <div className="mt-5 grid gap-3 text-left sm:grid-cols-2">
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-[#25D366]/35 bg-[#25D366]/10 p-4 shadow-2xs transition-colors hover:bg-[#25D366]/18"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-[#05180c]">
                      <WhatsAppIcon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Chat on WhatsApp
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        Direct chat · +91 {WHATSAPP_NUMBER}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#25D366]" aria-hidden="true" />
                </a>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-[#E1306C]/35 bg-[#E1306C]/10 p-4 shadow-2xs transition-colors hover:bg-[#E1306C]/18"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white">
                      <InstagramIcon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Instagram
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        @{INSTAGRAM_HANDLE}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#f06292]" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : (
            <>
              {/* Customer Personal Profile Card */}
              <section
                aria-labelledby="profile-heading"
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                      <UserCircle2 className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <div>
                      <Badge tone="green" className="mb-1 gap-1">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Active Customer
                      </Badge>
                      <h2
                        id="profile-heading"
                        className="font-serif text-xl font-bold text-[var(--text-primary)]"
                      >
                        {profile?.name ?? "Customer"}
                      </h2>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void logout()}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </Button>
                </div>

                <dl className="mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Full Name
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      {profile?.name ?? "Customer"}
                    </dd>
                  </div>

                  <div className="rounded-2xl bg-[var(--bg-elevated)]/70 p-3.5">
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Registered Mobile
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      <Phone
                        className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>{profile?.phoneNumber || "Not set"}</span>
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Saved Delivery Addresses Preview */}
              <section
                aria-labelledby="account-addresses-heading"
                className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="account-addresses-heading"
                    className="font-serif text-lg font-semibold text-[var(--text-primary)]"
                  >
                    Saved Delivery Addresses ({addresses.length})
                  </h2>
                  <Link
                    href="/addresses"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                  >
                    <span>Manage</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {addresses.length === 0 ? (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    No delivery addresses saved yet.{" "}
                    <Link
                      href="/addresses"
                      className="font-semibold text-[var(--accent-primary)] underline"
                    >
                      Add an address
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {addresses.map((addr) => (
                      <li
                        key={addr.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[var(--text-primary)]">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <Badge tone="green">Default</Badge>
                          )}
                          <span className="text-[var(--text-muted)]">
                            · {addr.recipientName} ({addr.phone})
                          </span>
                        </div>
                        <p className="mt-1 text-[var(--text-secondary)]">
                          {formatAddressOneLine(addr)}
                        </p>
                        {addr.deliveryNotes && (
                          <p className="mt-0.5 text-[var(--text-muted)]">
                            Note: {addr.deliveryNotes}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Quick Navigation Rows */}
              <div className="grid gap-3 sm:grid-cols-2">
                <Link
                  href="/subscriptions"
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-accent-soft)]/55 p-4 shadow-2xs transition-colors hover:bg-[var(--bg-accent-soft)] sm:col-span-2"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-ink)]">
                      <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Healthy Meal Subscriptions
                      </span>
                      <span className="block text-xs text-[var(--text-secondary)]">
                        6-Day Weekly &amp; 24-Day Monthly packs · Pick 1 or multiple sets/day · Free delivery
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                </Link>

                <Link
                  href="/orders"
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xs transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                      <PackageCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        My Orders
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        View order history &amp; live status
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                </Link>

                <Link
                  href="/addresses"
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xs transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-accent-soft)] text-[var(--accent-primary)]">
                      <MapPin className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Add / Edit Addresses
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        Set default or pin GPS location
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                </Link>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-[#25D366]/35 bg-[#25D366]/10 p-4 shadow-2xs transition-colors hover:bg-[#25D366]/18"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-[#05180c]">
                      <WhatsAppIcon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Chat on WhatsApp
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        Direct chat · +91 {WHATSAPP_NUMBER}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#25D366]" aria-hidden="true" />
                </a>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-[#E1306C]/35 bg-[#E1306C]/10 p-4 shadow-2xs transition-colors hover:bg-[#E1306C]/18"
                >
                  <span className="inline-flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white">
                      <InstagramIcon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-[var(--text-primary)]">
                        Instagram
                      </span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        @{INSTAGRAM_HANDLE}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#f06292]" aria-hidden="true" />
                </a>
              </div>
            </>
          )}
        </Container>
      </main>
      <MobileTabBar />
    </div>
  );
}
