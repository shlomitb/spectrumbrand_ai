import { describe, expect, it } from "vitest";
import { benProfile, buildFacts, buildGenerationInput, canContinue, copy, DEMO_FALLBACK_MS, demoPosts, emptyProfile, noaProfile, postInputSchema, postPairSchema, profileName, removeFact, selectedRoles, selectedStrengths, updateFact, WIZARD_STEPS, wordCount, WRITING_MINIMUM_MS } from "@/lib/spectrum";

describe("SpectrumBrand profile journey", () => {
  it("has six one-question steps and requires a name", () => {
    expect(WIZARD_STEPS).toBe(6);
    const profile = emptyProfile();
    expect(canContinue(profile, 0)).toBe(false);
    profile.name = "  ";
    expect(canContinue(profile, 0)).toBe(false);
    profile.name = "Dana";
    expect(canContinue(profile, 0)).toBe(true);
  });

  it("requires an explicit grammatical-form choice", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 1)).toBe(false);
    profile.grammaticalForm = "neutral";
    expect(canContinue(profile, 1)).toBe(true);
    expect(copy.he.questions[1]).toBe("איך לנסח את הפוסט?");
    expect(copy.en.grammarLabels).toEqual({ she: "she/her", he: "he/him", neutral: "neutral" });
  });

  it("accepts tapped strengths or a custom passion", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 2)).toBe(false);
    profile.strengthIds = ["acting"];
    expect(canContinue(profile, 2)).toBe(true);
    profile.strengthIds = [];
    profile.passion = "Animation";
    expect(canContinue(profile, 2)).toBe(true);
  });

  it("allows the real-life example to be skipped", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 3)).toBe(true);
    expect(profile.example).toBe("");
    expect(copy.en.hints[3]).toBe("More detail = a better post.");
  });

  it("accepts quick-tap roles or a custom job", () => {
    const profile = emptyProfile();
    expect(canContinue(profile, 4)).toBe(false);
    profile.roleIds = ["qa"];
    expect(canContinue(profile, 4)).toBe(true);
    profile.roleIds = [];
    profile.customRole = "Library assistant";
    expect(canContinue(profile, 4)).toBe(true);
  });

  it("keeps spectrum mention off by default and passes the explicit choice", () => {
    const profile = { ...emptyProfile(), name: "Dana", grammaticalForm: "she" as const, strengthIds: ["focus"], roleIds: ["qa"] };
    expect(profile.mentionSpectrum).toBe(false);
    expect(buildGenerationInput(profile, "he").mentionSpectrum).toBe(false);
    expect(buildGenerationInput({ ...profile, mentionSpectrum: true }, "he").mentionSpectrum).toBe(true);
  });

  it("passes grammatical form, example and every selected detail to generation", () => {
    const input = buildGenerationInput({ ...noaProfile(), mentionSpectrum: true }, "en");
    expect(input).toEqual({
      name: "Noa", grammaticalForm: "she", strengths: ["Deep focus", "Tech & computers", "Learning Python"],
      example: "Found bugs in a school project", roles: ["QA tester", "Data assistant"], mentionSpectrum: true, language: "en",
    });
  });

  it("prefills fictional Ben with his concrete theater example", () => {
    expect(selectedStrengths(benProfile(), "en")).toEqual(["Acting & theater", "Deep focus", "Creative storytelling"]);
    expect(selectedRoles(benProfile(), "en")).toEqual(["Creative assistant", "QA tester"]);
    expect(benProfile().example).toBe("acted in 4 community theater productions");
    expect(copy.en.demoNote).toContain("Fictional");
  });

  it("prefills fictional Noa with Python, school-project bugs and both target roles", () => {
    expect(noaProfile().passion).toBe("Learning Python");
    expect(noaProfile().example).toBe("Found bugs in a school project");
    expect(selectedRoles(noaProfile(), "en")).toEqual(["QA tester", "Data assistant"]);
  });

  it("keeps demo names natural without changing personal names", () => {
    expect(profileName(benProfile(), "he")).toBe("בן");
    expect(profileName(benProfile(), "en")).toBe("Ben");
    expect(profileName(noaProfile(), "he")).toBe("נועה");
    expect(profileName({ ...emptyProfile(), name: "דנה" }, "en")).toBe("דנה");
  });
});

