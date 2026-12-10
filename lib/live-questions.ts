// الأسئلة المباشرة: تُجلب من موقع Open Trivia (opentdb.com)، فئة المركبات،
// ثم تُترجم آليًا إلى العربية بخدمة MyMemory المجانية.
// إذا فشل أي شيء يرمي خطأ، واللعبة عندها تستعمل أسئلتك بدلًا منها.

export type LiveQuestion = {
  question: string;
  options: [string, string, string, string]; // الأول هو الصحيح
  difficulty: string;
  original?: { question: string; options: [string, string, string, string] }; // النص الإنجليزي
};

const API = "https://opentdb.com";
const VEHICLES = 28; // رقم فئة المركبات في Open Trivia
const TIMEOUT_MS = 8000;

async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// طلب إلى Open Trivia. الموقع يسمح بطلب واحد كل 5 ثوانٍ، فإذا ردّ "انتظر" (429)
// ننتظر قليلًا ثم نحاول مرة أخرى.
async function trivia(path: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (res.status === 429) {
      await wait(5500);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.response_code === 5) {
      await wait(5500);
      continue;
    }
    return data;
  }
  throw new Error("opentdb busy");
}

// "مفتاح الجلسة" (Session Token) يجعل الموقع لا يرسل نفس السؤال مرتين
export async function newToken(): Promise<string> {
  const data = await trivia(`/api_token.php?command=request`);
  if (data.response_code !== 0) throw new Error("token");
  return data.token;
}

type Raw = { question: string; correct_answer: string; incorrect_answers: string[]; difficulty: string };

// يجلب عدد count من الأسئلة. يعيد الأسئلة والمفتاح (قد يكون مفتاحًا جديدًا)
export async function fetchLiveQuestions(count: number, savedToken: string | null) {
  let token = savedToken ?? (await newToken());
  for (let attempt = 0; attempt < 3; attempt++) {
    const data = await trivia(
      `/api.php?amount=${count}&category=${VEHICLES}&type=multiple&encode=url3986&token=${token}`
    );
    switch (data.response_code) {
      case 0: {
        const raw = data.results as Raw[];
        const questions = await translateAll(
          raw.map((r) => ({
            question: decodeURIComponent(r.question),
            options: [r.correct_answer, ...r.incorrect_answers].map(decodeURIComponent) as LiveQuestion["options"],
            difficulty: r.difficulty,
          }))
        );
        return { questions, token };
      }
      case 3: // المفتاح انتهى (لا يُستعمل 6 ساعات): نطلب مفتاحًا جديدًا
        token = await newToken();
        break;
      case 4: // لُعبت كل أسئلة المركبات: نبدأ الدورة من جديد
        await trivia(`/api_token.php?command=reset&token=${token}`);
        break;
      default:
        throw new Error(`opentdb ${data.response_code}`);
    }
  }
  throw new Error("opentdb retries");
}

// ===== الترجمة الآلية =====

function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

async function translate(text: string): Promise<string> {
  // الأرقام والسنوات لا تحتاج ترجمة
  if (/^[\d\s.,%:-]+$/.test(text)) return text;
  const data = await getJson(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en%7Car`
  );
  const out: string | undefined = data?.responseData?.translatedText;
  if (data?.responseStatus !== 200 || !out || /MYMEMORY WARNING/i.test(out)) throw new Error("translate");
  return decodeEntities(out);
}

// يترجم كل الأسئلة. إذا فشلت الترجمة، تبقى بالإنجليزية ويُعاد translated: false
async function translateAll(list: Omit<LiveQuestion, "original">[]) {
  try {
    const translated = await Promise.all(
      list.map(async (q) => {
        const [question, ...options] = await Promise.all([q.question, ...q.options].map(translate));
        return {
          question,
          options: options as LiveQuestion["options"],
          difficulty: q.difficulty,
          original: { question: q.question, options: q.options },
        };
      })
    );
    return { list: translated as LiveQuestion[], translated: true };
  } catch {
    return { list: list as LiveQuestion[], translated: false };
  }
}
