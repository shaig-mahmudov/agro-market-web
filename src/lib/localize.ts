import type {
  FraudAlertCategory,
  FraudAlertSeverity,
  FraudAlertStatus,
  ReviewModerationStatus,
  StockMovementType,
} from "./types";

const PRODUCT_TITLE_AZ: Record<string, string> = {
  "zira pink beefsteak tomatoes": "Zirə Çəhrayı Bifşteks Pomidorları",
  "sweet cluster cherry tomatoes": "Şirin Salxım Çerri Pomidorları",
  "absheron fresh culinary herbs bundle": "Abşeron Təzə Göyərti Dəstəsi",
  "zira crispy baby cucumbers": "Zirə Xırçıltılı Körpə Xiyarları",
  "guba golden delicious apples": "Quba Qızıl (Golden) Almaları",
  "guba honeycrisp orchard apples": "Quba Bağ Almaları (Honeycrisp)",
  "khachmaz agria roasting potatoes": "Xaçmaz Qızartmalıq Aqria Kartofları",
  "lankaran satsuma mandarins": "Lənkəran Satsuma Naringiləri",
  "astara aromatic meyer lemons": "Astara Ətirli Meyer Limonları",
  "goychay guloysha pomegranates": "Göyçay Gülöyşə Narları",
  "barda golden & red cooking onions": "Bərdə Qızılı və Qırmızı Yeməklik Soğanları",
  "zira glossy purple eggplants (badımcan)": "Zirə Parlaq Bənövşəyi Badımcanları",
  "zira glossy purple eggplants": "Zirə Parlaq Bənövşəyi Badımcanları",
};

const PRODUCT_DESCRIPTION_AZ: Record<string, string> = {
  "zira pink beefsteak tomatoes":
    "Birbaşa istixana topdan qiyməti (vasitəçisiz ilk əl fermer tarifi). Sübh tezdən yığılmış şirəli Abşeron çəhrayı bifşteks pomidorları.",
  "sweet cluster cherry tomatoes":
    "İlk əl istixana istehsalçı qiyməti. HoReCa mətbəxləri üçün parlaq qırmızı qabıqlı və balanslı dadlı salxım çerri pomidorları.",
  "absheron fresh culinary herbs bundle":
    "Tarladan topdan dəstə qiyməti. Səhər kəsilmiş və soyudulmuş keşniş, şüyüd, bənövşəyi reyhan və tərxun qarışığı.",
  "zira crispy baby cucumbers":
    "Vasitəçisiz birbaşa ferma qiyməti. Eyni səhər yığılmış nazik qabıqlı, xırçıltılı Melita istixana xiyarları.",
  "guba golden delicious apples":
    "Birbaşa Quba bağ qiyməti. Xırçıltılı teksturalı və bal ətirli yüksək dağlıq Golden almaları.",
  "guba honeycrisp orchard apples":
    "Birbaşa Quba soyuducu anbar bağ qiyməti. Desertlər, təzə şirə çəkmə və servis üçün seçmə qırmızı-qızılı almalar.",
  "khachmaz agria roasting potatoes":
    "İlk əl tarla kisə qiyməti. Qızartma, soba və püre üçün seçilmiş yüksək nişastalı sarı ətli Aqria kartofları.",
  "lankaran satsuma mandarins":
    "Birbaşa Lənkəran bağ qiyməti. Çəyirdəksiz, asan soyulan şirin subtropik Satsuma naringiləri.",
  "astara aromatic meyer lemons":
    "İlk əl Astara sitrus bağı qiyməti. Dəniz məhsulları, çay süfrəsi və bar üçün nazik qabıqlı ətirli Meyer limonları.",
  "goychay guloysha pomegranates":
    "Birbaşa bağ topdan qiyməti. Təzə şirə, narşərab və manqal üçün yaqut qırmızı, nazik qabıqlı Gülöyşə narları.",
  "barda golden & red cooking onions":
    "Tarla kisə qiyməti. Bulyon, kabab və gündəlik mətbəx üçün günəşdə qurudulmuş möhkəm yeməklik soğanlar.",
  "zira glossy purple eggplants (badımcan)":
    "İlk əl ferma qiyməti. Manqal salatı, dolma və közləmə üçün çəyirdəksiz, nazik qabıqlı parlaq bənövşəyi badımcanlar.",
};

const FARM_NAME_AZ: Record<string, string> = {
  "zira eco greenhouses": "Zirə Eko İstixanaları",
  "guba highland orchards": "Quba Dağ Bağları",
  "lankaran citrus & subtropics": "Lənkəran Sitrus və Subtropiklər",
  "sheki walnut & orchard co.": "Şəki Qoz və Meyvə Bağları",
  "agromarket operations hq": "AgroMarket Əməliyyat Mərkəzi",
  "baku cold-chain fleet": "Bakı Soyuq Zəncir Donanması",
  "caspian bistro & grill": "Xəzər Bistro & Qril",
  "icherisheher courtyard kitchen": "İçərişəhər Həyət Mətbəxi",
  "port baku artisan cafe": "Port Baku Artizan Kafe",
};

