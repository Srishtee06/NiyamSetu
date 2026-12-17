from __future__ import annotations

import re
import unicodedata
from typing import Any

from .schemas import HighlightSpan, MissingFieldSpec, PreprocessingInfo, TransliteratedToken

# ------------------------------------------------------------------------------
# 1. Deterministic Hinglish -> Devanagari Civic & Grammatical Transliteration Map
# ------------------------------------------------------------------------------
HINGLISH_LEXICON: dict[str, str] = {
    # Civic / Governance nouns & scheme terms
    "ward": "वार्ड",
    "paani": "पानी",
    "pani": "पानी",
    "jal": "जल",
    "nal": "नल",
    "pipeline": "पाइपलाइन",
    "nala": "नाला",
    "gatar": "गटर",
    "tanki": "टंकी",
    "tanker": "टैंकर",
    "barish": "बारिश",
    "kachra": "कचरा",
    "safai": "सफाई",
    "sadak": "सड़क",
    "road": "रोड",
    "ghar": "घर",
    "gharakul": "घरकुल",
    "makan": "मकान",
    "pakka": "पक्का",
    "kaccha": "कच्चा",
    "jameen": "जमीन",
    "jamin": "जमीन",
    "zameen": "ज़मीन",
    "sheti": "शेती",
    "kheti": "खेती",
    "yojana": "योजना",
    "niyam": "नियम",
    "shasan": "शासन",
    "sarkar": "सरकार",
    "sarkari": "सरकारी",
    "naukri": "नोकरी",
    "utpanna": "उत्पन्न",
    "maryada": "मर्यादा",
    "aay": "आय",
    "seema": "सीमा",
    "aaykar": "आयकर",
    "kar": "कर",
    "patra": "पात्र",
    "patrata": "पात्रता",
    "apatra": "अपात्र",
    "labh": "लाभ",
    "anudan": "अनुदान",
    "madad": "मदद",
    "paisa": "पैसा",
    "paise": "पैसे",
    "rupaye": "रुपये",
    "lakh": "लाख",
    "kist": "किस्त",
    "hapta": "हप्ता",
    "ladki": "लाडकी",
    "bahin": "बहीण",
    "majhi": "माझी",
    "pati": "पती",
    "patni": "पत्नी",
    "mahila": "महिला",
    "kisan": "किसान",
    "shetkari": "शेतकरी",
    "samman": "सम्मान",
    "nidhi": "निधी",
    "ration": "राशन",
    "dukan": "दुकाना",
    "dukandar": "दुकानदार",
    "anaj": "अनाज",
    "gehu": "गेहूं",
    "chawal": "चावल",
    "angutha": "अंगूठा",
    "char": "चार",
    "chaki": "चाकी",
    "gadi": "गाडी",
    "gaadi": "गाड़ी",
    "khata": "खाता",
    "kagaz": "कागज़",
    "kagazpatra": "कागदपत्रे",
    "takrar": "तक्रार",
    "shikayat": "शिकायत",
    "samasya": "समस्या",
    "marammat": "मरम्मत",
    "durusti": "दुरुस्ती",
    "bharati": "भरती",
    "bharti": "भरती",
    "bharat": "भरत",
    "bharte": "भरते",
    "virasat": "वारसा",
    "khasra": "खसरा",
    "khatauni": "खतौनी",
    "gaon": "गांव",
    "gramin": "ग्रामीण",
    "shahari": "शहरी",
    "din": "दिन",
    "divas": "दिवस",
    "ghante": "घंटे",
    "mahina": "महीना",
    "saal": "साल",
    "baccho": "बच्चों",
    "buzurgo": "बुजुर्गों",
    "dikat": "दिक्कत",
    "dikkat": "दिक्कत",
    "pareshan": "परेशान",
    "sukhe": "सूखे",
    "ganda": "गंदा",
    "chawl": "चॉल",
    "gharo": "घरों",
    "ghutno": "घुटनों",
    # Common Hinglish / Marathi-Roman grammatical & action words
    "me": "में",
    "mein": "में",
    "madhe": "मध्ये",
    "madhye": "मध्ये",
    "se": "से",
    "ke": "के",
    "ka": "का",
    "ki": "की",
    "ko": "को",
    "pe": "पे",
    "par": "पर",
    "tak": "तक",
    "aur": "और",
    "ani": "आणि",
    "ya": "या",
    "va": "व",
    "nahi": "नहीं",
    "nahin": "नहीं",
    "na": "ना",
    "aa": "आ",
    "aaya": "आया",
    "aayi": "आयी",
    "aahe": "आहे",
    "ahe": "आहे",
    "ahet": "आहेत",
    "raha": "रहा",
    "rahi": "रही",
    "rahe": "रहे",
    "hai": "है",
    "hain": "हैं",
    "ho": "हो",
    "hota": "होता",
    "hoti": "होती",
    "hote": "होते",
    "hogi": "होगी",
    "hoga": "होगा",
    "hua": "हुआ",
    "hui": "हुई",
    "gaya": "गया",
    "gayi": "गई",
    "gaye": "गए",
    "tut": "टूट",
    "tuti": "टूटी",
    "tutne": "टूटने",
    "futli": "फुटली",
    "phat": "फट",
    "band": "बंद",
    "jam": "जाम",
    "ruki": "रुकी",
    "bhar": "भर",
    "chal": "चल",
    "kiti": "किती",
    "kitna": "कितना",
    "kitne": "कितने",
    "kon": "कोण",
    "kaun": "कौन",
    "kya": "क्या",
    "kyun": "क्यों",
    "kyunki": "क्योंकि",
    "kaha": "कहां",
    "kab": "कब",
    "kaise": "कैसे",
    "kaisa": "कैसा",
    "tar": "तर",
    "to": "तो",
    "bhi": "भी",
    "abhi": "अभी",
    "pehle": "पहले",
    "baad": "बाद",
    "alag": "अलग",
    "sabhi": "सभी",
    "pura": "पूरा",
    "bilkul": "बिल्कुल",
    "bohot": "बहुत",
    "bahut": "बहुत",
    "jaldi": "जल्दी",
    "thik": "ठीक",
    "karwao": "करवाओ",
    "karna": "करना",
    "karte": "करते",
    "karta": "करता",
    "milega": "मिलेगा",
    "milenge": "मिलेंगे",
    "milegi": "मिलेगी",
    "milta": "मिलता",
    "milti": "मिलती",
    "mil": "मिल",
    "milel": "मिळेल",
    "milto": "मिळतो",
    "sakta": "सकता",
    "sakti": "सकती",
    "zaroori": "जरूरी",
    "jaroori": "जरूरी",
    "jaruri": "जरूरी",
    "asel": "असेल",
    "aslyas": "असल्यास",
    "asle": "असले",
    "sodun": "सोडून",
    "sathi": "साठी",
    "dene": "देने",
    "mana": "मना",
    "bolke": "बोलके",
    "wajah": "वजह",
    "liye": "लिए",
    "mere": "मेरे",
    "meri": "मेरी",
    "mujhe": "मुझे",
    "hum": "हम",
    "zale": "झाले",
    "yet": "येत",
    "subah": "सुबह",
    "teen": "तीन",
    "do": "दो",
    "ek": "एक",
    "sab": "सब",
    "kuch": "कुछ",
    "koi": "कोई",
    "unke": "उनके",
    "unka": "उनका",
    "dono": "दोनों",
    "lagta": "लगता",
    "dikha": "दिखा",
}

