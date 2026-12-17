# NiyamSetu Evaluation Results & Keyword Search Comparison

**Exclusive AI Model:** `bharatgenai/Param2-Embedding-1.4B`  
**Corpus Size:** `60` official passages → `115` sentence-split clauses (Marathi, Hindi, English)  
**Grievance Database:** `120` multilingual citizen complaints across `6` clusters  

---

## 1. Summary: `Param2-Embedding-1.4B` vs. Simple Keyword Search (TF-IDF Lexical Baseline)

### A. 30-Query Multilingual Evaluation Set (`backend/data/queries_eval.json`)
| Metric | `Param2-Embedding-1.4B` (2048d) | `Param2-Embedding-1.4B` (256d) | Simple Keyword Search | Delta (Param2 vs Keyword) |
| :--- | :---: | :---: | :---: | :---: |
| **Recall@1** | **90.0%** (27/30) | **93.3%** | 73.3% (22/30) | **+16.7 pts** |
| **Recall@3** | **100.0%** (30/30) | **100.0%** | 76.7% (23/30) | **+23.3 pts** |
| **MRR** | **0.9500** | **0.9667** | 0.7444 | **+0.2056** |
| **256d Cluster Purity** | — | **99.17%** | N/A (lexical fail across scripts) | — |

### B. All 22 Scheduled Languages of India (Zero-Shot Cross-Lingual Test)
| Metric | `Param2-Embedding-1.4B` | Simple Keyword Search |
| :--- | :---: | :---: |
| **Top-1 Scheme Accuracy** | **22/22 (100.0%)** | 7/22 (31.8%) |
| **Top-3 Scheme Recall@3** | **22/22 (100.0%)** | 7/22 (31.8%) |

> **Why Simple Keyword Search Fails:** Our official GR & charter corpus is written in Marathi, Hindi, and English. When a citizen queries in Tamil, Telugu, Kannada, Malayalam, Bengali, Assamese, Gujarati, Punjabi, Odia, Santali, Meitei, Urdu, Kashmiri, or Sindhi—or even asks in English about a Marathi GR—lexical keyword overlap drops to zero (`0` shared tokens across scripts), whereas `Param2-Embedding-1.4B` maps all 22 scripts into one unified semantic vector space.

---

## 2. All 30 Test Queries: What NiyamSetu Returned vs. Ground Truth & Keyword Baseline

