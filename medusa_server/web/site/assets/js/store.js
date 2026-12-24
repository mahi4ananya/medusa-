/* Medusa — shared client-side data layer.
   Everything here is plain localStorage: there is no backend, so this
   is real state (persists across pages and reloads) but it is only
   ever visible on this one browser. */

const MedusaStore = (() => {
  const KEYS = {
    allergies: "medusa-allergies",
    reminders: "medusa-reminders",
    history: "medusa-history",
    lang: "medusa-lang",
    theme: "medusa-theme",
    customMeds: "medusa-custom-medicines",
  };

  // A small reference library of common OTC/prescription medicines sold in
  // India, used for the camera-OCR match, the manual salt search, the
  // e-prescription generator and the generic-medicine price comparison.
  // Prices (mrp/genericPrice) are illustrative demo figures for a standard
  // pack, not live pharmacy prices — see README for details.
  const MEDICINE_DB = [
    {
      name: "Dolo 650", salt: "Paracetamol", dose: "650 mg", form: "Tablet", company: "Micro Labs Ltd.", allergens: [],
      keywords: ["dolo", "dolo650", "paracetamol650"],
      mrp: 35, genericPrice: 13, genericName: "Paracetamol 650 mg (generic)",
      uses: "Reduces fever and relieves mild-to-moderate pain such as headache, body ache and toothache.",
      uses_hi: "बुखार कम करता है और सिरदर्द, बदन दर्द व दांत दर्द जैसे हल्के से मध्यम दर्द से राहत देता है।",
      sideEffects: ["Nausea", "Rare skin rash", "Liver strain if taken above the recommended dose or with alcohol"],
      sideEffects_hi: ["जी मिचलाना", "कभी-कभी त्वचा पर रैश", "सुझाई गई खुराक से ज़्यादा या शराब के साथ लेने पर लिवर पर असर"],
      frequency: { perDay: 3, times: ["08:00", "14:00", "21:00"], note: "after food, when needed for fever/pain", note_hi: "भोजन के बाद, बुखार/दर्द होने पर आवश्यकतानुसार" },
    },
    {
      name: "Crocin 500", salt: "Paracetamol", dose: "500 mg", form: "Tablet", company: "GlaxoSmithKline Pharmaceuticals Ltd.", allergens: [],
      keywords: ["crocin", "paracetamol500"],
      mrp: 32, genericPrice: 20, genericName: "Paracetamol 500 mg (generic)",
      uses: "Reduces fever and relieves mild pain such as headache and body ache.",
      uses_hi: "बुखार कम करता है और सिरदर्द व बदन दर्द जैसे हल्के दर्द से राहत देता है।",
      sideEffects: ["Nausea", "Rare skin rash", "Liver strain if overdosed or combined with alcohol"],
      sideEffects_hi: ["जी मिचलाना", "कभी-कभी त्वचा पर रैश", "ज़्यादा खुराक या शराब के साथ लेने पर लिवर पर असर"],
      frequency: { perDay: 3, times: ["08:00", "14:00", "21:00"], note: "after food, when needed for fever/pain", note_hi: "भोजन के बाद, बुखार/दर्द होने पर आवश्यकतानुसार" },
    },
    {
      name: "Pan 40", salt: "Pantoprazole", dose: "40 mg", form: "Tablet", company: "Alkem Laboratories Ltd.", allergens: [],
      keywords: ["pan40", "pan-40", "pantoprazole"],
      mrp: 45, genericPrice: 30, genericName: "Pantoprazole 40 mg (generic)",
      uses: "Reduces stomach acid; used for acidity, heartburn and acid reflux (GERD).",
      uses_hi: "पेट का एसिड कम करता है; एसिडिटी, सीने में जलन और एसिड रिफ्लक्स (GERD) में उपयोग होता है।",
      sideEffects: ["Headache", "Diarrhoea or constipation", "Long-term use may lower vitamin B12/magnesium levels"],
      sideEffects_hi: ["सिरदर्द", "दस्त या कब्ज़", "लंबे समय तक उपयोग से विटामिन B12/मैग्नीशियम का स्तर घट सकता है"],
      frequency: { perDay: 1, times: ["08:00"], note: "before breakfast, on an empty stomach", note_hi: "नाश्ते से पहले, खाली पेट" },
    },
    {
      name: "Cetzine 10", salt: "Cetirizine", dose: "10 mg", form: "Tablet", company: "Glenmark Pharmaceuticals Ltd.", allergens: [],
      keywords: ["cetzine", "cetirizine"],
      mrp: 28, genericPrice: 20, genericName: "Cetirizine 10 mg (generic)",
      uses: "An antihistamine used for allergies — sneezing, runny nose, itching and hives.",
      uses_hi: "एलर्जी — छींक आना, नाक बहना, खुजली और पित्ती — के लिए एक एंटीहिस्टामिन दवा।",
      sideEffects: ["Drowsiness", "Dry mouth", "Fatigue"],
      sideEffects_hi: ["नींद आना", "मुँह सूखना", "थकान"],
      frequency: { perDay: 1, times: ["21:00"], note: "at night, may cause drowsiness", note_hi: "रात में, इससे नींद आ सकती है" },
    },
    {
      name: "Azithral 500", salt: "Azithromycin", dose: "500 mg", form: "Tablet", company: "Alembic Pharmaceuticals Ltd.", allergens: [],
      keywords: ["azithral", "azithromycin"],
      mrp: 110, genericPrice: 80, genericName: "Azithromycin 500 mg (generic)",
      uses: "An antibiotic used for bacterial infections of the throat, sinuses, lungs and skin.",
      uses_hi: "गले, साइनस, फेफड़ों और त्वचा के बैक्टीरियल संक्रमण के लिए एक एंटीबायोटिक।",
      sideEffects: ["Nausea or stomach upset", "Diarrhoea", "Complete the full course even if you feel better"],
      sideEffects_hi: ["जी मिचलाना या पेट खराब होना", "दस्त", "ठीक महसूस होने पर भी पूरा कोर्स पूरा करें"],
      frequency: { perDay: 1, times: ["09:00"], note: "after food, usually a short 3–5 day course", note_hi: "भोजन के बाद, आमतौर पर 3–5 दिन का छोटा कोर्स" },
    },
    {
      name: "Augmentin 625", salt: "Amoxicillin + Clavulanic acid", dose: "625 mg", form: "Tablet", company: "GlaxoSmithKline Pharmaceuticals Ltd.", allergens: ["penicillin"],
      keywords: ["augmentin", "amoxicillin", "amoxyclav"],
      mrp: 208, genericPrice: 208, genericName: "Amoxicillin + Clavulanic acid 625 mg",
      uses: "A combination antibiotic for bacterial infections — respiratory, dental, urinary and skin infections.",
      uses_hi: "एक संयोजन एंटीबायोटिक जो श्वसन, दांत, मूत्र व त्वचा के बैक्टीरियल संक्रमण के लिए उपयोग होती है।",
      sideEffects: ["Diarrhoea", "Nausea", "Allergic reaction in people sensitive to penicillin"],
      sideEffects_hi: ["दस्त", "जी मिचलाना", "पेनिसिलिन से संवेदनशील लोगों में एलर्जी प्रतिक्रिया"],
      frequency: { perDay: 2, times: ["08:00", "20:00"], note: "after food, complete the full prescribed course", note_hi: "भोजन के बाद, बताया गया पूरा कोर्स पूरा करें" },
    },
    {
      name: "Calpol 250", salt: "Paracetamol", dose: "250 mg", form: "Syrup", company: "GlaxoSmithKline Pharmaceuticals Ltd.", allergens: [],
      keywords: ["calpol", "paracetamol250"],
      mrp: 22, genericPrice: 16, genericName: "Paracetamol 250 mg (generic, paediatric)",
      uses: "Reduces fever and relieves mild pain in children.",
      uses_hi: "बच्चों में बुखार कम करता है और हल्का दर्द दूर करता है।",
      sideEffects: ["Rare skin rash", "Nausea", "Follow the child's weight-based dosing exactly"],
      sideEffects_hi: ["कभी-कभी त्वचा पर रैश", "जी मिचलाना", "बच्चे के वज़न के अनुसार बताई गई खुराक का ही पालन करें"],
      frequency: { perDay: 3, times: ["08:00", "14:00", "21:00"], note: "after food (children's dose)", note_hi: "भोजन के बाद (बच्चों की खुराक)" },
    },
    {
      name: "Enzomac", salt: "Trypsin + Bromelain + Rutoside", dose: "48 mg + 90 mg + 100 mg", form: "Tablet", company: "Macleods Pharmaceuticals Ltd.", allergens: [],
      keywords: ["enzomac", "enzowmac", "enzomax", "enzomak"],
      mrp: 422, genericPrice: 345, genericName: "Trypsin + Bromelain + Rutoside (generic)",
      uses: "An enzyme combination used to reduce pain and swelling after injury, surgery, or in joint conditions like osteoarthritis.",
      uses_hi: "चोट, सर्जरी के बाद या जोड़ों की समस्याओं (जैसे ऑस्टियोआर्थराइटिस) में दर्द व सूजन कम करने वाला एंज़ाइम मिश्रण।",
      sideEffects: ["Nausea", "Vomiting", "Flatulence", "Rare skin reactions"],
      sideEffects_hi: ["जी मिचलाना", "उल्टी", "गैस बनना", "कभी-कभी त्वचा पर प्रतिक्रिया"],
      frequency: { perDay: 2, times: ["08:00", "20:00"], note: "after food, as directed by your doctor", note_hi: "भोजन के बाद, डॉक्टर के निर्देशानुसार" },
    },
    {
      name: "Zerodol-SP", salt: "Aceclofenac + Paracetamol + Serratiopeptidase", dose: "100 mg", form: "Tablet", company: "Ipca Laboratories Ltd.", allergens: [],
      keywords: ["zerodol", "aceclofenac"],
      mrp: 85, genericPrice: 67, genericName: "Aceclofenac + Paracetamol + Serratiopeptidase (generic)",
      uses: "A pain-and-inflammation reliever used for muscle, joint and post-injury/surgical pain and swelling.",
      uses_hi: "मांसपेशियों, जोड़ों और चोट/सर्जरी के बाद के दर्द व सूजन के लिए एक दर्द-निवारक व सूजनरोधी दवा।",
      sideEffects: ["Stomach upset", "Heartburn", "Avoid on an empty stomach or with a history of ulcers"],
      sideEffects_hi: ["पेट खराब होना", "सीने में जलन", "खाली पेट या अल्सर के इतिहास में लेने से बचें"],
      frequency: { perDay: 2, times: ["08:00", "20:00"], note: "after food", note_hi: "भोजन के बाद" },
    },
  ];

  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function getAllergies() {
    return get(KEYS.allergies, ["Penicillin", "Lactose"]);
  }
  function setAllergies(list) { set(KEYS.allergies, list); }

  function getReminders() {
    return get(KEYS.reminders, [
      { id: "r1", time: "08:00", name: "Pan 40", detail: "1 tablet · before breakfast", taken: true, lastFired: null },
      { id: "r2", time: "14:00", name: "Dolo 650", detail: "1 tablet · after lunch", taken: false, lastFired: null },
      { id: "r3", time: "21:00", name: "Cetzine 10", detail: "1 tablet · at night", taken: false, lastFired: null },
    ]);
  }
  function setReminders(list) { set(KEYS.reminders, list); }

  function getHistory() {
    return get(KEYS.history, []);
  }
  function addHistory(entry) {
    const list = getHistory();
    list.unshift({ ...entry, time: new Date().toISOString() });
    set(KEYS.history, list.slice(0, 30));
  }

  // Cross-checks a medicine's known allergens against the user's stored
  // allergy profile. Simple case-insensitive substring match — this is a
  // demo safety check, not a clinical one.
  function checkAllergyRisk(medicine) {
    const mine = getAllergies().map((a) => a.toLowerCase());
    const flagged = (medicine.allergens || []).filter((a) =>
      mine.some((m) => a.toLowerCase().includes(m) || m.includes(a.toLowerCase()))
    );
    return { safe: flagged.length === 0, flagged };
  }

  function normalize(s) {
    return (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  // --- Fuzzy matching ---------------------------------------------------
  // Handwriting (and noisy OCR) rarely spells a brand name exactly right —
  // "Enzowmac" for "Enzomac", "Zerodal" for "Zerodol", etc. A plain
  // substring check (used above) misses these, so token-level lookups
  // fall back to edit-distance similarity. Kept as a small, dependency-free
  // Levenshtein implementation since the medicine list is short (~dozens
  // of rows), so brute-force comparison is cheap.
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = a[i - 1] === b[j - 1]
          ? prev[j - 1]
          : 1 + Math.min(prev[j - 1], prev[j], row[j - 1]);
      }
      prev = row;
    }
    return prev[b.length];
  }

  // 0..1 similarity (1 = identical). Distance is scaled to the longer
  // word's length so short and long names use a comparable threshold.
  function similarity(a, b) {
    if (!a || !b) return 0;
    const dist = levenshtein(a, b);
    return 1 - dist / Math.max(a.length, b.length);
  }

  // How close a token needs to be before treating it as "probably this
  // medicine". A little more forgiving for longer names (more letters
  // for a handwriting misread to hide in) and stricter for very short
  // ones (so "Pan" doesn't fuzzy-match half the database).
  function fuzzyThreshold(len) {
    if (len <= 4) return 0.99; // effectively exact for very short names
    if (len <= 6) return 0.72;
    return 0.66;
  }

  // Best fuzzy match for one normalized token against every known
  // medicine name + keyword. Returns { med, score } or null.
  function bestFuzzyMatch(token) {
    if (!token || token.length < 4) return null;
    let best = null;
    allMedicineSources().forEach((m) => {
      const candidates = [normalize(m.name)].concat(m.keywords || []);
      candidates.forEach((c) => {
        if (!c || Math.abs(c.length - token.length) > 3) return;
        const score = similarity(token, c);
        if (score >= fuzzyThreshold(Math.max(token.length, c.length)) && (!best || score > best.score)) {
          best = { med: m, score };
        }
      });
    });
    return best;
  }

  // Splits OCR/AI-read text into word-ish tokens worth fuzzy-checking
  // (drops pure numbers, dosage units, and 1-2 letter noise).
  function fuzzyTokens(text) {
    return (text || "")
      .split(/[^A-Za-z]+/)
      .map((t) => t.toLowerCase())
      .filter((t) => t.length >= 4);
  }

  // --- Custom medicines -----------------------------------------------
  // Medicines the person has added themselves — usually because a scanned
  // prescription mentioned something that wasn't in MEDICINE_DB. Stored
  // locally so the next scan/search recognises them too. These are kept
  // separate from MEDICINE_DB (which ships with the app) but every lookup
  // function below searches both, so the rest of the app doesn't need to
  // know the difference.
  function getCustomMedicines() {
    return get(KEYS.customMeds, []);
  }
  function setCustomMedicines(list) { set(KEYS.customMeds, list); }

  function allMedicineSources() { return MEDICINE_DB.concat(getCustomMedicines()); }

  // Adds a medicine the person has typed in themselves (e.g. from an
  // unrecognised line on a scanned prescription). Fills in sensible
  // defaults for anything not provided so it renders fine everywhere a
  // normal medicine does (know-more, reminders, generic comparison).
  function addCustomMedicine(entry) {
    const name = (entry.name || "").trim();
    if (!name) return null;
    const existing = findMedicine(name);
    if (existing) return existing; // don't duplicate
    const med = {
      name,
      salt: (entry.salt || "Not specified").trim() || "Not specified",
      dose: (entry.dose || "").trim(),
      form: (entry.form || "").trim(),
      company: (entry.company || "Not specified").trim() || "Not specified",
      allergens: entry.allergens || [],
      keywords: [normalize(name)],
      mrp: Number(entry.mrp) || 0,
      genericPrice: Number(entry.genericPrice) || 0,
      genericName: entry.genericName || "",
      uses: entry.uses || "Added by you from a scan — not in Medusa's built-in reference list yet. Confirm details with your pharmacist or doctor.",
      sideEffects: entry.sideEffects && entry.sideEffects.length ? entry.sideEffects : ["Not verified — check the strip/label or ask your pharmacist."],
      frequency: entry.frequency || { perDay: 1, times: ["09:00"], note: "as directed" },
      custom: true,
    };
    const list = getCustomMedicines();
    list.unshift(med);
    setCustomMedicines(list);
    return med;
  }

  function removeCustomMedicine(name) {
    setCustomMedicines(getCustomMedicines().filter((m) => m.name !== name));
  }

  // Used by both the OCR pipeline and the manual search box. Returns the
  // single best match, checking the built-in list and anything the person
  // has added themselves.
  function findMedicine(query) {
    const q = normalize(query);
    if (!q) return null;
    const exact = allMedicineSources().find((m) =>
      m.keywords.some((k) => q.includes(k)) || normalize(m.name).includes(q) || q.includes(normalize(m.name))
    );
    if (exact) return exact;
    // No exact/substring hit — try a fuzzy pass on the whole query and on
    // each word in it, so a slightly misspelled or misread name still
    // resolves (this is what makes handwriting/AI-read text usable).
    const direct = bestFuzzyMatch(q);
    if (direct) return direct.med;
    let best = null;
    fuzzyTokens(query).forEach((tok) => {
      const hit = bestFuzzyMatch(tok);
      if (hit && (!best || hit.score > best.score)) best = hit;
    });
    return best ? best.med : null;
  }

  // Scans a longer block of text (e.g. a whole OCR'd prescription photo)
  // and returns every medicine — built-in or custom — that appears in it,
  // in the order first found, de-duplicated. This is what makes the
  // e-prescription feature work for multi-medicine prescriptions.
  function findAllMedicines(text) {
    const q = normalize(text);
    if (!q) return [];
    const seen = new Set();
    const out = [];
    allMedicineSources().forEach((m) => {
      const hit = m.keywords.some((k) => q.includes(k)) || q.includes(normalize(m.name));
      if (hit && !seen.has(m.name)) { seen.add(m.name); out.push(m); }
    });
    // Second pass: fuzzy-match every remaining word-token against medicines
    // not already found. Catches handwriting/OCR misreads that a plain
    // substring check (above) would miss entirely.
    fuzzyTokens(text).forEach((tok) => {
      const hit = bestFuzzyMatch(tok);
      if (hit && !seen.has(hit.med.name)) { seen.add(hit.med.name); out.push(hit.med); }
    });
    return out;
  }

  // Looks through a block of OCR'd text for lines that look like they
  // could be a medicine name but didn't match anything in the database
  // (built-in or custom). This is what powers the "we couldn't recognise
  // this, want to add it?" flow on the scan page, instead of the scan
  // just showing nothing when a prescription lists an unfamiliar brand.
  const CANDIDATE_STOPWORDS = new Set([
    "rx", "dr", "date", "age", "sex", "name", "address", "clinic", "hospital",
    "signature", "patient", "mg", "ml", "mrp", "qty", "quantity", "refill",
    "reg", "no", "phone", "mobile", "tablet", "tablets", "capsule", "capsules",
    "syrup", "dosage", "days", "morning", "afternoon", "evening", "night",
    "before", "after", "food", "once", "twice", "daily", "email", "gender",
  ]);
  function extractUnrecognizedCandidates(text, matched) {
    const matchedNorms = (matched || []).map((m) => normalize(m.name));
    const seen = new Set();
    const out = [];
    (text || "")
      .split(/[\r\n]+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((line) => {
        const cleaned = line.replace(/^[\s\-•*.\d]+/, "").trim();
        const norm = normalize(cleaned);
        if (norm.length < 3 || norm.length > 30) return;
        const letters = (cleaned.match(/[A-Za-z]/g) || []).length;
        if (letters < 3) return;
        if (CANDIDATE_STOPWORDS.has(norm)) return;
        if (matchedNorms.some((mn) => norm.includes(mn) || mn.includes(norm))) return;
        if (seen.has(norm)) return;
        seen.add(norm);
        out.push(cleaned);
      });
    return out.slice(0, 6);
  }

  function getAllMedicines() { return allMedicineSources().slice(); }

  // Returns a medicine's uses/side-effects/frequency note in the requested
  // language. Built-in medicines ship an offline Hindi translation
  // (uses_hi/sideEffects_hi/frequency.note_hi); anything else (a
  // self-added medicine, say) falls back to whatever English text it has —
  // the caller can offer online translation on top of this if it wants to.
  function getLocalizedContent(med, lang) {
    if (lang === "hi" && med.uses_hi) {
      return {
        uses: med.uses_hi,
        sideEffects: med.sideEffects_hi && med.sideEffects_hi.length ? med.sideEffects_hi : med.sideEffects,
        frequencyNote: (med.frequency && med.frequency.note_hi) || (med.frequency && med.frequency.note) || "",
        offline: true,
      };
    }
    return {
      uses: med.uses,
      sideEffects: med.sideEffects,
      frequencyNote: (med.frequency && med.frequency.note) || "",
      offline: lang !== "hi",
    };
  }

  // Best-effort machine translation for text Medusa has no offline Hindi
  // copy for (an unrecognised prescription line, or a custom medicine's
  // notes). Uses the free MyMemory API — no key needed, but it does send
  // the text to a third-party translation service, unlike the rest of the
  // app which never leaves this device. Callers should make that clear in
  // the UI and must handle a null/rejected result (offline, blocked, or
  // the service being unreachable) by falling back to the original text.
  async function translateText(text, targetLang) {
    const clean = (text || "").trim();
    if (!clean) return null;
    const pair = targetLang === "hi" ? "en|hi" : "hi|en";
    const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(clean) + "&langpair=" + pair;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const translated = data && data.responseData && data.responseData.translatedText;
      return translated ? translated : null;
    } catch (e) {
      return null;
    }
  }

  // Every other product in the local database that shares the same active
  // salt/composition — the basis for the generic & brand comparison page.
  // Sorted cheapest-first; each row also carries its own generic price.
  function getAlternativesBySalt(salt, excludeName) {
    const s = (salt || "").toLowerCase();
    return allMedicineSources()
      .filter((m) => m.salt.toLowerCase() === s && m.name !== excludeName)
      .sort((a, b) => a.mrp - b.mrp);
  }

  function genericSavingFor(med) {
    return Math.max(0, (med.mrp || 0) - (med.genericPrice || 0));
  }
  function genericSavingPct(med) {
    if (!med.mrp) return 0;
    return Math.round((genericSavingFor(med) / med.mrp) * 100);
  }

  // Search-friendly purchase links. These point at the search results page
  // of well-known Indian online pharmacies / the government's authentic
  // generic-medicine scheme, not a specific SKU — a real deployment would
  // link a verified in-stock product page instead.
  function buyBrandUrl(med) {
    return "https://www.1mg.com/search/all?name=" + encodeURIComponent(med.name);
  }
  function buyGenericUrl(med) {
    return "https://pharmeasy.in/search/all?name=" + encodeURIComponent(med.salt);
  }
  function janAushadhiUrl() {
    return "https://janaushadhi.gov.in/";
  }

  // Builds reminder entries from a medicine's typical dosing frequency, for
  // "Add to reminders" on a scanned/e-prescription result.
  function reminderEntriesFor(med) {
    const freq = med.frequency || { perDay: 1, times: ["09:00"], note: "" };
    return freq.times.map((t, i) => ({
      id: "rx" + Date.now() + "-" + i + "-" + Math.random().toString(36).slice(2, 6),
      time: t,
      name: med.name,
      detail: "1 tablet · " + (freq.note || ""),
      taken: false,
      lastFired: null,
    }));
  }
  function addRemindersFor(med) {
    const list = getReminders();
    const additions = reminderEntriesFor(med);
    setReminders(list.concat(additions));
    return additions.length;
  }
  function addRemindersForAll(meds) {
    let count = 0;
    meds.forEach((m) => { count += addRemindersFor(m); });
    return count;
  }

  return {
    KEYS, MEDICINE_DB,
    getAllergies, setAllergies, getReminders, setReminders, getHistory, addHistory,
    checkAllergyRisk, findMedicine, findAllMedicines, getAllMedicines, normalize,
    getAlternativesBySalt, genericSavingFor, genericSavingPct,
    buyBrandUrl, buyGenericUrl, janAushadhiUrl,
    reminderEntriesFor, addRemindersFor, addRemindersForAll,
    getCustomMedicines, addCustomMedicine, removeCustomMedicine,
    extractUnrecognizedCandidates, getLocalizedContent, translateText,
  };
})();
