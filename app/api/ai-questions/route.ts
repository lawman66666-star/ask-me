// خادم أسئلة الذكاء الاصطناعي.
// يعمل على خادم الموقع فقط (على جهازك أو على فيرسل)، لذلك مفتاح OpenRouter
// لا يصل أبدًا إلى متصفح اللاعبين. المتصفح يطلب الأسئلة من هنا، وهذا الملف
// يطلبها من OpenRouter باستعمال المفتاح، ثم يتأكد من صحة شكلها قبل إرسالها.
import { connection } from "next/server";
import { categories } from "@/data/questions";

// هل أسئلة الذكاء الاصطناعي مفعّلة على هذا الخادم؟ (يجيب نعم/لا فقط، ولا يكشف المفتاح)
// connection() تجعل الجواب يُحسب عند كل طلب، لا مرة واحدة وقت بناء الموقع.
export async function GET() {
  await connection();
  return Response.json({ enabled: Boolean(process.env.OPENROUTER_API_KEY) });
}

// نماذج مجانية (لا تُخصم من رصيدك)، تتسابق كما في الأسفل.
// اخترناها بعد تجربتها على أسئلة عربية: الأول أسرعها (نحو 7 ثوانٍ)، والثاني أدقها.
const MODELS = ["meta/muse-ember-1.1:free", "nvidia/nemotron-3.5-super-vl:free"];
const COUNT = 5;
// نطلب أسئلة احتياطية إضافية، لأن الفلتر قد يستبعد بعضها
const EXTRA = 1;

type AiQuestion = { question: string; options: [string, string, string, string]; answer: string };

// حماية بسيطة من الطلبات الكثيرة: طلب واحد كل 8 ثوانٍ لكل جهاز
const lastCall = new Map<string, number>();

