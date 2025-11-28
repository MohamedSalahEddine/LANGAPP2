// import {translate} from "@vitalets/google-translate-api"

// import express from "express"
// import cors from "cors";


// const app = express()

// app.use(express.json())
// app.use(cors())

// app.post("/translate", async (req, res)=>{
//     // const {arrToTranslate} = req.body
//     // const promises = ["hola"].map(  word =>  translate( word, {to: "en"}))
//     // // console.log( translated);
//     // const [translated] = await Promise.all(promises)
//     // console.log(translated);
    
//     // const {text} = await translate( toTranslate, {to: "en"})
//     // console.log(text);


//     const { arrToTranslate } = req.body;

//     // Map to async tasks
//     const translatedPromises = ["hola", "prima"].map( async word => await translate(word, { to: "en" }));

//     // Wait for all translations to finish
//     const translatedResults = await Promise.all(translatedPromises);

//     console.log("translatedResults");

//     res.json({ translated: translatedResults });
    
    
// })

// app.listen(3000, ()=> console.log("app listening on port 3000"))




// script.js (Node.js) — example using @vitalets/google-translate-api
import fs from "fs";
import path from "path";
import {translate} from "@vitalets/google-translate-api"; // your current lib

// --- simple persistent cache to avoid repeat requests ---
const CACHE_FILE = path.resolve("./translate_cache.json");
let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8") || "{}"); } catch (e) { cache = {}; }

function saveCache() {
  try { fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), "utf8"); } catch(e){ console.error("Failed saving cache:", e); }
}

// --- helper: sleep ---
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// // --- retry with exponential backoff + jitter ---
// async function retryWithBackoff(fn, opts = {}) {
//   const {
//     retries = 5,
//     minDelay = 500,      // initial ms
//     maxDelay = 10000,    // cap ms
//     factor = 2,
//   } = opts;

//   let attempt = 0;
//   while (true) {
//     try {
//       return await fn();
//     } catch (err) {
//       attempt++;
//       const isRetryable = (err && err.statusCode && [429, 503].includes(err.statusCode))
//                           || (err && err.message && /Too Many Requests|Rate limit/i.test(err.message));
//       if (!isRetryable || attempt > retries) throw err;

//       // exponential backoff with jitter
//       let delay = Math.min(minDelay * Math.pow(factor, attempt - 1), maxDelay);
//       const jitter = Math.random() * delay * 0.2; // 0..20% jitter
//       delay = delay + jitter;
//       console.warn(`Translate request failed (attempt ${attempt}/${retries}). Retrying in ${Math.round(delay)}ms...`, err.message || err);
//       await sleep(delay);
//     }
//   }
// }


// --- improved retryWithBackoff that respects Retry-After and fails gracefully ---
// import fs from "fs";
// const FAILED_FILE = "./failed_translations.json";

// const sleep = ms => new Promise(res => setTimeout(res, ms));

function parseRetryAfter(err) {
  // try a few common shapes: err.headers, err.response?.headers, err.response?.headers.get
  try {
    const headers = err?.headers || err?.response?.headers || err?.response?.headersRaw;
    if (!headers) return null;

    // headers may be a Map-like, object, or fetch Response headers
    const ra =
      (typeof headers.get === "function" && headers.get("retry-after")) ||
      headers["retry-after"] ||
      headers["Retry-After"] ||
      headers["retry-after"]?.[0] ||
      null;

    if (!ra) return null;
    const n = Number(ra);
    if (!Number.isNaN(n)) return n * 1000; // seconds -> ms
    // parse HTTP-date? try Date parse
    const d = Date.parse(ra);
    if (!Number.isNaN(d)) return Math.max(0, d - Date.now());
  } catch (e) { /* ignore */ }
  return null;
}

