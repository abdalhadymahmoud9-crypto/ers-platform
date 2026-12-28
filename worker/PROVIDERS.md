# مزوّدو الذكاء الاصطناعي المجانيين لرحومة (آخر تحقق ٢٨ ديسمبر ٢٠٢٦)

القاعدة: مجاني بلا كارت، ومفيش أي احتمال تحصيل فلوس. السلسلة بتجرّب بالترتيب، وأول مزوّد يرد هو اللي بيظهر للطالب، والرد بيرجّع `provider` و`model` مع النص.

| # | المزوّد | مجاني؟ | مفتاح؟ | الحد الفعلي | المصدر |
|---|---|---|---|---|---|
| ١ | Google Gemini | أيوه (free tier) | `GEMINI_KEY` (موجود) | حدود RPM/RPD على المفتاح المجاني | مفتاح في الفولت |
| ٢ | Cloudflare Workers AI | أيوه — ١٠٠٠٠ Neuron/يوم | لأ (binding `AI`) | بيتصفّر ٠٠:٠٠ UTC، وبعدها الطلبات بتفشل | developers.cloudflare.com/workers-ai/platform/pricing |
| ٣ | Groq | أيوه | `GROQ_KEY` (متظبط) | gpt-oss-20b: ١٠ طلب/دقيقة و١٠٠/يوم و8K توكن/دقيقة و200K/يوم | console.groq.com/settings/limits |
| ٤ | OpenRouter (`:free`) | أيوه للموديلات المجانية | `OPENROUTER_KEY` (متظبط) | ٢٠ طلب/دقيقة و٥٠ طلب/يوم لو مفيش رصيد متشترى، ١٠٠٠ لو فيه | openrouter.ai/docs/api-reference/limits |
| ٥ | Cerebras | Developer tier مجاني | `CEREBRAS_KEY` (مش متظبط) | حدود الطبقة المجانية من لوحة الحساب | inference-docs.cerebras.ai/support/pricing |
| ٦ | Mistral | فيه طبقة مجانية | `MISTRAL_KEY` (مش متظبط) | الحدود بتتشاف من Admin Panel › API › Rate limits | docs.mistral.ai/deployment/laplateforme/tier |
| ٧ | AI Horde | أيوه — مجتمعي، مفتاح مجهول `0000000000` | لأ | طوابير، وأولوية حسب المفتاح | aihorde.net |

## اللي اتنفّذ فعلًا
- السلسلة في `worker/assistant.js`: `ORDER = gemini → workers-ai → groq → openrouter → cerebras → mistral → aihorde`.
- كل مزوّد ليه مهلة قصيرة لوحده (٨–١٢ ثانية، والهورد ٢٥ ثانية لأنه طابور)، وأي فشل (429/402/timeout/error) بينقّل للي بعده على طول.
- سقف يومي محافظ لكل مزوّد في `PROVIDER_CAP`، بيتحسب في D1 (`assistant_provider_usage`) وبيتصفّر مع يوم UTC. لو السقف خلص المزوّد بيتخطى من غير ما الطالب يحس.
- الرد بيرجّع `provider` و`model` و`tries` (اللي اتخطى وليه) — عشان نعرف مين شايل الحمل.
- لو كل المزوّدين وقعوا، رحومة بتقول الحقيقة: «مش قادرة أرد دلوقتي…» + رقم الدعم، ومش بتألّف إجابة. مفيش فشل صامت.
- `/assistant/health` بيرجّع قايمة المزوّدين وحالة كل واحد (`ready`) وسقفه.
- للتجربة: `POST /assistant?skip=gemini` بيشغّل السلسلة من غير جيميني، و`?only=workers-ai` بيخليها على مزوّد واحد بس.

## نتيجة الاختبار على السيرفر الحقيقي
- عادي: `{"provider":"gemini","model":"gemini-3.1-flash-lite"}`.
- `?skip=gemini`: `{"provider":"workers-ai","model":"@cf/meta/llama-3.3-70b-instruct-fp8-fast"}` — رد صح عن التسجيل وربط جوجل.
- `?skip=gemini,workers-ai`: رسالة اعتذار صادقة، والتفاصيل بتقول إن Groq/OpenRouter/Cerebras/Mistral مش متظبطين وإن AI Horde رافض IP السيرفر.

