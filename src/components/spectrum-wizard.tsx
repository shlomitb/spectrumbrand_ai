import { ArrowLeft, ArrowRight, BriefcaseBusiness, Heart, MessageSquareText, PenLine, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canContinue, copy, roles, strengths, WIZARD_STEPS, type GrammaticalForm, type Language, type Profile } from "@/lib/spectrum";

const stepIcons = [UserRound, PenLine, Heart, MessageSquareText, BriefcaseBusiness, ShieldCheck];
const forms: GrammaticalForm[] = ["she", "he", "neutral"];

export function Wizard({ language, profile, step, onChange, onBack, onNext }: {
  language: Language; profile: Profile; step: number; onChange: (profile: Profile) => void; onBack: () => void; onNext: () => void;
}) {
  const text = copy[language];
  const Icon = stepIcons[step] ?? UserRound;
  const toggle = (key: "strengthIds" | "roleIds", id: string) => {
    const current = profile[key];
    onChange({ ...profile, [key]: current.includes(id) ? current.filter((value) => value !== id) : [...current, id] });
  };
  return <main className="wizard">
    <div className="wizard-top"><Button variant="ghost" className="back-button" onClick={onBack}><ArrowLeft className="direction-arrow" aria-hidden="true" />{text.back}</Button><span>{text.step} {step + 1} / {WIZARD_STEPS}</span></div>
    <div className="progress-track" role="progressbar" aria-label={text.step} aria-valuemin={0} aria-valuemax={WIZARD_STEPS} aria-valuenow={step + 1}>
      {Array.from({ length: WIZARD_STEPS }, (_, index) => <div key={index} className="progress-segment" data-filled={index <= step} />)}
    </div>
    <form className="question-screen" key={step} onSubmit={(event) => { event.preventDefault(); if (canContinue(profile, step)) onNext(); }}>
      <div className="question-symbol"><Icon aria-hidden="true" /></div>
      <h1 id="question-title">{text.questions[step]}</h1>
      <p className="question-hint" id="question-hint">{text.hints[step]}</p>
      {step === 0 && <Input autoFocus autoComplete="given-name" className="question-input" aria-labelledby="question-title" aria-describedby="question-hint" placeholder={text.placeholders[0]} maxLength={80} value={profile.name} onChange={(event) => onChange({ ...profile, name: event.target.value, demoId: null })} />}
      {step === 1 && <div className="grammar-grid">{forms.map((form) => <Button key={form} type="button" variant="strength" className="grammar-option" aria-pressed={profile.grammaticalForm === form} onClick={() => onChange({ ...profile, grammaticalForm: form })}>{text.grammarLabels[form]}</Button>)}</div>}
      {step === 2 && <>
        <Input className="question-input" aria-labelledby="question-title" placeholder={text.placeholders[1]} maxLength={160} value={profile.passion} onChange={(event) => onChange({ ...profile, passion: event.target.value })} />
        <div className="chip-grid">{strengths.map((strength) => <Button key={strength.id} type="button" variant="strength" aria-pressed={profile.strengthIds.includes(strength.id)} onClick={() => toggle("strengthIds", strength.id)}><span className="chip-emoji" aria-hidden="true">{strength.emoji}</span>{strength.label[language]}</Button>)}</div>
      </>}
      {step === 3 && <Input autoFocus className="question-input" aria-labelledby="question-title" aria-describedby="question-hint" placeholder={text.placeholders[2]} maxLength={240} value={profile.example} onChange={(event) => onChange({ ...profile, example: event.target.value })} />}
      {step === 4 && <>
        <Input className="question-input" aria-labelledby="question-title" placeholder={text.placeholders[3]} maxLength={160} value={profile.customRole} onChange={(event) => onChange({ ...profile, customRole: event.target.value })} />
        <div className="chip-grid">{roles.map((role) => <Button key={role.id} type="button" variant="strength" aria-pressed={profile.roleIds.includes(role.id)} onClick={() => toggle("roleIds", role.id)}><span className="chip-emoji" aria-hidden="true">{role.emoji}</span>{role.label[language]}</Button>)}</div>
      </>}
      {step === 5 && <Button type="button" variant="demo" className="spectrum-toggle" role="switch" aria-checked={profile.mentionSpectrum} aria-label={text.questions[5]} onClick={() => onChange({ ...profile, mentionSpectrum: !profile.mentionSpectrum })}>
        <span className="toggle-track" aria-hidden="true"><span className="toggle-knob" /></span><span>{profile.mentionSpectrum ? text.on : text.off}</span>
      </Button>}
      <div className="wizard-next">
        {step === 3 && <Button variant="ghost" size="lg" type="button" onClick={() => { onChange({ ...profile, example: "" }); onNext(); }}>{text.skip}</Button>}
        <Button variant="hero" size="hero" type="submit" disabled={!canContinue(profile, step)}>{step === WIZARD_STEPS - 1 ? text.create : text.next}<ArrowRight className="direction-arrow" aria-hidden="true" /></Button>
      </div>
      <div className="quiet-note"><ShieldCheck aria-hidden="true" />{text.quiet}</div>
    </form>
  </main>;
}
