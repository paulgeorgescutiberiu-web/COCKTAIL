# Cocktail Philosophy pentru Mac

Programul „Cocktail Philosophy Mac” (Electron). Fereastra lui încarcă aplicația publicată (`index.html`), deci **orice schimbare din `src/` apare și aici fără reinstalare**. Se reinstalează doar când se schimbă ceva în `mac/app/`.

- `app/main.js`: fereastra, meniul, descărcările, linkurile externe, conectarea Google.
- `app/preload.js`: legătura cu aplicația web (prompt, insigna din Dock, Google).
- `/mac.html` (în rădăcină): conectarea Google, făcută în browser. Trimite rezultatul doar la 127.0.0.1. Fără ea, conectarea din Mac nu merge.

## Construire

```bash
cd mac && npm install && npm run build
npx electron-fuses write --app "out/Cocktail Philosophy Mac-darwin-arm64/Cocktail Philosophy Mac.app" RunAsNode=off EnableNodeOptionsEnvironmentVariable=off EnableNodeCliInspectArguments=off OnlyLoadAppFromAsar=on
codesign --force --deep -s - "out/Cocktail Philosophy Mac-darwin-arm64/Cocktail Philosophy Mac.app"   # pe Linux: rcodesign sign
```

Apoi se mută în `~/Applications`. Teste (date inventate, Google simulat): `npm test` (pe Linux, cu `xvfb-run`).