# Pure English civic/acronym tokens that should NOT be phonetic-transliterated
ENGLISH_PRESERVE_TOKENS: set[str] = {
    "pmay", "pm", "kisan", "pmkisan", "ews", "lig", "mig", "blc", "iss", "sla",
    "itr", "ekyc", "kyc", "aadhaar", "aadhar", "npci", "dbt", "gr", "sop", "faq",
    "bmc", "wcd", "mohua", "secc", "pds", "pos", "epos", "agristack", "tractor",
    "four", "wheeler", "income", "tax", "payer", "family", "member", "eligible",
    "eligibility", "ineligible", "disqualified", "excluded", "exclusion", "house",
    "pucca", "water", "supply", "pipeline", "burst", "leak", "repair", "tanker",
    "drain", "stormwater", "road", "station", "sector", "category", "limit",
    "annual", "monthly", "pension", "ration", "card", "yellow", "orange", "state",
    "central", "circular", "guideline", "guidelines", "rule", "rules", "clause",
    "rebate", "bill", "days", "day", "hours", "hour", "husband", "wife", "women",
    "woman", "farmer", "farmers", "urban", "rural", "subsidy", "loan", "home",
    "interest", "carpet", "area", "minimum", "maximum", "commercial", "citizen",
    "grievance", "complaint", "complaints", "husband's", "certificate", "verify",
    "verification", "portal", "nil", "file", "files", "paid", "paying", "other",
    "another", "married", "into", "maharashtra", "india", "recover", "recovery",
}

