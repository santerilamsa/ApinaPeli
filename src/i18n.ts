/**
 * Finnish / English UI text.
 *
 * - `t('key', { name: 'x' })` returns the text in the current language and
 *   fills `{name}` placeholders.
 * - React components call `useLang()` once so they re-render when the
 *   language changes; the game engine just calls `t()` when it needs text.
 * - English is the reference: every key must exist in both languages
 *   (TypeScript checks this).
 */
import { useSyncExternalStore } from 'react';

export type Lang = 'fi' | 'en';

const en = {
  // General
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save',
  submit: 'Submit',
  retry: 'Retry',
  loading: 'Loading…',
  score: 'Score',
  bananas: 'Bananas',
  time: 'Time',
  bestScore: 'Best Score',
  stars: 'stars',
  starsCollected: '{n} of {max} stars collected',
  muteAudio: 'Mute audio',
  unmuteAudio: 'Unmute audio',
  muteHint: 'Mute (M)',
  unmuteHint: 'Unmute (M)',

  // Title screen
  tagline: "Swing from jungle vines, ride rising wind updrafts, leap over rolling coconuts, and challenge the guardian of each world.",
  gameMode: 'Game mode',
  adventure: 'Adventure',
  timeTrial: 'Time Trial',
  trialLockedHint: 'Clear a stage to unlock its time trial',
  trialLockedCategoryHint: 'Clear a {category} stage to unlock its time trial',
  difficulty: 'Difficulty',
  categoryStages: '{category} stages',
  stageLockedTrial: '{n}. {name} (time trial locked: clear this stage first)',
  stageLocked: '{n}. {name} (locked: clear {prev} first)',
  previousStage: 'the previous stage',
  clearStar: 'Clear',
  allBananasStar: 'All bananas',
  noHitsStar: 'No hits',
  best: 'Best',
  bestTime: 'Best time',
  raceGhost: 'race your ghost to beat it',
  noTimeYet: 'No time yet. Your best run comes back as a ghost to race.',
  startGame: 'Start Game',
  startTimeTrial: 'Start Time Trial',
  leaderboard: 'Leaderboard',
  account: 'Account',
  signIn: 'Sign in',
  settings: 'Settings',
  controlsHint: 'WASD / Arrows Move · Space Jump (×2 Air Spin) · Wall Jump · Esc Pause',
  dailyChallenge: 'Daily Challenge',
  achievements: 'Achievements',
  wardrobe: 'Wardrobe',

  // Categories
  world_easy: 'Jungle',
  world_medium: 'Swamp',
  world_hard: 'Mountains',
  world_expert: 'Temple',
  cat_easy: 'Easy',
  cat_medium: 'Medium',
  cat_hard: 'Hard',
  cat_expert: 'Expert',

  // HUD
  hearts: 'Hearts: {n} of {max}',
  bananasOf: 'Bananas: {n} of {max}',
  timeIs: 'Time {time}',
  bossHp: '{name} HP {hp} of {max}',
  pauseGame: 'Pause game',
  pauseHint: 'Pause (Esc)',
  moveLeft: 'Move Left',
  moveRight: 'Move Right',
  jump: 'Jump',
  magnetLeft: 'Magnet, {n} seconds left',
  speedLeft: 'Speed boost, {n} seconds left',
  shield: 'Shield',
  shieldReady: 'Shield ready: blocks one hit',

  // Results / pause
  timeSet: 'Time Set!',
  newRecord: 'New Record!',
  trialDone: 'Time Trial Done',
  paused: 'Game Paused',
  stageClear: 'Stage Clear',
  categoryComplete: '{category} Complete!',
  outOfHearts: 'Out of Hearts',
  stage: 'Stage',
  ghostWillRace: '{stage} · your ghost will race this run next time.',
  raceAgainToBeat: '{stage} · race your ghost again to beat it.',
  pausedText: 'Catch your breath in the canopy before leaping back in.',
  youCleared: 'You cleared {stage}.',
  thisStage: 'this stage',
  categoryDone: 'You cleared all {n} {category} stages. {extra}',
  tougherNext: 'Ready for a tougher category?',
  jungleBows: 'The whole jungle bows to you.',
  gameOverText: 'The jungle hazards got the best of you this run.',
  newStars: '+{n} new stars',
  newStar: '+1 new star',
  newStageBest: 'New stage best!',
  fasterThanBest: '−{diff} faster than your best',
  behindBest: '+{diff} behind your best ({best})',
  resume: 'Resume',
  nextStage: 'Next Stage',
  playAgain: 'Play Again',
  restartStage: 'Restart Stage',
  retryTrial: 'Retry Time Trial',
  raceAgain: 'Race Again',
  backToTitle: 'Back to Title',
  dailyDone: 'Daily Challenge Done!',
  dailyDoneText: "Today's stage is cleared. A new one arrives tomorrow.",
  dailyAgain: 'Try Again',

  // Leaderboard
  leaderboardType: 'Leaderboard type',
  scoreTab: 'Score',
  timeTab: 'Time Trial',
  dailyTab: 'Daily',
  previousStageNav: 'Previous stage',
  nextStageNav: 'Next stage',
  closeLeaderboard: 'Close leaderboard',
  loadError: "Couldn't load the leaderboard. Are you online?",
  noScores: 'No scores yet. Be the first!',
  noTimes: 'No times yet. Set the first one!',
  you: '(you)',
  playingAs: 'Playing as',
  change: 'Change',
  scoreHelp: 'Clear a stage to post your best score for it. A new nickname shows up on your next clear.',
  timeHelp: 'Finish a time trial to post your fastest time. A new nickname shows up on your next run.',
  dailyHelp: "Clear today's daily challenge to post your score. Resets every day.",
  signInToKeep: 'Sign in to keep your scores on every device',
  signedInAs: 'Signed in as {email}',
  nicknameLabel: 'Nickname for the leaderboard',
  nicknamePlaceholder: 'e.g. BananaKing',
  nicknameRule: '2–16 characters: letters, numbers, space, _ or -.',
  sendingScore: 'Sending to leaderboard…',
  sendingTime: 'Sending your time…',
  rankOnStage: '#{rank} on this stage',
  fastestOnStage: '#{rank} fastest on this stage',
  newPersonalBest: ' · new personal best!',
  yourBest: ' · your best {best}',
  reachError: "Couldn't reach the leaderboard.",
  today: 'Today',

  // Account
  closeAccount: 'Close account',
  checkingAccount: 'Checking your account…',
  signedInAsLabel: 'Signed in as',
  syncing: 'Syncing…',
  synced: 'Stars, stages and best scores are saved to your account.',
  syncError: 'Couldn’t sync right now.',
  otherDevice: 'Sign in with the same email on another phone or computer and your progress comes with you.',
  signOut: 'Sign out',
  signOutKeeps: 'Signing out keeps your progress on this device.',
  createAccount: 'Create account',
  createPitch: 'Keep your stars, unlocked stages and leaderboard scores safe, and play on any device.',
  signInPitch: 'Welcome back! Your saved progress is merged with this device.',
  resetPitch: 'Enter your email and we’ll send you a link to set a new password.',
  email: 'Email',
  password: 'Password',
  passwordRule: '(at least 6 characters)',
  sendResetLink: 'Send reset link',
  forgotPassword: 'Forgot password?',
  backToSignIn: 'Back to sign in',
  resetSent: 'If that email has an account, a reset link is on its way. Check your inbox (and spam).',
  err_email: 'That email address doesn’t look right.',
  err_missingPassword: 'Enter a password.',
  err_weakPassword: 'Password must be at least 6 characters.',
  err_emailInUse: 'That email already has an account. Sign in instead.',
  err_wrongLogin: 'Wrong email or password.',
  err_tooMany: 'Too many attempts. Wait a moment and try again.',
  err_network: 'No connection. Check your internet and try again.',
  err_notEnabled: 'Accounts are not switched on for this game yet.',
  err_generic: 'Something went wrong. Please try again.',

  // Settings
  language: 'Language',
  sound: 'Sound',
  soundOn: 'On',
  soundOff: 'Off',
  closeSettings: 'Close settings',
  graphics: 'Graphics',
  graphicsClassic: 'Classic',
  graphicsDepth: '2.5D (beta)',
  graphicsHint: 'Experimental: platforms with depth and shadows under characters.',
  assist: 'Assist mode',
  assistOff: 'Off',
  assistOn: 'On',
  assistHint: '5 hearts and a slower game. Results are not sent to leaderboards.',
  assistNoBoard: 'Assist mode: this result is not sent to the leaderboard.',
  gamepadHint: 'Controller (PS5 / Xbox): stick or D-pad to move, ✕ / A to jump and start, Options to pause.',

  // Install / offline
  installApp: 'Install App',
  installIOS: 'Install on iOS',
  installIOSTitle: 'Install on iPhone / iPad',
  installStep1: 'Tap the Share button in the Safari toolbar.',
  installStep2: 'Scroll down and tap Add to Home Screen.',
  gotIt: 'Got it',
  offline: 'Offline Mode — Cached game ready',

  // In-game popups (drawn by the engine)
  popMagnet: 'MAGNET!',
  popShield: 'SHIELD!',
  popSpeed: 'SPEED!',
  popBlocked: 'BLOCKED!',
  popStorm: 'STORM PHASE!',
  popEnraged: 'ENRAGED!',
  popTreasure: 'TREASURE!',
  treasureFound: 'Hidden treasure found!',
  treasureCount: 'Treasures {n}/{max}',
  outfitLockedWorld: 'All treasures: {world}',
  outfit_explorer: 'Explorer',
  outfit_frog: 'Frog Hat',
  outfit_climber: 'Climber',
  outfit_pharaoh: 'Pharaoh',
  popAchievement: 'Achievement!',

  // Daily
  dailyTitle: 'Daily Challenge',
  dailyPitch: 'A brand-new stage every day. Same stage for everyone: beat the others!',
  dailyStart: "Play Today's Stage",
  dailyClearedToday: 'Cleared today: {score}',
  dailyNewIn: 'New stage in {h} h {m} min',

  // Achievements
  achievementsTitle: 'Achievements',
  achUnlocked: 'Achievement unlocked',
  achProgress: '{n} / {max}',
  achCount: '{n} of {max} unlocked',

  // Wardrobe
  wardrobeTitle: 'Wardrobe',
  wardrobePitch: 'Earn stars, or find every hidden treasure of a world, to unlock new looks. Your outfit shows on the leaderboard too.',
  outfitLocked: 'Unlocks at {n} ★',
  outfitWearing: 'Wearing',
  outfitWear: 'Wear',

  // Achievement names / descriptions
  ach_firstClear: 'First Steps',
  ach_firstClear_d: 'Clear your first stage.',
  ach_bananas100: 'Banana Hunter',
  ach_bananas100_d: 'Collect 100 bananas.',
  ach_bananas1000: 'Banana Master',
  ach_bananas1000_d: 'Collect 1,000 bananas.',
  ach_stomps50: 'Squasher',
  ach_stomps50_d: 'Stomp 50 enemies.',
  ach_bosses5: 'Boss Toppler',
  ach_bosses5_d: 'Defeat 5 bosses.',
  ach_perfectStage: 'Perfect',
  ach_perfectStage_d: 'Get all 3 stars on a stage.',
  ach_easyDone: 'Easy Done',
  ach_easyDone_d: 'Clear every Easy stage.',
  ach_mediumDone: 'Medium Done',
  ach_mediumDone_d: 'Clear every Medium stage.',
  ach_hardDone: 'Hard Done',
  ach_hardDone_d: 'Clear every Hard stage.',
  ach_expertDone: 'Expert Done',
  ach_expertDone_d: 'Clear every Expert stage.',
  ach_wallJumps25: 'Wall Climber',
  ach_wallJumps25_d: 'Do 25 wall jumps.',
  ach_shieldBlock: 'Shields Up',
  ach_shieldBlock_d: 'Block a hit with the shield.',
  ach_daily1: 'Daily Hero',
  ach_daily1_d: 'Clear a daily challenge.',
  ach_daily3: 'Regular',
  ach_daily3_d: 'Clear the daily challenge on 3 different days.',
  ach_trialRecord: 'Ghost Hunter',
  ach_trialRecord_d: 'Set a time trial record.',
  ach_stars30: 'Star Collector',
  ach_stars30_d: 'Collect 30 stars.',
  ach_starsAll: 'All the Stars',
  ach_starsAll_d: 'Collect every star in the game.',
  // Outfits
  outfit_classic: 'Classic',
  outfit_ocean: 'Ocean',
  outfit_leaf: 'Leaf Crown',
  outfit_shades: 'Shades',
  outfit_pirate: 'Pirate',
  outfit_crown: 'Royal',
  outfit_golden: 'Golden',
  outfit_cosmic: 'Cosmic',
} as const;

