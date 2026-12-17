import type {
  AnalyzeResponse,
  ClustersResponse,
  ConflictsResponse,
  MatryoshkaDim,
  MissingFieldSpec,
  RankedClause,
  SemanticPoint2D,
} from "./types";

interface DemoPassageSeed {
  clause_id: string;
  passage_id: string;
  scheme: string;
  source_id: string;
  source_name: string;
  source_type: string;
  language: string;
  effective_date: string;
  url: string;
  text: string;
  clause_type: "ELIGIBILITY / RULE" | "EXCEPTION / DISQUALIFIER";
  vec: number[];
  pca: [number, number];
}

// Illustrative synthetic fixtures for offline UI preview (no AI model calls).
const DEMO_CORPUS: DemoPassageSeed[] = [
  {
    clause_id: "DEMO-LB-EXCL",
    passage_id: "LB-GR-02",
    scheme: "Mukhyamantri Majhi Ladki Bahin Yojana (Demo Fixture)",
    source_id: "MH-WCD-GR-2024",
    source_name: "Illustrative State Scheme Document • Marathi",
    source_type: "State GR",
    language: "Marathi",
    effective_date: "2024-06-28",
    url: "https://gr.maharashtra.gov.in/1145/Government-Resolutions",
    text: "अपात्रता निकष (Demo): ज्या कुटुंबातील कोणताही सदस्य आयकरदाता (Income Tax Payer) आहे किंवा सरकारी नियमित सेवेत कार्यरत आहे, त्या महिला या योजनेसाठी अपात्र ठरतील.",
    clause_type: "EXCEPTION / DISQUALIFIER",
    vec: [0.62, 0.74, 0.02, 0.08, 0.22, 0.04, 0.14, 0.03],
    pca: [-0.68, 0.54],
  },
  {
    clause_id: "DEMO-LB-EN",
    passage_id: "LB-FAQ-07",
    scheme: "Mukhyamantri Majhi Ladki Bahin Yojana (Demo Fixture)",
    source_id: "MH-WCD-FAQ-2024",
    source_name: "Illustrative Eligibility Guide • English",
    source_type: "Official FAQ",
    language: "English",
    effective_date: "2024-07-12",
    url: "https://ladakibahin.maharashtra.gov.in/scheme_information",
    text: "Disqualification Rule (Demo): Women belonging to families where any member pays income tax are excluded from receiving monthly benefits, even if personal income is zero.",
    clause_type: "EXCEPTION / DISQUALIFIER",
    vec: [0.60, 0.76, 0.01, 0.09, 0.18, 0.03, 0.15, 0.02],
    pca: [-0.61, 0.62],
  },
  {
    clause_id: "DEMO-LB-RULE",
    passage_id: "LB-GR-01",
    scheme: "Mukhyamantri Majhi Ladki Bahin Yojana (Demo Fixture)",
    source_id: "MH-WCD-GR-2024",
    source_name: "Illustrative State Scheme Document • Marathi",
    source_type: "State GR",
    language: "Marathi",
    effective_date: "2024-06-28",
    url: "https://ladakibahin.maharashtra.gov.in/required_documents",
    text: "महाराष्ट्र राज्यातील २१ ते ६५ वयोगटातील पात्र महिलांना दरमहा ₹१,५०० आर्थिक लाभ डीबीटीद्वारे दिला जातो, कुटुंबाचे एकत्रित वार्षिक उत्पन्न ₹२.५० लाखांपेक्षा कमी असणे आवश्यक आहे.",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.84, 0.18, 0.01, 0.14, 0.51, 0.12, 0.04, 0.04],
    pca: [-0.52, 0.35],
  },
  {
    clause_id: "DEMO-WAT-EN",
    passage_id: "WAT-EN-01",
    scheme: "Municipal Water Supply Charter (Demo Fixture)",
    source_id: "BMC-WATER-CHARTER-2024",
    source_name: "Illustrative Municipal Charter • Clause 14.2",
    source_type: "Municipal Charter",
    language: "English",
    effective_date: "2024-05-01",
    url: "https://portal.mcgm.gov.in/irj/portal/anonymous",
    text: "Water supply interruptions or burst pipeline complaints in a residential ward must be inspected within 6 hours and restored within 24 hours by the Ward Water Engineer.",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.02, 0.01, 0.90, 0.02, 0.01, 0.05, 0.01, 0.44],
    pca: [0.76, 0.48],
  },
  {
    clause_id: "DEMO-WAT-MR",
    passage_id: "WAT-MR-03",
    scheme: "Municipal Water Supply Charter (Demo Fixture)",
    source_id: "WARD4-WATER-NOTICE-2024",
    source_name: "Illustrative Ward Procedure • Marathi",
    source_type: "Municipal Charter",
    language: "Marathi",
    effective_date: "2024-11-18",
    url: "https://portal.mcgm.gov.in/irj/portal/anonymous",
    text: "प्रभाग ४ मध्ये मुख्य जलवाहिनी फुटल्यास किंवा २४ तासांपेक्षा जास्त काळ पाणीपुरवठा बंद राहिल्यास वॉर्ड कार्यालयामार्फत विनामूल्य टँकरद्वारे पाणीपुरवठा केला जाईल.",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.03, 0.01, 0.92, 0.02, 0.01, 0.04, 0.01, 0.41],
    pca: [0.82, 0.39],
  },
  {
    clause_id: "DEMO-PK-CEN",
    passage_id: "PK-CEN-01",
    scheme: "PM-KISAN Samman Nidhi (Demo Fixture)",
    source_id: "CENTRAL-PMKISAN-SOP",
    source_name: "Illustrative Central Circular A • English",
    source_type: "Central Guideline",
    language: "English",
    effective_date: "2023-11-15",
    url: "https://pmkisan.gov.in/Sitemap.aspx",
    text: "Under Central guidelines (Demo), all landholding farmer families receive ₹6,000 per year regardless of agricultural income ceiling, except formal income tax payers.",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.08, 0.06, 0.01, 0.90, 0.45, 0.05, 0.02, 0.03],
    pca: [-0.22, -0.68],
  },
  {
    clause_id: "DEMO-PK-STATE",
    passage_id: "PK-STATE-05",
    scheme: "PM-KISAN Samman Nidhi (Demo Fixture)",
    source_id: "STATE-AGRI-CIRCULAR-2024",
    source_name: "Illustrative State Circular B • Hindi",
    source_type: "State GR",
    language: "Hindi",
    effective_date: "2024-04-10",
    url: "https://gr.maharashtra.gov.in/1145/Government-Resolutions",
    text: "राज्य कृषि परिपत्रक (Demo) के अनुसार राज्य-पूरक अनुदान और सत्यापन में ₹2 लाख की राज्य-विशिष्ट आय सीमा और खसरा-खतौनी अभिलेख की अलग शर्तें लागू होती हैं।",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.10, 0.08, 0.01, 0.72, 0.69, 0.06, 0.02, 0.04],
    pca: [0.14, -0.58],
  },
  {
    clause_id: "DEMO-PMAY-EXCL",
    passage_id: "PMAY-MR-02",
    scheme: "PMAY-Urban / Gharakul Subsidy (Demo Fixture)",
    source_id: "MH-HOUSING-GR-2024",
    source_name: "Illustrative Housing GR • Marathi",
    source_type: "State GR",
    language: "Marathi",
    effective_date: "2024-09-02",
    url: "https://gr.maharashtra.gov.in/1145/Government-Resolutions",
    text: "अपात्रता निकष (Demo): अर्जदाराच्या किंवा कुटुंबातील सदस्याच्या नावावर देशात कोठेही पक्के घर (Pucca House) असल्यास ते घरकुल योजनेसाठी अपात्र राहतील.",
    clause_type: "EXCEPTION / DISQUALIFIER",
    vec: [0.06, 0.22, 0.02, 0.04, 0.24, 0.68, 0.68, 0.02],
    pca: [0.44, -0.52],
  },
  {
    clause_id: "DEMO-PMAY-RULE",
    passage_id: "PMAY-MR-01",
    scheme: "PMAY-Urban / Gharakul Subsidy (Demo Fixture)",
    source_id: "CENTRAL-PMAY-U-2",
    source_name: "Illustrative PMAY Guidelines • English",
    source_type: "Central Guideline",
    language: "English",
    effective_date: "2024-08-14",
    url: "https://gr.maharashtra.gov.in/1145/Government-Resolutions",
    text: "Economically Weaker Section (EWS) households with annual family income up to ₹3,00,000 are eligible for PMAY Gharakul assistance.",
    clause_type: "ELIGIBILITY / RULE",
    vec: [0.08, 0.05, 0.02, 0.06, 0.56, 0.80, 0.22, 0.03],
    pca: [0.54, -0.38],
  },
];

