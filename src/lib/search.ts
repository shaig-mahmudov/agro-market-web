export const CATALOG_CATEGORIES = [
  "",
  "Tomatoes",
  "Cucumbers",
  "Potatoes",
  "Greens",
  "Fruits",
  "Onions",
] as const;

const CHAR_MAP: Record<string, string> = {
  "\u0130": "i",
  "\u0131": "i",
  I: "i",
  i: "i",
  "\u018F": "e",
  "\u0259": "e",
  "\u00D6": "o",
  "\u00F6": "o",
  "\u00DC": "u",
  "\u00FC": "u",
  "\u011E": "g",
  "\u011F": "g",
  "\u015E": "s",
  "\u015F": "s",
  "\u00C7": "c",
  "\u00E7": "c",
};

const AZ_SUFFIXES = [
  "larindan",
  "lerinden",
  "lardan",
  "lerden",
  "larinin",
  "lerinin",
  "larina",
  "lerine",
  "larinda",
  "lerinde",
  "lari",
  "leri",
  "lar",
  "ler",
  "sinin",
  "sunun",
  "sini",
  "sunu",
  "sina",
  "suna",
  "sinda",
  "sunda",
  "nin",
  "nun",
  "ndan",
  "nden",
  "si",
  "su",
  "ni",
  "nu",
  "na",
  "ne",
  "da",
  "de",
  "dan",
  "den",
  "in",
  "un",
  "ya",
  "ye",
  "i",
  "u",
  "a",
  "e",
];

const CATEGORY_ALIASES: Record<string, string> = {
  tomato: "Tomatoes",
  tomatoes: "Tomatoes",
  pomidor: "Tomatoes",
  pomidorlar: "Tomatoes",
  cucumber: "Cucumbers",
  cucumbers: "Cucumbers",
  xiyar: "Cucumbers",
  xiyarlar: "Cucumbers",
  potato: "Potatoes",
  potatoes: "Potatoes",
  kartof: "Potatoes",
  kartoflar: "Potatoes",
  green: "Greens",
  greens: "Greens",
  herb: "Greens",
  herbs: "Greens",
  goyerti: "Greens",
  goyertiler: "Greens",
  yasilliq: "Greens",
  yesillik: "Greens",
  fruit: "Fruits",
  fruits: "Fruits",
  meyve: "Fruits",
  meyveler: "Fruits",
  onion: "Onions",
  onions: "Onions",
  sogan: "Onions",
  soganlar: "Onions",
};

const PHRASE_TO_ENGLISH: Record<string, string> = {
  "yunan qabagi": "zucchini",
  "yer koku": "carrot",
  "sirin biber": "bell pepper",
  "aci biber": "chili",
  "gul kelemi": "cauliflower",
  "sirin kartof": "sweet potato",
  "yasil sogan": "green onion",
};

