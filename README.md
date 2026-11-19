# Apinarata 🐒

2D-tasohyppelypeli, jossa apina loikkii viidakon läpi, kerää banaaneja ja kukistaa
jokaisen kentän lopussa maailman pomon. Peli toimii selaimessa ja asennettavana
sovelluksena (PWA) puhelimella ja tietokoneella, myös ilman nettiyhteyttä.

## Sisällys
- [Teknologiat](#teknologiat)
- [Miten peli toimii](#miten-peli-toimii)
- [Projektin rakenne](#projektin-rakenne)
- [Kehitys](#kehitys)
- [Julkaisu](#julkaisu)

---

## Teknologiat

| Osa | Teknologia | Mihin |
|---|---|---|
| Käyttöliittymä | **React 19** + **TypeScript** | Valikot, HUD, ikkunat ja paneelit |
| Tyylit | **Tailwind CSS 4** | Kaikki käyttöliittymän ulkoasu |
| Ikonit | **lucide-react** | Napit ja merkit (sydän, pokaali, kello…) |
| Pelimoottori | Oma moottori, **Canvas 2D** | Fysiikka, viholliset, pomot ja piirtäminen 60 fps |
| Äänet | **Web Audio API** | Kaikki äänet syntetisoidaan koodissa, äänitiedostoja ei ole |
| Build | **Vite 8** | Kehityspalvelin ja tuotantobuild |
| Asennettava sovellus | **vite-plugin-pwa** (Workbox) | Manifest, Service Worker, offline-tuki |
| Taustapalvelu | **Firebase**: Firestore + Authentication | Tulostaulukot, tilit ja pilvitallennus |
| Hosting | **Vercel** | Julkaisu automaattisesti jokaisesta pushista |
| Työkalut | **tsx** | Kenttägeneraattorin ajaminen |


---

## Miten peli toimii

### Pelaaminen
- **Liikkuminen:** nuolet / A–D tai ruudun napit. **Hyppy:** välilyönti / W / ↑.
  Ilmassa voi hypätä toisen kerran (tuplahyppy pyörähdyksellä).
- **Seinähyppy:** kun apina osuu ilmassa korkeaan seinään ja suunta on seinää
  kohti, se liukuu hitaasti alas. Hyppy **päästämällä suunnasta irti** ponnistaa
  seinästä poispäin ja antaa tuplahypyn takaisin. Jos suunta on yhä seinää kohti,
  hyppy on tavallinen tuplahyppy ylöspäin, joten lyhyeksi jäänyt hyppy pelastuu.
- **Hypyn korkeus** riippuu siitä, kuinka kauan hyppynappia pitää pohjassa.
  Peli antaa armoa: hypyn voi aloittaa vielä hetken reunalta pudottuaan
  ("coyote time"), ja juuri ennen laskeutumista painettu hyppy lasketaan.
- **Viholliset:** kovakuoriaiset, tukaanit, hämähäkit (laskeutuvat langassa) ja
  lepakot (syöksyvät lähelle tultaessa) kaatuvat hyppäämällä niiden päälle.
  **Siilin** päälle ei voi hypätä: sen yli on hypättävä. Piikit, vierivät
  kookospähkinät ja kuopat satuttavat.
- **Kentän osat:** liikkuvat lautat, murenevat kivet, pomppusienet, keinuvat
  liaanit ja ylöspäin puhaltavat tuulet.
- **Sydämiä on 3.** Kuoppaan pudotessa palataan viimeiseen tarkistuspisteeseen.
  Jokainen tarkistuspiste antaa lisäelämän, ja täysillä sydämillä saa enintään
  kaksi kultaista bonussydäntä.
- **Kilpi** pomoareenan reunalla ottaa yhden osuman vastaan.

### Kentät ja vaikeustasot
Kenttiä on 72, jaettuna yhdeksään kategoriaan, joissa kussakin on 8 kenttää.
Jokainen kategoria on oma maailmansa, jolla on oma maisemansa, pomonsa ja
vihollisensa: suossa hyppivät sammakot, vuorilla puskevat vuohet, temppelissä
skarabeukset ja lattiasta nousevat piikit, tulivuorella salamanterit ja
tulisuihkut, jääluolassa liukas jää, pingviinit ja jääpiikit. Taivaspuutarhan
(Kiipeily) kentät kulkevat myös ylös ja alas: portaita ylös tasanteille,
jyrkänteitä alas laaksoihin ja luolakäytäviä. Pimeässä luolassa näkee vain apinan,
soihtujen ja tulikärpästen ympärille. Koralliriutalla uidaan ja sukelletaan:
happi riittää noin 10 sekuntia, ja kuplista saa lisää. Valikossa kentät
näkyvät maailmakarttana, jonka viimeinen pysäkki on maailman mega-pomo.

Jokaisessa maailmassa on omat esteensä ja eläimensä (myös vanhoissa kentissä):

| Rooli | Viidakko | Suo | Vuoret | Temppeli | Tulivuori | Jääluola | Taivaspuutarha |
|---|---|---|---|---|---|---|---|
| Syöksyvä lintu | tukaani | sudenkorento (siksak) | haukka (nopea) | korppikotka | tulilintu | lumipöllö (syvä syöksy) | leppäkerttu |
| Vierivä | kookos | tukki (hidas) | lohkare | kivipallo | laavakivi | lumipallo (nopea) | vesimeloni |
| Maaeste | piikkipensas | myrkkylätäkkö | terävät kivet | metallipiikit | laavalampi | jääpiikit | ohdakkeet |
| Pomppu | sieni | lootuskukka | tuhkelo | kultainen pomppualusta | höyryaukko | jääsieni | auringonkukka |
| Kävelijä | kuoriainen | sammakko | vuohi | skarabeus | salamanteri | pingviini | etana (hidas) |
| Piikikäs | siili | kilpikonna | piikkisika | skorpioni | magmasiili | huurresiili | piikkitoukka |
| Roikkuva | hämähäkki | käärme | hämähäkki | hämähäkki | tulihämähäkki | jäähämähäkki | puutarhahämähäkki |
| Lentävä | lepakko | hyttynen | lepakko | lepakko | hiillepakko | jäälepakko | ampiainen |
| Lautta / mureneva | puu / sammalkivi | lumpeenlehti / laho tukki | kivilaatta | hiekkakivi | basaltti | jäälautta / jäälohko | pilvi / pilvenhattara |

Kaikissa kentissä, myös vanhoissa, on lisäksi uusia esteitä: heiluvia
piikkipalloja, katosta putoavia kiviä (tärisevät ensin), sivulle puhaltavia
tuulettimia, katkeavia köysisiltoja sekä ovia, jotka aukeavat painonapista
(vaikeammissa maailmoissa ovi sulkeutuu muutaman sekunnin päästä). Monessa
kentässä on myös **salainen huone**: halkeillutta kohtaa maassa voi hyppiä,
ja kolmannella laskeutumisella se murtuu. Alla on banaaneja ja pomppualusta
takaisin ylös.

Kentät maailmoittain:

| Helppo | Keskivaikea | Vaikea | Mestari | Legenda | Myyttinen | Kiipeily | Pimeys | Sukellus |
|---|---|---|---|---|---|---|---|---|
| *Viidakko* | *Suo* | *Vuoret* | *Muinainen temppeli* | *Tulivuori* | *Jääluola* | *Taivaspuutarha* | *Pimeä luola* | *Koralliriutta* |
| Breeze Meadow | Mossy Marsh | Emerald Pass | Temple Gate | Ash Fields | Frost Gate | Hedge Hill | Lantern Tunnel | Sunny Shallows |
| Vine Lagoon | Sunset Bayou | Thorn Gorge | Hedgehog Halls | Ember Bridges | Icicle Hall | Rainbow Stairs | Firefly Grotto | Coral Gardens |
| Sunlit Canopy | Waterfall Steps | Storm Ridge | Bat Crypts | Magma Falls | Slippery Slopes | Beehive Bluffs | Echo Chambers | Jellyfish Bay |
| Banana Grove | Crumbling Causeway | Sky Ledges | Ember Sanctum | Obsidian Steps | Frozen Falls | Snail Valley | Amber Mines | Shipwreck Cove |
| Coconut Cove | Lily Lagoon | Avalanche Ridge | Sunken Shrine | Smoke Chimneys | Penguin Pass | Windmill Heights | Glowworm Gallery | Stormy Lagoon |
| Toucan Treetops | Mangrove Maze | Windy Crags | Golden Vault | Lava Lake | Crystal Caverns | Hollow Gardens | Shadow Depths | Kelp Forest |
| Liana Labyrinth | Bog Bridges | Cloud Steps | Serpent Stairs | Fire Peak | Aurora Ridge | Petal Peaks | Crystal Dark | Sunset Reef |
| Firefly Hollow | Toucan Mire | Eagle Peak | Moonlit Gauntlet | Heart of the Volcano | Heart of the Glacier | Queen's Garden | Heart of Darkness | Octopus Grotto |

Kunkin maailman kolme uusinta kenttää (rivit 5–7) ovat pidempiä ja tiheämpiä:
niissä on enemmän esteitä ja vihollisia. Mestari- ja Legenda-kentissä on seiniä,
jotka voi ylittää vain seinähypyllä, sekä hämähäkit, siilit ja lepakot.

Jokaisen kategorian ensimmäinen kenttä on aina auki. Seuraava aukeaa, kun
edellinen on läpäisty. Jo läpäisty kenttä pysyy auki, vaikka sen eteen olisi
lisätty uusia kenttiä.

### Pomot
Jokaisen kentän lopussa on maailman pomo, ja maali aukeaa vasta, kun pomo on
kaatunut. Pomoon osutaan hyppäämällä sen päälle, ja jokaisen osuman jälkeen se
nopeutuu, eikä samaa osumaa voi toistaa heti. Areenalla on tasanne, jolle voi
hypätä karkuun.

Pomo vaikeutuu kategorian edetessä ja saa uusia temppuja. Kategorian viimeisen
kentän pomo on mega-versio: isompi, ja puolessa välissä elämiä se raivostuu
(toinen vaihe).

| Maailma | Pomo | Miten voitetaan |
|---|---|---|
| Viidakko | Gorilla | Banaaniheitot, loikat ja lyönnit; hyppää päähän |
| Suo | Krokotiili | Ui piilossa ja nappaa kuplien kohdalta; hyppää selkään, kun se lepää pinnalla. Myöhemmin hännänisku, tuplanappaus ja vesisylky |
| Vuoret | Jättiläiskotka | Lentää ulottumattomissa, syöksyy merkittyyn kohtaan ja jää hetkeksi maahan: silloin päälle. Myöhemmin kivisade ja siipituuli |
| Pimeä luola | Suurlepakko | Lentää pimeydessä, syöksyy merkittyyn kohtaan ja jää hetkeksi maahan: hyppää päälle. Myöhemmin kivisade ja kirkaisu |
| Koralliriutta | Mustekala | Lyö lonkerolla punaisen alueen kohdalle; lonkero jää jumiin ja pää painuu: hyppää päähän. Myöhemmin mustepallot ja lonkeropyyhkäisyt |
| Taivaspuutarha | Kuningatarmehiläinen | Lentää korkealla, syöksyy pistämään merkittyyn kohtaan ja jää hetkeksi maahan: hyppää päälle. Myöhemmin hunajasade ja siipituuli |
| Jääluola | Mammutti | Rynnistää liukkaalla jäällä ja törmää seinään, jolloin se on hetken pyörällä päästään: hyppää päähän. Myöhemmin lumipallot, jääpuikkosade ja edestakainen rynnäkkö |
| Tulivuori | Tulikäärme | Kaivautuu laavaan ja purkautuu hehkuvan merkin kohdalta kaarena areenan yli; jää sitten väsyneenä maahan: hyppää selkään. Myöhemmin tulipallot, tulipatsaat ja tuplahyppy |
| Temppeli | Muinainen kivijättiläinen | Kävelee kohti ja iskee nyrkit maahan (shokkiaallot), jolloin nyrkit jäävät hetkeksi jumiin: hyppää päähän ja osu kristalliin. Myöhemmin kivenheitto, maasta nousevat pilarit ja kieriminen kivipallona |

### Tähdet ja pisteet
Jokaisesta kentästä voi saada 3 tähteä: **läpäisy**, **kaikki banaanit** ja
**ei yhtään osumaa**. Tähdet kerätään toisistaan riippumatta ja ne säilyvät.
Pisteitä saa banaaneista, vihollisista, tarkistuspisteistä, pomosta ja
jäljelle jääneistä sydämistä.

### Päivän haaste
Joka päivä uusi kenttä, sama kaikille pelaajille. Kenttä rakennetaan päivämäärästä
(UTC) samalla generaattorilla kuin pelin muut generoidut kentät, ja viikonpäivä
määrää vaikeuden. Päivän haasteella on oma tulostaulunsa (`daily/{päivä}/scores`).
Se ei vaikuta tähtiin eikä kenttien avautumiseen.

### Saavutukset ja vaatekaappi
- **Saavutuksia** on 17, esimerkiksi 100 banaania, 25 seinähyppyä, kaikki kategorian
  kentät ja päivän haaste kolmena päivänä. Uudesta saavutuksesta tulee ilmoitus
  ruudun yläreunaan.
- **Asut** aukeavat tähdillä (5, 10, 15, 25, 35, 45 ja 60 tähteä): otsanauhan ja
  turkin värejä, lehväkruunu, aurinkolasit, merirosvohattu, kruunu ja kosminen
  turkki. Valittu asu näkyy pelissä ja tulostauluissa.
- **Piilotetut aarteet:** jokaisessa kentässä on kultainen apinapatsas pienellä
  tasanteella alhaalla kuilussa: sinne pitää pudottautua tarkasti ja hypätä
  tuplahypyllä takaisin ylös. Mitä vaikeampi maailma, sitä syvemmällä tasanne on
  (95–180 px). Ilman sopivaa kuilua patsas on korkealla. Aarre tallentuu,
  kun kenttä läpäistään. Kun maailman kaikki 8 aarretta on löydetty, aukeaa
  maailman oma asu: tutkimusmatkailija (viidakko), sammakkohattu (suo),
  vuorikiipeilijä (vuoret), faarao (temppeli), magma (tulivuori), huurre (jääluola),
  mehiläinen (taivaspuutarha), kaivosmies (pimeä luola) ja sukeltaja (koralliriutta).

### Kieli ja asetukset
Asetuksista (ratas-ikoni) vaihdetaan kieli **suomi / englanti** ja äänet päälle
tai pois. Kieli valitaan ensimmäisellä kerralla laitteen kielen mukaan.
Ääninappi (tai M-näppäin) mykistää efektit ja musiikin, ja valinta muistetaan.

- **Musiikki:** jokaisella maailmalla on oma silmukkakappale, ja pomotaistelussa
  soi nopeampi versio. Musiikki tehdään Web Audiolla, joten äänitiedostoja ei ole.
- **Helpotustila:** 5 sydäntä ja peli 80 % nopeudella. Tuloksia ei lähetetä
  tulostauluille.
- **Peliohjain (PS5 / Xbox):** tikku tai ristiohjain liikuttaa, ✕ / A hyppää ja
  aloittaa, Options pysäyttää.

### Aika-ajo
Läpäistyn kentän voi ajaa kelloa vastaan. Paras ajo tallentuu ja toistuu
seuraavalla kerralla läpinäkyvänä **haamuapinana**, jota vastaan kilpaillaan.
Aika-ajosta ei saa tähtiä eikä pisteitä.

### Tulostaulukot, tilit ja tallennus
- **Paikallisesti** (selaimen `localStorage`) tallentuvat tähdet, avatut kentät,
  parhaat tulokset, aika-ajojen haamut, tilastot, saavutukset, asu, kieli ja
  nimimerkki.
- **Tulostaulukot** (Firestore): paras pistemäärä ja nopein aika jokaiselle
  kentälle sekä päivän haasteen tulokset. Pelaaja saa automaattisesti anonyymin
  Firebase-tunnuksen.
- **Tili** (sähköposti ja salasana) yhdistetään anonyymiin tunnukseen. Silloin
  edistyminen, tilastot, saavutukset ja asu tallentuvat pilveen (`players/{uid}`)
  ja kulkevat laitteelta toiselle.
  Kirjautuessa laitteen ja pilven tiedot yhdistetään niin, ettei mitään katoa.
- **Tietoturvasäännöt** ([`firestore.rules`](firestore.rules)): kuka tahansa voi
  lukea tulostaulukot, mutta jokainen voi kirjoittaa vain omaa riviään ja vain
  järkevillä arvoilla. Oma ennätys voi vain parantua.

Ilman Firebase-asetuksia peli toimii normaalisti, ja verkko-ominaisuudet vain
piilotetaan.

### Mobiili ja PWA
- Peli asennetaan aloitusnäytölle selaimen valikosta. Androidilla se avautuu
  koko ruudun tilassa.
- Kosketusnapit näkyvät kosketusnäytöillä. Ne pysyvät painettuina, vaikka sormi
  liukuisi napin reunan yli.
- Kamera skaalautuu niin, että jokainen näyttö näkee kentästä yhtä suuren alueen.
- Service Worker tallentaa pelin laitteelle, joten sitä voi pelata myös ilman
  nettiyhteyttä.

---

## Projektin rakenne

```
src/
  App.tsx              Sovelluksen tila: pelimoottori, valikot, tallennus ja synkronointi
  main.tsx             Käynnistys
  i18n.ts              Suomen- ja englanninkieliset tekstit
  game/
    engine.ts          Pelisilmukka, fysiikka, viholliset, pomot, seinähyppy, aika-ajo
    renderer.ts        Kaikki piirtäminen canvasille (myös asut)
    levels.ts          Alkuperäiset kentät ja kategoriat
    levelsExtra.ts     Generoidut Easy/Medium/Hard-kentät
    levelsExpert.ts    Generoidut Mestari-kentät
    generator.ts       Kenttägeneraattori (hyppyjen tarkistus pelin fysiikalla)
    daily.ts           Päivän haaste
    achievements.ts    Tilastot ja saavutukset
    outfits.ts         Asut
    themes.ts          Kenttien väriteemat
    progress.ts        Tähdet, avautuvat kentät ja tallennuksen yhdistäminen
    timeTrials.ts      Aika-ajojen ennätykset ja haamut
    audio.ts           Syntetisoidut äänet
    types.ts           Yhteiset tyypit
  components/          React-komponentit (valikko, HUD, ikkunat, paneelit)
  lib/
    firebase.ts        Firebasen laiska alustus ja kirjautuminen
    leaderboard.ts     Tulostaulukot ja nimimerkki
    account.ts         Tilit ja pilvitallennus
scripts/
  generate-levels.ts   Kirjoittaa generoidut kentät tiedostoihin
firestore.rules        Firestoren tietoturvasäännöt
FIREBASE.md            Firebasen käyttöönotto-ohje
```

### Pelimoottori lyhyesti
- `PlatformerEngine` (`engine.ts`) pyörittää peliä `requestAnimationFrame`-silmukassa.
  Jokaisella ruudulla se päivittää ensin tilan (`update`) ja piirtää sitten (`render`).
- Moottori kertoo Reactille muutoksista callbackeilla: tilan vaihtuminen, HUD:n
  päivitys sekä kentän läpäisy ja häviö. React ei piirrä peliä, joten pelin
  ruudut eivät aiheuta React-renderöintejä.
- Kentät ovat pelkkää dataa (`StageDefinition`): tasot, viholliset, banaanit,
  tarkistuspisteet ja pomo.

### Kenttägeneraattori
[`src/game/generator.ts`](src/game/generator.ts) rakentaa kenttiä siemenluvun ja
vaikeustason perusteella. Jokainen reitin hyppy simuloidaan pelin omalla
fysiikalla ennen kuin se hyväksytään. Vaikeustaso määrää, kuinka suurella
varmuusmarginaalilla hypyn on onnistuttava ja tarvitaanko tuplahyppyä tai
seinähyppyä. Samaa generaattoria käyttävät kiinteät kentät
([`scripts/generate-levels.ts`](scripts/generate-levels.ts)) ja päivän haaste.

```bash
npx tsx scripts/generate-levels.ts
```

Skripti kirjoittaa tiedoston `src/game/levelsExtra.ts` uudelleen. Uudet kentät
lisätään aina listan **loppuun**, koska tallennukset ja tulostaulukot viittaavat
kenttiin niiden järjestysnumerolla.

---

## Kehitys

Vaatimukset: **Node.js 22**.

```bash
npm install
```

```bash
npm run dev
```

Kehityspalvelin käynnistyy osoitteeseen <http://localhost:3000>.

| Komento | Mitä tekee |
|---|---|
| `npm run dev` | Kehityspalvelin |
| `npm run build` | Tuotantobuild kansioon `dist/` |
| `npm run preview` | Tuotantobuildin esikatselu |
| `npm run lint` | TypeScript-tarkistus (`tsc --noEmit`) |

### Firebase (vapaaehtoinen)
Tulostaulukot ja tilit tarvitsevat Firebase-projektin. Kopioi asetukset
tiedostoon `.env.local`:

```
VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="....firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_APP_ID="..."
```

Koko käyttöönotto on ohjeessa [FIREBASE.md](FIREBASE.md).

---

## Julkaisu

Peli on Vercelissä. Jokainen push `main`-haaraan julkaisee uuden version
automaattisesti. Firebase-muuttujat asetetaan Vercelissä kohdassa
**Settings → Environment Variables**. Niiden muuttamisen jälkeen tarvitaan
uusi build (**Redeploy**).

Jos säännöt ([`firestore.rules`](firestore.rules)) muuttuvat, ne liitetään
Firebase-konsoliin kohdassa **Firestore → Rules → Publish**.