# Deterministic phonetic fallback tables for unknown Romanized Hindi/Marathi words
_CONSONANTS: list[tuple[str, str]] = [
    ("ksh", "क्ष"), ("gya", "ज्ञ"), ("shr", "श्र"), ("chh", "छ"),
    ("kh", "ख"), ("gh", "घ"), ("ch", "च"), ("jh", "झ"),
    ("th", "थ"), ("dh", "ध"), ("ph", "फ"), ("bh", "भ"), ("sh", "श"),
    ("k", "क"), ("g", "ग"), ("c", "च"), ("j", "ज"), ("t", "त"),
    ("d", "द"), ("n", "न"), ("p", "प"), ("f", "फ"), ("b", "ब"),
    ("m", "म"), ("y", "य"), ("r", "र"), ("l", "ल"), ("v", "व"),
    ("w", "व"), ("s", "स"), ("h", "ह"), ("z", "ज़"),
]
_VOWELS_INDEP: list[tuple[str, str]] = [
    ("aa", "आ"), ("ee", "ई"), ("oo", "ऊ"), ("ai", "ऐ"), ("au", "औ"),
    ("a", "अ"), ("i", "इ"), ("u", "उ"), ("e", "ए"), ("o", "ओ"),
]
_VOWELS_MATRA: list[tuple[str, str]] = [
    ("aa", "ा"), ("ee", "ी"), ("oo", "ू"), ("ai", "ै"), ("au", "ौ"),
    ("a", ""), ("i", "ि"), ("u", "ु"), ("e", "े"), ("o", "ो"),
]

HINGLISH_MARKERS = {
    "me", "mein", "madhe", "hai", "hain", "aahe", "ahe", "nahi", "paani", "pani",
    "tut", "gayi", "gaya", "kiti", "ani", "ani", "utpanna", "maryada", "apatra",
    "kya", "kyunki", "milenge", "milega", "yojana", "gharakul", "bharte", "ladki",
    "bahin", "kisan", "nidhi", "samman", "ration", "dukan", "nala", "gatar",
}

# ------------------------------------------------------------------------------
# 2. Deterministic Exception / Disqualifier Markers (Sentence-Level Tagging)
# ------------------------------------------------------------------------------
EXCEPTION_MARKERS: tuple[str, ...] = (
    # English markers
    "except",
    "excluding",
    "unless",
    "not eligible",
    "ineligible",
    "disqualified",
    "disqualification",
    "barred",
    "other than",
    "shall not",
    "cannot deny",
    "denied",
    "fails to",
    "recovered",
    "recovery",
    "cut-off",
    "prohibited",
    # Marathi markers
    "शिवाय",
    "वगळता",
    "वगळण्यात",
    "परंतु",
    "मात्र",
    "नसल्यास",
    "अपात्र",
    "अपात्रता",
    "नाहीत",
    "लाभ मिळणार नाही",
    "देय राहणार नाही",
    "नाकारता येणार नाही",
    "अतिरिक्त",
    "रोखण्यात",
    "स्थगित",
    "खंडित",
    "दंडात्मक",
    # Hindi markers
    "के सिवाय",
    "को छोड़कर",
    "छोड़कर",
    "अपवाद",
    "पात्र नहीं",
    "अयोग्य",
    "अस्वीकृत",
    "बशर्ते",
    "नहीं मिलेगा",
    "नहीं दी जाएगी",
    "रोक दी जाएगी",
    "वसूली",
    "बहिष्करण",
    "वापस नहीं लौटाया",
)

