# Zero-Code Server Deployment Guide (Pure Cloud Docker Image via GHCR)

In this setup, **NO SOURCE CODE EVER TOUCHES YOUR SERVER**.

* **Local Machine / GitHub:** Holds your source code, branches, and edits.
* **GitHub Cloud:** Compiles the React Vite frontend and builds the Docker container in the cloud.
* **Your Production Server:** Holds **0 lines of code**. It only pulls the compiled, running Docker image from GitHub Container Registry (`ghcr.io`).

---

## 1. Why This Is the Most Secure Architecture

1. **Zero Source Code on Server:** If anyone accesses your server, there are no repository files, no `.jsx`, no `.js`, and no git history.
2. **Zero Pollution of Server:** No Node.js or npm packages are installed on your server host.
3. **Zero Conflict With Existing Apps:** Autoposter runs completely isolated in Docker mapped to port `5005`.
4. **Automated via GitHub Actions:** Every `git push origin main` automatically compiles in GitHub's cloud and restarts the container on your server.

---

## 2. One-Time Server Setup (Takes 60 Seconds)

You do **NOT** need to clone any git repository on your server.

Simply SSH into your server and run:

```bash
# 1. Create the isolated folder
sudo mkdir -p /var/www/autoposter/uploads
sudo chown -R $USER:$USER /var/www/autoposter

# 2. Create the server environment file
cat << 'EOF' > /var/www/autoposter/.env
PORT=5005
NODE_ENV=production
MONGO_URI=your_mongodb_atlas_connection_string
ENCRYPTION_SECRET=d8a4f91e3b6241a798c11e74f5a892b1
GEMINI_API_KEY=your_gemini_api_key_here
EOF
```

That is **ALL** that is needed on your server!

---

## 3. GitHub Secrets Configuration (For Automated CI/CD)

Go to your GitHub repository:  
**Settings ➔ Secrets and variables ➔ Actions ➔ New repository secret**

Add these 4 secrets:

| Secret Name | Value | Description |
| :--- | :--- | :--- |
| `SERVER_HOST` | `123.45.67.89` | Your server's public IP address or domain |
| `SERVER_USER` | `ubuntu` or `root` | Your SSH user |
| `SERVER_SSH_KEY` | `-----BEGIN OPENSSH PRIVATE KEY-----...` | Your private SSH key (must have access to the server) |
| `SERVER_APP_DIR` | `/var/www/autoposter` | Target path on server (default `/var/www/autoposter`) |

---

## 4. How Deployment Works

Every time you push code from your local machine:
```bash
git add .
git commit -m "Your update"
git push origin main
```

**GitHub Actions automatically:**
1. Spins up an Ubuntu runner in GitHub's cloud.
2. Compiles your React Vite frontend and builds the production Docker image.
3. Pushes the Docker image to GitHub Container Registry (`ghcr.io`).
4. Connects to your server via SSH.
5. Downloads **only the compiled Docker image** and starts it on port `5005`.
6. Prunes old images to save hard drive space.
7. **No code files are ever copied to your server!**