// فلتر الكلمات المكسورة: النماذج المجانية تخلط أحيانًا الحروف، مثل "هيundai" أو حروف يابانية.
// المسموح فقط: حروف عربية أو إنجليزية، وأرقام، وعلامات ترقيم، ومسافات، والتشكيل.
const ALLOWED = /^[\p{Script=Arabic}\p{Script=Latin}\p{Script=Inherited}\p{N}\p{P}\p{Zs}+=%°]*$/u;
// كلمة فيها حرف عربي ملتصق بحرف إنجليزي = كلمة مكسورة
const MIXED = /\p{Script=Arabic}\p{Script=Latin}|\p{Script=Latin}\p{Script=Arabic}/u;
// بقايا تنسيق أو أوامر تسرّبت إلى النص، مثل "/type" أو أقواس JSON
const LEAK = /[{}<>\\|`*_#]|(^|\s)\/[A-Za-z]/;

function tidy(text: string): boolean {
  return ALLOWED.test(text) && !MIXED.test(text) && !LEAK.test(text);
}
// السؤال والشرح يجب أن يكونا بالعربية؛ أما الخيار فقد يكون اسمًا إنجليزيًا فقط (مثل BMW)
function readable(text: string): boolean {
  return tidy(text) && /\p{Script=Arabic}/u.test(text);
}

function clean(list: unknown): (AiQuestion & { n: number })[] {
  const raw = (list as { questions?: unknown })?.questions;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q, n) => ({ ...(q as AiQuestion), n }))
    .filter(
      (q) =>
        typeof q?.question === "string" &&
        typeof q?.answer === "string" &&
        Array.isArray(q?.options) &&
        q.options.length === 4 &&
        q.options.every((o: unknown) => typeof o === "string" && o.trim() !== "") &&
        new Set(q.options.map((o: string) => o.trim())).size === 4 &&
        readable(q.question) &&
        readable(q.answer) &&
        q.options.every((o: string) => tidy(o))
    )
    .map((q) => ({
      n: q.n,
      question: q.question.trim(),
      options: q.options.map((o) => o.trim()) as AiQuestion["options"],
      answer: q.answer.trim(),
    }));
}

export async function POST(request: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return Response.json({ error: "no-key" }, { status: 503 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (now - (lastCall.get(ip) ?? 0) < 8000) return Response.json({ error: "too-fast" }, { status: 429 });
  lastCall.set(ip, now);

  // الأسئلة التي ظهرت من قبل، حتى لا يكررها الذكاء الاصطناعي
  const body = await request.json().catch(() => ({}));
  const avoid: string[] = Array.isArray(body?.avoid)
    ? body.avoid.filter((s: unknown) => typeof s === "string").slice(-60).map((s: string) => s.slice(0, 200))
    : [];

  // نختار 5 مواضيع عشوائية من فئات اللعبة حتى تتنوع الأسئلة
  const topics = [...categories]
    .sort(() => Math.random() - 0.5)
    .slice(0, COUNT)
    .map((c) => c.title);

  const prompt = [
    `اكتب ${COUNT + EXTRA} أسئلة مسابقة جديدة عن المركبات باللغة العربية الفصحى البسيطة. الأسئلة ${COUNT} الأولى: سؤال واحد لكل موضوع من هذه المواضيع بالترتيب، ثم سؤال إضافي عن الموضوع الأول:`,
    topics.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    "الشروط:",
    "- لكل سؤال 4 خيارات قصيرة ومختلفة، **الخيار الأول هو الصحيح دائمًا**، والثلاثة الباقية خاطئة لكنها معقولة.",
    "- يجب أن يكون الجواب الصحيح حقيقة مؤكدة ومعروفة، وليس فيه خلاف. تجنّب الأرقام الدقيقة غير المشهورة.",
    "- answer: جملة قصيرة تشرح الجواب الصحيح.",
    "- نوّع الصعوبة بين سهل ومتوسط وصعب.",
    "- اكتب كل كلمة بحروف عربية كاملة، ولا تخلط حروفًا عربية وإنجليزية في كلمة واحدة، ولا تستعمل حروف لغات أخرى.",
    "- اكتب أسماء الشركات والسيارات بالعربية، ويمكن إضافة الاسم الإنجليزي بين قوسين.",
    "- لا تضع الجواب داخل نص السؤال، ولا تكتب خيارات مضحكة أو مستحيلة.",
    'أجب بـ JSON فقط بهذا الشكل: {"questions":[{"question":"...","options":["الصحيح","خطأ","خطأ","خطأ"],"answer":"..."}]}',
    avoid.length ? `- لا تكرر هذه الأسئلة ولا ما يشبهها:\n${avoid.map((a) => `• ${a}`).join("\n")}` : "",
  ].join("\n");

  // يطلب الأسئلة من نموذج واحد، ويرجع 5 أسئلة سليمة أو يرمي خطأ
  async function ask(model: string) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(48000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "Ask Me vehicles quiz",
      },
      body: JSON.stringify({
        model,
        // بعض النماذج "تفكّر" قبل الكتابة، فنترك حدًّا كبيرًا حتى لا ينقطع الجواب
        max_tokens: 6000,
        temperature: 0.8,
        messages: [
          { role: "system", content: "أنت كاتب أسئلة مسابقات دقيق. تجيب بصيغة JSON فقط." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!res.ok) throw new Error(`${model}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    // نأخذ ما بين أول { وآخر } (بعض النماذج تضيف كلامًا قبل JSON أو بعده)
    const all = clean(JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? ""));
    if (all.length < COUNT) throw new Error(`${model}: only ${all.length} readable questions`);
    return all.slice(0, COUNT);
  }

  // سباق بين نموذجين: نبدأ بالأسرع، وإذا تأخر أكثر من 15 ثانية أو فشل نسأل الثاني أيضًا،
  // ونأخذ أول جواب سليم. في أغلب المرات يجيب الأول، فلا يُستهلك من الحد المجاني إلا طلب واحد.
  const race = new Promise<Awaited<ReturnType<typeof ask>>>((resolve, reject) => {
    const errors: unknown[] = [];
    let running = 0;
    let next = 0;
    let done = false;
    const start = () => {
      if (done || next >= MODELS.length) return;
      running++;
      ask(MODELS[next++]).then(
        (qs) => {
          done = true;
          clearTimeout(timer);
          resolve(qs);
        },
        (err) => {
          errors.push(err);
          running--;
          if (next < MODELS.length) start();
          else if (running === 0) reject(errors);
        }
      );
    };
    const timer = setTimeout(start, 15000);
    start();
  });

  try {
    const questions = await race;
    // الموضوع حسب ترتيب السؤال الأصلي (السؤال الإضافي يعود إلى الموضوع 1)
    return Response.json({
      questions: questions.map(({ n, ...q }) => ({ ...q, topic: topics[n % COUNT] })),
    });
  } catch (err) {
    console.error("AI questions failed", err);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
