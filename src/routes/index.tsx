import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Infinity as InfinityIcon, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Welcome, SpectrumFooter } from "@/components/spectrum-welcome";
import { Wizard } from "@/components/spectrum-wizard";
import { Results, WritingScreen } from "@/components/spectrum-results";
import { generatePosts } from "@/lib/posts.functions";
import { buildGenerationInput, DEMO_FALLBACK_MS, demoPosts, demoProfile, emptyProfile, WIZARD_STEPS, WRITING_MINIMUM_MS, type DemoId, type Language, type PostInput, type PostPair, type Profile } from "@/lib/spectrum";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SpectrumBrand.AI — החוזקות שלכם, הסיפור שלכם" },
    { name: "description", content: "הופכים את התשוקות והחוזקות שלכם לפוסטים אישיים לחיפוש עבודה בלינקדאין ובפייסבוק. בעברית ובאנגלית, בקצב שלכם." },
    { property: "og:title", content: "SpectrumBrand.AI — Your strengths, your story" },
    { property: "og:description", content: "Turn your passions into authentic LinkedIn and Facebook job posts. Hebrew and English, at your own pace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const [language, setLanguage] = useState<Language>("he");
  const [screen, setScreen] = useState<"welcome" | "wizard" | "writing" | "results">("welcome");
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [step, setStep] = useState(0);
  const [posts, setPosts] = useState<PostPair | null>(null);
  const [currentInput, setCurrentInput] = useState<PostInput | null>(null);
  const [error, setError] = useState(false);
  const generate = useServerFn(generatePosts);
  const inFlight = useRef(false);
  const generationId = useRef(0);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "he" ? "rtl" : "ltr";
  }, [language]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (screen !== "welcome") headingRef.current?.focus({ preventScroll: true });
  }, [screen, step]);

  async function writePosts(selectedProfile: Profile, requestedLanguage: Language, inputOverride?: PostInput) {
    if (inFlight.current) return;
    const input = inputOverride ?? buildGenerationInput(selectedProfile, requestedLanguage);
    const id = ++generationId.current;
    const demoId = selectedProfile.demoId;
    const canUseDemoFallback = demoId !== null && JSON.stringify(input) === JSON.stringify(buildGenerationInput(selectedProfile, requestedLanguage));
    let settled = false;
    let fallbackTimer: number | null = null;
    inFlight.current = true;
    setError(false); setScreen("writing"); setCurrentInput(input);
    const minimumDelay = new Promise<void>((resolve) => window.setTimeout(resolve, WRITING_MINIMUM_MS));

    const showPosts = (pair: PostPair, generated: boolean) => {
      if (settled || generationId.current !== id) return;
      settled = true;
      setPosts(pair); setScreen("results"); setError(false); inFlight.current = false;
      if (generated) window.__lovableEvents?.track?.("project.posts_generated", { is_demo: demoId !== null, language: requestedLanguage });
    };
    const showError = () => {
      if (settled || generationId.current !== id) return;
      settled = true; setError(true); inFlight.current = false;
    };
    const showFallback = () => {
      if (demoId && canUseDemoFallback) showPosts(demoPosts[demoId][requestedLanguage], false);
    };
    if (canUseDemoFallback) fallbackTimer = window.setTimeout(showFallback, DEMO_FALLBACK_MS);

    try {
      const result = await generate({ data: input });
      await minimumDelay;
      if (generationId.current !== id || settled) return;
      if (result.posts && !result.error) showPosts(result.posts, true);
      else if (canUseDemoFallback) showFallback();
      else showError();
    } catch {
      await minimumDelay;
      if (generationId.current !== id || settled) return;
      if (canUseDemoFallback) showFallback();
      else showError();
    } finally {
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      if (generationId.current === id) inFlight.current = false;
    }
  }

  function restart() {
    generationId.current += 1; inFlight.current = false;
    setScreen("welcome"); setProfile(emptyProfile()); setStep(0); setPosts(null); setCurrentInput(null); setError(false);
  }
  function edit() {
    generationId.current += 1; inFlight.current = false;
    setStep(0); setScreen("wizard"); setError(false);
  }
  function demo(id: DemoId) {
    const selected = demoProfile(id); setProfile(selected); void writePosts(selected, language);
  }
  function changeLanguage(next: Language) {
    if (next === language) return;
    window.__lovableEvents?.track?.("project.language_selected", { language: next, screen });
    setLanguage(next);
    if ((screen === "results" || screen === "writing") && currentInput) {
      generationId.current += 1; inFlight.current = false;
      void writePosts(profile, next, { ...currentInput, language: next });
    }
  }

  return <div className="spectrum-app" dir={language === "he" ? "rtl" : "ltr"} lang={language}>
    <header className="spectrum-header">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); if (!inFlight.current) restart(); }} aria-label="SpectrumBrand.AI">
        <span className="brand-mark"><InfinityIcon aria-hidden="true" strokeWidth={2.4} /></span>
        <span>SpectrumBrand<span className="brand-ai">.AI</span></span>
      </a>
      <div className="language-switch" aria-label={language === "he" ? "שפה" : "Language"}>
        <Languages className="size-3.5 ms-1 text-muted-foreground" aria-hidden="true" />
        <Button className="language-button" variant="ghost" aria-pressed={language === "en"} onClick={() => changeLanguage("en")} lang="en">EN</Button>
        <span className="language-divider" aria-hidden="true">|</span>
        <Button className="language-button" variant="ghost" aria-pressed={language === "he"} onClick={() => changeLanguage("he")} lang="he">עברית</Button>
      </div>
    </header>
    <div ref={headingRef} tabIndex={-1} className="outline-none">
      {screen === "welcome" && <Welcome language={language} onStart={() => { setStep(0); setScreen("wizard"); }} onDemo={demo} />}
      {screen === "wizard" && <Wizard language={language} profile={profile} step={step} onChange={setProfile} onBack={() => step > 0 ? setStep(step - 1) : setScreen("welcome")} onNext={() => {
        if (step < WIZARD_STEPS - 1) setStep(step + 1);
        else {
          window.__lovableEvents?.track?.("project.wizard_completed", { strength_count: profile.strengthIds.length, role_count: profile.roleIds.length });
          void writePosts(profile, language);
        }
      }} />}
      {screen === "writing" && currentInput && <WritingScreen language={language} input={currentInput} error={error} onRetry={() => void writePosts(profile, language, currentInput)} onEdit={edit} />}
      {screen === "results" && posts && currentInput && <Results language={language} posts={posts} input={currentInput} isDemo={profile.demoId !== null} onRegenerate={(updated) => void writePosts(profile, language, updated)} onEdit={edit} onRestart={restart} />}
    </div>
    <SpectrumFooter language={language} />
  </div>;
}