## ملاحظات مهمة
- موديلات Workers AI القديمة (`@cf/meta/llama-3.1-8b-instruct`) اتشالت من الكتالوج في ٢٠٢٦، فالسلسلة بتستخدم `llama-3.3-70b-instruct-fp8-fast` وبعده `granite-4.0-h-micro` وبعده `llama-4-scout-17b-16e-instruct`. أي موديل جديد يتأكد من developers.cloudflare.com/workers-ai/llms.txt قبل ما يتحط.
- AI Horde بيرفض IP سيرفرات Cloudflare ("abuse prevention")، فهو موجود كآخر حل لكنه عمليًا مش هيرد من الـWorker. لو عايزينه يشتغل لازم بروكسي أو مفتاح مسجّل.
- Groq وOpenRouter وCerebras وMistral متظبطين في الكود وجاهزين، بس محتاجين مفاتيح تتحط كأسرار على الـWorker (`wrangler secret put GROQ_KEY` وهكذا). أول ما المفتاح يتحط، المزوّد بيدخل السلسلة لوحده من غير أي تعديل كود.
- سقف الرسايل الحالي: ١٢٠ رسالة/يوم للـIP و١٢٠٠/يوم إجمالًا — يتظبط مع سقوف المزوّدين لو الاستخدام زاد.

## تحديث ٢٨ ديسمبر — بعد ما المفاتيح اتظبطت
- **Groq:** المفتاح في الـWorker، والموديلات المتاحة اتغيّرت: `llama-3.1-8b-instant` مش موجود. السلسلة بتستخدم `openai/gpt-oss-20b` وبعده `qwen/qwen3.8-27b`. السقف ٩٠/يوم لأن الحد المجاني ١٠٠/يوم.
- **OpenRouter:** المفتاح في الـWorker. موديلات `:free` كلها بتعمل reasoning الأول، فبـmax_tokens صغير بيرجع `content` فاضي و`finish_reason: length`. الحل: سقف ٩٠٠ توكن لمزوّد OpenRouter + قراءة `reasoning` كاحتياطي. الموديلات: `liquid/lfm-3-1.7b:free` ثم `z-ai/glm-5.3:free`. كمان الـpool المجاني بيرجع 429 من المزوّد نفسه كثير، فالسلسلة بتعدّيه.
- **Cerebras:** التسجيل اتوقف. زر GOOGLE بيرجع صفحة خطأ 500 من حسابات جوجل، ومسار الإيميل بيقف على reCAPTCHA. مش متظبط، ولازم يتجرّب تاني بعدين أو من متصفح تاني.
- **Mistral:** لسه ما اتجرّبش.
- **السقوف الحالية:** gemini ٤٠٠، workers-ai ٦٠٠، groq ٩٠، openrouter ٤٠، cerebras ٤٠٠، mistral ٢٠٠، aihorde ٦٠ — والسقف العام ١٧٠٠/يوم.

## إعادة اختبار OpenRouter — ٢٨ ديسمبر ٩:٣٥ م
- ٥ طلبات متتالية على السيرفر الحقيقي بـ`?skip=gemini,workers-ai,groq`: **٥ من ٥** ردّوا من `liquid/lfm-3-1.7b:free`. مفيش 429 في التتابع ده.
- بس الجودة ضعيفة: الموديل 1.7B صغير، وفي مرة رد ناقص («الكورسات المنشورة على المنصة») لأن جزء من الـ٩٠٠ توكن راح في الـreasoning، وفي مرة تانية قال إن الكورسات «دروس على المنصة» من غير ما يقول إنها مجانية.
- `z-ai/glm-5.3:free` بيرجع 429 من المزوّد نفسه (الـpool المشترك)، فمش معتمد عليه.
- الخلاصة: OpenRouter **متاح** لكنه آخر حل بجودة أقل من رحومة. مكانه في السلسلة بعد Groq صح، ومينفعش يبقى المزوّد الأساسي. لو الجودة دي مش مقبولة، نشيله من السلسلة ونكتفي بـGemini + Workers AI + Groq.

## ٢٨ ديسمبر ٩:٣٦ م — OpenRouter اتشال من السلسلة
موديلاته المجانية بترجع إجابة مقطوعة أو ناقصة على طالب بيسأل عن كورس، وده أسوأ من رسالة اعتذار صريحة. السلسلة بقت: **Gemini ← Workers AI ← Groq**، ولو التلاتة وقعوا رحومة بتقول للطالب يستنى ويجرّب تاني أو يكلّم الدعم. كود OpenRouter سايبه في الملف لو رجعوا حطّوا موديل محترم، بس مش في `ORDER` فمش بيتنفذ. المفتاح سايبه في الفولت.