# ------------------------------------------------------------------------------
# 3. Deterministic Bilingual Civic Glossary for Cross-Lingual Span Highlighting
# ------------------------------------------------------------------------------
BILINGUAL_CONCEPT_GROUPS: list[tuple[str, tuple[str, ...]]] = [
    ("Income Tax / Taxpayer", ("आयकर", "आयकर दाता", "आयकरदाता", "income tax", "tax payer", "taxpayer", "itr", "करदाता")),
    ("Income Ceiling", ("उत्पन्न मर्यादा", "वार्षिक उत्पन्न", "आय सीमा", "पारिवारिक आय", "income limit", "income ceiling", "annual income", "₹2.50 लाख", "₹2.5 लाख", "२.५० लाख", "२.५ लाख", "₹3.00 लाख", "₹3 lakh", "३ लाख", "₹6 लाख", "६ लाख")),
    ("Disqualification / Exception", ("अपात्र", "अपात्रता", "अपवाद", "वगळता", "शिवाय", "छोड़कर", "not eligible", "ineligible", "disqualified", "excluding", "excluded", "except")),
    ("Ladki Bahin Scheme", ("लाडकी बहीण", "ladki bahin", "₹1,500", "₹१,५००")),
    ("Four-Wheeler / Tractor", ("चारचाकी", "चार पहिया", "ट्रॅक्टर", "ट्रैक्टर", "four-wheeler", "four wheeler", "tractor")),
    ("Water Supply & Pipeline", ("पाणीपुरवठा", "पाणी", "पानी", "जलवाहिनी", "पाइपलाइन", "पाईपलाईन", "जलापूर्ति", "जल आपूर्ति", "water supply", "water", "pipeline", "water mains", "tanker", "टँकर", "टैंकर")),
    ("Ward 4 / Civic SLA", ("वॉर्ड ४", "प्रभाग क्रमांक ४", "प्रभाग ४", "ward 4", "वार्ड 4", "वार्ड नंबर 4", "24 hours", "२४ तास", "२४ घंटे", "48 hours", "४८ तास", "clause 14.2")),
    ("PM-KISAN & Farmer Aid", ("पीएम-किसान", "पीएम किसान", "किसान सम्मान निधि", "नमो शेतकरी", "pm-kisan", "pmkisan", "शेतकरी", "किसान", "farmer")),
    ("State vs Central Divergence", ("राज्य", "केंद्र", "केंद्रीय", "state", "central", "७/१२", "7/12", "खसरा-खतौनी", "khasra", "भू-अभिलेख", "भूमि अभिलेख", "landholding", "land seeding", "भिन्न शर्तें")),
    ("PMAY / Gharakul Housing", ("घरकुल", "प्रधानमंत्री आवास", "पीएम आवास", "pmay", "आवास", "पक्के घर", "पक्का मकान", "pucca house", "ews", "lig", "mig")),
    ("Ration / Biometric", ("रेशन", "राशन", "शिधापत्रिका", "बायोमेट्रिक", "बोटांचे ठसे", "अंगूठे", "ई-पॉस", "ration", "biometric", "fingerprint", "e-kyc", "ई-केवायसी")),
    ("Drainage / Waterlogging", ("गटारे", "नाले", "नाला", "जलभराव", "पाणी साचल्यास", "वॉर्ड ७", "ward 7", "stormwater", "drain", "waterlogging")),
    ("CPGRAMS / Grievance SLA", ("cpgrams", "pgportal", "darpg", "सीपीग्राम्स", "21 days", "२१ दिन", "subjudice", "शिकायत")),
    ("Ayushman Bharat / NHA", ("ayushman", "pm-jay", "pmjay", "nha", "14413", "आयुष्मान", "स्पेशालिटी", "cashless", "कैशलेस", "अस्पताल", "hospital")),
    ("MahaDBT Scholarships", ("mahadbt", "महाडीबीटी", "शिष्यवृत्ती", "छात्रवृत्ति", "scholarship", "freeship", "post-matric", "पोस्ट-मॅट्रिक")),
]


