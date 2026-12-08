# Apinarata 🐒

[![CI](https://github.com/santerilamsa/ApinaPeli/actions/workflows/ci.yml/badge.svg)](https://github.com/santerilamsa/ApinaPeli/actions/workflows/ci.yml)

## Pelin lisääminen kännykkään

Peli asennetaan puhelimen aloitusnäytölle sovelluksena. Asennuksen jälkeen se
toimii myös ilman nettiyhteyttä.

https://apina-peli.vercel.app/

### Android (Chrome)
1. Avaa pelin osoite Chromessa.
2. Napauta oikean yläkulman **⋮**-valikkoa.
3. Valitse **Asenna sovellus** (tai **Lisää aloitusnäytölle**).
4. Vahvista napauttamalla **Asenna**.

### iPhone / iPad (Safari)
1. Avaa pelin osoite Safarissa.
2. Napauta alareunan **Jaa**-painiketta (neliö, josta nuoli ylös).
3. Valitse **Lisää Koti-valikkoon**.
4. Napauta oikeasta yläkulmasta **Lisää**.

Peli löytyy nyt aloitusnäytöltä apinakuvakkeesta.

## Teknologiapino

| Osa | Teknologia |
|---|---|
| Käyttöliittymä | React 19, TypeScript |
| Tyylit | Tailwind CSS 4, Lucide-ikonit |
| Peli | Oma pelimoottori ja piirto Canvas 2D:llä, äänet Web Audio API:lla |
| Kentät | Oma kenttägeneraattori, joka tarkistaa jokaisen hypyn pelin fysiikalla |
| Rakennus | Vite 8 |
| Sovellus | PWA (vite-plugin-pwa): asennettava, toimii ilman nettiä |
| Tulostaulut ja pilvitallennus | Firebase (Firestore ja Authentication) |
| Yksikkötestit | Vitest |
| E2E-testit | Playwright: peli käynnistyy tietokoneen ja puhelimen näytöllä |
| CI | GitHub Actions: tyyppitarkistus, testit, build ja E2E jokaisessa PR:ssä |
| Julkaisu | Vercel |
