export interface Translation {
  // Home
  appTitle: string;
  tagline: string;
  goodMorning: string;
  goodAfternoon: string;
  goodEvening: string;
  daysWithoutTrainingMessage: string;
  whatPlayToday: string;
  playButton: string;
  levelsTitle: string;
  levelShort: string;
  ofWord: string;
  // "Formá 1 palabra" / "Formá 3 palabras"
  levelGoal: (words: number) => string;
  // "4 de 26 emojis"
  emojisProgress: (solved: number, total: number) => string;
  levelCompleted: string;
  heroHint: string;

  // Menú / header
  home: string;
  language: string;

  // Popup de salida
  confirmExit: string;
  loseProgress: string;
  cancel: string;
  confirm: string;

  // Teclado virtual (ver VirtualKeyboard)
  watchAdEliminateButton: string;
  watchAdDefinitionButton: string;
  definitionHint: (letters: number) => string;

  // Ads
  adBlockerTitle: string;
  adBlockerMessage: string;
  adBlockerButton: string;
  removeAdsButton: string;
  removeAdsButtonBuying: string;

  // Pantalla de juego
  backHome: string;
  emojiCounter: (current: number, total: number) => string;
  // Fase 2: "Formá 3 palabras con sus letras"
  wordsTitle: (words: number) => string;
  nameWas: string;
  deleteButton: string;
  shuffleButton: string;
  submitButton: string;
  notAWord: string;
  alreadyFound: string;
  excellent: string;
  nextEmoji: string;
  levelDoneTitle: (level: number) => string;
  levelDoneText: string;
  nextLevelButton: string;
  gameOverLives: string;
  nextFreeRetry: string;
  tryAgain: string;
  rewardedAdButton: string;
  rewardedAdConfirmButton: string;
  rewardedAdSkipButton: string;
  rewardedAdWaitLabel: (seconds: number) => string;

  // Secciones de texto de la Home
  aboutTitle: string;
  aboutText: string;
  howToPlayTitle: string;
  howToPlayText: string;
  faqTitle: string;
  faq: { q: string; a: string }[];
}

export type SupportedLanguage = "es" | "en" | "pt";