const REVIEW_COMMENT_AZ: Record<string, string> = {
  "dawn-harvested tomatoes arrived crisp and uniform in weight. excellent crate packaging for kitchen prep.":
    "Sübh tezdən yığılmış pomidorlar təzə, xırçıltılı və çəkisi tam uyğun gəldi. Mətbəx hazırlığı üçün yeşik qablaşdırması əla idi.",
  "crisp tomatoes and punctual delivery!":
    "Təzə pomidorlar və vaxtında çatdırılma!",
};

const BUYER_REQUEST_NOTE_AZ: Record<string, string> = {
  "need firm, ripe pink tomatoes in 15kg wooden crates for weekend grill menu.":
    "Həftəsonu manqal menyusu üçün 15 kq taxta yeşiklərdə bərk, yetişmiş çəhrayı pomidor lazımdır.",
  "clean medium-to-large potatoes packed in 25kg mesh sacks for retail shelf.":
    "Satış rəfi üçün 25 kq torlu kisələrdə təmiz, orta və iri ölçülü kartof lazımdır.",
  "urgent morning delivery before 08:30 — coriander, dill, purple basil, and tarragon.":
    "Təcili səhər saat 08:30-a qədər çatdırılma — keşniş, şüyüd, bənövşəyi reyhan və tərxun.",
  "grade a crisp orchard apples sorted in ventilated cartons for bulk distribution.":
    "Topdan paylama üçün havalandırılan kartonlarda çeşidlənmiş A sort xırçıltılı bağ alması.",
  "sweet seedless mandarins for a family gathering; happy to pick up locally.":
    "Ailə məclisi üçün şirin, çəyirdəksiz naringi; yerində özüm götürə bilərəm.",
  "fresh dawn-harvested zira pink tomatoes ready in 15kg wooden crates.":
    "Sübh tezdən yığılmış təzə Zirə çəhrayı pomidorları 15 kq taxta yeşiklərdə hazırdır.",
};

const ALERT_CATEGORY_LABELS: Record<FraudAlertCategory, { en: string; az: string }> = {
  Auth: { en: "Auth", az: "Giriş / OTP" },
  Order: { en: "Order", az: "Sifariş" },
  Review: { en: "Review", az: "Rəy" },
  Inventory: { en: "Inventory", az: "Stok" },
  Delivery: { en: "Delivery", az: "Çatdırılma" },
  Profile: { en: "Profile", az: "Profil" },
};

const REGION_AZ: Record<string, string> = {
  baku: "Bakı",
  absheron: "Abşeron",
  "guba-khachmaz": "Quba-Xaçmaz",
  guba: "Quba",
  khachmaz: "Xaçmaz",
  "lankaran-astara": "Lənkəran-Astara",
  lankaran: "Lənkəran",
  astara: "Astara",
  "sheki-zagatala": "Şəki-Zaqatala",
  sheki: "Şəki",
  zagatala: "Zaqatala",
  goychay: "Göyçay",
  barda: "Bərdə",
  ganja: "Gəncə",
  shamkir: "Şəmkir",
  gabala: "Qəbələ",
  zira: "Zirə",
  khazar: "Xəzər",
  azerbaijan: "Azərbaycan",
};

const BADGE_AZ: Record<string, string> = {
  "featured farm": "Seçilmiş Ferma",
  "top highland harvest": "Ən Yaxşı Dağ Məhsulu",
  "top rated": "Ən Yüksək Reytinqli",
  "editor's choice": "Redaktor Seçimi",
  "editors choice": "Redaktor Seçimi",
};

