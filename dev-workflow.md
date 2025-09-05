# 🔄 Development Workflow

## Local Development:
```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your credentials

# Run migrations
npm run migrate

# Start development server
npm run dev
```

## Deployment Process:
1. Make changes locally
2. Test with `npm run dev`
3. Commit changes: `git add . && git commit -m "feature: description"`
4. Push to GitHub: `git push`
5. Railway auto-deploys from GitHub

## Environment Variables in Railway:
- Go to your project dashboard
- Click "Variables" tab
- Add each variable from your .env file
- Click "Deploy" to apply changes

## Monitoring:
- Railway provides logs in the dashboard
- Use `/api/health` endpoint for uptime monitoring
- Set up alerts in Railway dashboard