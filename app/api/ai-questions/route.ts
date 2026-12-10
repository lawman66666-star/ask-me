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

// نماذج مجانية (لا تُخصم من رصيدك). يجرّب OpenRouter الأول، وإذا كان مشغولًا ينتقل للتالي.
// اخترناها بعد تجربتها على أسئلة عربية: الأول أسرعها (نحو 7 ثوانٍ)، والثاني أدقها.
const MODELS = ["meta/muse-ember-1.1:free", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"];
const COUNT = 5;

type AiQuestion = { question: string; options: [string, string, string, string]; answer: string };

// حماية بسيطة من الطلبات الكثيرة: طلب واحد كل 8 ثوانٍ لكل جهاز
const lastCall = new Map<string, number>();

function clean(list: unknown): AiQuestion[] {
  const raw = (list as { questions?: unknown })?.questions;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (q): q is AiQuestion =>
        typeof q?.question === "string" &&
        typeof q?.answer === "string" &&
        Array.isArray(q?.options) &&
        q.options.length === 4 &&
        q.options.every((o: unknown) => typeof o === "string" && o.trim() !== "") &&
        new Set(q.options.map((o: string) => o.trim())).size === 4
    )
    .map((q) => ({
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
    `اكتب ${COUNT} أسئلة مسابقة جديدة عن المركبات باللغة العربية الفصحى البسيطة، سؤال واحد لكل موضوع من هذه المواضيع بالترتيب:`,
    topics.map((t, i) => `${i + 1}. ${t}`).join("\n"),
    "الشروط:",
    "- لكل سؤال 4 خيارات قصيرة ومختلفة، **الخيار الأول هو الصحيح دائمًا**، والثلاثة الباقية خاطئة لكنها معقولة.",
    "- يجب أن يكون الجواب الصحيح حقيقة مؤكدة ومعروفة، وليس فيه خلاف. تجنّب الأرقام الدقيقة غير المشهورة.",
    "- answer: جملة قصيرة تشرح الجواب الصحيح.",
    "- نوّع الصعوبة: سؤالان سهلان، وسؤالان متوسطان، وسؤال صعب.",
    "- اكتب أسماء الشركات والسيارات بالعربية، ويمكن إضافة الاسم الإنجليزي بين قوسين.",
    "- لا تضع الجواب داخل نص السؤال، ولا تكتب خيارات مضحكة أو مستحيلة.",
    'أجب بـ JSON فقط بهذا الشكل: {"questions":[{"question":"...","options":["الصحيح","خطأ","خطأ","خطأ"],"answer":"..."}]}',
    avoid.length ? `- لا تكرر هذه الأسئلة ولا ما يشبهها:\n${avoid.map((a) => `• ${a}`).join("\n")}` : "",
  ].join("\n");

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(55000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "Ask Me vehicles quiz",
      },
      body: JSON.stringify({
        models: MODELS,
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
    if (!res.ok) {
      console.error("OpenRouter error", res.status, (await res.text()).slice(0, 300));
      return Response.json({ error: "upstream" }, { status: 502 });
    }
    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    // نأخذ ما بين أول { وآخر } (بعض النماذج تضيف كلامًا قبل JSON أو بعده)
    const json = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "");
    const questions = clean(json).slice(0, COUNT);
    if (questions.length < COUNT) return Response.json({ error: "bad-output" }, { status: 502 });
    return Response.json({ questions: questions.map((q, i) => ({ ...q, topic: topics[i] })) });
  } catch (err) {
    console.error("AI questions failed", err);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