const FALLBACK_WORD_AZ: Record<string, string> = {
  zira: "Zirə",
  guba: "Quba",
  khachmaz: "Xaçmaz",
  lankaran: "Lənkəran",
  astara: "Astara",
  goychay: "Göyçay",
  barda: "Bərdə",
  absheron: "Abşeron",
  sheki: "Şəki",
  ganja: "Gəncə",
  shamkir: "Şəmkir",
  gabala: "Qəbələ",
  baku: "Bakı",
  organic: "Orqanik",
  fresh: "Təzə",
  sweet: "Şirin",
  pink: "Çəhrayı",
  red: "Qırmızı",
  golden: "Qızılı",
  yellow: "Sarı",
  green: "Yaşıl",
  purple: "Bənövşəyi",
  white: "Ağ",
  crispy: "Xırçıltılı",
  baby: "Körpə",
  aromatic: "Ətirli",
  glossy: "Parlaq",
  greenhouse: "İstixana",
  orchard: "Bağ",
  highland: "Dağ",
  eco: "Eko",
  tomato: "Pomidor",
  tomatoes: "Pomidorları",
  cherry: "Çerri",
  cucumber: "Xiyar",
  cucumbers: "Xiyarları",
  potato: "Kartof",
  potatoes: "Kartofları",
  onion: "Soğan",
  onions: "Soğanları",
  eggplant: "Badımcan",
  eggplants: "Badımcanları",
  apple: "Alma",
  apples: "Almaları",
  mandarin: "Naringi",
  mandarins: "Naringiləri",
  lemon: "Limon",
  lemons: "Limonları",
  pomegranate: "Nar",
  pomegranates: "Narları",
  herbs: "Göyərti",
  greens: "Göyərti",
  bundle: "Dəstəsi",
  pepper: "Bibər",
  peppers: "Bibərləri",
  garlic: "Sarımsaq",
  carrot: "Yerkökü",
  carrots: "Yerkökü",
  cabbage: "Kələm",
  strawberry: "Çiyələk",
  strawberries: "Çiyələkləri",
  peach: "Şaftalı",
  peaches: "Şaftalıları",
  apricot: "Ərik",
  apricots: "Ərikləri",
  grape: "Üzüm",
  grapes: "Üzümləri",
  pear: "Armud",
  pears: "Armudları",
  watermelon: "Qarpız",
  melon: "Qovun",
  orange: "Portağal",
  oranges: "Portağalları",
  walnut: "Qoz",
  walnuts: "Qozları",
  hazelnut: "Fındıq",
  almond: "Badam",
  honey: "Bal",
  roasting: "Qızartmalıq",
  cooking: "Yeməklik",
  culinary: "Mətbəx",
};

const STOCK_MOVEMENT_LABELS: Record<StockMovementType, { en: string; az: string }> = {
  CheckoutReserve: { en: "Order Reserve", az: "Sifariş Rezervi" },
  OrderRejectRestore: { en: "Reject Restore", az: "İmtina Bərpası" },
  OrderExpiryRestore: { en: "Expiry Release", az: "Vaxt Bitməsi Bərpası" },
  DeliveryVarianceAdjust: { en: "Weight Variance", az: "Çəki Fərqi Düzəlişi" },
  ManualAdjustment: { en: "Manual Update", az: "Əl ilə Yeniləmə" },
  AutoPause: { en: "Auto-Paused", az: "Avto-Dayandırıldı" },
  AutoReactivate: { en: "Auto-Reactivated", az: "Avto-Aktivləşdirildi" },
  ScheduledRestock: { en: "Daily Restock", az: "Gündəlik Avto-Stok" },
};

const ALERT_STATUS_LABELS: Record<FraudAlertStatus, { en: string; az: string }> = {
  Open: { en: "Open", az: "Açıq" },
  Investigating: { en: "Investigating", az: "Araşdırılır" },
  Resolved: { en: "Resolved", az: "Həll edilib" },
  Dismissed: { en: "Dismissed", az: "Rədd edilib" },
};

const ALERT_SEVERITY_LABELS: Record<FraudAlertSeverity, { en: string; az: string }> = {
  Low: { en: "Low", az: "Aşağı" },
  Medium: { en: "Medium", az: "Orta" },
  High: { en: "High", az: "Yüksək" },
  Critical: { en: "Critical", az: "Kritik" },
};

const MODERATION_STATUS_LABELS: Record<ReviewModerationStatus, { en: string; az: string }> = {
  Published: { en: "Published", az: "Dərc edilib" },
  Flagged: { en: "Flagged", az: "İşarələnib" },
  Hidden: { en: "Hidden", az: "Gizlədilib" },
};

export function localizeProductTitle(title: string, lang: "en" | "az"): string {
  if (lang !== "az" || !title) return title;
  const key = title.trim().toLowerCase();
  if (PRODUCT_TITLE_AZ[key]) {
    return PRODUCT_TITLE_AZ[key];
  }

  // Only translate farmer-created English titles if at least one known English produce word appears
  const tokens = title.split(/(\s+)/);
  let translatedCount = 0;
  const mapped = tokens.map((tok) => {
    const clean = tok.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, "");
    if (clean && FALLBACK_WORD_AZ[clean]) {
      translatedCount += 1;
      return tok.replace(new RegExp(clean, "i"), FALLBACK_WORD_AZ[clean]);
    }
    return tok;
  });

  return translatedCount > 0 ? mapped.join("") : title;
}

export function localizeProductDescription(
  title: string,
  description: string | null,
  lang: "en" | "az"
): string | null {
  if (!description) return null;
  if (lang !== "az") return description;
  const key = title.trim().toLowerCase();
  return PRODUCT_DESCRIPTION_AZ[key] ?? description;
}