| ID | Lang | Test Query | Expected Passage(s) | Param2 Top-1 Returned (Cosine) | Param2 R@1 / R@3 | Keyword Top-1 | Keyword R@3 |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| EVAL-01 | Marathi | माझ्या पतीचा आयकर भरला जातो, मला लाडकी बहीण योजनेचा लाभ मिळेल का? | `LB-GR-02, LB-FAQ-07, LB-GR-09, LB-HI-10` | `LB-FAQ-07` (0.747) | PASS / PASS | `LB-HI-10` | PASS |
| EVAL-02 | Hinglish | ward 4 me 3 din se paani nahi aa raha hai, pipeline tut gayi hai | `WAT-MR-03, WAT-HI-05, WAT-EN-01, WAT-EN-02` | `WAT-HI-05` (0.826) | PASS / PASS | `WAT-EN-02` | PASS |
| EVAL-03 | Hindi | किसान सम्मान निधि में क्या राज्य और केंद्र की आय सीमा और पात्रता नियम अलग हैं? | `PK-STATE-05, PK-CEN-01, PK-HI-09, PK-STATE-04` | `PK-STATE-05` (0.774) | PASS / PASS | `PK-STATE-05` | PASS |
| EVAL-04 | Hinglish | PMAY gharakul yojana madhe utpanna maryada kiti aahe ani kon apatra aahe? | `PMAY-MR-01, PMAY-MR-02, PMAY-HI-04, PMAY-EN-06` | `PMAY-HI-04` (0.739) | PASS / PASS | `PMAY-EN-06` | PASS |
| EVAL-05 | English | Are women whose family owns a tractor disqualified from Ladki Bahin Yojana? | `LB-GR-03, LB-FAQ-07, LB-HI-11` | `LB-GR-03` (0.793) | PASS / PASS | `LB-FAQ-07` | PASS |
| EVAL-06 | Marathi | लाडकी बहीण योजनेसाठी कुटुंबाचे वार्षिक उत्पन्न किती मर्यादेत असावे आणि किती रुपये मिळतात? | `LB-GR-01, LB-GR-02, LB-FAQ-06` | `PMAY-MR-01` (0.754) | MISS / PASS | `LB-GR-02` | PASS |
| EVAL-07 | Hindi | यदि परिवार में कोई सरकारी नौकरी या पेंशन ले रहा है तो क्या लाडकी बहीण योजना का लाभ मिलेगा? | `LB-GR-04, LB-HI-11, LB-GR-05` | `LB-GR-04` (0.780) | PASS / PASS | `LB-HI-10` | PASS |
| EVAL-08 | Hinglish | yellow ya orange ration card ho to ladki bahin ke liye alag income certificate lagta hai kya? | `LB-GR-03, LB-FAQ-08` | `LB-FAQ-08` (0.729) | PASS / PASS | `LB-FAQ-08` | PASS |
| EVAL-09 | English | What is the municipal SLA for repairing a burst water pipeline and providing free tankers? | `WAT-EN-01, WAT-EN-02, WAT-HI-05` | `WAT-HI-05` (0.735) | PASS / PASS | `WAT-EN-02` | PASS |
| EVAL-10 | Marathi | वॉर्ड ४ मधील मुख्य जलवाहिनी फुटल्यामुळे पाणी बंद आहे, टँकर सेवा मिळेल का? | `WAT-MR-03, WAT-EN-02, WAT-EN-01` | `WAT-MR-03` (0.784) | PASS / PASS | `WAT-MR-03` | PASS |
| EVAL-11 | Hindi | नल से गंदा और बदबूदार पानी आ रहा है तो नगर निगम कितने घंटे में जांच करेगा? | `WAT-MR-04, WAT-EN-09` | `WAT-MR-04` (0.764) | PASS / PASS | `WAT-HI-05` | MISS |
| EVAL-12 | Hinglish | ward 7 me nala jam hone se road par paani bhar gaya hai, kitne ghante me safai hogi? | `WAT-MR-07, WAT-HI-08` | `WAT-MR-07` (0.798) | PASS / PASS | `WAT-EN-01` | MISS |
| EVAL-13 | English | Who is excluded from PM-KISAN benefits among pensioners and professionals? | `PK-CEN-02, PK-CEN-07` | `PK-CEN-02` (0.821) | PASS / PASS | `PK-CEN-07` | PASS |
| EVAL-14 | Marathi | १ फेब्रुवारी २०१९ नंतर वारसा हक्काने मिळालेल्या शेतीवर पीएम-किसान लाभ मिळतो का? | `PK-CEN-03, PK-MR-11, PK-STATE-04` | `PK-MR-11` (0.798) | PASS / PASS | `PK-MR-11` | PASS |
| EVAL-15 | Hindi | पीएम-किसान योजना में पति और पत्नी दोनों के नाम जमीन हो तो क्या दोनों को किस्त मिलेगी? | `PK-STATE-06, PK-MR-11` | `PK-FAQ-13` (0.782) | MISS / PASS | `PK-STATE-06` | PASS |
| EVAL-16 | Hinglish | maharashtra namo shetkari aur pm kisan ke liye 7/12 aur agristack farmer id zaroori hai kya? | `PK-STATE-04, PK-STATE-08` | `PK-STATE-04` (0.748) | PASS / PASS | `PK-CEN-01` | MISS |
| EVAL-17 | English | Are families already owning a pucca house anywhere in India eligible for PMAY-Urban 2.0? | `PMAY-EN-06, PMAY-MR-02, PMAY-HI-04` | `PMAY-EN-06` (0.773) | PASS / PASS | `PMAY-EN-06` | PASS |
| EVAL-18 | Marathi | भूमिहीन कुटुंबांना घरकुल जागा खरेदीसाठी राज्य शासनाकडून किती अर्थसहाय्य मिळते? | `PMAY-MR-10, PMAY-HI-05` | `PMAY-MR-10` (0.789) | PASS / PASS | `PMAY-MR-10` | PASS |
| EVAL-19 | Hindi | पीएम आवास योजना ब्याज सब्सिडी (ISS) में होम लोन पर कितनी सहायता मिलती है? | `PMAY-HI-09` | `PMAY-HI-09` (0.807) | PASS / PASS | `PMAY-HI-09` | PASS |
| EVAL-20 | Hinglish | gramin gharakul yojana me four wheeler ya sarkari naukri hone par kya apatra hote hain? | `PMAY-MR-08, PMAY-MR-02` | `PMAY-MR-08` (0.786) | PASS / PASS | `LB-FAQ-07` | MISS |
| EVAL-21 | English | Can a ration shop dealer deny food grains if elderly beneficiary fingerprints fail on e-PoS? | `WAT-MR-10, WAT-HI-11` | `WAT-MR-10` (0.814) | PASS / PASS | `LB-FAQ-08` | MISS |
| EVAL-22 | Marathi | रेशन दुकानावर बोटांचे ठसे जुळत नसतील तर पर्यायी पद्धतीने धान्य मिळते का? | `WAT-MR-10, WAT-HI-11` | `WAT-MR-10` (0.745) | PASS / PASS | `WAT-MR-10` | PASS |
| EVAL-23 | Hindi | ई-केवाईसी लंबित होने पर क्या राशन डीलर अपवाद रजिस्टर से अनाज दे सकता है? | `WAT-HI-11, WAT-MR-10` | `WAT-HI-11` (0.739) | PASS / PASS | `WAT-HI-11` | PASS |
| EVAL-24 | English | Can a woman married into Maharashtra from another state apply for Ladki Bahin Yojana? | `LB-GR-09` | `LB-GR-09` (0.748) | PASS / PASS | `LB-FAQ-06` | MISS |
| EVAL-25 | Marathi | जर महिला दुसऱ्या सरकारी योजनेतून दरमहा ₹१,५०० पेक्षा जास्त मदत घेत असेल तर लाडकी बहीण मिळेल का? | `LB-GR-05` | `LB-HI-10` (0.837) | MISS / PASS | `LB-GR-05` | PASS |
| EVAL-26 | Hindi | पीएम-किसान में यदि आयकर दाता ने गलती से किस्त ले ली हो तो वसूली या सरेंडर कैसे होता है? | `PK-EN-10, PK-CEN-02` | `PK-EN-10` (0.756) | PASS / PASS | `PMAY-HI-09` | MISS |
| EVAL-27 | Hinglish | PMAY 2.0 me EWS makan ka minimum carpet area aur mahila malikana haq kya hai? | `PMAY-EN-07, PMAY-EN-11` | `PMAY-EN-11` (0.743) | PASS / PASS | `PMAY-EN-11` | PASS |
| EVAL-28 | English | Are commercial shops eligible for free municipal emergency drinking water tankers? | `WAT-EN-02` | `WAT-EN-02` (0.805) | PASS / PASS | `WAT-EN-02` | PASS |
| EVAL-29 | Marathi | नाल्यात कचरा किंवा प्लास्टिक टाकल्यास महापालिकेचा किती दंड आकारला जातो? | `WAT-MR-07` | `WAT-MR-07` (0.818) | PASS / PASS | `WAT-MR-07` | PASS |
| EVAL-30 | Hinglish | water bill rebate milta hai kya agar 7 din se kam paani band raha ho? | `WAT-EN-06` | `WAT-EN-06` (0.831) | PASS / PASS | `WAT-EN-06` | PASS |

