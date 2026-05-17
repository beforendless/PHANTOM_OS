/**
 * PM2 — PHANTOM OS production (Hetzner / Ubuntu 22.04).
 * cwd = каталог репозитория (рядом с ecosystem.config.js).
 * Переменные: загрузите из .env перед стартом (см. scripts/start.sh) или задайте в shell.
 */
const path = require("path");

const root = path.resolve(__dirname);
const logDir = path.join(root, "logs");

module.exports = {
  apps: [
    {
      name: "phantom-next",
      cwd: root,
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3000",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 20,
      min_uptime: "10s",
      max_memory_restart: "900M",
      kill_timeout: 15_000,
      wait_ready: false,
      merge_logs: true,
      error_file: path.join(logDir, "next-error.log"),
      out_file: path.join(logDir, "next-out.log"),
      env: {
        NODE_ENV: "production",
      },
      env_production: {
        NODE_ENV: "production",
      },
    },
    {
      name: "phantom-socket",
      cwd: root,
      script: "node_modules/tsx/dist/cli.mjs",
      args: "server/socket.ts",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 30,
      min_uptime: "5s",
      max_memory_restart: "700M",
      kill_timeout: 10_000,
      merge_logs: true,
      error_file: path.join(logDir, "socket-error.log"),
      out_file: path.join(logDir, "socket-out.log"),
      env: {
        NODE_ENV: "production",
      },
      env_production: {
        NODE_ENV: "production",
      },
    },
  ],
};
