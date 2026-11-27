# Staplarna

Kotten har plockat åtta bär i gläntan. Barnet drar dem från skålen till rätt stapel på en tavla:
först efter **färg** (blå och röd), sedan efter **storlek** (stor och liten). Staplarna växer uppåt,
siffrorna under dem visar antalet, och när alla bär står på plats frågar Kotten vilken stapel som är
högst — eller lägst. Till slut står båda sorteringarna av *samma* åtta bär sida vid sida.

Tränar **datamodellering på förskolenivå**: att välja en egenskap, bygga en representation (ett
piktogram av bär) och läsa av mest/minst ur det man själv rest. Forskning: "Beyond classification:
how preschool children select attributes and construct variables in data modeling" (Frontiers in
Psychology 2026, PMC13731299) — femåringar strukturerar samma material olika beroende på vilket
kriterium de väljer; EDC:s Preschool Data Tool Box beskriver samma trappa i klassrummet.

## Bären

Åtta bär med två egenskaper. Fördelningen är vald så att båda sorteringarna ger **5 och 3**:

| | blå | röd | summa |
| --- | --- | --- | --- |
| stor | 1 | 2 | 3 |
| liten | 2 | 3 | 5 |
| summa | 3 | 5 | 8 |

Samma bär ligger bakom båda tabellraderna — det är hela poängen med slutskärmen.

## Rundan

1. **Sortera efter färg** — BLÅ till vänster, RÖD till höger. Fel stapel ger ett vänligt nej och
   bäret går tillbaka; efter två försök lyser rätt stapel. Inget tas bort, inget straffas.
2. **Frågan** — "Vilken stapel är högst?" Staplarna är tryckytor. Rätt svar: pling, konfetti,
   stjärna och rösten säger kvittot ("Fem röda och tre blå!").
3. **Sortera efter storlek** — samma åtta bär tillbaka i skålen, nu LITEN/STOR, och frågan gäller
   vilken stapel som är *lägst*.
4. **Slutskärmen** — båda bilderna sida vid sida, med antal under varje stapel.

Fyra stjärnor: en när varje sortering är klar, en för varje rätt svar.

## Filer

- `index.html` — skal, iPad-metataggar, manifest, og-bild
- `app.js` — allt spel: canvas, WebAudio, röst, testkrok `window.__sp`
- `kotten.js` — figuren (`KOTTEN.drawAtFeet`)
- `ljud/` — tio färdiga röstfiler från Shipholm + `lines.js` (mening → fil)
- `ljud/roster.txt` — meningarna som spelas in
- `sma-ljud.js` — tyst pet när ett tryck inte träffar något som svarar
- `sw.js` — cache-first, `kotten-staplarna-v1`
- `larare.html` — lärarsida (Lgr22, vad barnet tränar, spelguide, "Bra att veta")
- `icon-180.png` / `icon-512.png` — tavla med två bärstaplar (`verktyg/ikon-staplarna.py`)

## Testkrok

```js
__sp.state()       // screen, rond, phase, kvar, stacks, stars, svar, errs
__sp.start()       // starta om från början
__sp.correct()     // dra första bäret i skålen till rätt stapel (riktiga pekanrop)
__sp.wrong()       // dra det till fel stapel — ska ge vänligt nej
__sp.auto()        // lägg alla kvarvarande bär rätt
__sp.answer()      // svara rätt på frågan
__sp.tapGroup(g)   // tryck på en stapel
__sp.slut()        // hoppa till slutskärmen
__sp.layout()      // layoutmatrisen (porträtt/landskap)
__sp.allBars()     // ritar alla fyra bärsorterna, returnerar felfältet
```

## AI

Innehållet (bär, repliker, kvitton, lärarsidans text) är skrivet av AI när spelet byggdes och ligger
färdigt i `app.js`/`ljud/roster.txt`. Inget skickas till AI när barnet spelar, inget barns data
lämnar enheten och barnet kan inte få ett oväntat svar. Ingen mikrofon används.