const DEMO_TICKETS = [
  {
    id: "TKT-101",
    ward: "Ward 4",
    language: "Marathi",
    text: "प्रभाग ४ मध्ये तीन दिवस पाणी नाही, मुख्य जलवाहिनी फुटली आहे.",
    vec: [0.01, 0.01, 0.92, 0.01, 0.01, 0.02, 0.01, 0.39],
    pca: [0.79, 0.44] as [number, number],
  },
  {
    id: "TKT-102",
    ward: "Ward 4",
    language: "Hinglish",
    text: "ward 4 me 3 din se paani nahi aa raha hai, pipeline tut gayi hai",
    vec: [0.01, 0.01, 0.90, 0.01, 0.01, 0.02, 0.01, 0.43],
    pca: [0.74, 0.41] as [number, number],
  },
  {
    id: "TKT-103",
    ward: "Ward 4",
    language: "English",
    text: "No municipal water supply in Ward 4 residential lane for 3 days.",
    vec: [0.01, 0.01, 0.91, 0.01, 0.01, 0.03, 0.01, 0.41],
    pca: [0.81, 0.51] as [number, number],
  },
  {
    id: "TKT-104",
    ward: "Ward 4",
    language: "Hindi",
    text: "वार्ड 4 में तीन दिन से पानी नहीं आ रहा, पाइपलाइन टूट गई है।",
    vec: [0.01, 0.01, 0.93, 0.01, 0.01, 0.02, 0.01, 0.36],
    pca: [0.72, 0.47] as [number, number],
  },
  {
    id: "TKT-201",
    ward: "Pune Central",
    language: "Marathi",
    text: "माझ्या पतीचे आयकर रिटर्न भरले जाते, मला लाडकी बहीण लाभ मिळेल का?",
    vec: [0.66, 0.72, 0.01, 0.06, 0.19, 0.02, 0.08, 0.02],
    pca: [-0.65, 0.58] as [number, number],
  },
  {
    id: "TKT-301",
    ward: "Nashik",
    language: "Hindi",
    text: "पीएम किसान सम्मान निधि में राज्य और केंद्र की आय सीमा अलग क्यों है?",
    vec: [0.08, 0.07, 0.01, 0.81, 0.57, 0.04, 0.02, 0.03],
    pca: [-0.05, -0.63] as [number, number],
  },
  {
    id: "TKT-401",
    ward: "Mumbai East",
    language: "Hinglish",
    text: "PMAY gharakul yojana madhe utpanna maryada kiti aahe ani kon apatra aahe?",
    vec: [0.07, 0.15, 0.02, 0.05, 0.42, 0.74, 0.49, 0.02],
    pca: [0.49, -0.45] as [number, number],
  },
];

