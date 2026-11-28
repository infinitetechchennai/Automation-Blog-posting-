# Docker Production Deployment & GitHub Actions CI/CD Guide

Using **Docker & Docker Compose** provides **100% complete container isolation**. It does not install Node.js on your host OS and **cannot conflict with any other application** on your server.

---

## 1. Why Docker Makes Your Server 100% Safe

1. **Complete Sandbox Isolation:** Node.js, packages, and code run entirely inside the `autoposter-app` Docker container. No global system libraries or Node versions on your server are ever touched.
2. **Dedicated Port Mapping (`5005:5005`):** Only port `5005` is mapped to your host. It will never collide with ports 80, 443, 3000, 8080, etc.
3. **Automatic Restart:** Container has `restart: unless-stopped` enabled, so if your server reboots, Autoposter boots back up automatically.
4. **Persistent Storage:** Uploaded featured images are persisted in `./uploads` so they are safe during rebuilds.
5. **Disk Cleanliness:** The deployment script automatically runs `docker image prune -f` after each update to prevent disk buildup.

---

## 2. One-Time Server Setup (Takes 2 Minutes)

On your server, run:

```bash
# 1. Create app folder and clone your repository
sudo mkdir -p /var/www/autoposter
sudo chown -R $USER:$USER /var/www/autoposter
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git /var/www/autoposter
cd /var/www/autoposter

# 2. Create the server environment file
cat << 'EOF' > server/.env
PORT=5005
NODE_ENV=production
MONGO_URI=your_mongodb_atlas_connection_string
ENCRYPTION_SECRET=your_encryption_secret_key
GEMINI_API_KEY=your_gemini_api_key_here
EOF

# 3. Start the Docker container for the first time
docker compose up -d --build
```

Verify it is running:
```bash
docker ps
# You will see: autoposter-app (0.0.0.0:5005->5005/tcp)
```

---

## 3. GitHub Secrets Configuration (For Automated CI/CD)

Go to your repository on GitHub:
**Settings ➔ Secrets and variables ➔ Actions ➔ New repository secret**

Add these secrets:

| Secret Name | Value | Description |
| :--- | :--- | :--- |
| `SERVER_HOST` | `123.45.67.89` | Your server's public IP address or domain |
| `SERVER_USER` | `ubuntu` or `root` | Your SSH user |
| `SERVER_SSH_KEY` | `-----BEGIN OPENSSH PRIVATE KEY-----...` | Your private SSH key with server access |
| `SERVER_PORT` | `22` | SSH port (optional, default 22) |
| `SERVER_APP_DIR` | `/var/www/autoposter` | Target path on server (default `/var/www/autoposter`) |

---

## 4. How Automated Deployment Works

From now on, you **never** need to touch the server manually:

1. Edit your code locally on your computer.
2. Push to GitHub:
   ```bash
   git add .
   git commit -m "New update"
   git push origin main
   ```
3. **GitHub Actions automatically:**
   - Connects to your server via SSH.
   - Pulls the latest commits.
   - Rebuilds the Docker container (`docker compose build`).
   - Restarts the container with zero downtime (`docker compose up -d`).
   - Cleans up dangling images (`docker image prune -f`).
   - All other applications on the server keep running without any interruption!
