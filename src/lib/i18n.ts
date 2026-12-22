/**
 * Interface text in every supported language. The host picks one language
 * per game; every screen in that game uses it. Shared by server and client.
 */

export type Language = "en" | "da";
export const LANGUAGES: Language[] = ["en", "da"];
export const LANGUAGE_LABELS: Record<Language, string> = { en: "English", da: "Dansk" };

export const isLanguage = (v: unknown): v is Language =>
  typeof v === "string" && (LANGUAGES as string[]).includes(v);

const en = {
  tagline: "Live trivia for the whole room.",
  joinAGame: "Join a game",
  hostAGame: "Host a game",
  hostIntro: "Open this on the big screen. Players join with the code from their phone or laptop.",
  creating: "Creating…",
  couldNotCreate: "Could not create a game",
  gameCode: "Game code",
  join: "Join",
  language: "Language",
  customGame: "Custom game (AI questions)",
  customPromptLabel: "What should the quiz be about?",
  customPromptPlaceholder: "e.g. Things that happened in Denmark in 2026",
  customHint: "Claude writes the categories and questions from your prompt and checks facts on the web. Creating takes a few seconds.",
  creatingWithAi: "Creating with AI…",
  writePromptFirst: "Write what the quiz should be about",
  customTopic: "Quiz topic",
  aiCategories: "Categories written by Claude",
  customHowItWorks:
    "Each round the players vote on a category, then answer a question Claude writes about your topic. One point per correct answer.",
  aiNote: "Questions are written by AI and may now and then contain mistakes.",
  writingQuestion: "Claude is writing the question…",

  gameNotFoundTitle: (code: string) => `Game ${code} was not found`,
  gameMayHaveEnded: "It may have ended or expired.",
  backToStart: "Back to start",
  notHostTitle: (code: string) => `This screen is not the host of game ${code}`,
  notHostBody: "Only the browser that created the game can run it.",
  joinAsPlayer: "Join as a player instead",
  somethingWrong: "Something went wrong",
  reconnecting: "Reconnecting…",
  firstTo: (n: number) => `First to ${n}`,
  roundOf: (round: number, max: number) => (max > 0 ? `Round ${round} of ${max}` : `Round ${round}`),
  code: "Code",

  waitingForPlayers: "Waiting for players…",
  startGame: "Start game",
  closeVoting: "Close voting",
  revealAnswer: "Reveal answer",
  showWinner: "Show the winner",
  nextRound: "Next round",
  newGame: "New game",
  endGame: "End game",
  confirmEnd: "End the game now and show the final results?",

  finalResults: "Final results",
  voteNextCategory: "Vote for the next category",
  votedOf: (n: number, total: number) => `${n} of ${total} voted · ties are settled at random`,
  roomPicked: "The room picked",
  everyoneAnswered: "Everyone has answered!",
  timesUp: "Time's up!",
  answeredOf: (n: number, total: number) => `${n} of ${total} answered`,
  leaderboard: "Leaderboard",

  joinAt: "Join at",
  withCode: "with code",
  orScan: "Or scan the QR code with your phone.",
  players: "Players",
  waitingForPlayersToJoin: "Waiting for players to join…",
  removePlayer: "Remove player",
  removeName: (name: string) => `Remove ${name}`,
  gameSettings: "Game settings",
  pointsToWin: "Points to win",
  noTarget: "No target",
  numberOfRounds: "Number of rounds",
  unlimited: "Unlimited",
  difficulty: "Difficulty",
  timeToAnswer: "Time to answer",
  timeToVote: "Time to vote",
  seconds: (n: number) => `${n} seconds`,
  endTargetAndRounds: (t: number, r: number) =>
    `First to ${t} points, or most points after ${r} rounds.`,
  endTarget: (t: number) => `First to ${t} points wins.`,
  endRounds: (r: number) => `Most points after ${r} rounds wins.`,
  endNone: "No limit: the host ends the game whenever they like.",
  howItWorks:
    "Each round the players vote on a category, then answer a question from the Open Trivia Database. One point per correct answer.",
  noTimerNote: " Without a timer, a step ends when everyone is done or when you move on.",
  languageNote: "Questions are translated automatically and may read a little oddly.",

  noGameWithCode: (code: string) => `No game with code ${code}`,
  checkCode: "Check the code on the big screen.",
  tryAnotherCode: "Try another code",
  gameEnded: "This game has ended",
  pts: (n: number) => `${n} pts`,
  joinGame: (code: string) => `Join game ${code}`,
  yourName: "Your name",
  namePlaceholder: "e.g. Quiz Wizard",
  joining: "Joining…",
  letsPlay: "Let's play",
  couldNotJoin: "Could not join",
  youreIn: (name: string) => `You're in, ${name}!`,
  lookAtScreen: "Look at the big screen. The game starts soon.",
  playersJoined: (n: number) => (n === 1 ? "1 player has joined" : `${n} players have joined`),
  pickCategory: "Pick a category",
  yourVote: "your vote",
  voteSaved: "Vote saved. You can still change it.",
  tapToVote: "Tap to vote.",
  getReady: "Get ready",
  gettingQuestion: "Getting the question…",
  waitForAnswer: "Wait for the answer on the big screen.",
  correctPlusOne: "Correct! +1",
  noAnswer: "No answer",
  notThisTime: "Not this time",
  answerWas: "The answer was",
  points: (n: number) => (n === 1 ? "1 point" : `${n} points`),
  rankOf: (rank: number, total: number) => `#${rank} of ${total}`,
  youWon: "You won!",
  youFinished: (rank: number) => `You finished #${rank}`,
  playAgain: "Play again",
  answerLocked: "Answer locked",
  waitForReveal: "Wait for the host to reveal the answer.",

  difficulties: { any: "Mixed", easy: "Easy", medium: "Medium", hard: "Hard" } as Record<string, string>,
};