export type TKey = keyof typeof en;

const fi: Record<TKey, string> = {
  close: 'Sulje',
  cancel: 'Peruuta',
  save: 'Tallenna',
  submit: 'Lähetä',
  retry: 'Yritä uudelleen',
  loading: 'Ladataan…',
  score: 'Pisteet',
  bananas: 'Banaanit',
  time: 'Aika',
  bestScore: 'Paras tulos',
  stars: 'tähteä',
  starsCollected: '{n}/{max} tähteä kerätty',
  muteAudio: 'Mykistä äänet',
  unmuteAudio: 'Äänet päälle',
  muteHint: 'Mykistä (M)',
  unmuteHint: 'Äänet päälle (M)',

  tagline: 'Keinu viidakon liaaneissa, nouse tuulen mukana, hyppää vierivien kookosten yli ja haasta jokaisen maailman vartija.',
  gameMode: 'Pelitila',
  adventure: 'Seikkailu',
  timeTrial: 'Aika-ajo',
  trialLockedHint: 'Läpäise kenttä avataksesi sen aika-ajon',
  trialLockedCategoryHint: 'Läpäise yksi {category}-kenttä avataksesi aika-ajon',
  difficulty: 'Vaikeustaso',
  categoryStages: '{category}-kentät',
  stageLockedTrial: '{n}. {name} (aika-ajo lukossa: läpäise kenttä ensin)',
  stageLocked: '{n}. {name} (lukossa: läpäise ensin {prev})',
  previousStage: 'edellinen kenttä',
  clearStar: 'Läpäisy',
  allBananasStar: 'Kaikki banaanit',
  noHitsStar: 'Ei osumia',
  best: 'Paras',
  bestTime: 'Paras aika',
  raceGhost: 'voita haamusi',
  noTimeYet: 'Ei aikaa vielä. Paras ajosi palaa haamuna, jota vastaan kisaat.',
  startGame: 'Aloita peli',
  startTimeTrial: 'Aloita aika-ajo',
  leaderboard: 'Tulostaulu',
  account: 'Tili',
  signIn: 'Kirjaudu',
  settings: 'Asetukset',
  controlsHint: 'WASD / nuolet liikkuu · Välilyönti hyppää (×2 ilmassa) · Seinähyppy · Esc tauko',
  dailyChallenge: 'Päivän haaste',
  achievements: 'Saavutukset',
  wardrobe: 'Vaatekaappi',

  world_easy: 'Viidakko',
  world_medium: 'Suo',
  world_hard: 'Vuoret',
  world_expert: 'Temppeli',
  cat_easy: 'Helppo',
  cat_medium: 'Keskivaikea',
  cat_hard: 'Vaikea',
  cat_expert: 'Mestari',

  hearts: 'Sydämet: {n}/{max}',
  bananasOf: 'Banaanit: {n}/{max}',
  timeIs: 'Aika {time}',
  bossHp: '{name}: elämät {hp}/{max}',
  pauseGame: 'Tauko',
  pauseHint: 'Tauko (Esc)',
  moveLeft: 'Vasemmalle',
  moveRight: 'Oikealle',
  jump: 'Hyppää',
  magnetLeft: 'Magneetti, {n} s jäljellä',
  speedLeft: 'Nopeus, {n} s jäljellä',
  shield: 'Kilpi',
  shieldReady: 'Kilpi valmiina: torjuu yhden osuman',

  timeSet: 'Aika asetettu!',
  newRecord: 'Uusi ennätys!',
  trialDone: 'Aika-ajo valmis',
  paused: 'Tauko',
  stageClear: 'Kenttä läpäisty',
  categoryComplete: '{category} läpäisty!',
  outOfHearts: 'Sydämet loppuivat',
  stage: 'Kenttä',
  ghostWillRace: '{stage} · haamusi kisaa tätä ajoa vastaan ensi kerralla.',
  raceAgainToBeat: '{stage} · kisaa haamuasi vastaan uudelleen.',
  pausedText: 'Vedä henkeä latvustossa ennen kuin hyppäät takaisin.',
  youCleared: 'Läpäisit kentän {stage}.',
  thisStage: 'tämä kenttä',
  categoryDone: 'Läpäisit kaikki {n} kenttää tasolla {category}. {extra}',
  tougherNext: 'Valmis vaikeampaan?',
  jungleBows: 'Koko viidakko kumartaa sinua.',
  gameOverText: 'Viidakon vaarat olivat tällä kertaa liikaa.',
  newStars: '+{n} uutta tähteä',
  newStar: '+1 uusi tähti',
  newStageBest: 'Kentän uusi ennätys!',
  fasterThanBest: '−{diff} nopeampi kuin ennätyksesi',
  behindBest: '+{diff} jäljessä ennätyksestäsi ({best})',
  resume: 'Jatka',
  nextStage: 'Seuraava kenttä',
  playAgain: 'Pelaa uudelleen',
  restartStage: 'Aloita kenttä alusta',
  retryTrial: 'Yritä aika-ajoa uudelleen',
  raceAgain: 'Kisaa uudelleen',
  backToTitle: 'Päävalikkoon',
  dailyDone: 'Päivän haaste läpäisty!',
  dailyDoneText: 'Tämän päivän kenttä on läpäisty. Uusi tulee huomenna.',
  dailyAgain: 'Yritä uudelleen',

  leaderboardType: 'Tulostaulun tyyppi',
  scoreTab: 'Pisteet',
  timeTab: 'Aika-ajo',
  dailyTab: 'Päivä',
  previousStageNav: 'Edellinen kenttä',
  nextStageNav: 'Seuraava kenttä',
  closeLeaderboard: 'Sulje tulostaulu',
  loadError: 'Tulostaulua ei voitu ladata. Onko nettiyhteys päällä?',
  noScores: 'Ei vielä tuloksia. Ole ensimmäinen!',
  noTimes: 'Ei vielä aikoja. Aseta ensimmäinen!',
  you: '(sinä)',
  playingAs: 'Pelaat nimellä',
  change: 'Vaihda',
  scoreHelp: 'Läpäise kenttä lähettääksesi parhaan tuloksesi. Uusi nimimerkki näkyy seuraavan läpäisyn jälkeen.',
  timeHelp: 'Aja aika-ajo lähettääksesi nopeimman aikasi. Uusi nimimerkki näkyy seuraavan ajon jälkeen.',
  dailyHelp: 'Läpäise päivän haaste lähettääksesi tuloksesi. Nollautuu joka päivä.',
  signInToKeep: 'Kirjaudu, niin tuloksesi säilyvät joka laitteella',
  signedInAs: 'Kirjautuneena: {email}',
  nicknameLabel: 'Nimimerkki tulostauluun',
  nicknamePlaceholder: 'esim. Banaanikuningas',
  nicknameRule: '2–16 merkkiä: kirjaimia, numeroita, välilyönti, _ tai -.',
  sendingScore: 'Lähetetään tulostauluun…',
  sendingTime: 'Lähetetään aikaasi…',
  rankOnStage: '#{rank} tässä kentässä',
  fastestOnStage: '#{rank} nopein tässä kentässä',
  newPersonalBest: ' · uusi oma ennätys!',
  yourBest: ' · oma ennätyksesi {best}',
  reachError: 'Tulostauluun ei saatu yhteyttä.',
  today: 'Tänään',

  closeAccount: 'Sulje tili',
  checkingAccount: 'Tarkistetaan tiliä…',
  signedInAsLabel: 'Kirjautuneena',
  syncing: 'Synkronoidaan…',
  synced: 'Tähdet, kentät ja ennätykset tallentuvat tilillesi.',
  syncError: 'Synkronointi ei onnistunut juuri nyt.',
  otherDevice: 'Kirjaudu samalla sähköpostilla toisella puhelimella tai tietokoneella, niin edistymisesi tulee mukana.',
  signOut: 'Kirjaudu ulos',
  signOutKeeps: 'Uloskirjautuminen ei poista edistymistä tältä laitteelta.',
  createAccount: 'Luo tili',
  createPitch: 'Pidä tähdet, avatut kentät ja tulokset tallessa ja pelaa millä laitteella tahansa.',
  signInPitch: 'Tervetuloa takaisin! Tallennettu edistyminen yhdistetään tähän laitteeseen.',
  resetPitch: 'Kirjoita sähköpostisi, niin lähetämme linkin uuden salasanan asettamiseen.',
  email: 'Sähköposti',
  password: 'Salasana',
  passwordRule: '(vähintään 6 merkkiä)',
  sendResetLink: 'Lähetä palautuslinkki',
  forgotPassword: 'Unohtuiko salasana?',
  backToSignIn: 'Takaisin kirjautumiseen',
  resetSent: 'Jos osoitteella on tili, palautuslinkki on matkalla. Tarkista saapuneet (ja roskaposti).',
  err_email: 'Sähköpostiosoite ei näytä oikealta.',
  err_missingPassword: 'Kirjoita salasana.',
  err_weakPassword: 'Salasanan pitää olla vähintään 6 merkkiä.',
  err_emailInUse: 'Osoitteella on jo tili. Kirjaudu sisään.',
  err_wrongLogin: 'Väärä sähköposti tai salasana.',
  err_tooMany: 'Liian monta yritystä. Odota hetki ja yritä uudelleen.',
  err_network: 'Ei yhteyttä. Tarkista nettiyhteys ja yritä uudelleen.',
  err_notEnabled: 'Tilit eivät ole vielä käytössä tässä pelissä.',
  err_generic: 'Jokin meni vikaan. Yritä uudelleen.',

  language: 'Kieli',
  sound: 'Äänet',
  soundOn: 'Päällä',
  soundOff: 'Pois',
  closeSettings: 'Sulje asetukset',
  graphics: 'Grafiikka',
  graphicsClassic: 'Klassinen',
  graphicsDepth: '2.5D (kokeilu)',
  graphicsHint: 'Kokeellinen: tasoilla syvyyttä ja hahmoilla varjot maassa.',
  assist: 'Helpotustila',
  assistOff: 'Pois',
  assistOn: 'Päällä',
  assistHint: '5 sydäntä ja hitaampi peli. Tuloksia ei lähetetä tulostauluille.',
  assistNoBoard: 'Helpotustila: tätä tulosta ei lähetetä tulostaululle.',
  gamepadHint: 'Peliohjain (PS5 / Xbox): tikku tai ristiohjain liikkuu, ✕ / A hyppää ja aloittaa, Options pysäyttää.',

  installApp: 'Asenna sovellus',
  installIOS: 'Asenna iPhoneen',
  installIOSTitle: 'Asenna iPhoneen / iPadiin',
  installStep1: 'Napauta Safarin työkalupalkin Jaa-painiketta.',
  installStep2: 'Vieritä alas ja napauta Lisää Koti-valikkoon.',
  gotIt: 'Selvä',
  offline: 'Offline-tila — peli toimii ilman verkkoa',

  popMagnet: 'MAGNEETTI!',
  popShield: 'KILPI!',
  popSpeed: 'NOPEUS!',
  popBlocked: 'TORJUTTU!',
  popStorm: 'MYRSKYVAIHE!',
  popEnraged: 'RAIVOISSAAN!',
  popTreasure: 'AARRE!',
  treasureFound: 'Löysit piilotetun aarteen!',
  treasureCount: 'Aarteet {n}/{max}',
  outfitLockedWorld: 'Kaikki aarteet: {world}',
  outfit_explorer: 'Tutkimusmatkailija',
  outfit_frog: 'Sammakkohattu',
  outfit_climber: 'Vuorikiipeilijä',
  outfit_pharaoh: 'Faarao',
  popAchievement: 'Saavutus!',

  dailyTitle: 'Päivän haaste',
  dailyPitch: 'Joka päivä uusi kenttä. Sama kenttä kaikille: voita muut!',
  dailyStart: 'Pelaa päivän kenttä',
  dailyClearedToday: 'Läpäisty tänään: {score}',
  dailyNewIn: 'Uusi kenttä {h} h {m} min päästä',

  achievementsTitle: 'Saavutukset',
  achUnlocked: 'Saavutus avattu',
  achProgress: '{n} / {max}',
  achCount: '{n}/{max} avattu',

  wardrobeTitle: 'Vaatekaappi',
  wardrobePitch: 'Kerää tähtiä tai löydä maailman kaikki piilotetut aarteet avataksesi uusia asuja. Asu näkyy myös tulostaulussa.',
  outfitLocked: 'Aukeaa {n} ★',
  outfitWearing: 'Päällä',
  outfitWear: 'Pue',

  ach_firstClear: 'Ensiaskeleet',
  ach_firstClear_d: 'Läpäise ensimmäinen kenttäsi.',
  ach_bananas100: 'Banaanijahti',
  ach_bananas100_d: 'Kerää 100 banaania.',
  ach_bananas1000: 'Banaanimestari',
  ach_bananas1000_d: 'Kerää 1 000 banaania.',
  ach_stomps50: 'Litistäjä',
  ach_stomps50_d: 'Hyppää 50 vihollisen päälle.',
  ach_bosses5: 'Pomonkaataja',
  ach_bosses5_d: 'Kaada 5 pomoa.',
  ach_perfectStage: 'Täydellinen',
  ach_perfectStage_d: 'Saa kaikki 3 tähteä yhdestä kentästä.',
  ach_easyDone: 'Helppo läpi',
  ach_easyDone_d: 'Läpäise kaikki Helppo-kentät.',
  ach_mediumDone: 'Keskivaikea läpi',
  ach_mediumDone_d: 'Läpäise kaikki Keskivaikea-kentät.',
  ach_hardDone: 'Vaikea läpi',
  ach_hardDone_d: 'Läpäise kaikki Vaikea-kentät.',
  ach_expertDone: 'Mestari läpi',
  ach_expertDone_d: 'Läpäise kaikki Mestari-kentät.',
  ach_wallJumps25: 'Seinäkiipeilijä',
  ach_wallJumps25_d: 'Tee 25 seinähyppyä.',
  ach_shieldBlock: 'Kilpi pystyssä',
  ach_shieldBlock_d: 'Torju osuma kilvellä.',
  ach_daily1: 'Päivän sankari',
  ach_daily1_d: 'Läpäise päivän haaste.',
  ach_daily3: 'Kanta-asiakas',
  ach_daily3_d: 'Läpäise päivän haaste kolmena eri päivänä.',
  ach_trialRecord: 'Haamujahti',
  ach_trialRecord_d: 'Aseta aika-ajoennätys.',
  ach_stars30: 'Tähtikeräilijä',
  ach_stars30_d: 'Kerää 30 tähteä.',
  ach_starsAll: 'Kaikki tähdet',
  ach_starsAll_d: 'Kerää pelin kaikki tähdet.',
  outfit_classic: 'Klassikko',
  outfit_ocean: 'Meri',
  outfit_leaf: 'Lehväkruunu',
  outfit_shades: 'Aurinkolasit',
  outfit_pirate: 'Merirosvo',
  outfit_crown: 'Kuninkaallinen',
  outfit_golden: 'Kultainen',
  outfit_cosmic: 'Kosminen',
};

