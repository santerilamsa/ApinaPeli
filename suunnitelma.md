# Apinarata – jatkokehityssuunnitelma

Tähän kootaan työn alla olevat asiat, tulevat suunnitelmat ja ideat. Päivitetään
aina, kun jotain valmistuu tai uusi idea tulee.

## Työn alla

- (ei mitään juuri nyt)

## Ideat (ei vielä aloitettu)

Merkinnät: ⭐ = suositeltu seuraavaksi, (S) = pieni työ, (M) = keskikokoinen, (L) = iso.

### Pelattavaa
- **Krokotiili ja tulikäärme erilaisemmiksi (M):** molemmat piiloutuvat ja ponnahtavat
  esiin; esim. käärmeelle laavanousu tai krokotiilille tukkien heittely
- ⭐ **Lisää pystysuuntaista menoa (M):** hissit ja sienilinkoja on nyt tavallisissa
  kentissä; jäljellä ilmavirrat ja niiden tuominen myös ylös-alas-kenttiin sekä botti,
  joka osaa käyttää niitä
- **Lisää kohtauksia (S):** esim. ilmavirtakuilu, liaaniketju, putoavien kivien käytävä
  ja kaksi seinäkiipeilyä peräkkäin (torni); jokainen tarkistetaan hyppyfysiikalla
- **Kenttäideat myös kiipeily- ja vesikenttiin (M):** niillä on omat generaattorit,
  joihin ideat ja kohtaukset eivät vielä vaikuta
- ⭐ **Pomokisa (M):** kaikki 9 maailman pomoa peräkkäin samoilla sydämillä, oma
  tulostaulu ja palkintoasu
- **Kahden pelaajan peli samalla laitteella (L):** toinen apina ohjaimella, kamera
  seuraa molempia, pomo kaatuu yhteistyöllä
- **Lisää eläinten erilaisia liikkeitä (M):** suon käärme sylkee, haukka nappaa
  apinan hetkeksi kiinni, pingviini liukuu kuiluun asti, etana jättää liukkaan vanan
- **Lisää esteitä (M):** liikkuvat piikkiseinät, vipusillat, teleportit, laavanousu
- **Pimeisiin kenttiin lyhty (S):** kerättävä lyhty, joka kasvattaa valon sädettä
- **Vesikenttiin virtaukset (S):** vedenalaiset virrat, jotka kuljettavat apinaa
- **Kenttäeditori (L):** omien kenttien teko ja jakaminen koodilla kaverille
- **Viikkohaaste (M):** pidempi generoitu kenttä kerran viikossa, oma tulostaulu
- **Päivän haasteen putki (S):** montako päivää peräkkäin, palkinto 7 päivän putkesta
- **Päivän haaste uusilla maailmoilla (S):** päivän haaste myös Legenda-, Myyttinen-
  ja Kiipeily-tasolla (nyt vain Keskivaikea, Vaikea ja Mestari)
- **Kaverihaamut aika-ajossa (M):** kilpaile kaverin parasta ajoa vastaan
- **Tähtikauppa (M):** banaaneilla ostettavia asuja ja hattuja

### Saavutukset
- (S) Kaikki 72 aarretta, mega-pomo kaadettu osumatta, pelattu ohjaimella
- (S) Kenttä läpi ilman tuplahyppyä, 10 tarkistuspisteen lisäelämää, kaikki
  9 maailmaa läpäisty, salainen huone löydetty

### Tuntuma ja viimeistely
- ⭐ **Pomojen nimet suomeksi (S)** suomenkielisessä pelissä (esim. "Marsh Croc"
  → "Rämeen krokotiili")
- **Äänenvoimakkuus erikseen (S):** musiikille ja efekteille omat liukusäätimet
- **Värinä (S):** Android-puhelimilla lyhyt värähdys osumista ja pomon kaatumisesta
- **Lyhyt opastus (S):** ensimmäisen kentän alkuun vinkit hypystä, tuplahypystä ja
  liaaneista