def normalize_nfc(text: str) -> str:
    """Apply canonical Unicode NFC normalization for Devanagari & Latin text."""
    return unicodedata.normalize("NFC", text.strip())


INDIC_SCRIPT_RANGES: tuple[tuple[str, str], ...] = (
    ("Devanagari", r"[\u0900-\u0963\u0966-\u097F]"),
    ("Bengali-Assamese", r"[\u0980-\u09FF]"),
    ("Gurmukhi (Punjabi)", r"[\u0A00-\u0A7F]"),
    ("Gujarati", r"[\u0A80-\u0AFF]"),
    ("Odia", r"[\u0B00-\u0B7F]"),
    ("Tamil", r"[\u0B80-\u0BFF]"),
    ("Telugu", r"[\u0C00-\u0C7F]"),
    ("Kannada", r"[\u0C80-\u0CFF]"),
    ("Malayalam", r"[\u0D00-\u0D7F]"),
    ("Ol Chiki (Santali)", r"[\u1C50-\u1C7F]"),
    ("Meitei Mayek (Manipuri)", r"[\uABC0-\uABFF]"),
    ("Perso-Arabic (Urdu/Kashmiri/Sindhi)", r"[\u0600-\u06FF\u0750-\u077F]"),
)


def detect_script(text: str) -> str:
    """Deterministically detect script composition across Indian & Latin scripts."""
    found: list[str] = [
        label for label, pattern in INDIC_SCRIPT_RANGES if re.search(pattern, text)
    ]
    has_lat = bool(re.search(r"[A-Za-z]", text))
    if found and has_lat:
        return f"Mixed ({' + '.join(found)} + Latin)"
    if len(found) > 1:
        return f"Mixed ({' + '.join(found)})"
    if len(found) == 1:
        return found[0]
    if has_lat:
        return "Latin"
    return "Numeric / Symbol"


def _phonetic_roman_to_devanagari(word: str) -> str:
    """Deterministic phonetic fallback for Romanized Hindi/Marathi tokens."""
    w = word.lower()
    out: list[str] = []
    i = 0
    n = len(w)
    while i < n:
        matched_c = None
        for c_rom, c_dev in _CONSONANTS:
            if w.startswith(c_rom, i):
                matched_c = (c_rom, c_dev)
                break
        if matched_c:
            c_rom, c_dev = matched_c
            i += len(c_rom)
            matched_v = None
            for v_rom, v_matra in _VOWELS_MATRA:
                if w.startswith(v_rom, i):
                    matched_v = (v_rom, v_matra)
                    break
            if matched_v:
                v_rom, v_matra = matched_v
                out.append(c_dev + v_matra)
                i += len(v_rom)
            else:
                out.append(c_dev)
            continue

        matched_vi = None
        for v_rom, v_indep in _VOWELS_INDEP:
            if w.startswith(v_rom, i):
                matched_vi = (v_rom, v_indep)
                break
        if matched_vi:
            v_rom, v_indep = matched_vi
            out.append(v_indep)
            i += len(v_rom)
            continue

        out.append(w[i])
        i += 1
    return "".join(out)


