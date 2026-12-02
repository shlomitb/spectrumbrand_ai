import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Infinity as InfinityIcon, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Welcome, SpectrumFooter } from "@/components/spectrum-welcome";
import { Wizard } from "@/components/spectrum-wizard";
import { Results, WritingScreen } from "@/components/spectrum-results";
import { generatePosts } from "@/lib/posts.functions";
import { benProfile, emptyProfile, profileName, selectedRoles, selectedStrengths, WRITING_MINIMUM_MS, type BilingualPosts, type Language, type Profile } from "@/lib/spectrum";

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
  const [posts, setPosts] = useState<BilingualPosts | null>(null);
  const [error, setError] = useState(false);
  const generate = useServerFn(generatePosts);
  const inFlight = useRef(false);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "he" ? "rtl" : "ltr";
  }, [language]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (screen !== "welcome") headingRef.current?.focus({ preventScroll: true });
  }, [screen, step]);

  async function writePosts(selectedProfile: Profile) {
    if (inFlight.current) return;
    inFlight.current = true;
    setError(false); setScreen("writing");
    const minimumDelay = new Promise<void>((resolve) => window.setTimeout(resolve, WRITING_MINIMUM_MS));
    try {
      const result = await generate({ data: { name: profileName(selectedProfile, "en"), strengths: selectedStrengths(selectedProfile, "en"), roles: selectedRoles(selectedProfile, "en") } });
      await minimumDelay;
      if (result.posts && !result.error) { setPosts(result.posts); setScreen("results"); window.__lovableEvents?.track?.("project.posts_generated", { is_demo: selectedProfile.isDemo, language }); }
      else setError(true);
    } catch { await minimumDelay; setError(true); }
    finally { inFlight.current = false; }
  }
  function restart() { setScreen("welcome"); setProfile(emptyProfile()); setStep(0); setPosts(null); setError(false); }
  function edit() { setStep(0); setScreen("wizard"); setError(false); }
  function demo() { const ben = benProfile(); setProfile(ben); void writePosts(ben); }

  return <div className="spectrum-app" dir={language === "he" ? "rtl" : "ltr"} lang={language}>
    <header className="spectrum-header">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); if (!inFlight.current) restart(); }} aria-label="SpectrumBrand.AI">
        <span className="brand-mark"><InfinityIcon aria-hidden="true" strokeWidth={2.4} /></span>
        <span>SpectrumBrand<span className="brand-ai">.AI</span></span>
      </a>
      <div className="language-switch" aria-label={language === "he" ? "שפה" : "Language"}>
        <Languages className="size-3.5 ms-1 text-muted-foreground" aria-hidden="true" />
        <Button className="language-button" variant="ghost" aria-pressed={language === "en"} onClick={() => { if (language !== "en") window.__lovableEvents?.track?.("project.language_selected", { language: "en", screen }); setLanguage("en"); }} lang="en">EN</Button>
        <span className="language-divider" aria-hidden="true">|</span>
        <Button className="language-button" variant="ghost" aria-pressed={language === "he"} onClick={() => { if (language !== "he") window.__lovableEvents?.track?.("project.language_selected", { language: "he", screen }); setLanguage("he"); }} lang="he">עברית</Button>
      </div>
    </header>
    <div ref={headingRef} tabIndex={-1} className="outline-none">
      {screen === "welcome" && <Welcome language={language} onStart={() => { setStep(0); setScreen("wizard"); }} onDemo={demo} />}
      {screen === "wizard" && <Wizard language={language} profile={profile} step={step} onChange={setProfile} onBack={() => step > 0 ? setStep(step - 1) : setScreen("welcome")} onNext={() => step < 2 ? setStep(step + 1) : (window.__lovableEvents?.track?.("project.wizard_completed", { strength_count: profile.strengthIds.length, role_count: profile.roleIds.length }), void writePosts(profile))} />}
      {screen === "writing" && <WritingScreen language={language} profile={profile} error={error} onRetry={() => void writePosts(profile)} onEdit={edit} />}
      {screen === "results" && posts && <Results language={language} posts={posts} isDemo={profile.isDemo} onEdit={edit} onRestart={restart} />}
    </div>
    <SpectrumFooter language={language} />
  </div>;
}
