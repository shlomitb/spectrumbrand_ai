import { z } from "zod";

export type Language = "he" | "en";
export type LocalizedText = Record<Language, string>;
export type GrammaticalForm = "she" | "he" | "neutral";
export type DemoId = "ben" | "noa";

export const WIZARD_STEPS = 6;
export const WRITING_MINIMUM_MS = 2500;
export const DEMO_FALLBACK_MS = 6000;

export const strengths = [
  { id: "acting", emoji: "🎭", label: { en: "Acting & theater", he: "משחק ותיאטרון" } },
  { id: "focus", emoji: "🔍", label: { en: "Deep focus", he: "ריכוז עמוק" } },
  { id: "problem", emoji: "🧩", label: { en: "Problem solving", he: "פתרון בעיות" } },
  { id: "art", emoji: "🎨", label: { en: "Art & design", he: "אומנות ועיצוב" } },
  { id: "tech", emoji: "💻", label: { en: "Tech & computers", he: "טכנולוגיה ומחשבים" } },
  { id: "story", emoji: "✍️", label: { en: "Creative storytelling", he: "כתיבה וסיפור יצירתי" } },
] as const;

export const roles = [
  { id: "creative", emoji: "🎬", label: { en: "Creative assistant", he: "סיוע בהפקה" } },
  { id: "qa", emoji: "🔎", label: { en: "QA tester", he: "בדיקות תוכנה QA" } },
  { id: "design", emoji: "🎨", label: { en: "Design assistant", he: "סיוע בעיצוב" } },
  { id: "data", emoji: "📊", label: { en: "Data & research", he: "נתונים ומחקר" } },
  { id: "tech", emoji: "💻", label: { en: "Tech support", he: "תמיכה טכנית" } },
] as const;

export interface Profile {
  name: string;
  grammaticalForm: GrammaticalForm | null;
  strengthIds: string[];
  passion: string;
  example: string;
  roleIds: string[];
  customRole: string;
  mentionSpectrum: boolean;
  demoId: DemoId | null;
}

export const emptyProfile = (): Profile => ({
  name: "", grammaticalForm: null, strengthIds: [], passion: "", example: "", roleIds: [], customRole: "", mentionSpectrum: false, demoId: null,
});

export const benProfile = (): Profile => ({
  name: "Ben", grammaticalForm: "he", strengthIds: ["acting", "focus", "story"], passion: "", example: "acted in 4 community theater productions",
  roleIds: ["creative", "qa"], customRole: "", mentionSpectrum: false, demoId: "ben",
});

export const noaProfile = (): Profile => ({
  name: "Noa", grammaticalForm: "she", strengthIds: ["focus", "tech"], passion: "Learning Python", example: "Found bugs in a school project",
  roleIds: ["qa"], customRole: "Data assistant", mentionSpectrum: false, demoId: "noa",
});

export const demoProfile = (id: DemoId): Profile => id === "ben" ? benProfile() : noaProfile();
export const profileName = (profile: Profile, language: Language) => {
  if (profile.demoId === "ben") return language === "he" ? "בן" : "Ben";
  if (profile.demoId === "noa") return language === "he" ? "נועה" : "Noa";
  return profile.name.trim();
};

export function canContinue(profile: Profile, step: number): boolean {
  if (step === 0) return profile.name.trim().length > 0;
  if (step === 1) return profile.grammaticalForm !== null;
  if (step === 2) return profile.strengthIds.length > 0 || profile.passion.trim().length > 0;
  if (step === 3) return true;
  if (step === 4) return profile.roleIds.length > 0 || profile.customRole.trim().length > 0;
  if (step === 5) return true;
  return false;
}

export function selectedStrengths(profile: Profile, language: Language): string[] {
  return [...strengths.filter((item) => profile.strengthIds.includes(item.id)).map((item) => item.label[language]), ...(profile.passion.trim() ? [profile.passion.trim()] : [])];
}

export function selectedRoles(profile: Profile, language: Language): string[] {
  return [...roles.filter((item) => profile.roleIds.includes(item.id)).map((item) => item.label[language]), ...(profile.customRole.trim() ? [profile.customRole.trim()] : [])];
}

export const postInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  grammaticalForm: z.enum(["she", "he", "neutral"]),
  strengths: z.array(z.string().trim().min(1).max(160)).min(1).max(8),
  example: z.string().trim().max(240),
  roles: z.array(z.string().trim().min(1).max(160)).min(1).max(6),
  mentionSpectrum: z.boolean(),
  language: z.enum(["he", "en"]),
});
export type PostInput = z.infer<typeof postInputSchema>;

export const buildGenerationInput = (profile: Profile, language: Language): PostInput => postInputSchema.parse({
  name: profileName(profile, language),
  grammaticalForm: profile.grammaticalForm ?? "neutral",
  strengths: selectedStrengths(profile, language),
  example: profile.example,
  roles: selectedRoles(profile, language),
  mentionSpectrum: profile.mentionSpectrum,
  language,
});