export type Dictionary = typeof en;

const da: Dictionary = {
  tagline: "Live quiz for hele rummet.",
  joinAGame: "Deltag i et spil",
  hostAGame: "Vær vært for et spil",
  hostIntro: "Åbn dette på den store skærm. Spillerne deltager med koden fra deres telefon eller computer.",
  creating: "Opretter…",
  couldNotCreate: "Kunne ikke oprette et spil",
  gameCode: "Spilkode",
  join: "Deltag",
  language: "Sprog",
  customGame: "Eget spil (AI-spørgsmål)",
  customPromptLabel: "Hvad skal quizzen handle om?",
  customPromptPlaceholder: "fx Ting der er sket i Danmark i 2026",
  customHint: "Claude skriver kategorier og spørgsmål ud fra din beskrivelse og tjekker fakta på nettet. Det tager et par sekunder at oprette.",
  creatingWithAi: "Opretter med AI…",
  writePromptFirst: "Skriv hvad quizzen skal handle om",
  customTopic: "Quizzens emne",
  aiCategories: "Kategorier skrevet af Claude",
  customHowItWorks:
    "Hver runde stemmer spillerne om en kategori og svarer derefter på et spørgsmål, som Claude skriver om dit emne. Et point pr. rigtigt svar.",
  aiNote: "Spørgsmålene er skrevet af AI og kan en gang imellem indeholde fejl.",
  writingQuestion: "Claude skriver spørgsmålet…",

  gameNotFoundTitle: (code) => `Spil ${code} blev ikke fundet`,
  gameMayHaveEnded: "Det er måske slut eller udløbet.",
  backToStart: "Tilbage til start",
  notHostTitle: (code) => `Denne skærm er ikke vært for spil ${code}`,
  notHostBody: "Kun den browser, der oprettede spillet, kan styre det.",
  joinAsPlayer: "Deltag som spiller i stedet",
  somethingWrong: "Noget gik galt",
  reconnecting: "Genopretter forbindelse…",
  firstTo: (n) => `Først til ${n}`,
  roundOf: (round, max) => (max > 0 ? `Runde ${round} af ${max}` : `Runde ${round}`),
  code: "Kode",

  waitingForPlayers: "Venter på spillere…",
  startGame: "Start spillet",
  closeVoting: "Luk afstemningen",
  revealAnswer: "Vis svaret",
  showWinner: "Vis vinderen",
  nextRound: "Næste runde",
  newGame: "Nyt spil",
  endGame: "Afslut spillet",
  confirmEnd: "Vil du afslutte spillet nu og vise det endelige resultat?",

  finalResults: "Endeligt resultat",
  voteNextCategory: "Stem på den næste kategori",
  votedOf: (n, total) => `${n} af ${total} har stemt · uafgjort afgøres tilfældigt`,
  roomPicked: "Rummet valgte",
  everyoneAnswered: "Alle har svaret!",
  timesUp: "Tiden er gået!",
  answeredOf: (n, total) => `${n} af ${total} har svaret`,
  leaderboard: "Stilling",

  joinAt: "Deltag på",
  withCode: "med koden",
  orScan: "Eller scan QR-koden med din telefon.",
  players: "Spillere",
  waitingForPlayersToJoin: "Venter på, at spillerne deltager…",
  removePlayer: "Fjern spiller",
  removeName: (name) => `Fjern ${name}`,
  gameSettings: "Indstillinger",
  pointsToWin: "Point for at vinde",
  noTarget: "Intet mål",
  numberOfRounds: "Antal runder",
  unlimited: "Ubegrænset",
  difficulty: "Sværhedsgrad",
  timeToAnswer: "Tid til at svare",
  timeToVote: "Tid til at stemme",
  seconds: (n) => `${n} sekunder`,
  endTargetAndRounds: (t, r) => `Først til ${t} point, eller flest point efter ${r} runder.`,
  endTarget: (t) => `Først til ${t} point vinder.`,
  endRounds: (r) => `Flest point efter ${r} runder vinder.`,
  endNone: "Ingen grænse: værten afslutter spillet, når det passer.",
  howItWorks:
    "Hver runde stemmer spillerne om en kategori og svarer derefter på et spørgsmål fra Open Trivia Database. Ét point per rigtigt svar.",
  noTimerNote: " Uden en timer slutter et trin, når alle er færdige, eller når du går videre.",
  languageNote: "Spørgsmålene oversættes automatisk og kan lyde lidt mærkelige.",

  noGameWithCode: (code) => `Der er intet spil med koden ${code}`,
  checkCode: "Tjek koden på den store skærm.",
  tryAnotherCode: "Prøv en anden kode",
  gameEnded: "Dette spil er slut",
  pts: (n) => `${n} point`,
  joinGame: (code) => `Deltag i spil ${code}`,
  yourName: "Dit navn",
  namePlaceholder: "fx Quiz-mester",
  joining: "Deltager…",
  letsPlay: "Lad os spille",
  couldNotJoin: "Kunne ikke deltage",
  youreIn: (name) => `Du er med, ${name}!`,
  lookAtScreen: "Kig på den store skærm. Spillet starter snart.",
  playersJoined: (n) => (n === 1 ? "1 spiller er med" : `${n} spillere er med`),
  pickCategory: "Vælg en kategori",
  yourVote: "din stemme",
  voteSaved: "Stemmen er gemt. Du kan stadig ændre den.",
  tapToVote: "Tryk for at stemme.",
  getReady: "Gør dig klar",
  gettingQuestion: "Henter spørgsmålet…",
  waitForAnswer: "Vent på svaret på den store skærm.",
  correctPlusOne: "Rigtigt! +1",
  noAnswer: "Intet svar",
  notThisTime: "Ikke denne gang",
  answerWas: "Svaret var",
  points: (n) => (n === 1 ? "1 point" : `${n} point`),
  rankOf: (rank, total) => `nr. ${rank} af ${total}`,
  youWon: "Du vandt!",
  youFinished: (rank) => `Du blev nr. ${rank}`,
  playAgain: "Spil igen",
  answerLocked: "Svaret er låst",
  waitForReveal: "Vent på, at værten viser svaret.",

  difficulties: { any: "Blandet", easy: "Let", medium: "Middel", hard: "Svær" },
};

