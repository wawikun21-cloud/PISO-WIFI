# Pixel login page: drop-in files

1. Copy `client/src/components/features/auth/*` into your project (overwrites LoginPage.jsx).
2. In `client/`: `npm install @fontsource-variable/pixelify-sans`
3. `npm run dev` and open /login

New files: PixelCharacter.jsx, pixelSprite.js, usePixelGaze.js, pixel-login.css
Changed:   LoginPage.jsx (auth logic untouched; layout + failure shake added)