- **Tilastosivu (S):** banaanit, viholliset, aarteet, peliaika ja lempimaailma
- **Pystysuuntainen parallaksi (S):** taustan maisema liikkuu myös ylös-alas
  kiipeilykentissä
- **Kenttien esikatselukuva (M):** pieni kuva kentästä valikon maailmakartassa
- **Saavutettavuus (S):** värisokeille sopivat varoitusvärit ja isommat napit

### Tekniikka
- **Pienempi latauspaketti (M):** pääpaketti on jo noin 740 kt, koska kaikkien 72
  kentän data on mukana; maailmojen kentät voisi ladata vasta, kun niitä pelataan
- **Suorituskyky vanhoilla puhelimilla (M):** piirron keventäminen (esim.
  maisemien välimuisti), FPS-mittari asetuksiin
- **Bottiajot testeiksi (M):** kentät, pomot ja aarteet skriptiksi, jotta jokaisen
  muutoksen jälkeen voi tarkistaa kaikki 72 kenttää yhdellä komennolla
- **GitHub Actions (S):** `npm test` ja `npm run lint` jokaisesta pushista
- **Firestoren sääntöjen testit (S):** `@firebase/rules-unit-testing` emulaattorilla
- **Fysiikkatestit (M):** hypyn korkeus, tuplahyppy ja coyote time
- **Koodin jako (M):** `engine.ts` ja `renderer.ts` ovat isoja; pomot ja maailmat
  omiin tiedostoihinsa

## Avoimet asiat
- Uudistettujen kenttien (id 8–48 ja 57–64) netin aika-ajo- ja pistetaulukot ovat
  vanhojen ratojen tuloksia: ne kannattaa tyhjentää Firebase-konsolista
  (`timetrials/stage-N` ja `leaderboards/stage-N`, N = 7–47 ja 56–63). Laitteen omat aika-ajoennätykset
  ja haamut näiltä kentiltä poistuvat automaattisesti
- Päivitetyt `firestore.rules` pitää julkaista Firebase-konsolissa (mm.
  pilvitallennuksen kenttäraja nostettu 60 → 100)
- Musiikki on kuunneltava korvin ja PS5-ohjain kokeiltava oikealla ohjaimella
- Uudet pitkät kentät, tulikäärme, jääluolan liukas jää, mammutti ja
  ylös-alas-, pimeät ja vesikentät kannattaa pelata itse läpi: botti läpäisee ne, mutta vaikeustaso
  ja tuntuma on hyvä tarkistaa oikealla pelaajalla

## Valmiit (viimeisimmät)
- **Kenttäideat ja kohtaukset** (haara feat/stage-variety): jokaisella generoidulla
  kentällä on yksi pääidea nimensä mukaan (kivet, sienet, lautat, murenevat, korkeuserot,
  vihollisputki, lentäjät, seinät). Idean oma mekaniikka näkyy useammin ja muut harvemmin.
  Lisäksi generaattori sekoittaa kenttiin käsin suunniteltuja kohtauksia: kivirivi kuilun
  yli, leijuvat portaat ylös, laakso ja nousu pois, mureneva silta, kahden lautan ketju,
  hissi, sienilinko korkealle ja vihollisputki. Jokainen hyppy tarkistetaan
  hyppyfysiikalla (pienille tasoille myös hillitty hyppy). Kaikki generoidut kentät
  luotiin uudelleen; päivän haaste saa idean siemenestä.
- **Bossit erilaisiksi:** kuningatarmehiläinen ja suurlepakko eivät enää käytä kotkan
  tekoälyä. Mehiläinen lentää kasia, syöksyy lattiaa pitkin (hyppää yli) ja juuttuu
  reunaan, ja hunaja jättää hidastavia läikkiä. Lepakko syöksyy matalassa kaaressa (pysy
  maassa, se menee yli), kirkaisu pimentää valot ja se lähettää pikkulepakoita.