---

## 3. All 22 Scheduled Languages Test Queries & Results

Target ground-truth scheme: `Municipal Water Supply & Civic Grievance Charter` (`WAT-HI-05-C1` / `WAT-EN-01` / `WAT-MR-03`).

| # | Language | Native Script Query | Param2 Top-1 Clause (Cosine) | Param2 Pass | Keyword Top-1 | Keyword Pass |
| :- | :--- | :--- | :--- | :---: | :--- | :---: |
| 1 | Assamese | ৱাৰ্ড ৪ ত যোৱা ৩ দিন ধৰি খোৱা পানী অহা নাই, পানীৰ পাইপলাইন ফাটি গৈছে। | `WAT-HI-05-C1` (0.846) | PASS | `NONE (0 lexical overlap)` | MISS |
| 2 | Bengali | ওয়ার্ড ৪-এ গত ৩ দিন ধরে পানীয় জল আসছে না, প্রধান পাইপলাইন ফেটে গেছে। | `WAT-HI-05-C1` (0.857) | PASS | `NONE (0 lexical overlap)` | MISS |
| 3 | Bodo | वार्ड 4 आव थांनाय 3 साननिफ्राय लोंनाय दै फैआखै, दैनि पाइपलाइन गाज्रि जाबाय। | `WAT-HI-05-C1` (0.849) | PASS | `WAT-HI-05-C2` | PASS |
| 4 | Dogri | वार्ड 4 च पिछले 3 दिनें थमां पीणे दा पानी नेईं आ करदा ऐ, पाइपलाइन फटी गेदी ऐ। | `WAT-HI-05-C1` (0.850) | PASS | `WAT-HI-05-C2` | PASS |
| 5 | Gujarati | વોર્ડ ૪ માં છેલ્લા ૩ દિવસથી પીવાનું પાણી આવતું નથી, મુખ્ય પાઇપલાઇન તૂટી ગઈ છે. | `WAT-HI-05-C1` (0.843) | PASS | `NONE (0 lexical overlap)` | MISS |
| 6 | Hindi | वार्ड 4 में पिछले 3 दिनों से पीने का पानी नहीं आ रहा है, मुख्य पाइपलाइन टूट गई है। | `WAT-HI-05-C1` (0.855) | PASS | `WAT-HI-05-C1` | PASS |
| 7 | Kannada | ವಾರ್ಡ್ 4 ರಲ್ಲಿ ಕಳೆದ 3 ದಿನಗಳಿಂದ ಕುಡಿಯುವ ನೀರು ಬರುತ್ತಿಲ್ಲ, ಮುಖ್ಯ ಪೈಪ್‌ಲೈನ್ ಒಡೆದು ಹೋಗಿದೆ. | `WAT-HI-05-C1` (0.852) | PASS | `NONE (0 lexical overlap)` | MISS |
| 8 | Kashmiri | وارڈ 4 منز چھُ پٔتمیو 3 دۄہو پؠٹھہٕ چینہٕ آب یِوان نہٕ، آبہٕ پائپ لاین چھِ پھٔٹمٕژ۔ | `WAT-HI-05-C1` (0.752) | PASS | `NONE (0 lexical overlap)` | MISS |
| 9 | Konkani | वॉर्ड ४ मदें गेल्या ३ दिसां सावन पिवपाचें उदक येना, मुख्य नळ फुटला. | `WAT-HI-05-C1` (0.830) | PASS | `WAT-MR-03-C1` | PASS |
| 10 | Maithili | वार्ड 4 मे पिछला 3 दिन सँ पिवयवला पानि नहि आबि रहल अछि, मुख्य पाइपलाइन टूटि गेल अछि। | `WAT-HI-05-C1` (0.851) | PASS | `WAT-HI-05-C1` | PASS |
| 11 | Malayalam | വാർഡ് 4-ൽ കഴിഞ്ഞ 3 ദിവസമായി കുടിവെള്ളം ലഭിക്കുന്നില്ല, പ്രധാന പൈപ്പ്‌ലൈൻ പൊട്ടിയിരിക്കുകയാണ്. | `WAT-HI-05-C1` (0.853) | PASS | `NONE (0 lexical overlap)` | MISS |
| 12 | Manipuri (Meitei) | ꯋꯥꯔꯗ ꯴ ꯗꯥ ꯍꯧꯈꯤꯕꯥ ꯅꯨꯃꯤꯠ ꯳ ꯅꯤ ꯁꯤꯗꯥ ꯊꯛꯅꯕꯥ ꯏꯁꯤꯡ ꯂꯥꯛꯇ꯭ꯔꯦ, ꯄꯥꯏꯄꯂꯥꯏꯟ ꯀꯥꯌꯈ꯭ꯔꯦ꯫ | `WAT-HI-05-C1` (0.774) | PASS | `NONE (0 lexical overlap)` | MISS |
| 13 | Marathi | वॉर्ड ४ मध्ये गेल्या ३ दिवसांपासून पिण्याचे पाणी येत नाही, मुख्य जलवाहिनी फुटली आहे. | `WAT-HI-05-C1` (0.833) | PASS | `WAT-MR-03-C1` | PASS |
| 14 | Nepali | वार्ड ४ मा विगत ३ दिनदेखि पिउने पानी आइरहेको छैन, मुख्य पाइपलाइन फुटेको छ। | `WAT-HI-05-C1` (0.850) | PASS | `WAT-HI-05-C1` | PASS |
| 15 | Odia | ୱାର୍ଡ ୪ ରେ ଗତ ୩ ଦିନ ହେବ ପିଇବା ପାଣି ଆସୁନାହିଁ, ମୁଖ୍ୟ ପାଇପଲାଇନ ଫାଟିଯାଇଛି। | `WAT-HI-05-C1` (0.853) | PASS | `NONE (0 lexical overlap)` | MISS |
| 16 | Punjabi | ਵਾਰਡ 4 ਵਿੱਚ ਪਿਛਲੇ 3 ਦਿਨਾਂ ਤੋਂ ਪੀਣ ਵਾਲਾ ਪਾਣੀ ਨਹੀਂ ਆ ਰਿਹਾ, ਮੁੱਖ ਪਾਈਪਲਾਈਨ ਟੁੱਟ ਗਈ ਹੈ। | `WAT-HI-05-C1` (0.852) | PASS | `NONE (0 lexical overlap)` | MISS |
| 17 | Sanskrit | चतुर्थे प्रकोष्ठे गतत्रिभ्यः दिनेभ्यः पेयजलं न आगच्छति, मुख्यजलनलिका भग्ना अस्ति। | `WAT-HI-05-C1` (0.788) | PASS | `NONE (0 lexical overlap)` | MISS |
| 18 | Santali | ᱣᱟᱨᱰ ᱔ ᱨᱮ ᱯᱟᱨᱚᱢᱮᱱ ᱓ ᱫᱤᱱ ᱠᱷᱚᱱ ᱧᱩ ᱫᱟᱜ ᱵᱟᱝ ᱦᱤᱡᱩᱜ ᱠᱟᱱᱟ, ᱢᱩᱲᱩᱛ ᱯᱟᱭᱤᱯᱞᱟᱭᱤᱱ ᱨᱟᱹᱯᱩᱫ ᱟᱠᱟᱱᱟ᱾ | `WAT-HI-05-C1` (0.815) | PASS | `NONE (0 lexical overlap)` | MISS |
| 19 | Sindhi | وارڊ 4 ۾ گذريل 3 ڏينهن کان پيئڻ جو پاڻي نه پيو اچي، مکيه پائيپ لائين ڦاٽي وئي آهي. | `WAT-HI-05-C1` (0.771) | PASS | `NONE (0 lexical overlap)` | MISS |
| 20 | Tamil | வார்டு 4-ல் கடந்த 3 நாட்களாக குடிநீர் வரவில்லை, பிரதான குழாய் உடைந்துள்ளது. | `WAT-HI-05-C1` (0.843) | PASS | `NONE (0 lexical overlap)` | MISS |
| 21 | Telugu | వార్డు 4 లో గత 3 రోజులుగా త్రాగునీరు రావడం లేదు, ప్రధాన పైప్‌లైన్ పగిలిపోయింది. | `WAT-HI-05-C1` (0.840) | PASS | `NONE (0 lexical overlap)` | MISS |
| 22 | Urdu | وارڈ 4 میں پچھلے 3 دنوں سے پینے کا پانی نہیں آ رہا ہے، مین پائپ لائن ٹوٹ گئی ہے۔ | `WAT-HI-05-C1` (0.854) | PASS | `NONE (0 lexical overlap)` | MISS |