const WORD_TO_ENGLISH: Record<string, string> = {
  // English canonical keys (for typo correction in English queries too)
  tomato: "tomato",
  tomatoes: "tomato",
  cherry: "cherry",
  cucumber: "cucumber",
  cucumbers: "cucumber",
  potato: "potato",
  potatoes: "potato",
  greens: "greens",
  herb: "herbs",
  herbs: "herbs",
  fruit: "fruit",
  fruits: "fruit",
  vegetable: "vegetable",
  vegetables: "vegetable",
  onion: "onion",
  onions: "onion",
  eggplant: "eggplant",
  eggplants: "eggplant",
  apple: "apple",
  apples: "apple",
  mandarins: "mandarin",
  tangerine: "mandarin",
  lemon: "lemon",
  lemons: "lemon",
  pomegranate: "pomegranate",
  pomegranates: "pomegranate",
  coriander: "coriander",
  dill: "dill",
  basil: "basil",
  tarragon: "tarragon",
  parsley: "parsley",
  mint: "mint",
  spinach: "spinach",
  lettuce: "lettuce",
  pepper: "pepper",
  peppers: "peppers",
  garlic: "garlic",
  carrot: "carrot",
  carrots: "carrot",
  cabbage: "cabbage",
  beetroot: "beetroot",
  radish: "radish",
  zucchini: "zucchini",
  pumpkin: "pumpkin",
  strawberry: "strawberry",
  peach: "peach",
  apricot: "apricot",
  plum: "plum",
  grape: "grape",
  grapes: "grape",
  pear: "pear",
  watermelon: "watermelon",
  melon: "melon",
  quince: "quince",
  persimmon: "persimmon",
  orange: "orange",
  walnut: "walnut",
  hazelnut: "hazelnut",
  almond: "almond",
  chestnut: "chestnut",
  honey: "honey",
  organic: "organic",
  greenhouse: "greenhouse",
  orchard: "orchard",
  baku: "baku",
  absheron: "absheron",
  zira: "zira",
  guba: "guba",
  khachmaz: "khachmaz",
  lankaran: "lankaran",
  goychay: "goychay",
  barda: "barda",
  sheki: "sheki",
  zagatala: "zagatala",
  ganja: "ganja",
  shamkir: "shamkir",
  gabala: "gabala",

  // Categories & seeded produce (Azerbaijani)
  pomidor: "tomato",
  pomidorlar: "tomato",
  cerri: "cherry",
  xiyar: "cucumber",
  xiyarlar: "cucumber",
  kartof: "potato",
  kartoflar: "potato",
  goyerti: "greens",
  goyertiler: "greens",
  yasilliq: "greens",
  yesillik: "greens",
  meyve: "fruit",
  meyveler: "fruit",
  terevez: "vegetable",
  terevezler: "vegetable",
  sogan: "onion",
  soganlar: "onion",
  badimcan: "eggplant",
  badimcanlar: "eggplant",
  alma: "apple",
  almalar: "apple",
  naringi: "mandarin",
  naringiler: "mandarin",
  mandarin: "mandarin",
  mandarinler: "mandarin",
  limon: "lemon",
  limonlar: "lemon",
  nar: "pomegranate",
  narlar: "pomegranate",
  guloyse: "guloysha",

  // Herbs
  kesnis: "coriander",
  keshnish: "coriander",
  suyud: "dill",
  shuyud: "dill",
  reyhan: "reyhan",
  terxun: "tarragon",
  ceferi: "parsley",
  petruska: "parsley",
  nane: "mint",
  ispanaq: "spinach",
  kahi: "lettuce",

  // Other produce
  biber: "pepper",
  biberler: "peppers",
  sarimsaq: "garlic",
  kok: "carrot",
  yerkoku: "carrot",
  kelem: "cabbage",
  cugundur: "beetroot",
  turp: "radish",
  kabak: "zucchini",
  balqabaq: "pumpkin",
  qabaq: "pumpkin",
  qargidali: "corn",
  lobya: "beans",
  noxud: "peas",
  gobelek: "mushroom",
  zeytun: "olive",
  ciyelek: "strawberry",
  gilas: "cherry",
  albali: "cherry",
  visne: "cherry",
  saftali: "peach",
  shaftali: "peach",
  erik: "apricot",
  gavali: "plum",
  alca: "plum",
  uzum: "grape",
  armud: "pear",
  qarpiz: "watermelon",
  qovun: "melon",
  yemis: "melon",
  heyva: "quince",
  xurma: "persimmon",
  karalyok: "persimmon",
  encir: "fig",
  tut: "mulberry",
  portagal: "orange",
  apelsin: "orange",
  sitrus: "citrus",
  qoz: "walnut",
  findiq: "hazelnut",
  badam: "almond",
  sabalid: "chestnut",
  bal: "honey",

  // Attributes
  cehrayi: "pink",
  chehrayi: "pink",
  qirmizi: "red",
  qizil: "golden",
  qizili: "golden",
  sari: "yellow",
  benovseyi: "purple",
  yasil: "green",
  ag: "white",
  sirin: "sweet",
  teze: "fresh",
  xirciltili: "crispy",
  korpe: "baby",
  xirda: "baby",
  orqanik: "organic",
  tebii: "organic",
  eko: "eco",
  istixana: "greenhouse",
  parnik: "greenhouse",
  bag: "orchard",
  baglar: "orchard",
  baglari: "orchard",
  ferma: "farm",
  teserrufat: "farm",
  qizartmaliq: "roasting",
  yemeklik: "cooking",
  deste: "bundle",
  etirli: "aromatic",

  // Regions
  baki: "baku",
  abseron: "absheron",
  zire: "zira",
  quba: "guba",
  xacmaz: "khachmaz",
  lenkeran: "lankaran",
  astara: "astara",
  goycay: "goychay",
  berde: "barda",
  seki: "sheki",
  zaqatala: "zagatala",
  gence: "ganja",
  semkir: "shamkir",
  qebele: "gabala",
  xezer: "khazar",
};