export const translations: Record<SupportedLanguage, Translation> = {
  es: {
    appTitle: "Exprimilo",
    tagline: "adiviná · exprimí · formá",
    goodMorning: "Buenos días ☀️",
    goodAfternoon: "Buenas tardes 🌤️",
    goodEvening: "Buenas noches 🌙",
    daysWithoutTrainingMessage: "hace {{days}} días que no ejercitás el cerebro.",
    whatPlayToday: "¿Listo para exprimir palabras? 🍋",
    playButton: "JUGAR",
    levelsTitle: "Niveles",
    levelShort: "Nivel",
    ofWord: "de",
    levelGoal: (n) => (n === 1 ? "Formá 1 palabra" : `Formá ${n} palabras`),
    emojisProgress: (solved, total) => `${solved} de ${total} emojis`,
    levelCompleted: "¡Completo! ✅",
    heroHint: "¿Qué es este emoji?",
    home: "🏠 Inicio",
    language: "🌐 Idioma",
    confirmExit: "¿Desea salir?",
    loseProgress: "Se perderá el progreso actual del juego",
    cancel: "CANCELAR",
    confirm: "CONFIRMAR",
    watchAdEliminateButton: "Ver anuncio (elimina 3 letras)",
    watchAdDefinitionButton: "Ver definición",
    definitionHint: (letters) => `${letters} letras`,
    adBlockerTitle: "Tenés un bloqueador de anuncios activo",
    adBlockerMessage: "Este juego es gratuito gracias a los anuncios. Por favor desactivá tu bloqueador para poder jugar.",
    adBlockerButton: "Ya lo desactivé, continuar",
    removeAdsButton: "Sacar los anuncios",
    removeAdsButtonBuying: "Redirigiendo a MercadoPago...",
    backHome: "Volver al inicio",
    emojiCounter: (c, total) => `Emoji ${c} de ${total}`,
    wordsTitle: (n) => (n === 1 ? "Formá 1 palabra con sus letras" : `Formá ${n} palabras con sus letras`),
    nameWas: "¡Era",
    deleteButton: "Borrar",
    shuffleButton: "Mezclar",
    submitButton: "Enviar",
    notAWord: "No es una de las palabras",
    alreadyFound: "Ya la encontraste",
    excellent: "¡Exprimido! 🍋",
    nextEmoji: "Vamos con el siguiente emoji...",
    levelDoneTitle: (n) => `¡Completaste el nivel ${n}!`,
    levelDoneText: "Exprimiste todos los emojis de este nivel.",
    nextLevelButton: "Siguiente nivel",
    gameOverLives: "💔 ¡Se acabaron las vidas!",
    nextFreeRetry: "Reintento libre en",
    tryAgain: "Volvamos a intentarlo...",
    rewardedAdButton: "Ver un anuncio para recuperar vidas",
    rewardedAdConfirmButton: "Reclamar recompensa",
    rewardedAdSkipButton: "Cerrar",
    rewardedAdWaitLabel: (seconds) => `Esperá ${seconds}s...`,
    aboutTitle: "¿Qué es Exprimilo?",
    aboutText: "Exprimilo es un juego de palabras en dos pasos. Primero tenés que adivinar qué representa el emoji que aparece en pantalla. Después, con las letras de ese nombre, tenés que formar todas las palabras que se esconden adentro: del 🐸 Rana sale «ana», de la 🌸 Flor sale «rol».",
    howToPlayTitle: "¿Cómo se juega?",
    howToPlayText: "Elegí un nivel. El número de nivel es la cantidad de palabras que tenés que encontrar en cada emoji: en el nivel 1 cada emoji esconde una sola palabra, en el nivel 2 dos, y así. Adiviná el nombre del emoji y después usá sus letras (cada una una sola vez) para formar las palabras escondidas.",
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿Exprimilo es gratis?", a: "Sí, jugar a Exprimilo es completamente gratis. La app se sostiene con publicidad, nunca vas a tener que pagar para jugar." },
      { q: "¿Necesito crear una cuenta?", a: "No. Tu progreso se guarda en tu dispositivo, no hace falta registrarse." },
      { q: "¿Cuentan los acentos y la Ñ?", a: "No hace falta escribirlos: las vocales con tilde valen como sin tilde y la Ñ cuenta como N." },
      { q: "¿En qué idiomas puedo jugar?", a: "Exprimilo está disponible en español, inglés y portugués, cada uno con sus propios emojis y palabras. Podés cambiar el idioma desde el botón de abajo a la derecha." },
    ],
  },
  en: {
    appTitle: "Exprimilo",
    tagline: "guess · squeeze · spell",
    goodMorning: "Good morning ☀️",
    goodAfternoon: "Good afternoon 🌤️",
    goodEvening: "Good evening 🌙",
    daysWithoutTrainingMessage: "it has been {{days}} days since you trained your brain.",
    whatPlayToday: "Ready to squeeze some words? 🍋",
    playButton: "PLAY",
    levelsTitle: "Levels",
    levelShort: "Level",
    ofWord: "of",
    levelGoal: (n) => (n === 1 ? "Spell 1 word" : `Spell ${n} words`),
    emojisProgress: (solved, total) => `${solved} of ${total} emojis`,
    levelCompleted: "Complete! ✅",
    heroHint: "What is this emoji?",
    home: "🏠 Home",
    language: "🌐 Language",
    confirmExit: "Do you want to exit?",
    loseProgress: "You will lose the current game progress",
    cancel: "CANCEL",
    confirm: "CONFIRM",
    watchAdEliminateButton: "Watch ad (remove 3 letters)",
    watchAdDefinitionButton: "See a definition",
    definitionHint: (letters) => `${letters} letters`,
    adBlockerTitle: "Ad blocker detected",
    adBlockerMessage: "This game is free thanks to ads. Please disable your ad blocker to continue playing.",
    adBlockerButton: "I disabled it, continue",
    removeAdsButton: "Remove ads",
    removeAdsButtonBuying: "Redirecting to MercadoPago...",
    backHome: "Back to home",
    emojiCounter: (c, total) => `Emoji ${c} of ${total}`,
    wordsTitle: (n) => (n === 1 ? "Spell 1 word with its letters" : `Spell ${n} words with its letters`),
    nameWas: "It was",
    deleteButton: "Delete",
    shuffleButton: "Shuffle",
    submitButton: "Enter",
    notAWord: "That's not one of the words",
    alreadyFound: "Already found",
    excellent: "Squeezed! 🍋",
    nextEmoji: "On to the next emoji...",
    levelDoneTitle: (n) => `Level ${n} complete!`,
    levelDoneText: "You squeezed every emoji in this level.",
    nextLevelButton: "Next level",
    gameOverLives: "💔 Lives are over!",
    nextFreeRetry: "Free retry in",
    tryAgain: "Let's try again...",
    rewardedAdButton: "Watch an ad to recover lives",
    rewardedAdConfirmButton: "Claim reward",
    rewardedAdSkipButton: "Close",
    rewardedAdWaitLabel: (seconds) => `Wait ${seconds}s...`,
    aboutTitle: "What is Exprimilo?",
    aboutText: "Exprimilo is a two-step word game. First you guess what the emoji on screen stands for. Then, using the letters of that name, you find every word hidden inside it: 🌸 Flower hides «low», «row» and more.",
    howToPlayTitle: "How to play",
    howToPlayText: "Pick a level. The level number is how many words you have to find in each emoji: in level 1 every emoji hides a single word, in level 2 two words, and so on. Guess the emoji's name, then use its letters (each one only once) to spell the hidden words.",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Is Exprimilo free?", a: "Yes, playing Exprimilo is completely free. The app runs on ads, so you'll never have to pay to play." },
      { q: "Do I need an account?", a: "No. Your progress is saved on your device, no sign-up needed." },
      { q: "What languages can I play in?", a: "Exprimilo is available in Spanish, English and Portuguese, each with its own emojis and words. You can switch languages from the button at the bottom right." },
    ],
  },
  pt: {
    appTitle: "Exprimilo",
    tagline: "adivinhe · esprema · forme",
    goodMorning: "Bom dia ☀️",
    goodAfternoon: "Boa tarde 🌤️",
    goodEvening: "Boa noite 🌙",
    daysWithoutTrainingMessage: "faz {{days}} dias que você não exercita o cérebro.",
    whatPlayToday: "Pronto para espremer palavras? 🍋",
    playButton: "JOGAR",
    levelsTitle: "Níveis",
    levelShort: "Nível",
    ofWord: "de",
    levelGoal: (n) => (n === 1 ? "Forme 1 palavra" : `Forme ${n} palavras`),
    emojisProgress: (solved, total) => `${solved} de ${total} emojis`,
    levelCompleted: "Completo! ✅",
    heroHint: "Que emoji é este?",
    home: "🏠 Início",
    language: "🌐 Idioma",
    confirmExit: "Deseja sair?",
    loseProgress: "Você perderá o progresso atual do jogo",
    cancel: "CANCELAR",
    confirm: "CONFIRMAR",
    watchAdEliminateButton: "Ver anúncio (elimina 3 letras)",
    watchAdDefinitionButton: "Ver definição",
    definitionHint: (letters) => `${letters} letras`,
    adBlockerTitle: "Bloqueador de anúncios detectado",
    adBlockerMessage: "Este jogo é gratuito graças aos anúncios. Desative seu bloqueador para continuar jogando.",
    adBlockerButton: "Já desativei, continuar",
    removeAdsButton: "Remover anúncios",
    removeAdsButtonBuying: "Redirecionando para o MercadoPago...",
    backHome: "Voltar ao início",
    emojiCounter: (c, total) => `Emoji ${c} de ${total}`,
    wordsTitle: (n) => (n === 1 ? "Forme 1 palavra com suas letras" : `Forme ${n} palavras com suas letras`),
    nameWas: "Era",
    deleteButton: "Apagar",
    shuffleButton: "Misturar",
    submitButton: "Enviar",
    notAWord: "Não é uma das palavras",
    alreadyFound: "Você já encontrou",
    excellent: "Espremido! 🍋",
    nextEmoji: "Vamos para o próximo emoji...",
    levelDoneTitle: (n) => `Você completou o nível ${n}!`,
    levelDoneText: "Você espremeu todos os emojis deste nível.",
    nextLevelButton: "Próximo nível",
    gameOverLives: "💔 As vidas acabaram!",
    nextFreeRetry: "Próxima tentativa gratuita em",
    tryAgain: "Vamos tentar novamente...",
    rewardedAdButton: "Ver um anúncio para recuperar vidas",
    rewardedAdConfirmButton: "Resgatar recompensa",
    rewardedAdSkipButton: "Fechar",
    rewardedAdWaitLabel: (seconds) => `Espere ${seconds}s...`,
    aboutTitle: "O que é Exprimilo?",
    aboutText: "Exprimilo é um jogo de palavras em duas etapas. Primeiro você adivinha o que o emoji na tela representa. Depois, com as letras desse nome, você forma todas as palavras escondidas dentro dele.",
    howToPlayTitle: "Como jogar",
    howToPlayText: "Escolha um nível. O número do nível é a quantidade de palavras que você precisa encontrar em cada emoji: no nível 1 cada emoji esconde uma só palavra, no nível 2 duas, e assim por diante. Adivinhe o nome do emoji e depois use suas letras (cada uma uma só vez) para formar as palavras escondidas.",
    faqTitle: "Perguntas frequentes",
    faq: [
      { q: "Exprimilo é grátis?", a: "Sim, jogar Exprimilo é totalmente grátis. O app se sustenta com publicidade, você nunca vai precisar pagar para jogar." },
      { q: "Preciso criar uma conta?", a: "Não. Seu progresso fica salvo no seu dispositivo, sem cadastro." },
      { q: "Os acentos contam?", a: "Não precisa digitá-los: vogais com acento valem como sem acento e o Ç conta como C." },
      { q: "Em quais idiomas posso jogar?", a: "Exprimilo está disponível em espanhol, inglês e português, cada um com seus próprios emojis e palavras. Você pode trocar o idioma no botão no canto inferior direito." },
    ],
  },
};
