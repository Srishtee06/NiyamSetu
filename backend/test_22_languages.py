"""
Live 22-Scheduled-Languages Cross-Lingual Retrieval Benchmark for NiyamSetu
powered by bharatgenai/Param2-Embedding-1.4B via FastAPI POST /api/analyze.

Tests zero-shot cross-lingual retrieval across all 22 official languages of India
against the indexed English/Marathi/Hindi civic corpus and 120-grievance Ward 4 cluster.
"""
from __future__ import annotations

import sys
import time
import httpx

API_URL = "http://127.0.0.1:8000/api/analyze"
EXPECTED_SCHEME = "Municipal Water Supply & Civic Grievance Charter"
EXPECTED_CLUSTER = "CLU-W4-WATER"

LANGUAGES_22: list[tuple[int, str, str]] = [
    (1, "Assamese", "ৱাৰ্ড ৪ ত যোৱা ৩ দিন ধৰি খোৱা পানী অহা নাই, পানীৰ পাইপলাইন ফাটি গৈছে।"),
    (2, "Bengali", "ওয়ার্ড ৪-এ গত ৩ দিন ধরে পানীয় জল আসছে না, প্রধান পাইপলাইন ফেটে গেছে।"),
    (3, "Bodo", "वार्ड 4 आव थांनाय 3 साननिफ्राय लोंनाय दै फैआखै, दैनि पाइपलाइन गाज्रि जाबाय।"),
    (4, "Dogri", "वार्ड 4 च पिछले 3 दिनें थमां पीणे दा पानी नेईं आ करदा ऐ, पाइपलाइन फटी गेदी ऐ।"),
    (5, "Gujarati", "વોર્ડ ૪ માં છેલ્લા ૩ દિવસથી પીવાનું પાણી આવતું નથી, મુખ્ય પાઇપલાઇન તૂટી ગઈ છે."),
    (6, "Hindi", "वार्ड 4 में पिछले 3 दिनों से पीने का पानी नहीं आ रहा है, मुख्य पाइपलाइन टूट गई है।"),
    (7, "Kannada", "ವಾರ್ಡ್ 4 ರಲ್ಲಿ ಕಳೆದ 3 ದಿನಗಳಿಂದ ಕುಡಿಯುವ ನೀರು ಬರುತ್ತಿಲ್ಲ, ಮುಖ್ಯ ಪೈಪ್‌ಲೈನ್ ಒಡೆದು ಹೋಗಿದೆ."),
    (8, "Kashmiri", "وارڈ 4 منز چھُ پٔتمیو 3 دۄہو پؠٹھہٕ چینہٕ آب یِوان نہٕ، آبہٕ پائپ لاین چھِ پھٔٹمٕژ۔"),
    (9, "Konkani", "वॉर्ड ४ मदें गेल्या ३ दिसां सावन पिवपाचें उदक येना, मुख्य नळ फुटला."),
    (10, "Maithili", "वार्ड 4 मे पिछला 3 दिन सँ पिवयवला पानि नहि आबि रहल अछि, मुख्य पाइपलाइन टूटि गेल अछि।"),
    (11, "Malayalam", "വാർഡ് 4-ൽ കഴിഞ്ഞ 3 ദിവസമായി കുടിവെള്ളം ലഭിക്കുന്നില്ല, പ്രധാന പൈപ്പ്‌ലൈൻ പൊട്ടിയിരിക്കുകയാണ്."),
    (12, "Manipuri (Meitei)", "ꯋꯥꯔꯗ ꯴ ꯗꯥ ꯍꯧꯈꯤꯕꯥ ꯅꯨꯃꯤꯠ ꯳ ꯅꯤ ꯁꯤꯗꯥ ꯊꯛꯅꯕꯥ ꯏꯁꯤꯡ ꯂꯥꯛꯇ꯭ꯔꯦ, ꯄꯥꯏꯄꯂꯥꯏꯟ ꯀꯥꯌꯈ꯭ꯔꯦ꯫"),
    (13, "Marathi", "वॉर्ड ४ मध्ये गेल्या ३ दिवसांपासून पिण्याचे पाणी येत नाही, मुख्य जलवाहिनी फुटली आहे."),
    (14, "Nepali", "वार्ड ४ मा विगत ३ दिनदेखि पिउने पानी आइरहेको छैन, मुख्य पाइपलाइन फुटेको छ।"),
    (15, "Odia", "ୱାର୍ଡ ୪ ରେ ଗତ ୩ ଦିନ ହେବ ପିଇବା ପାଣି ଆସୁନାହିଁ, ମୁଖ୍ୟ ପାଇପଲାଇନ ଫାଟିଯାଇଛି।"),
    (16, "Punjabi", "ਵਾਰਡ 4 ਵਿੱਚ ਪਿਛਲੇ 3 ਦਿਨਾਂ ਤੋਂ ਪੀਣ ਵਾਲਾ ਪਾਣੀ ਨਹੀਂ ਆ ਰਿਹਾ, ਮੁੱਖ ਪਾਈਪਲਾਈਨ ਟੁੱਟ ਗਈ ਹੈ।"),
    (17, "Sanskrit", "चतुर्थे प्रकोष्ठे गतत्रिभ्यः दिनेभ्यः पेयजलं न आगच्छति, मुख्यजलनलिका भग्ना अस्ति।"),
    (18, "Santali", "ᱣᱟᱨᱰ ᱔ ᱨᱮ ᱯᱟᱨᱚᱢᱮᱱ ᱓ ᱫᱤᱱ ᱠᱷᱚᱱ ᱧᱩ ᱫᱟᱜ ᱵᱟᱝ ᱦᱤᱡᱩᱜ ᱠᱟᱱᱟ, ᱢᱩᱲᱩᱛ ᱯᱟᱭᱤᱯᱞᱟᱭᱤᱱ ᱨᱟᱹᱯᱩᱫ ᱟᱠᱟᱱᱟ᱾"),
    (19, "Sindhi", "وارڊ 4 ۾ گذريل 3 ڏينهن کان پيئڻ جو پاڻي نه پيو اچي، مکيه پائيپ لائين ڦاٽي وئي آهي."),
    (20, "Tamil", "வார்டு 4-ல் கடந்த 3 நாட்களாக குடிநீர் வரவில்லை, பிரதான குழாய் உடைந்துள்ளது."),
    (21, "Telugu", "వార్డు 4 లో గత 3 రోజులుగా త్రాగునీరు రావడం లేదు, ప్రధాన పైప్‌లైన్ పగిలిపోయింది."),
    (22, "Urdu", "وارڈ 4 میں پچھلے 3 دنوں سے پینے کا پانی نہیں آ رہا ہے، مین پائپ لائن ٹوٹ گئی ہے۔"),
]