const DICT: Record<Lang, Record<TKey, string>> = { en, fi };

// Finnish subtitles for stages (by stage id); stage and boss names stay as proper names.
const STAGE_SUBTITLES_FI: Record<number, string> = {
  1: 'Nouse lämpimien tuulten mukana, keinu liaaneissa ja hyppää kookosten yli',
  2: 'Keinu laguunin yli ja leijaile sumuisten tuuliaukkojen yllä',
  3: 'Loiki sammaloituneilla oksilla ja haasta Canopy Brute',
  4: 'Ajoita murenevat reunat, väistä tukaanit ja päihitä Marsh Croc',
  5: 'Loiki kultaisen suon yli ja kohtaa Bayou Snapper',
  6: 'Ylitä sumuiset vuorirotkot ja kohtaa Pass Eagle',
  7: 'Nouse pilvien korkeuteen ja voita Sky Talon',
  8: 'Hypi aurinkoisten lehtojen välillä ja päihitä Grove Guardian',
  9: 'Pompi hehkuvilla sienillä hiljaisen notkon halki',
  10: 'Aja ajelehtivilla lautoilla sumuisen suon putouksia ylös',
  11: 'Pysy liikkeessä: vanha pengertie murenee altasi',
  12: 'Ylitä sumuinen räme tukaanien syöksyessä',
  13: 'Pujottele piikkinen vuorirotko rohkeilla tuplahypyillä',
  14: 'Loiki murenevilla reunoilla myrskyn pimentämällä harjanteella',
  15: 'Viimeinen nousu: kaikki temppusi Peak Emperoria vastaan',
  16: 'Kiipeä ensimmäiset seinäsi: liu’u alas, päästä suunnasta irti ja hyppää',
  17: 'Piikkisiilit partioivat jyrkkäseinäisissä saleissa',
  18: 'Lepakot syöksyvät pimeistä holveista: pysy liikkeessä ja katso ylös',
  19: 'Seinähypi palavan pyhäkön torneja ylös',
  20: 'Kaikki kerralla, muinaista kivijättiläistä vastaan',
};

// ---- Language state ----
const LANG_KEY = 'canopy_dash_lang_v1';
const listeners = new Set<() => void>();

function detectLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'fi' || saved === 'en') return saved;
  } catch {
    // ignore
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fi') ? 'fi' : 'en';
}

let current: Lang = detectLang();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

/** Text for `key` in the current language, with `{name}` placeholders filled. */
export function t(key: TKey, vars?: Record<string, string | number>): string {
  let s = DICT[current][key] ?? en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** Re-renders the calling component when the language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => current
  );
}

/** Stage description in the current language (falls back to the English one). */
export function stageSubtitle(stageId: number, english: string): string {
  return current === 'fi' ? STAGE_SUBTITLES_FI[stageId] ?? english : english;
}

/** Localised category name, e.g. 'easy' -> 'Helppo'. */
export function categoryName(id: string): string {
  const key = `cat_${id}` as TKey;
  return key in en ? t(key) : id;
}