def _looks_like_hinglish(latin_tokens: list[str]) -> bool:
    """Determine deterministically if Latin tokens represent Hinglish / Marathi-Roman."""
    lowered = [t.lower() for t in latin_tokens]
    if not lowered:
        return False
    marker_hits = sum(1 for t in lowered if t in HINGLISH_MARKERS)
    if marker_hits >= 1:
        return True
    lex_hits = sum(1 for t in lowered if t in HINGLISH_LEXICON)
    return lex_hits >= 2


def transliterate_hinglish_to_devanagari(text: str) -> tuple[str, list[TransliteratedToken]]:
    """
    Deterministically transliterate code-mixed Hinglish / Roman-Marathi tokens
    into Devanagari while preserving pure English acronyms and numeric values.
    """
    tokens = re.findall(r"[A-Za-z0-9']+|[₹\d]+|[\u0900-\u097F]+", text)
    latin_words = [t for t in tokens if re.fullmatch(r"[A-Za-z]+", t)]

    if not _looks_like_hinglish(latin_words):
        return "", []

    dev_parts: list[str] = []
    matched_pairs: list[TransliteratedToken] = []
    seen_sources: set[str] = set()

    for tok in tokens:
        low = tok.lower()
        if re.fullmatch(r"[\u0900-\u097F]+", tok):
            dev_parts.append(tok)
        elif low in HINGLISH_LEXICON:
            mapped = HINGLISH_LEXICON[low]
            dev_parts.append(mapped)
            if low not in seen_sources:
                matched_pairs.append(TransliteratedToken(source=tok, devanagari=mapped))
                seen_sources.add(low)
        elif low in ENGLISH_PRESERVE_TOKENS or re.fullmatch(r"[0-9]+", tok):
            dev_parts.append(tok)
        elif re.fullmatch(r"[A-Za-z]{2,}", tok):
            # Apply phonetic fallback only for non-English Romanized Indic words
            phonetic = _phonetic_roman_to_devanagari(low)
            dev_parts.append(phonetic)
            if low not in seen_sources:
                matched_pairs.append(TransliteratedToken(source=tok, devanagari=phonetic))
                seen_sources.add(low)
        else:
            dev_parts.append(tok)

    transliterated = normalize_nfc(" ".join(dev_parts))
    return transliterated, matched_pairs


def preprocess_query(raw_query: str) -> PreprocessingInfo:
    """Run full deterministic NFC normalization + Hinglish transliteration pipeline."""
    nfc = normalize_nfc(raw_query)
    script = detect_script(nfc)
    translit, matched = transliterate_hinglish_to_devanagari(nfc)

    if translit and translit != nfc:
        normalized_for_embedding = f"{nfc} | {translit}"
    else:
        normalized_for_embedding = nfc

    return PreprocessingInfo(
        original_text=raw_query,
        nfc_normalized=nfc,
        detected_script=script,
        transliterated_devanagari=translit,
        normalized_query_for_embedding=normalized_for_embedding,
        matched_transliterations=matched,
    )


def tag_clause_type(sentence: str) -> str:
    """Deterministically tag a clause as EXCEPTION / DISQUALIFIER or ELIGIBILITY / RULE."""
    nfc_lower = normalize_nfc(sentence).lower()
    for marker in EXCEPTION_MARKERS:
        if marker in nfc_lower:
            return "EXCEPTION / DISQUALIFIER"
    return "ELIGIBILITY / RULE"