const REGION_TO_ENGLISH: Record<string, string> = {
  baku: "baku",
  absheron: "absheron",
  zira: "zira",
  guba: "guba",
  khachmaz: "khachmaz",
  lankaran: "lankaran",
  goychay: "goychay",
  barda: "barda",
  sheki: "sheki",
  zagatala: "zagatala",
  ganja: "ganja",
  shamkir: "shamkir",
  gabala: "gabala",
  khazar: "khazar",
  baki: "baku",
  abseron: "absheron",
  zire: "zira",
  quba: "guba",
  xacmaz: "khachmaz",
  lenkeran: "lankaran",
  astara: "astara",
  goycay: "goychay",
  berde: "barda",
  seki: "sheki",
  zaqatala: "zagatala",
  gence: "ganja",
  semkir: "shamkir",
  qebele: "gabala",
  xezer: "khazar",
};

function damerauLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const d: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) d[i][0] = i;
  for (let j = 0; j <= b.length; j++) d[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let min = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        min = Math.min(min, d[i - 2][j - 2] + 1);
      }
      d[i][j] = min;
    }
  }
  return d[a.length][b.length];
}

function isOrderedSubsequence(shorter: string, longer: string): boolean {
  if (!shorter.length || shorter.length > longer.length) return false;
  let si = 0;
  for (let li = 0; li < longer.length && si < shorter.length; li++) {
    if (shorter[si] === longer[li]) si += 1;
  }
  return si === shorter.length;
}

function computeFuzzyScore(queryNorm: string, targetNorm: string): number {
  if (!queryNorm || !targetNorm) return 0;
  if (queryNorm === targetNorm) return 1;

  const qLen = queryNorm.length;
  const tLen = targetNorm.length;
  if (qLen < 3 || tLen < 3) return 0;

  const maxLen = Math.max(qLen, tLen);
  const minLen = Math.min(qLen, tLen);
  if (maxLen - minLen > 4) return 0;

  const sameFirst = queryNorm[0] === targetNorm[0];
  const dist = damerauLevenshtein(queryNorm, targetNorm);
  const isSubseq = qLen < tLen && isOrderedSubsequence(queryNorm, targetNorm);

  let maxAllowedDist: number;
  if (qLen === 3) {
    maxAllowedDist = sameFirst ? 1 : 0;
  } else if (qLen === 4) {
    maxAllowedDist = sameFirst ? 1 : tLen <= 5 ? 1 : 0;
  } else if (qLen <= 6) {
    maxAllowedDist = sameFirst ? 2 : 1;
  } else {
    maxAllowedDist = sameFirst ? (isSubseq ? 3 : 2) : 2;
  }

  if (dist > maxAllowedDist) return 0;
  if (qLen <= 4 && tLen > qLen + 2) return 0;
  if (!sameFirst && dist >= 2 && maxLen <= 6) return 0;

  let similarity = 1 - dist / maxLen;
  if (sameFirst) similarity += 0.06;
  if (isSubseq) similarity += 0.08;
  if (queryNorm[qLen - 1] === targetNorm[tLen - 1]) similarity += 0.03;

  return similarity >= 0.6 ? Math.min(0.99, similarity) : 0;
}