async function retryWithBackoff(fn, opts = {}) {
  const {
    retries = 6,
    minDelay = 1000,      // base ms (increase from prior)
    maxDelay = 60000,     // cap ms (larger cap for persistent 429s)
    factor = 2.5,
    failAfterRetries = true, // whether to throw after retries exhausted
    failSaveTo = FAILED_FILE,
  } = opts;

  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      const msg = String(err.message || err);
      const status = err?.statusCode || err?.status || (err?.response && err.response.status) || null;
      const is429 = status === 429 || /Too Many Requests|429/i.test(msg);
      const isRetryable = is429 || status === 503 || /Rate limit|quota/i.test(msg);

      // if server provided Retry-After header, respect it
      const retryAfterMs = parseRetryAfter(err);

      if (!isRetryable || attempt > retries) {
        // exhausted or not retryable — either throw or save fail and return null
        if (failAfterRetries) {
          // attach some diagnostics
          err._retryAttempts = attempt - 1;
          throw err;
        } else {
          // save error to file and return a structured failure
          try {
            const prev = JSON.parse(fs.readFileSync(failSaveTo, "utf8") || "[]");
            prev.push({ time: new Date().toISOString(), message: String(err.message || err), status, attempts: attempt - 1 });
            fs.writeFileSync(failSaveTo, JSON.stringify(prev, null, 2), "utf8");
          } catch (e) { /* ignore file errors */ }
          return null;
        }
      }

      // compute delay: prefer Retry-After if provided
      let delay;
      if (retryAfterMs && retryAfterMs > 0) {
        delay = retryAfterMs + Math.random() * 500; // small jitter on top
        console.warn(`Received Retry-After header: waiting ${Math.round(delay)}ms before retry (attempt ${attempt}/${retries}).`);
      } else {
        delay = Math.min(minDelay * Math.pow(factor, attempt - 1), maxDelay);
        const jitter = Math.random() * Math.min(2000, delay * 0.25);
        delay = Math.round(delay + jitter);
        console.warn(`Translate request failed (attempt ${attempt}/${retries}). Retrying in ${delay}ms...`, `status=${status}`, msg);
      }

      await sleep(delay);

      // If we've had many consecutive 429s, do an extra-long cool-down before next attempt
      if (is429 && attempt >= Math.max(3, Math.floor(retries / 2))) {
        const extra = Math.min(5 * 60 * 1000, Math.pow(2, attempt) * 1000); // cap to 5min
        console.warn(`Persistent 429s detected — adding extra backoff ${Math.round(extra/1000)}s.`);
        await sleep(extra);
      }
    }
  }
}

// Example wrapper usage inside translateText:
async function translateTextWithRetry(translateFn, text, opts = {}) {
  return await retryWithBackoff(() => translateFn(text, opts.translateOpts || {}), opts.backoffOpts || {});
}


// --- single translate call wrapper (with retry) ---
async function translateText(text, target = "en") {
  // return cached if present
  const key = `${target}::${text}`;
  if (cache[key]) return cache[key];

  const res = await retryWithBackoff(() =>
    translate(text, { to: target }), // library call
    { retries: 6, minDelay: 800, maxDelay: 12000 }
  );

  // store a useful subset in cache
  const out = {
    text: res.text,
    from: res.from?.language?.iso || null
  };
  cache[key] = out;
  saveCache();
  return out;
}

// --- smart batch processor ---
// words: array of strings
// options: { target, concurrency, delayBetweenRequests }
async function translateWords(words, options = {}) {
  const { target = "en", concurrency = 1, delayBetweenRequests = 300 } = options;
  // concurrency=1 -> fully serial. Increase concurrency slowly (2 or 3) if desired.
  const results = new Array(words.length);
  let idx = 0;

  // simple worker pool
  const workers = new Array(concurrency).fill(null).map(async () => {
    while (true) {
      const i = idx++;
      if (i >= words.length) break;
      const w = words[i];

      try {
        // small random delay before each request to reduce hitting rate limit spikes
        const preDelay = Math.random() * 150; 
        if (preDelay) await sleep(preDelay);

        const t = await translateText(w, target);
        results[i] = { input: w, translated: t.text, from: t.from };
      } catch (err) {
        // record error for this word but keep processing others
        results[i] = { input: w, error: (err.message || String(err)) };
        console.error(`Failed to translate "${w}":`, err.message || err);
      }

      // ensure some gap between requests from each worker
      if (delayBetweenRequests) await sleep(delayBetweenRequests + Math.random() * 200);
    }
  });

  await Promise.all(workers);
  return results;
}

// --- Example usage ---
(async () => {
  try {
    const words = ["hola", "prima"]; // change with your array
    const out = await translateWords(words, {
      target: "es",
      concurrency: 1,         // start with 1; try 2-3 if stable
      delayBetweenRequests: 400
    });
    console.log("Translations:", out);
  } catch (e) {
    console.error("Fatal error:", e);
  }
})();
