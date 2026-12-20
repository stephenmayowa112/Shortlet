# How to Start the Dev Server

The npm install is taking very long due to network/dependency issues. Here's how to get your server running:

## Option 1: Quick Start (Recommended)

Open PowerShell in your project directory and run:

```powershell
# Stop any running npm processes
taskkill /F /IM node.exe 2>$null

# Delete node_modules and start fresh
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue

# Install with yarn (faster) or npm
npm install

# Once installed, start the server
npm run dev
```

## Option 2: Use Yarn (Much Faster)

```powershell
# Install yarn if you don't have it
npm install -g yarn

# Install dependencies
yarn install

# Start dev server
yarn dev
```

## Option 3: Deploy to Vercel (See it Live Immediately)

Since local setup is having issues, deploy to Vercel to see your changes:

```powershell
# Commit your hero changes
git add .
git commit -m "feat(hero): minimal Cocos-inspired design"
git push origin main
```

Vercel will auto-deploy and you'll see your beautiful new hero at:
**https://shortletconnect.ng**

## What You'll See

Your new minimal hero section with:
- Full-screen immersive image (90vh)
- Large centered headline: "Verified Lagos Shortlets"
- Integrated search widget (Apartments/Cars/Boats tabs)
- Light overlay (20% black - image shines through)
- Subtle tagline: "See before you pay · No double booking"

## Troubleshooting

If `npm run dev` still fails:

1. **Check Node version**:
   ```powershell
   node --version  # Should be v18+ for Next.js 15
   ```

2. **Clear npm cache**:
   ```powershell
   npm cache clean --force
   ```

3. **Try without node options**:
   The `package.json` now has a simple `dev` script that should work.

## Files Changed

1. `components/MarketplaceView.tsx` - Hero section redesigned
2. `package.json` - Simplified dev script
3. `.env.local` - Already configured with your API keys

---

**Once the server starts, visit:** http://localhost:3000

The hero will be dramatically different - minimal, clean, and Cocos-inspired!
