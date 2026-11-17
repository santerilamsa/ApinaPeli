# Firebase-tulostaulukon käyttöönotto

Peli toimii ilman Firebasea; tulostaulukko vain piilotetaan, kunnes alla olevat
asetukset on tehty.

## 1. Luo Firebase-projekti
1. Mene osoitteeseen <https://console.firebase.google.com> ja kirjaudu Google-tilillä.
2. **Create a project** → anna nimi (esim. `canopy-dash`) → Google Analytics voi olla pois päältä.

## 2. Ota kirjautumistavat käyttöön
1. Vasen valikko: **Build → Authentication** → **Get started**.
2. Välilehti **Sign-in method** → **Anonymous** → **Enable** → **Save**.
3. Samassa listassa **Add new provider → Email/Password** → kytke ylin
   **Email/Password** päälle (älä *Email link*) → **Save**.

Pelaaja saa automaattisesti anonyymin tunnuksen. Kun hän luo tilin
(sähköposti + salasana), sama tunnus säilyy, ja tähdet, avatut kentät, paras
tulos ja nimimerkki tallentuvat pilveen.

## 3. Luo Firestore-tietokanta
1. **Build → Firestore Database** → **Create database**.
2. Sijainniksi esim. `eur3 (europe-west)`.
3. Valitse **Start in production mode**.

## 4. Lisää tietoturvasäännöt
1. Firestore → välilehti **Rules**.
2. Korvaa sisältö tiedoston [`firestore.rules`](firestore.rules) sisällöllä.
3. **Publish**.

Säännöt sallivat jokaisen lukea tulostaulukon, mutta pelaaja voi kirjoittaa vain
oman rivinsä, vain järkevillä arvoilla, eikä voi laskea omaa parasta tulostaan.
Pilvitallennuksen (`players`) voi lukea ja kirjoittaa vain pelaaja itse.

Kun `firestore.rules` muuttuu, liitä se uudelleen konsoliin ja paina **Publish**.

## 5. Hae web-sovelluksen asetukset
1. Ratas-ikoni → **Project settings** → kohta **Your apps** → web-ikoni `</>`.
2. Anna nimi, **älä** valitse Firebase Hostingia → **Register app**.
3. Näet `firebaseConfig`-olion. Tarvitset siitä neljä arvoa:
   `apiKey`, `authDomain`, `projectId`, `appId`.

> Firebasen web-`apiKey` ei ole salaisuus: se näkyy joka tapauksessa pelaajan
> selaimessa. Tietoturva tulee kohdan 4 säännöistä.

## 6. Paikallinen kehitys
Luo projektin juureen tiedosto `.env.local` (git ei ota sitä mukaan):

```
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="....firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_APP_ID="1:...:web:..."
```

Käynnistä `npm run dev` uudelleen, jotta arvot luetaan.

## 7. Vercel
1. Vercel → projekti → **Settings → Environment Variables**.
2. Lisää samat neljä muuttujaa (kaikkiin ympäristöihin).
3. **Deployments** → uusin julkaisu → **⋯ → Redeploy**.
   Arvot luetaan buildin aikana, joten ilman uutta buildia ne eivät tule voimaan.

## Tietomalli
`leaderboards/stage-{n}/scores/{uid}` = `{ name, score, time, updatedAt }`
- yksi rivi per pelaaja per kenttä, pelaajan paras kenttäpistemäärä
- `n` on kentän järjestysnumero nollasta alkaen

`daily/{YYYYMMDD}/scores/{uid}` = `{ name, score, time, outfit?, updatedAt }`
- päivän haasteen tulokset, oma lista joka päivälle (UTC-päivä)

`timetrials/stage-{n}/times/{uid}` = `{ name, timeMs, outfit?, updatedAt }`
- aika-ajon nopein aika per pelaaja per kenttä

`players/{uid}` = `{ progress, bestScore, nickname, outfit?, stats?, achievements?, updatedAt }`
- kirjautuneen pelaajan pilvitallennus; yhdistetään laitteen omaan
  tallennukseen kirjautuessa (tähti jää, jos se on saatu kummassa tahansa)

## Testitilien poisto
Authentication → **Users** → rivin **⋮ → Delete account**. Poista samalla
Firestoresta `players/{uid}` ja tarvittaessa tulostaulukkorivit.
