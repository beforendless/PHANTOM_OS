#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * Production env validation (no secrets printed).
 * Usage: node scripts/validate-env.cjs
 * Loads .env from repo root when keys missing from process.env.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function parseDotEnv(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function loadFileEnv() {
  const p = path.join(root, ".env");
  if (!fs.existsSync(p)) return {};
  try {
    return parseDotEnv(fs.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}

const fileEnv = loadFileEnv();
const env = { ...fileEnv, ...process.env };

const required = [
  "DATABASE_URL",
  "SESSION_SECRET",
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SOCKET_URL",
  "SOCKET_ORIGIN",
  "INTERNAL_SOCKET_SECRET",
];

let failed = false;
for (const key of required) {
  const v = env[key];
  if (!v || !String(v).trim()) {
    console.error(`[validate-env] missing or empty: ${key}`);
    failed = true;
  }
}

if (env.NODE_ENV === "production" && String(env.SESSION_SECRET || "").length < 32) {
  console.error("[validate-env] SESSION_SECRET must be at least 32 characters in production");
  failed = true;
}

const storageRoot = env.PHANTOM_STORAGE_ROOT || env.UPLOAD_PATH;
if (storageRoot) {
  try {
    const resolved = path.resolve(storageRoot);
    if (resolved.includes("..")) {
      console.error("[validate-env] invalid PHANTOM_STORAGE_ROOT / UPLOAD_PATH");
      failed = true;
    }
  } catch {
    console.error("[validate-env] invalid PHANTOM_STORAGE_ROOT / UPLOAD_PATH");
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}

console.log("[validate-env] OK");