const DICTIONARIES: Record<Language, Dictionary> = { en, da };

export function dictionary(language: Language | null | undefined): Dictionary {
  return DICTIONARIES[language ?? "en"] ?? en;
}

/** OpenTDB category names by id. English names come from OpenTDB itself. */
const CATEGORY_NAMES: Record<Exclude<Language, "en">, Record<number, string>> = {
  da: {
    9: "Almen viden",
    10: "Bøger",
    11: "Film",
    12: "Musik",
    13: "Musicals og teater",
    14: "Tv",
    15: "Computerspil",
    16: "Brætspil",
    17: "Videnskab og natur",
    18: "Computere",
    19: "Matematik",
    20: "Mytologi",
    21: "Sport",
    22: "Geografi",
    23: "Historie",
    24: "Politik",
    25: "Kunst",
    26: "Kendte personer",
    27: "Dyr",
    28: "Køretøjer",
    29: "Tegneserier",
    30: "Gadgets",
    31: "Anime og manga",
    32: "Tegnefilm og animation",
  },
};

export function categoryLabel(
  language: Language | null | undefined,
  id: number | null | undefined,
  englishName: string | null | undefined,
): string {
  if (language && language !== "en" && id != null) {
    const name = CATEGORY_NAMES[language][id];
    if (name) return name;
  }
  return englishName ?? "";
}

