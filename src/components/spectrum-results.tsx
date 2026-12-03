import { useEffect, useRef, useState } from "react";
import { Bot, Check, CheckCircle2, Copy, FileText, Pencil, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildFacts, copy, postInputSchema, removeFact, updateFact, type Fact, type Language, type PostInput, type PostPair } from "@/lib/spectrum";

export function WritingScreen({ language, input, error, onRetry, onEdit }: { language: Language; input: PostInput; error: boolean; onRetry: () => void; onEdit: () => void }) {
  const text = copy[language];
  return <main className="agent-screen" aria-busy={!error}>
    <div className="agent-visual"><span className="agent-side"><Sparkles /></span><span className="agent-main"><Bot /></span><span className="agent-side"><FileText /></span></div>
    <h1>{text.writing}</h1><p>{text.writingHint}</p>
    {!error && <><div className="agent-progress" role="progressbar" aria-label={text.working} /><p role="status">{text.working}</p></>}
    <div className="agent-strengths">{input.strengths.map((strength, index) => <span className="agent-strength" key={`${strength}-${index}`}>{strength}</span>)}</div>
    {error && <div className="error-notice" role="alert"><span>{text.error}</span><Button variant="hero" size="hero" onClick={onRetry}><RotateCcw />{text.retry}</Button><Button variant="ghost" onClick={onEdit}><Pencil />{text.edit}</Button></div>}
  </main>;
}

function PostCard({ language, platform, content }: { language: Language; platform: "linkedin" | "facebook"; content: string }) {
  const text = copy[language];
  const [draft, setDraft] = useState(content);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setDraft(content); setCopied(false); setCopyError(false);
  }, [content]);
  useEffect(() => () => { if (resetTimer.current) clearTimeout(resetTimer.current); }, []);
  async function copyPost() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true); setCopyError(false);
      window.__lovableEvents?.track?.("project.post_copied", { platform, language });
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 3000);
    } catch { setCopyError(true); }
  }
  return <article className="post-card">
    <div className="post-card-header"><span className="social-mark" aria-hidden="true">{platform === "linkedin" ? "in" : "f"}</span><div><h2>{text[platform]}</h2><p>{platform === "linkedin" ? text.professional : text.community}</p></div></div>
    <Textarea className="post-content" aria-label={text[platform]} lang={language} dir={language === "he" ? "rtl" : "ltr"} rows={9} maxLength={2000} value={draft} onChange={(event) => setDraft(event.target.value)} />
    <Button variant="hero" onClick={copyPost}>{copied ? <Check /> : <Copy />}{copied ? text.copied : text.copy}</Button>
    <span className="sr-only" role="status">{copied ? text.copied : ""}</span>
    {copyError && <p className="copy-notice" role="alert">{text.copyError}</p>}
  </article>;
}

function FactChip({ fact, draft, text, onChange, onRemove }: { fact: Fact; draft: PostInput; text: typeof copy.en; onChange: (value: string) => void; onRemove: () => void }) {
  return <div className="fact-chip">
    {fact.kind === "grammar" ? <select className="fact-select" aria-label={text.questions[1]} value={draft.grammaticalForm} onChange={(event) => onChange(event.target.value)}>
      {(["she", "he", "neutral"] as const).map((form) => <option key={form} value={form}>{text.grammarLabels[form]}</option>)}
    </select> : fact.kind === "spectrum" ? <span className="fact-static">{fact.text}</span> : <Input className="fact-input" aria-label={fact.kind === "name" ? text.questions[0] : fact.kind === "example" ? text.questions[3] : fact.text} maxLength={fact.kind === "example" ? 240 : 160} value={fact.text} onChange={(event) => onChange(event.target.value)} />}
    <Button variant="ghost" size="icon" className="fact-remove" aria-label={`${text.removeFact}: ${fact.text}`} title={text.removeFact} onClick={onRemove}><X /></Button>
  </div>;
}

export function Results({ language, posts, input, isDemo, onRegenerate, onEdit, onRestart }: {
  language: Language; posts: PostPair; input: PostInput; isDemo: boolean; onRegenerate: (input: PostInput) => void; onEdit: () => void; onRestart: () => void;
}) {
  const text = copy[language];
  const [draft, setDraft] = useState<PostInput>(input);
  useEffect(() => setDraft(input), [input]);
  const facts = buildFacts(draft, language);
  const valid = postInputSchema.safeParse(draft).success;
  const changeFact = (fact: Fact, value: string) => setDraft((current) => updateFact(current, fact, value));
  const deleteFact = (fact: Fact) => setDraft((current) => removeFact(current, fact));
  return <main className="results">
    <div className="results-heading"><span className="result-success"><CheckCircle2 />{isDemo ? text.demoBadge : text.resultBadge}</span><h1>{text.resultTitle}</h1><p>{text.resultHint}</p></div>
    <section className="results-used" aria-labelledby="used-title">
      <div className="used-heading"><h2 id="used-title">{text.usedWhat}</h2><Button variant="demo" onClick={() => onRegenerate(draft)} disabled={!valid}><RotateCcw />{text.regenerate}</Button></div>
      <div className="facts-list">{facts.map((fact) => <FactChip key={fact.id} fact={fact} draft={draft} text={text} onChange={(value) => changeFact(fact, value)} onRemove={() => deleteFact(fact)} />)}</div>
      {!valid && <p className="fact-validation" role="status">{text.validationHint}</p>}
    </section>
    <div className="results-grid"><PostCard language={language} platform="linkedin" content={posts.linkedin} /><PostCard language={language} platform="facebook" content={posts.facebook} /></div>
    <p className="safety-note"><ShieldCheck aria-hidden="true" />{text.safetyNote}</p>
    <div className="results-actions"><Button variant="demo" onClick={onEdit}><Pencil />{text.edit}</Button><Button variant="ghost" onClick={onRestart}><RotateCcw />{text.restart}</Button></div>
    <p className="results-footnote">{text.review}</p>
  </main>;
}
