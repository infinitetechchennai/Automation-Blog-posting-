# 100% Automated Zero-Touch Production Deployment

With this updated workflow, **you never have to SSH into the server to create `.env` files or clone any code!**

GitHub Actions automatically writes your `.env` on the server using your **GitHub Secrets**, pulls the pre-built Docker container, and restarts it on port `5005`.

---

## 1. The GitHub Secrets You Need to Add

In your GitHub repository:  
👉 **Settings ➔ Secrets and variables ➔ Actions ➔ New repository secret**

Add these secrets:

| Secret Name | What Value to Put |
| :--- | :--- |
| `SERVER_HOST` | Your server's public IP address |
| `SERVER_USER` | Your SSH username (`ubuntu` or `root`) |
| `SERVER_SSH_KEY` | Your private SSH key (must have access to the server) |
| `SERVER_APP_DIR` | `/var/www/autoposter` *(optional, defaults to this automatically)* |
| `MONGO_URI` | Your MongoDB Atlas connection string |
| `ENCRYPTION_SECRET` | Your 32-character encryption secret |
| `GEMINI_API_KEY` | Your Gemini API key from Google AI Studio |

---

## 2. How the `.env` Is Generated Automatically

Inside `.github/workflows/deploy.yml`, GitHub Actions runs this command on your server automatically during deployment:

```bash
cat << 'EOF' > "$APP_DIR/.env"
PORT=5005
NODE_ENV=production
MONGO_URI=${{ secrets.MONGO_URI }}
ENCRYPTION_SECRET=${{ secrets.ENCRYPTION_SECRET }}
GEMINI_API_KEY=${{ secrets.GEMINI_API_KEY }}
EOF
```

* You **never** have to log in to the server manually.
* If you ever want to change your Gemini key or MongoDB URI, you just edit the Secret in GitHub, and your next deployment updates the server automatically!

---

## 3. How to Deploy

Whenever you make any changes locally, just push to GitHub:
```bash
git add .
git commit -m "Update app"
git push origin main
```

**GitHub Actions will:**
1. Compile the React client and build the Docker image in GitHub's cloud.
2. Push the image to GitHub Container Registry.
3. SSH into your server.
4. Auto-generate the `/var/www/autoposter/.env` file with your credentials.
5. Pull the Docker container and start it on port `5005`.
6. Prune old images to protect your disk space.
7. Keep all your other server applications running untouched with zero downtime!