def main() -> int:
    print(f"Testing all {len(LANGUAGES_22)} Scheduled Languages against {API_URL}...\n")
    r1_hits = 0
    r3_hits = 0
    cluster_hits = 0
    latencies: list[float] = []

    with httpx.Client(timeout=30.0) as client:
        for idx, lang, query in LANGUAGES_22:
            t0 = time.perf_counter()
            resp = client.post(
                API_URL,
                json={"query": query, "dimension": 2048, "top_k": 3},
            )
            resp.raise_for_status()
            data = resp.json()
            wall_ms = (time.perf_counter() - t0) * 1000.0
            latencies.append(data["embed_latency_ms"])

            clauses = data["ranked_clauses"]
            top1 = clauses[0]
            hit_r1 = top1["scheme"] == EXPECTED_SCHEME
            hit_r3 = any(c["scheme"] == EXPECTED_SCHEME for c in clauses[:3])
            hit_clu = data["stage1_cluster"]["cluster_id"] == EXPECTED_CLUSTER

            r1_hits += int(hit_r1)
            r3_hits += int(hit_r3)
            cluster_hits += int(hit_clu)

            script = data["preprocessing"]["detected_script"]
            clu_id = data["stage1_cluster"]["cluster_id"]
            clu_sim = data["stage1_cluster"]["top_similarity_256d"]
            print(
                f"{idx:2d}. {lang:18s} | Script={script:35s} | "
                f"Top1={top1['clause_id']:12s} ({top1['score']:.3f}) | "
                f"R@1={'PASS' if hit_r1 else 'MISS'} | R@3={'PASS' if hit_r3 else 'MISS'} | "
                f"Cluster={clu_id} ({clu_sim:.3f}) | Embed={data['embed_latency_ms']:.1f}ms (HTTP {wall_ms:.0f}ms)"
            )

    n = len(LANGUAGES_22)
    avg_lat = sum(latencies) / n
    print("\n=== 22-Language Cross-Lingual Summary ===")
    print(f"Languages Tested:        {n}/22")
    print(f"Top-1 Scheme Accuracy:   {r1_hits}/{n} ({(r1_hits / n) * 100:.1f}%)")
    print(f"Top-3 Scheme Recall@3:   {r3_hits}/{n} ({(r3_hits / n) * 100:.1f}%)")
    print(f"256d Cluster Match Rate: {cluster_hits}/{n} ({(cluster_hits / n) * 100:.1f}%)")
    print(f"Avg Embed Latency:       {avg_lat:.1f} ms")
    return 0


if __name__ == "__main__":
    sys.exit(main())