export const wordCount = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;
export const emojiCount = (value: string) => (value.match(/\p{Extended_Pictographic}/gu) ?? []).length;

export const postPairSchema = z.object({
  linkedin: z.string().min(1).max(2000),
  facebook: z.string().min(1).max(2000),
}).superRefine((pair, context) => {
  if (wordCount(pair.linkedin) > 90) context.addIssue({ code: "custom", path: ["linkedin"], message: "LinkedIn posts must be at most 90 words" });
  if (wordCount(pair.facebook) > 70) context.addIssue({ code: "custom", path: ["facebook"], message: "Facebook posts must be at most 70 words" });
  if (emojiCount(pair.facebook) > 1) context.addIssue({ code: "custom", path: ["facebook"], message: "Facebook posts allow at most one emoji" });
});
export type PostPair = z.infer<typeof postPairSchema>;
export const bilingualPostsSchema = z.object({ he: postPairSchema, en: postPairSchema });
export type BilingualPosts = z.infer<typeof bilingualPostsSchema>;

export const demoPosts: Record<DemoId, BilingualPosts> = {
  ben: bilingualPostsSchema.parse({
    en: {
      linkedin: "I’m Ben. Acting, deep focus and creative storytelling are strengths I enjoy using. I acted in 4 community theater productions. I’m interested in creative assistant or QA tester roles where careful attention and storytelling can be useful. If you know of a suitable role, send me a private message and I’ll share examples from my theater work.",
      facebook: "Hi, I’m Ben 🙂 I love acting and creative storytelling, and I bring deep focus to what I do. I acted in 4 community theater productions and would be happy to find a creative assistant or QA tester role. If something sounds suitable, send me a private message and I’ll tell you more about my theater experience.",
    },
    he: {
      linkedin: "אני בן, ואני אוהב משחק, תיאטרון וכתיבה יצירתית. יש לי ריכוז עמוק, ושיחקתי בארבע הפקות של תיאטרון קהילתי. אשמח למצוא תפקיד של עוזר הפקה או בודק תוכנה, שבו אוכל להביא קשב לפרטים, דמיון וסיפור טוב. אם יש לכם התאמה, שלחו לי הודעה פרטית ואשתף דוגמאות מעבודתי בתיאטרון.",
      facebook: "היי, אני בן 🙂 אני אוהב משחק וסיפור יצירתי, ומביא איתי ריכוז עמוק. שיחקתי בארבע הפקות של תיאטרון קהילתי ואשמח למצוא תפקיד של עוזר הפקה או בודק תוכנה. אם יש לכם התאמה, שלחו לי הודעה פרטית ואספר לכם עוד על הניסיון שלי בתיאטרון.",
    },
  }),
  noa: bilingualPostsSchema.parse({
    en: {
      linkedin: "I’m Noa. I bring deep focus and an interest in technology, and I’m currently learning Python. In a school project, I found bugs and paid close attention to details. I’m interested in QA tester or data assistant roles where careful checking and technical curiosity are valuable. If you know of a suitable opportunity, send me a private message and I’ll share examples from my project.",
      facebook: "Hi, I’m Noa 🙂 I’m detail-focused, I enjoy technology and I’m learning Python. I found bugs in a school project and would be happy to bring that care to a QA tester or data assistant role. If you know of something suitable, send me a private message and I’ll share more about my project.",
    },
    he: {
      linkedin: "אני נועה, מקפידה על פרטים, מתעניינת בטכנולוגיה ולומדת Python. בפרויקט בבית הספר מצאתי תקלים ובדקתי אותם בקפידה. אשמח למצוא תפקיד של בודקת תוכנה או עוזרת נתונים, שבו הבדיקה המדויקת והסקרנות הטכנית שלי יוכלו לתרום. אם יש לכם התאמה, שלחו לי הודעה פרטית ואשתף דוגמאות מהפרויקט.",
      facebook: "היי, אני נועה 🙂 אני מקפידה על פרטים, אוהבת טכנולוגיה ולומדת Python. מצאתי תקלים בפרויקט בבית הספר ואשמח להביא את הדיוק הזה לתפקיד של בודקת תוכנה או עוזרת נתונים. אם יש לכם התאמה, שלחו לי הודעה פרטית ואספר לכם עוד על הפרויקט.",
    },
  }),
};