def split_passage_into_clauses(passage: dict[str, Any]) -> list[dict[str, Any]]:
    """
    Deterministically split a GR / scheme passage at sentence boundaries and
    Devanagari purnaviram ('।'), preserving decimals and official abbreviations.
    """
    text = normalize_nfc(passage["text"])

    # Protect decimals (e.g. 2.50, 14.2, 01.02.2019) and known abbreviations
    protected = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", text)
    for abbr in ("No.", "F.No.", "sq.", "Dr.", "Mr.", "Mrs.", "Rs."):
        protected = protected.replace(abbr, abbr.replace(".", "<DOT>"))

    # Split on Devanagari purnaviram '।', '?', '!', or '.' followed by whitespace/end
    raw_parts = re.split(r"(?<=[।?!])\s*|(?<=\.)(?=\s|$)", protected)

    clauses: list[dict[str, Any]] = []
    idx = 0
    for part in raw_parts:
        restored = part.replace("<DOT>", ".").strip()
        if len(restored) < 12:
            continue
        idx += 1
        clauses.append(
            {
                "clause_id": f"{passage['passage_id']}-C{idx}",
                "passage_id": passage["passage_id"],
                "scheme": passage["scheme"],
                "source_id": passage["source_id"],
                "source_name": passage["source_name"],
                "source_type": passage["source_type"],
                "language": passage["language"],
                "effective_date": passage["effective_date"],
                "url": passage.get("url"),
                "text": restored,
                "clause_type": tag_clause_type(restored),
            }
        )

    return clauses


def extract_cross_lingual_highlights(
    query_text: str,
    transliterated_devanagari: str,
    clause_text: str,
) -> list[HighlightSpan]:
    """
    Deterministically find cross-lingual root concept spans inside clause_text
    that align with concepts present in the citizen's query.
    """
    combined_query = normalize_nfc(f"{query_text} {transliterated_devanagari}").lower()
    clause_nfc = normalize_nfc(clause_text)
    clause_lower = clause_nfc.lower()

    raw_spans: list[tuple[int, int, str, str]] = []

    for concept_label, terms in BILINGUAL_CONCEPT_GROUPS:
        query_matches_concept = any(term.lower() in combined_query for term in terms)
        if not query_matches_concept:
            continue

        for term in terms:
            t_low = term.lower()
            start = 0
            while True:
                pos = clause_lower.find(t_low, start)
                if pos == -1:
                    break
                end = pos + len(term)
                raw_spans.append((pos, end, clause_nfc[pos:end], concept_label))
                start = end

    if not raw_spans:
        return []

    # Sort by start offset ascending, longest span first, and deduplicate overlaps
    raw_spans.sort(key=lambda item: (item[0], -(item[1] - item[0])))
    merged: list[HighlightSpan] = []
    last_end = -1
    for s, e, matched, label in raw_spans:
        if s >= last_end:
            merged.append(
                HighlightSpan(
                    start=s,
                    end=e,
                    matched_text=matched,
                    concept_label=label,
                )
            )
            last_end = e

    return merged[:8]


KNOWN_CITIES = (
    "mumbai", "pune", "nagpur", "thane", "nashik", "kolhapur", "aurangabad",
    "chhatrapati sambhajinagar", "solapur", "amravati", "navi mumbai", "kalyan",
    "pimpri", "chinchwad", "delhi", "new delhi",
    "मुंबई", "पुणे", "नागपूर", "ठाणे", "नाशिक", "कोल्हापूर", "सोलापूर",
)

KNOWN_DISTRICTS = (
    "pune", "mumbai", "nagpur", "thane", "nashik", "kolhapur", "satara",
    "sangli", "ahmednagar", "ahilyanagar", "jalgaon", "solapur", "aurangabad",
    "maharashtra", "महाराष्ट्र", "पुणे", "नागपूर", "ठाणे", "नाशिक",
)

KNOWN_SCHEMES = (
    "लाडकी बहीण", "ladki bahin", "pmay", "gharakul", "घरकुल", "आवास",
    "pm-kisan", "pmkisan", "किसान सम्मान", "namo shetkari", "नमो शेतकरी",
    "ayushman", "pm-jay", "pmjay", "आयुष्मान", "mahadbt", "महाडीबीटी",
    "cpgrams", "pgportal", "सीपीग्राम्स", "ration", "रेशन", "राशन",
)


