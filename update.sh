#!/usr/bin/env bash
set -euo pipefail

# =========================================================
# Manual Build & Restart Script for cPanel SSH / Terminal
# Project: agri_store1 | Domain: shop.avinia.ir
# Default Path: /home/mjzgukzg/repositories/agri_store1
# =========================================================

CPANEL_USER="mjzgukzg"
REPO_NAME="agri_store1"
PRIMARY_DIR="/home/${CPANEL_USER}/repositories/${REPO_NAME}"
ALT_DIR="/home/${CPANEL_USER}/shop.avinia.ir"

if [ -d "${PRIMARY_DIR}/.git" ] || [ -f "${PRIMARY_DIR}/package.json" ]; then
  APP_DIR="${PRIMARY_DIR}"
elif [ -d "${ALT_DIR}" ]; then
  APP_DIR="${ALT_DIR}"
else
  echo "❌ Error: Neither ${PRIMARY_DIR} nor ${ALT_DIR} was found."
  exit 1
fi

echo "📂 Working directory: ${APP_DIR}"
cd "${APP_DIR}"

# Activate cPanel Node.js virtual environment (Node 22 or 20)
NODE_VENV_FOUND=0
for VENV_ACTIVATE in \
  "/home/${CPANEL_USER}/nodevenv/repositories/${REPO_NAME}/22/bin/activate" \
  "/home/${CPANEL_USER}/nodevenv/repositories/${REPO_NAME}/20/bin/activate" \
  "/home/${CPANEL_USER}/nodevenv/${REPO_NAME}/22/bin/activate" \
  "/home/${CPANEL_USER}/nodevenv/${REPO_NAME}/20/bin/activate" \
  "/home/${CPANEL_USER}/nodevenv/shop.avinia.ir/22/bin/activate" \
  "/home/${CPANEL_USER}/nodevenv/shop.avinia.ir/20/bin/activate"
do
  if [ -f "${VENV_ACTIVATE}" ]; then
    echo "🟢 Activating nodevenv: ${VENV_ACTIVATE}"
    # shellcheck disable=SC1090
    source "${VENV_ACTIVATE}"
    NODE_VENV_FOUND=1
    break
  fi
done

if [ "${NODE_VENV_FOUND}" -eq 0 ]; then
  echo "⚠️ nodevenv not found in standard paths; using system Node: $(command -v node || echo 'not found')"
fi

echo "⬇️ Pulling latest changes from origin main..."
if [ -d ".git" ]; then
  git pull origin main
else
  echo "ℹ️ Not a git repository, skipping git pull."
fi

echo "📦 Installing dependencies..."
if [ -f "package-lock.json" ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

echo "🛠️ Building frontend & server bundle (dist/server.cjs)..."
npm run build

if [ -f ".htaccess" ]; then
  cp -f .htaccess dist/.htaccess
fi

echo "🔐 Setting permissions on dist/ (755 dirs / 644 files)..."
chmod 755 dist
find dist -type d -exec chmod 755 {} +
find dist -type f -exec chmod 644 {} +

echo "🔄 Triggering LiteSpeed / Passenger restart..."
mkdir -p tmp
touch tmp/restart.txt

echo "✅ Deploy & restart completed for ${APP_DIR}!"
