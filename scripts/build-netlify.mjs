import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const distDir = path.join(root, "dist-netlify");
const customerOut = path.join(root, "apps", "customer", "out");
const ownerOut = path.join(root, "apps", "owner", "out");

const sharedEnv = {
  ...process.env,
  NETLIFY: "true",
  GITHUB_PAGES: "false",
  NEXT_PUBLIC_FIREBASE_API_KEY:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ??
    "AIzaSyBJzJCpYp2IoiegK3Gv9gMQkw7C9-82kKo",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    "healthy-foods-2e04e.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "healthy-foods-2e04e",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ??
    "healthy-foods-2e04e.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "6698764243",
};

console.log("Building Customer storefront for Netlify (/)...");
execSync("npm --workspace=apps/customer run build", {
  stdio: "inherit",
  env: {
    ...sharedEnv,
    NEXT_PUBLIC_FIREBASE_APP_ID:
      process.env.NEXT_PUBLIC_CUSTOMER_FIREBASE_APP_ID ??
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID ??
      "1:6698764243:web:0d5a63faa2a923b70fd126",
  },
});

console.log("Building Owner portal for Netlify (/owner)...");
execSync("npm --workspace=apps/owner run build", {
  stdio: "inherit",
  env: {
    ...sharedEnv,
    NEXT_PUBLIC_FIREBASE_APP_ID:
      process.env.NEXT_PUBLIC_OWNER_FIREBASE_APP_ID ??
      "1:6698764243:web:fc6823db1d1f0f710fd126",
    NEXT_PUBLIC_OWNER_EMAIL:
      process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "gcreddyprofessional@gmail.com",
  },
});

console.log("Assembling dist-netlify/ bundle...");
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(path.join(distDir, "owner"), { recursive: true });
fs.cpSync(customerOut, distDir, { recursive: true });
fs.cpSync(ownerOut, path.join(distDir, "owner"), { recursive: true });
console.log("Netlify bundle ready at dist-netlify/");