describe("post rules and demo fallbacks", () => {
  it("keeps every demo post within LinkedIn and Facebook limits", () => {
    for (const profile of Object.values(demoPosts)) {
      for (const pair of Object.values(profile)) {
        expect(wordCount(pair.linkedin)).toBeLessThanOrEqual(90);
        expect(wordCount(pair.facebook)).toBeLessThanOrEqual(70);
        expect(postPairSchema.safeParse(pair).success).toBe(true);
      }
    }
  });

  it("does not mention the spectrum in default demo posts", () => {
    for (const profile of Object.values(demoPosts)) {
      for (const pair of Object.values(profile)) {
        expect(`${pair.linkedin} ${pair.facebook}`.toLowerCase()).not.toMatch(/autis|spectrum|neurodiverg|הרצף|אוטיזם/);
      }
    }
  });

  it("rejects posts over the requested word and emoji limits", () => {
    expect(postPairSchema.safeParse({ linkedin: Array.from({ length: 91 }, () => "detail").join(" "), facebook: "A specific detail. Message me." }).success).toBe(false);
    expect(postPairSchema.safeParse({ linkedin: "Specific skills. Message me.", facebook: Array.from({ length: 71 }, () => "detail").join(" ") }).success).toBe(false);
    expect(postPairSchema.safeParse({ linkedin: "Specific skills. Message me.", facebook: "Specific details 🙂 🙂 Message me." }).success).toBe(false);
  });

  it("uses the requested six-second fallback and calm minimum writing time", () => {
    expect(DEMO_FALLBACK_MS).toBe(6000);
    expect(WRITING_MINIMUM_MS).toBe(2500);
  });

  it("uses the exact no-storage and no-job-promise wording", () => {
    expect(copy.en.privacy).toBe("We don't save what you write.");
    expect(copy.he.privacy).toBe("אנחנו לא שומרים את מה שכתבת.");
    expect(copy.en.guide[2]).toBe("Post & get noticed");
    expect(copy.he.guide[2]).toBe("מפרסמים ובולטים");
  });
});

describe("editable generation facts", () => {
  it("edits a strength chip without losing the other inputs", () => {
    const input = buildGenerationInput(noaProfile(), "en");
    const strength = buildFacts(input, "en").find((fact) => fact.kind === "strength");
    expect(strength).toBeDefined();
    if (!strength) return;
    const updated = updateFact(input, strength, "Careful attention to detail");
    expect(updated.strengths[0]).toBe("Careful attention to detail");
    expect(updated.example).toBe(input.example);
    expect(updated.roles).toEqual(input.roles);
  });

  it("removes a role chip and updates regeneration validity", () => {
    const input = buildGenerationInput(noaProfile(), "en");
    const role = buildFacts(input, "en").find((fact) => fact.id === "role:1");
    expect(role).toBeDefined();
    if (!role) return;
    const updated = removeFact(input, role);
    expect(updated.roles).toEqual(["QA tester"]);
    expect(postInputSchema.safeParse(updated).success).toBe(true);
  });

  it("allows the spectrum fact to be removed and never sends it again", () => {
    const input = buildGenerationInput({ ...noaProfile(), mentionSpectrum: true }, "en");
    const spectrum = buildFacts(input, "en").find((fact) => fact.kind === "spectrum");
    expect(spectrum).toBeDefined();
    if (!spectrum) return;
    const updated = removeFact(input, spectrum);
    expect(updated.mentionSpectrum).toBe(false);
    expect(buildFacts(updated, "en").some((fact) => fact.kind === "spectrum")).toBe(false);
  });
});