const ANCHORS: { keys: string[]; weights: number[] }[] = [
  {
    keys: ["लाडकी", "बहीण", "ladki", "bahin", "महिला", "women", "१५००"],
    weights: [0.85, 0.15, 0, 0, 0.15, 0, 0, 0],
  },
  {
    keys: ["आयकर", "टॅक्स", "tax", "itr", "income tax"],
    weights: [0.15, 0.9, 0, 0.1, 0.15, 0, 0.1, 0],
  },
  {
    keys: ["पाणी", "paani", "pani", "water", "pipeline", "जलवाहिनी", "ward", "वॉर्ड"],
    weights: [0, 0, 0.94, 0, 0, 0, 0, 0.34],
  },
  {
    keys: ["किसान", "kisan", "farmer", "निधि", "nidhi"],
    weights: [0, 0.05, 0, 0.92, 0.25, 0, 0, 0],
  },
  {
    keys: ["उत्पन्न", "आय", "सीमा", "maryada", "income", "limit", "राज्य", "केंद्र", "अलग"],
    weights: [0.1, 0.1, 0, 0.25, 0.85, 0.1, 0, 0],
  },
  {
    keys: ["pmay", "gharakul", "घरकुल", "आवास", "housing", "house"],
    weights: [0, 0.1, 0, 0, 0.2, 0.88, 0.35, 0],
  },
  {
    keys: ["पक्के", "pucca", "अपात्र", "apatra", "patra", "disqualified"],
    weights: [0.1, 0.25, 0, 0.1, 0.15, 0.35, 0.82, 0],
  },
];