interface SpectrumCopy {
  eyebrow: string; headline: string; highlight: string; subtitle: string; start: string; demoBen: string; demoNoa: string; demoNote: string;
  reassurance: string; illustration: string; caption: string; guideTitle: string; guide: [string, string, string];
  pause: string; play: string; footer: string; footerNote: string; privacy: string; back: string; step: string; next: string; create: string; skip: string;
  questions: [string, string, string, string, string, string]; hints: [string, string, string, string, string, string]; placeholders: [string, string, string, string];
  grammarLabels: Record<GrammaticalForm, string>; on: string; off: string; quiet: string; writing: string; writingHint: string; working: string;
  resultBadge: string; resultTitle: string; resultHint: string; linkedin: string; facebook: string; professional: string; community: string;
  copy: string; copied: string; edit: string; restart: string; review: string; error: string; retry: string; copyError: string; demoBadge: string;
  usedWhat: string; regenerate: string; removeFact: string; validationHint: string; safetyNote: string; spectrumFact: string;
}

export const copy: Record<Language, SpectrumCopy> = {
  he: {
    eyebrow: "לכל חוזקה יש מקום", headline: "תראו למעסיקים", highlight: "במה אתם מצוינים.",
    subtitle: "החוזקות שלכם. הסיפור שלכם. ההזדמנות הבאה.", start: "מתחילים עכשיו", demoBen: "דמו: בן", demoNoa: "דמו: נועה", demoNote: "פרופילים בדיוניים להדגמה. בלי הרשמה.",
    reassurance: "בלי הרשמה. בקצב שלכם.", illustration: "שלושה אנשים יוצרים, מציירים ועובדים עם מחשב סביב שולחן משותף", caption: "להיות אתם. זה הכוח שלכם.",
    guideTitle: "מהתשוקה שלכם להזדמנות הבאה", guide: ["בוחרים חוזקות", "ה-AI כותב סיפור", "מפרסמים ובולטים"],
    pause: "השהיית האנימציה", play: "הפעלת האנימציה", footer: "לכל אחד ואחת יש משהו מיוחד להביא.", footerNote: "נוצר עם מחשבה עליכם", privacy: "אנחנו לא שומרים את מה שכתבת.",
    back: "חזרה", step: "שלב", next: "ממשיכים", create: "יוצרים את הפוסטים", skip: "דילוג בינתיים",
    questions: ["איך קוראים לך?", "איך לנסח את הפוסט?", "מה אתם אוהבים לעשות?", "ספרו על פעם אחת שעשיתם את זה.", "איזו עבודה נשמעת לכם מעניינת?", "לציין שאני על הרצף"],
    hints: ["אפשר גם שם פרטי בלבד.", "בחרו את הניסוח שמרגיש לכם נכון.", "בחרו את מה שמרגיש לכם נכון.", "יותר פרטים = פוסט מדויק יותר.", "אפשר לבחור יותר מאפשרות אחת.", "לבחירתך. כבוי כברירת מחדל."],
    placeholders: ["השם שלך", "עוד משהו שאתם אוהבים…", "למשל: שיחקתי בארבע הפקות של תיאטרון קהילתי", "או עבודה אחרת שמעניינת אתכם…"],
    grammarLabels: { she: "אני כותבת", he: "אני כותב", neutral: "ניסוח ניטרלי" }, on: "פועל", off: "כבוי", quiet: "אין תשובה לא נכונה.",
    writing: "החוזקות שלכם הופכות לסיפור", writingHint: "נגיעה של AI. הרבה מכם.", working: "כותבים את הפוסטים שלכם…",
    resultBadge: "הסיפור שלכם מוכן", resultTitle: "החוזקות שלכם, במילים שלכם.", resultHint: "שני פוסטים. ההזדמנות הבאה שלכם.",
    linkedin: "פוסט ללינקדאין", facebook: "פוסט לפייסבוק", professional: "לקשרים ולהזדמנויות מקצועיות", community: "לקבוצות דרושים ולקהילה שלכם",
    copy: "העתק פוסט", copied: "הפוסט הועתק", edit: "עריכת הפרטים", restart: "מתחילים מחדש", review: "עברו על המילים לפני הפרסום — הסיפור הוא שלכם.",
    error: "לא הצלחנו להשלים את הכתיבה. הפרטים שלכם נשמרו כאן.", retry: "ננסה שוב", copyError: "לא ניתן להעתיק כרגע. אפשר לסמן ולהעתיק את הטקסט.", demoBadge: "דוגמה בדיונית להדגמה",
    usedWhat: "הפרטים שבהם השתמשנו", regenerate: "יצירה מחדש", removeFact: "הסרת פרט", validationHint: "כדי ליצור מחדש, השאירו שם, חוזקה אחת ותפקיד אחד.", safetyNote: "אל תוסיפו מספר טלפון או כתובת לפוסטים ציבוריים.", spectrumFact: "ציון שהמשתמש על הרצף",
  },
  en: {
    eyebrow: "A place for every strength", headline: "Show employers", highlight: "what makes you great.",
    subtitle: "Your strengths. Your story. Your next opportunity.", start: "Start Now", demoBen: "Try with Ben", demoNoa: "Try with Noa", demoNote: "Fictional example profiles. No sign-up needed.",
    reassurance: "No sign-up. At your own pace.", illustration: "Three people exploring theater, art, and technology together at a shared table", caption: "Being you is your strength.",
    guideTitle: "From your passion to your next possibility", guide: ["Pick your strengths", "AI writes your story", "Post & get noticed"],
    pause: "Pause animation", play: "Play animation", footer: "Everyone has something wonderful to bring.", footerNote: "Made with you in mind", privacy: "We don't save what you write.",
    back: "Back", step: "Step", next: "Continue", create: "Create my posts", skip: "Skip for now",
    questions: ["What is your name?", "How should we write about you?", "What do you love doing?", "Tell us about one time you did this.", "What kind of job sounds fun?", "Mention that I'm on the spectrum"],
    hints: ["Just your first name is fine.", "Choose the wording that feels right for you.", "Choose what feels like you.", "More detail = a better post.", "You can pick more than one.", "Your choice. Off by default."],
    placeholders: ["Your name", "Something else you love…", "Example: I acted in 4 community theater productions", "Or another role you’re interested in…"],
    grammarLabels: { she: "she/her", he: "he/him", neutral: "neutral" }, on: "On", off: "Off", quiet: "There’s no wrong answer.",
    writing: "Your strengths are becoming a story", writingHint: "A little AI. A lot of you.", working: "Writing your posts…",
    resultBadge: "Your story is ready", resultTitle: "Your strengths, in your own words.", resultHint: "Two posts. Your next possibility.",
    linkedin: "LinkedIn Post", facebook: "Facebook Post", professional: "For your professional network", community: "For job groups and your community",
    copy: "Copy Post", copied: "Post copied", edit: "Edit my details", restart: "Start again", review: "Give it a read before posting — this is your story.",
    error: "We couldn’t finish writing. Your details are still here.", retry: "Try again", copyError: "Copy isn’t available right now. Select the text to copy it.", demoBadge: "Fictional demo example",
    usedWhat: "What we used", regenerate: "Regenerate", removeFact: "Remove detail", validationHint: "To regenerate, keep a name, one strength and one target role.", safetyNote: "Don't add your phone number or address to public posts.", spectrumFact: "Mention being on the spectrum",
  },
};