- **Mustekala-areenan taso korjattu** (haara fix/octopus-arena-ledge): taso oli
  mustekalan pään kohdalla, nyt se on bossin vasemmalla puolella
- **Uusi ulkoasu (frontend design):** kaarnanruskea ja banaaninkeltainen paletti,
  Lilita One + Nunito, maailmat omilla taivasväreillään, iso aloitusnappi, joka
  pysyy näkyvissä, ja leveillä näytöillä kaksi palstaa
- **Pilvitallennuksen kenttäraja korjattu:** säännöt sallivat vain 60 kenttää,
  vaikka kenttiä on 72
- **Testit Vitestillä** (`npm test`): tallennus ja edistyminen, kenttägeneraattori,
  päivän haaste ja kaikkien 72 kentän datan tarkistus
- **Sukelluskenttien banaanikorjaus:** banaaneja oli kiviseinien sisällä, joten
  "kaikki banaanit" -tähteä ei voinut saada
- **Uudet esteet kaikkiin kenttiin** (myös vanhoihin): heiluvat piikkipallot,
  putoavat kivet, tuulettimet, katkeavat köysisillat, ovet ja painonapit
- **Salaiset huoneet:** halkeillut kohta murtuu kolmannella laskeutumisella
- **Kahdeksas maailma: Pimeä luola** (Pimeys): näkyvyys vain valojen ympärillä,
  soihdut, tulikärpäset, kaivosmiesasu ja Suurlepakko-pomo
- **Yhdeksäs maailma: Koralliriutta** (Sukellus): uinti, sukellus seinien ali,
  happi ja kuplat, kalat, meduusat, ravut, merisiilit, sukeltaja-asu ja Mustekala-pomo
- **Lisäelämä jokaisesta tarkistuspisteestä** (enintään kaksi kultaista bonussydäntä)
- **Seitsemäs maailma: Taivaspuutarha** (Kiipeily): 8 ylös-alas-kenttää omalla
  generaattorilla (portaat ylös, jyrkänteet alas, luolat), etanat, leppäkertut,
  ampiaiset, pilvilautat, oma musiikki, mehiläisasu ja Kuningatarmehiläinen-pomo
- **Kuudes maailma: Jääluola** (Myyttinen): 8 kenttää, liukas jää, pingviinit,
  jääpiikit, lumipöllöt, lumipallot, oma musiikki, huurre-asu ja Mammutti-pomo
  (rynnäkkö ja törmäys, lumipallot, jääpuikkosade; mega-versio Mammuttikuningas)
- **Jokaisella maailmalla omat esteet ja eläimet kaikissa kentissä** (linnut,
  vierivät, maaesteet, pomput, piikikkäät, roikkujat, lentäjät, lautat ja murenevat)
- **Viides maailma: Tulivuori** (Legenda): 8 kenttää, salamanterit, tulisuihkut,
  oma musiikki, magma-asu ja Tulikäärme-pomo (kaivautuu, hyppää kaarena,
  sylkee tulta, tulipatsaat, mega-versio Tulikäärmekuningas)
- **3 uutta, pidempää ja tiheämpää kenttää jokaiseen maailmaan** (8 kenttää per maailma)
- **Neljän helpon aarteen korjaus:** käsin sijoitetut salaiset tasanteet
  (Breeze Meadow, Sunlit Canopy, Sky Ledges) ja kuilutasanne Toucan Mireen
- Uudet saavutukset: Legenda, Aarteenmetsästäjä, Aarteenvartija
- Vaikeammat Vaikea-kentät ja aarteet kuiluissa
- Maailmojen musiikki, piilotetut aarteet ja aarreasut, helpotustila, peliohjaintuki
- Neljä maailmaa omine pomoineen ja vihollisineen, maailmakartta