function norm(v: number[]): number[] {
  const m = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / m);
}

function dot(a: number[], b: number[]): number {
  return a.reduce((s, x, i) => s + x * (b[i] || 0), 0);
}

function scaleScore(raw: number, dim: MatryoshkaDim, id: string): number {
  const offset = ((id.charCodeAt(id.length - 1) % 7) - 3) * 0.004;
  const factor = dim === 256 ? 0.945 : dim === 512 ? 0.975 : 1.0;
  return Number(Math.min(0.96, Math.max(0.18, raw * factor + offset)).toFixed(3));
}

export function mockAnalyze(
  query: string,
  dim: MatryoshkaDim,
  clarifications: Record<string, string> = {}
): AnalyzeResponse {
  const qNfc = query.normalize("NFC").trim();
  const qLow = qNfc.toLowerCase();
  const vec = [0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05];
  let hit = false;
  for (const a of ANCHORS) {
    if (a.keys.some((k) => qLow.includes(k))) {
      hit = true;
      a.weights.forEach((w, idx) => {
        vec[idx] += w;
      });
    }
  }
  if (!hit) {
    for (let i = 0; i < qLow.length; i++) {
      vec[qLow.charCodeAt(i) % 8] += 0.12;
    }
  }
  const qVec = norm(vec);

  const hasDev = /[\u0900-\u097F]/.test(qNfc);
  const hasLat = /[A-Za-z]/.test(qNfc);
  const script =
    hasDev && hasLat
      ? "Mixed (Code-Switched)"
      : hasDev
      ? "Devanagari"
      : "Latin";

  const rankedAll: RankedClause[] = DEMO_CORPUS.map((c) => {
    const cVec = norm(c.vec);
    const raw = dot(qVec, cVec);
    const score = scaleScore(raw, dim, c.clause_id);
    const status_pill: RankedClause["status_pill"] =
      c.clause_type === "EXCEPTION / DISQUALIFIER"
        ? "Exception / Disqualifier"
        : score >= 0.68
        ? "Eligible Clause"
        : "Near Miss";

    return {
      rank: 0,
      clause_id: c.clause_id,
      passage_id: c.passage_id,
      scheme: c.scheme,
      source_id: c.source_id,
      source_name: c.source_name,
      source_type: c.source_type,
      language: c.language,
      effective_date: c.effective_date,
      url: c.url,
      text: c.text,
      clause_type: c.clause_type,
      status_pill,
      score,
      scores_by_dim: {
        "256d": scaleScore(raw, 256, c.clause_id),
        "512d": scaleScore(raw, 512, c.clause_id),
        "2048d": scaleScore(raw, 2048, c.clause_id),
      },
      highlights: [],
    };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const exc = rankedAll.find(
    (c) => c.clause_type === "EXCEPTION / DISQUALIFIER" && c.score >= 0.72
  );

  // Semantic triangulation demo for PM-KISAN / multi-authority queries
  let divergenceAlert: AnalyzeResponse["divergence_alert"] = null;
  const cen = rankedAll.find((c) => c.source_type === "Central Guideline" && c.score >= 0.65);
  const st = rankedAll.find((c) => c.source_type === "State GR" && c.score >= 0.65);
  if (cen && st && cen.scheme === st.scheme) {
    divergenceAlert = {
      triggered: true,
      scheme: cen.scheme,
      source_a: {
        clause_id: cen.clause_id,
        passage_id: cen.passage_id,
        source_id: cen.source_id,
        source_name: cen.source_name,
        source_type: cen.source_type,
        language: cen.language,
        text: cen.text,
        query_similarity: cen.score,
      },
      source_b: {
        clause_id: st.clause_id,
        passage_id: st.passage_id,
        source_id: st.source_id,
        source_name: st.source_name,
        source_type: st.source_type,
        language: st.language,
        text: st.text,
        query_similarity: st.score,
      },
      inter_clause_similarity: 0.44,
      query_threshold: 0.76,
      divergence_threshold: 0.52,
      summary:
        "Synthetic demo triangulation: Central Guideline and State Circular diverge (A↔B cosine = 0.44).",
    };
  }

  const ticketScored = DEMO_TICKETS.map((t) => ({
    ...t,
    similarity_256d: scaleScore(dot(qVec, norm(t.vec)), 256, t.id),
  })).sort((a, b) => b.similarity_256d - a.similarity_256d);

  const matchedTickets = ticketScored.filter((t) => t.similarity_256d >= 0.7);
  const langBreakdown: Record<string, number> = {};
  (matchedTickets.length ? matchedTickets : ticketScored.slice(0, 3)).forEach((t) => {
    langBreakdown[t.language] = (langBreakdown[t.language] || 0) + 1;
  });

  // Missing fields & clarifications (Mock Demo records entered values without pretending semantic re-analysis)
  const cleanClar: Record<string, string> = {};
  Object.entries(clarifications).forEach(([k, v]) => {
    if (v && v.trim()) cleanClar[k] = v.trim();
  });

  const isCivicOutage =
    qLow.includes("ward") ||
    qLow.includes("paani") ||
    qLow.includes("water") ||
    qLow.includes("pipeline") ||
    qLow.includes("वॉर्ड") ||
    qLow.includes("प्रभाग");
  const hasCity =
    qLow.includes("mumbai") ||
    qLow.includes("pune") ||
    qLow.includes("nashik") ||
    Boolean(cleanClar.city);
  const hasWard = /\b(ward|वॉर्ड|प्रभाग)\s*\d+/i.test(qNfc) || Boolean(cleanClar.ward_number);
  const hasDuration =
    /\b\d+\s*(day|days|din|divas)\b/i.test(qNfc) ||
    qLow.includes("दिवस") ||
    qLow.includes("दिन") ||
    Boolean(cleanClar.duration);
  const hasDistrict =
    qLow.includes("pune") ||
    qLow.includes("mumbai") ||
    qLow.includes("nagpur") ||
    Boolean(cleanClar.district);

  const missing_fields: MissingFieldSpec[] = [];
  if (isCivicOutage) {
    if (!hasCity) {
      missing_fields.push({
        key: "city",
        label: "City / Municipality",
        prompt:
          "Please add your city or municipality name to distinguish wards with the same number.",
        input_type: "text",
        placeholder: "e.g. Pune",
      });
    }
    if (!hasWard) {
      missing_fields.push({
        key: "ward_number",
        label: "Ward number",
        prompt: "Add your ward number to route to the local ward engineering office.",
        input_type: "number",
        placeholder: "e.g. 4",
      });
    }
    if (!hasDuration) {
      missing_fields.push({
        key: "duration",
        label: "Duration of problem",
        prompt: "Specify how long the issue has persisted to verify SLA urgency.",
        input_type: "text",
        placeholder: "e.g. 3 days",
      });
    }
  } else {
    if (!hasDistrict && !hasCity) {
      missing_fields.push({
        key: "district",
        label: "District",
        prompt: "Add your district for jurisdiction-specific retrieval.",
        input_type: "text",
        placeholder: "e.g. Pune",
      });
    }
  }

  const missing_hints = missing_fields.map((f) => f.prompt);

  const topScheme = rankedAll[0]?.scheme || "Civic Policy";
  const routing = {
    department: topScheme.includes("Ladki")
      ? "Women and Child Development (Demo)"
      : topScheme.includes("Water")
      ? "Municipal Hydraulic Engineering (Demo)"
      : topScheme.includes("PM-KISAN")
      ? "Agriculture & Farmers Welfare Desk (Demo)"
      : "Urban & Rural Housing Mission (Demo)",
    category: topScheme,
    score: rankedAll[0]?.score ?? null,
  };

  const amendments = DEMO_CORPUS.filter((c) => c.scheme === topScheme).map((c) => ({
    id: c.source_id,
    title: c.source_name,
    gr_number: c.source_id,
    published_date: c.effective_date,
    effective_date: c.effective_date,
    reference: c.source_type,
  }));

  // 2D points
  let qx = 0;
  let qy = 0;
  let wSum = 0;
  rankedAll.slice(0, 3).forEach((r) => {
    const seed = DEMO_CORPUS.find((c) => c.clause_id === r.clause_id);
    if (!seed) return;
    const w = Math.pow(r.score, 4);
    qx += seed.pca[0] * w;
    qy += seed.pca[1] * w;
    wSum += w;
  });

  const semantic_map_2d: SemanticPoint2D[] = [
    {
      id: "QUERY",
      label: qNfc,
      language: script,
      kind: "query",
      scheme: "Active Query",
      x: wSum > 0 ? Number((qx / wSum).toFixed(3)) : 0,
      y: wSum > 0 ? Number((qy / wSum).toFixed(3)) : 0,
      score: 1,
    },
    ...DEMO_CORPUS.map((c) => ({
      id: c.clause_id,
      label: c.text,
      language: c.language,
      kind: "clause" as const,
      scheme: c.scheme,
      clause_type: c.clause_type,
      x: c.pca[0],
      y: c.pca[1],
      score: rankedAll.find((r) => r.clause_id === c.clause_id)?.score ?? 0.4,
    })),
    ...DEMO_TICKETS.map((t) => ({
      id: t.id,
      label: t.text,
      language: t.language,
      kind: "grievance" as const,
      scheme: t.ward,
      x: t.pca[0],
      y: t.pca[1],
      score: ticketScored.find((s) => s.id === t.id)?.similarity_256d ?? 0.4,
    })),
  ];

  const lat = dim === 256 ? 0.19 : dim === 512 ? 0.31 : 0.62;

  return {
    model_id: "bharatgenai/Param2-Embedding-1.4B (Synthetic Demo Fixture)",
    active_dim: dim,
    total_latency_ms: lat,
    embed_latency_ms: 0.1,
    stage1_latency_ms: 0.18,
    stage2_latency_ms: lat,
    data_mode: "mock",
    preprocessing: {
      original_text: query,
      nfc_normalized: qNfc,
      detected_script: script,
      transliterated_devanagari: qLow.includes("paani")
        ? "वार्ड 4 में 3 दिन से पानी नहीं आ रहा है पाइपलाइन टूट गई है"
        : "",
      normalized_query_for_embedding: qNfc,
      matched_transliterations: [],
    },
    routing,
    missing_hints,
    missing_fields,
    applied_clarifications: cleanClar,
    amendments,
    stage1_cluster: {
      matched: matchedTickets.length > 0,
      cluster_id: "DEMO-CLU",
      cluster_title: `${ticketScored[0].ward} Civic Incident (Demo)`,
      ward: ticketScored[0].ward,
      threshold: 0.7,
      matched_count: matchedTickets.length,
      total_cluster_size: matchedTickets.length || 1,
      top_similarity_256d: ticketScored[0].similarity_256d,
      language_breakdown: langBreakdown,
      sample_complaints: (matchedTickets.length ? matchedTickets : ticketScored.slice(0, 3)).map(
        (t) => ({
          id: t.id,
          language: t.language,
          ward: t.ward,
          text: t.text,
          similarity_256d: t.similarity_256d,
        })
      ),
    },
    exception_trap: exc
      ? {
          triggered: true,
          threshold: 0.72,
          highest_exception_score: exc.score,
          clause_id: exc.clause_id,
          source_name: exc.source_name,
          clause_text: exc.text,
          language: exc.language,
          summary: "Illustrative exception clause triggered in Mock Demo mode.",
        }
      : null,
    divergence_alert: divergenceAlert,
    ranked_clauses: rankedAll,
    matryoshka_metrics: [
      { dim: 256, latency_ms: 0.18, top1_score: rankedAll[0]?.scores_by_dim["256d"] || 0.85, top3_avg_score: 0.81 },
      { dim: 512, latency_ms: 0.31, top1_score: rankedAll[0]?.scores_by_dim["512d"] || 0.88, top3_avg_score: 0.84 },
      { dim: 2048, latency_ms: 0.62, top1_score: rankedAll[0]?.scores_by_dim["2048d"] || 0.91, top3_avg_score: 0.86 },
    ],
    semantic_map_2d,
  };
}

export const MOCK_CONFLICTS: ConflictsResponse = {
  model_id: "bharatgenai/Param2-Embedding-1.4B (Synthetic Demo Fixture)",
  divergence_threshold: 0.52,
  total_clauses_indexed: 9,
  conflicts: [
    {
      conflict_id: "DEMO-CONF-01",
      scheme: "PM-KISAN Samman Nidhi (Demo Fixture)",
      clause_a: {
        clause_id: "DEMO-PK-CEN",
        passage_id: "PK-CEN-01",
        source_id: "CENTRAL-PMKISAN-SOP",
        source_name: "Illustrative Central Circular A • English",
        source_type: "Central Guideline",
        language: "English",
        text: "Under Central guidelines (Demo), all landholding farmer families receive ₹6,000 per year regardless of agricultural income ceiling, except formal income tax payers.",
        query_similarity: 0.89,
      },
      clause_b: {
        clause_id: "DEMO-PK-STATE",
        passage_id: "PK-STATE-05",
        source_id: "STATE-AGRI-CIRCULAR-2024",
        source_name: "Illustrative State Circular B • Hindi",
        source_type: "State GR",
        language: "Hindi",
        text: "राज्य कृषि परिपत्रक (Demo) के अनुसार राज्य-पूरक अनुदान और सत्यापन में ₹2 लाख की राज्य-विशिष्ट आय सीमा और खसरा-खतौनी अभिलेख की अलग शर्तें लागू होती हैं।",
        query_similarity: 0.84,
      },
      inter_clause_similarity: 0.44,
      divergence_gap: 0.08,
      audit_note:
        "Synthetic demo: Central Guideline vs State Circular show divergent numeric/eligibility criteria (cos=0.44).",
    },
  ],
};

export const MOCK_CLUSTERS: ClustersResponse = {
  model_id: "bharatgenai/Param2-Embedding-1.4B (Synthetic Demo Fixture)",
  clustering_dim: 256,
  similarity_threshold: 0.84,
  total_grievances: 7,
  total_clusters: 4,
  overall_dedup_reduction_pct: 42.9,
  clusters: [
    {
      cluster_id: "DEMO-W4-WATER",
      cluster_title: "Ward 4 Water Supply Disruption (Demo Fixture)",
      ward: "Ward 4",
      total_complaints: 4,
      avg_intra_similarity_256d: 0.912,
      language_breakdown: { Marathi: 1, Hinglish: 1, English: 1, Hindi: 1 },
      deduplication_savings_pct: 75.0,
      representative_complaint: DEMO_TICKETS[0].text,
      complaints: DEMO_TICKETS.slice(0, 4).map((t) => ({
        id: t.id,
        language: t.language,
        ward: t.ward,
        text: t.text,
        similarity_256d: 0.91,
      })),
    },
  ],
};