export function normalizeSearchText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const decomposed = trimmed.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let out = "";
  let prevSpace = false;

  for (const ch of decomposed) {
    if (/\s/.test(ch)) {
      if (!prevSpace && out.length > 0) {
        out += " ";
        prevSpace = true;
      }
      continue;
    }

    prevSpace = false;
    out += CHAR_MAP[ch] ?? ch.toLowerCase();
  }

  return out.trim();
}

function getStemCandidates(norm: string): string[] {
  const candidates = new Set<string>();
  const add = (s: string) => {
    if (s.length >= 2) candidates.add(s);
  };

  add(norm);

  for (const suffix of AZ_SUFFIXES) {
    if (norm.length > suffix.length + 2 && norm.endsWith(suffix)) {
      const stem = norm.slice(0, norm.length - suffix.length);
      add(stem);
      if (stem.endsWith("y")) {
        add(stem.slice(0, -1) + "k");
      } else if (stem.endsWith("g")) {
        add(stem.slice(0, -1) + "q");
      }
    }
  }

  return Array.from(candidates);
}

function lookupWordTranslation(
  rawToken: string,
  dictionary: Record<string, string>
): string | null {
  const norm = normalizeSearchText(rawToken);
  if (!norm) return null;

  for (const candidate of getStemCandidates(norm)) {
    if (dictionary[candidate]) {
      return candidate === dictionary[candidate] && norm === candidate
        ? rawToken
        : dictionary[candidate];
    }
  }

  if (norm.length >= 4) {
    for (const [key, value] of Object.entries(dictionary)) {
      if (key.startsWith(norm)) {
        return value;
      }
    }
  }

  // Typo-tolerant fuzzy match for misspelled English & Azerbaijani queries
  if (norm.length >= 3) {
    const stems = getStemCandidates(norm);
    let bestScore = 0;
    let bestValue: string | null = null;
    for (const [key, value] of Object.entries(dictionary)) {
      for (const cand of stems) {
        const score = computeFuzzyScore(cand, key);
        if (score > bestScore) {
          bestScore = score;
          bestValue = value;
        }
      }
    }
    if (bestValue && bestScore >= 0.6) {
      return bestValue;
    }
  }

  return null;
}

export function categoryForSearch(value: string): string | undefined {
  const norm = normalizeSearchText(value);
  if (!norm) return undefined;

  if (CATEGORY_ALIASES[norm]) {
    return CATEGORY_ALIASES[norm];
  }

  for (const candidate of getStemCandidates(norm)) {
    if (CATEGORY_ALIASES[candidate]) {
      return CATEGORY_ALIASES[candidate];
    }
  }

  return undefined;
}

export function translateSearchQueryToApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const tokens = trimmed.split(/[\s,;/\\()[\]&+\-.]+/).filter(Boolean);
  if (tokens.length === 0) return "";

  const translated: string[] = [];
  let i = 0;

  while (i < tokens.length) {
    if (i + 1 < tokens.length) {
      const phrase = `${normalizeSearchText(tokens[i])} ${normalizeSearchText(tokens[i + 1])}`;
      if (PHRASE_TO_ENGLISH[phrase]) {
        translated.push(PHRASE_TO_ENGLISH[phrase]);
        i += 2;
        continue;
      }
    }

    const mapped = lookupWordTranslation(tokens[i], WORD_TO_ENGLISH);
    translated.push(mapped ?? tokens[i]);
    i += 1;
  }

  return translated.join(" ");
}

export function translateRegionQueryToApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const tokens = trimmed.split(/[\s,;/\\()[\]&+\-.]+/).filter(Boolean);
  if (tokens.length === 0) return "";

  return tokens
    .map((token) => lookupWordTranslation(token, REGION_TO_ENGLISH) ?? token)
    .join(" ");
}