export function localizeFarmName(name: string | null | undefined, lang: "en" | "az"): string {
  if (!name) return "";
  if (lang !== "az") return name;
  return FARM_NAME_AZ[name.trim().toLowerCase()] ?? name;
}

export function localizeRegion(region: string | null | undefined, lang: "en" | "az"): string {
  if (!region) return "";
  if (lang !== "az") return region;
  const key = region.trim().toLowerCase();
  if (REGION_AZ[key]) return REGION_AZ[key];
  return region
    .split("-")
    .map((part) => REGION_AZ[part.trim().toLowerCase()] ?? part.trim())
    .join("-");
}

export function localizeHighlightBadge(
  badge: string | null | undefined,
  lang: "en" | "az"
): string {
  if (!badge) return "";
  if (lang !== "az") return badge;
  return BADGE_AZ[badge.trim().toLowerCase()] ?? badge;
}

export function localizeGrade(grade: string | null | undefined, lang: "en" | "az"): string {
  if (!grade) return "";
  if (lang !== "az") return grade;
  return grade
    .replace(/\bGrade\s+([A-Z])\b/gi, "$1 Sort")
    .replace(/\bExtra\b/gi, "Ekstra")
    .replace(/\bSweet\b/gi, "Şirin");
}

export function localizePackaging(packaging: string | null | undefined, lang: "en" | "az"): string {
  if (!packaging) return "";
  if (lang !== "az") return packaging;
  return packaging
    .replace(/\bkg\b/gi, "kq")
    .replace(/\bwooden crate\b/gi, "taxta yeşik")
    .replace(/\bventilated carton\b/gi, "havalandırılan karton")
    .replace(/\bchilled crate\b/gi, "soyudulmuş yeşik")
    .replace(/\bplastic crate\b/gi, "plastik yeşik")
    .replace(/\blayered carton\b/gi, "qatlı karton")
    .replace(/\bbreathable mesh sack\b/gi, "torlu kisə")
    .replace(/\bmesh sack\b/gi, "torlu kisə")
    .replace(/\bcarton crate\b/gi, "karton yeşik")
    .replace(/\bcarton\b/gi, "karton")
    .replace(/\bcrate\b/gi, "yeşik")
    .replace(/\bsack\b/gi, "kisə");
}

export function localizeStockMovementType(
  type: StockMovementType,
  lang: "en" | "az"
): string {
  return STOCK_MOVEMENT_LABELS[type]?.[lang] ?? type;
}

export function localizeAlertStatus(status: FraudAlertStatus, lang: "en" | "az"): string {
  return ALERT_STATUS_LABELS[status]?.[lang] ?? status;
}

export function localizeAlertSeverity(severity: FraudAlertSeverity, lang: "en" | "az"): string {
  return ALERT_SEVERITY_LABELS[severity]?.[lang] ?? severity;
}

export function localizeModerationStatus(
  status: ReviewModerationStatus,
  lang: "en" | "az"
): string {
  return MODERATION_STATUS_LABELS[status]?.[lang] ?? status;
}

export function localizeAlertCategory(
  category: FraudAlertCategory,
  lang: "en" | "az"
): string {
  return ALERT_CATEGORY_LABELS[category]?.[lang] ?? category;
}

export function localizeReviewComment(
  comment: string | null | undefined,
  lang: "en" | "az"
): string | null {
  if (!comment) return null;
  if (lang !== "az") return comment;
  const key = comment.trim().toLowerCase();
  return REVIEW_COMMENT_AZ[key] ?? comment;
}

export function localizeBuyerRequestNote(
  note: string | null | undefined,
  lang: "en" | "az"
): string | null {
  if (!note) return null;
  if (lang !== "az") return note;
  const key = note.trim().toLowerCase();
  return BUYER_REQUEST_NOTE_AZ[key] ?? note;
}

export function localizeModerationNote(
  note: string | null | undefined,
  lang: "en" | "az"
): string | null {
  if (!note) return null;
  if (lang !== "az") return note;
  return note
    .replace(
      /Buyer and farmer share the same Tax ID\./gi,
      "Alıcı və fermer eyni VÖEN-i paylaşır."
    )
    .replace(
      /Buyer and farmer share the same business address\./gi,
      "Alıcı və fermer eyni biznes ünvanını paylaşır."
    )
    .replace(
      /Review burst detected \((\d+) reviews within (\d+) minutes\)\./gi,
      "Qısa müddətdə çoxsaylı rəy aşkarlandı ($2 dəqiqə ərzində $1 rəy)."
    )
    .replace(
      /High review velocity from IP ([^\s.]+)\./gi,
      "$1 IP ünvanından yüksək rəy tezliyi aşkarlandı."
    );
}