def enrich_query_with_clarifications(
    raw_query: str, clarifications: dict[str, str] | None = None
) -> tuple[str, dict[str, str]]:
    """Deterministically append non-empty citizen clarifications to the query."""
    cleaned: dict[str, str] = {}
    if not clarifications:
        return raw_query, cleaned

    parts: list[str] = []
    label_map = {
        "city": "City/Municipality",
        "district": "District",
        "ward_number": "Ward",
        "duration": "Duration",
        "scheme_name": "Scheme",
    }
    for key, val in clarifications.items():
        if key in label_map and isinstance(val, str) and val.strip():
            v = normalize_nfc(val.strip())[:120]
            cleaned[key] = v
            parts.append(f"{label_map[key]}: {v}")

    if not parts:
        return raw_query, cleaned
    return f"{raw_query.strip()} | " + " | ".join(parts), cleaned


def compute_missing_fields(
    raw_query: str, clarifications: dict[str, str] | None = None
) -> list[MissingFieldSpec]:
    """
    Deterministically detect missing civic/scheme details and emit structured
    interactive input field specifications (city, district, ward_number, duration, scheme_name).
    """
    q = normalize_nfc(raw_query).lower()
    clar = {k: v.strip() for k, v in (clarifications or {}).items() if v and v.strip()}
    fields: list[MissingFieldSpec] = []

    has_ward = bool(re.search(r"\b(ward|वॉर्ड|प्रभाग|वार्ड)\s*\d+", q)) or bool(
        clar.get("ward_number")
    )
    is_civic_outage = any(
        tok in q
        for tok in (
            "ward", "वॉर्ड", "प्रभाग", "वार्ड", "paani", "पानी", "पाणी", "water",
            "pipeline", "पाइपलाइन", "जलवाहिनी", "nala", "नाला", "gatar", "गटर",
            "drain", "tanker", "टँकर", "sadak", "road",
        )
    )
    has_city = any(tok in q for tok in KNOWN_CITIES) or bool(clar.get("city"))
    has_district = any(tok in q for tok in KNOWN_DISTRICTS) or bool(clar.get("district"))
    has_duration = bool(
        re.search(r"\b\d+\s*(day|days|din|divas|hour|hours|hr|hrs|week|weeks)\b", q)
        or any(tok in q for tok in ("दिवस", "दिन", "तास", "घंटे", "हप्ते", "महीने"))
        or clar.get("duration")
    )
    has_scheme = any(tok in q for tok in KNOWN_SCHEMES) or bool(clar.get("scheme_name"))

    if is_civic_outage:
        if not has_city:
            fields.append(
                MissingFieldSpec(
                    key="city",
                    label="City / Municipality",
                    prompt="Please add your city or municipality name to distinguish wards with the same number.",
                    input_type="text",
                    placeholder="e.g. Pune",
                )
            )
        if not has_ward:
            fields.append(
                MissingFieldSpec(
                    key="ward_number",
                    label="Ward number",
                    prompt="Add your ward number to route to the local ward engineering office.",
                    input_type="number",
                    placeholder="e.g. 4",
                )
            )
        if not has_duration:
            fields.append(
                MissingFieldSpec(
                    key="duration",
                    label="Duration of problem",
                    prompt="Specify how long the issue has persisted to verify SLA urgency.",
                    input_type="text",
                    placeholder="e.g. 3 days",
                )
            )
    else:
        if not has_scheme:
            fields.append(
                MissingFieldSpec(
                    key="scheme_name",
                    label="Scheme name",
                    prompt="Specify the government scheme or service name for exact GR matching.",
                    input_type="text",
                    placeholder="e.g. Majhi Ladki Bahin Yojana",
                )
            )
        if not has_district and not has_city:
            fields.append(
                MissingFieldSpec(
                    key="district",
                    label="District",
                    prompt="Add your district for jurisdiction-specific GR verification.",
                    input_type="text",
                    placeholder="e.g. Pune",
                )
            )

    return fields[:4]


def compute_missing_hints(
    raw_query: str, clarifications: dict[str, str] | None = None
) -> list[str]:
    """Return human-readable hint strings derived deterministically from missing_fields."""
    return [spec.prompt for spec in compute_missing_fields(raw_query, clarifications)]