export type FactKind = "name" | "grammar" | "strength" | "example" | "role" | "spectrum";
export interface Fact { id: string; kind: FactKind; text: string; }

const factIndex = (id: string) => Number(id.split(":")[1] ?? -1);
const isGrammaticalForm = (value: string): value is GrammaticalForm => ["she", "he", "neutral"].includes(value);

export function buildFacts(input: PostInput, language: Language): Fact[] {
  const text = copy[language];
  return [
    { id: "name", kind: "name", text: input.name },
    { id: "grammar", kind: "grammar", text: text.grammarLabels[input.grammaticalForm] },
    ...input.strengths.map((value, index) => ({ id: `strength:${index}`, kind: "strength" as const, text: value })),
    ...(input.example.trim() ? [{ id: "example", kind: "example" as const, text: input.example }] : []),
    ...input.roles.map((value, index) => ({ id: `role:${index}`, kind: "role" as const, text: value })),
    ...(input.mentionSpectrum ? [{ id: "spectrum", kind: "spectrum" as const, text: text.spectrumFact }] : []),
  ];
}

export function updateFact(input: PostInput, fact: Fact, value: string): PostInput {
  if (fact.kind === "name") return { ...input, name: value };
  if (fact.kind === "grammar" && isGrammaticalForm(value)) return { ...input, grammaticalForm: value };
  if (fact.kind === "example") return { ...input, example: value };
  if (fact.kind === "spectrum") return { ...input, mentionSpectrum: value === "true" };
  const index = factIndex(fact.id);
  if (fact.kind === "strength") {
    const strengths = [...input.strengths];
    if (index >= 0 && index < strengths.length) strengths[index] = value;
    return { ...input, strengths };
  }
  const roles = [...input.roles];
  if (index >= 0 && index < roles.length) roles[index] = value;
  return { ...input, roles };
}

export function removeFact(input: PostInput, fact: Fact): PostInput {
  if (fact.kind === "name") return { ...input, name: "" };
  if (fact.kind === "grammar") return { ...input, grammaticalForm: "neutral" };
  if (fact.kind === "example") return { ...input, example: "" };
  if (fact.kind === "spectrum") return { ...input, mentionSpectrum: false };
  if (fact.kind === "strength") return { ...input, strengths: input.strengths.filter((_, index) => index !== factIndex(fact.id)) };
  return { ...input, roles: input.roles.filter((_, index) => index !== factIndex(fact.id)) };
}