/**
 * Server error messages are written in English. Known ones are translated
 * here; anything else is shown as it is.
 */
const ERRORS: Record<Exclude<Language, "en">, Record<string, string>> = {
  da: {
    "Game not found": "Spillet blev ikke fundet",
    "Only the host can do that": "Kun værten kan gøre det",
    "Join the game first": "Deltag i spillet først",
    "Could not create a game, try again": "Kunne ikke oprette et spil, prøv igen",
    "This game has ended": "Dette spil er slut",
    "Enter a name": "Skriv et navn",
    "This game is full": "Spillet er fuldt",
    "That name is taken in this game": "Det navn er taget i dette spil",
    "Settings are locked once the game starts": "Indstillingerne er låst, når spillet er startet",
    "The game has already started": "Spillet er allerede startet",
    "Wait for at least one player": "Vent på mindst én spiller",
    "Voting is not open": "Afstemningen er ikke åben",
    "Voting is closed": "Afstemningen er lukket",
    "Pick one of the categories shown": "Vælg en af de viste kategorier",
    "Time is up": "Tiden er gået",
    "Pick one of the answers": "Vælg et af svarene",
    "Your answer is already locked": "Dit svar er allerede låst",
    "Nothing to reveal right now": "Der er intet at vise lige nu",
    "Reveal the answer first": "Vis svaret først",
    "Something went wrong": "Noget gik galt",
    "Too many joins, wait a minute": "For mange deltagere på én gang, vent et minut",
    "Too many new games, wait a minute": "For mange nye spil, vent et minut",
    "Unknown action": "Ukendt handling",
    "OpenTDB is rate limiting, try again in a moment":
      "Spørgsmålsdatabasen har travlt, prøv igen om et øjeblik",
    "OpenTDB had no question for that category":
      "Spørgsmålsdatabasen havde intet spørgsmål i den kategori",
    "Could not get a question": "Kunne ikke hente et spørgsmål",
    "Could not make categories from that prompt, try rewording it":
      "Kunne ikke lave kategorier ud fra den beskrivelse, prøv at omformulere den",
    "Could not make categories from that prompt, try again":
      "Kunne ikke lave kategorier ud fra den beskrivelse, prøv igen",
    "Custom games need an AI connection, which is not set up":
      "Egne spil kræver en AI-forbindelse, som ikke er sat op",
  },
};

export function errorText(language: Language | null | undefined, message: string): string {
  if (!language || language === "en") return message;
  return ERRORS[language][message] ?? message;
}
