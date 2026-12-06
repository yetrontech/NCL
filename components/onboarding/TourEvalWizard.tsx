"use client";

import { useState } from "react";
import { DiagnosisChecklist } from "@/components/onboarding/DiagnosisChecklist";
import OnboardingShell from "@/components/onboarding/OnboardingShell";
import { submitTourEval, type TourEvalForm } from "@/app/actions/tour-eval";
import { DIAGNOSIS_OTHER, listedDiagnosisError, parseListedDiagnoses } from "@/lib/listed-diagnoses";
import { quickEvalSteps, stepDenies } from "@/lib/quick-eval";
import { HOW_HEARD_OPTIONS } from "@/lib/residency-fields";

const EMPTY_CONTACT: TourEvalForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  gender: "",
  dateOfBirth: "",
  howHeard: "",
  howHeardOther: "",
  referralName: "",
  referralEmail: "",
  referralPhone: "",
};

function contactError(contact: TourEvalForm) {
  if (!contact.firstName.trim() || !contact.lastName.trim()) return "Enter your first and last name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email.trim())) return "Enter a valid email.";
  if (contact.phone.replace(/\D/g, "").length < 10) return "Enter a phone number.";
  if (contact.gender !== "Male" && contact.gender !== "Female") return "Select a gender.";
  return "";
}

function detailsError(contact: TourEvalForm) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(contact.dateOfBirth)) return "Enter a date of birth.";
  const [year, month, day] = contact.dateOfBirth.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date > today ||
    year < 1900
  ) {
    return "Enter a real date of birth.";
  }
  if (!(HOW_HEARD_OPTIONS as readonly string[]).includes(contact.howHeard)) return "Tell us how you found us.";
  if (contact.howHeard === "Other" && !contact.howHeardOther.trim()) return "Tell us how you found us.";
  if (!contact.referralName.trim()) return "Enter their name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.referralEmail.trim())) return "Enter their email.";
  if (contact.referralPhone.replace(/\D/g, "").length < 10) return "Enter their phone number.";
  return "";
}

export default function TourEvalWizard({ phone }: { phone: string }) {
  const [contact, setContact] = useState<TourEvalForm>(EMPTY_CONTACT);
  const [onContact, setOnContact] = useState(true);
  const [onDetails, setOnDetails] = useState(false);
  const [stepId, setStepId] = useState("benefit");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [diagnosisError, setDiagnosisError] = useState("");
  const [otherDiagnosis, setOtherDiagnosis] = useState("");
  const [picked, setPicked] = useState("");

  const steps = quickEvalSteps(answers);
  const found = steps.findIndex((step) => step.id === stepId);
  const index = found === -1 ? 0 : found;
  const question = steps[index];
  const totalSteps = 2 + Math.max(steps.length, 1);

  async function finish(next: Record<string, string>) {
    setBusy(true);
    setError("");
    const result = await submitTourEval(contact, next);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setAnswers(next);
    setDone(true);
  }

  function choose(value: string) {
    const next = { ...answers, [question.id]: value };
    setAnswers(next);
    if (stepDenies(question, value)) {
      setHeld(true);
      setDone(true);
      return;
    }
    const upcoming = quickEvalSteps(next);
    const at = upcoming.findIndex((step) => step.id === question.id);
    if (at === -1 || at >= upcoming.length - 1) {
      void finish(next);
      return;
    }
    const following = upcoming[at + 1].id;
    setStepId(following);
    setPicked(next[following] || "");
  }

  function goBack(id: string) {
    setStepId(id);
    setPicked(answers[id] || "");
  }

  function continueDiagnoses() {
    const selected = parseListedDiagnoses(answers.diagnoses || "[]");
    const message = listedDiagnosisError(answers.diagnoses || "[]");
    if (message) {
      setDiagnosisError(message);
      return;
    }
    if (selected.includes(DIAGNOSIS_OTHER) && !otherDiagnosis.trim()) {
      setDiagnosisError("Type the other psychotic disorder.");
      return;
    }
    setDiagnosisError("");
    const next = { ...answers, diagnoses_other: otherDiagnosis.trim() };
    setAnswers(next);
    const upcoming = quickEvalSteps(next);
    const at = upcoming.findIndex((step) => step.id === "diagnoses");
    if (at === -1 || at >= upcoming.length - 1) {
      void finish(next);
      return;
    }
    const following = upcoming[at + 1].id;
    setStepId(following);
    setPicked(answers[following] || "");
  }

  if (done && held) {
    return (
      <OnboardingShell title="Tour evaluation" subtitle="Tour evaluation" step={totalSteps - 1} totalSteps={totalSteps}>
        <p className="schedule-lead">Unfortunately we aren&apos;t the best fit for you.</p>
        <p className="schedule-lead">
          Questions? Call <a href={`tel:${phone.replace(/\D/g, "")}`}>{phone}</a>.
        </p>
      </OnboardingShell>
    );
  }

  if (done) {
    return (
      <OnboardingShell title="We have your answers" subtitle="Tour evaluation" step={totalSteps - 1} totalSteps={totalSteps}>
        <p className="schedule-lead">
          Thank you. Our team will review this. If we can offer a tour, we will email you a link to pick a time.
        </p>
        <p className="schedule-lead">
          Questions? Call <a href={`tel:${phone.replace(/\D/g, "")}`}>{phone}</a>.
        </p>
      </OnboardingShell>
    );
  }

  if (onContact) {
    return (
      <OnboardingShell title="Tell us how to reach you" subtitle="Tour evaluation" step={0} totalSteps={totalSteps}>
        <p className="schedule-lead">
          This is the same check we use to see if a tour makes sense. We keep the answers so our team can approve or
          deny a tour.
        </p>
        <div className="field-row">
          <div className="field">
            <label htmlFor="eval-first">First name</label>
            <input
              id="eval-first"
              value={contact.firstName}
              onChange={(event) => setContact({ ...contact, firstName: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="eval-last">Last name</label>
            <input
              id="eval-last"
              value={contact.lastName}
              onChange={(event) => setContact({ ...contact, lastName: event.target.value })}
            />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="eval-phone">Phone</label>
            <input
              id="eval-phone"
              type="tel"
              value={contact.phone}
              onChange={(event) => setContact({ ...contact, phone: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="eval-email">Email</label>
            <input
              id="eval-email"
              type="email"
              value={contact.email}
              onChange={(event) => setContact({ ...contact, email: event.target.value })}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="eval-gender">Gender</label>
          <select
            id="eval-gender"
            value={contact.gender}
            onChange={(event) => setContact({ ...contact, gender: event.target.value })}
          >
            <option value="">Select one</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <p className="male-only-note">We are accepting only male applicants.</p>
        </div>
        {error ? (
          <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
            <p>{error}</p>
          </div>
        ) : null}
        <div className="onboarding-nav">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = contactError(contact);
              if (message) {
                setError(message);
                return;
              }
              if (contact.gender === "Female") {
                setError("Unfortunately we aren't the best fit for you.");
                return;
              }
              setError("");
              setOnContact(false);
              setOnDetails(true);
            }}
          >
            Continue
          </button>
        </div>
      </OnboardingShell>
    );
  }

  if (onDetails) {
    return (
      <OnboardingShell title="A few more questions" subtitle="Tour evaluation" step={1} totalSteps={totalSteps}>
        <div className="field">
          <label htmlFor="eval-dob">Date of birth</label>
          <input
            id="eval-dob"
            type="date"
            value={contact.dateOfBirth}
            onChange={(event) => setContact({ ...contact, dateOfBirth: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="eval-source">How did you find us?</label>
          <select
            id="eval-source"
            value={contact.howHeard}
            onChange={(event) =>
              setContact({
                ...contact,
                howHeard: event.target.value,
                howHeardOther: event.target.value === "Other" ? contact.howHeardOther : "",
              })
            }
          >
            <option value="">Select one</option>
            {HOW_HEARD_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        {contact.howHeard === "Other" ? (
          <div className="field">
            <label htmlFor="eval-source-other">Please tell us how you found us</label>
            <input
              id="eval-source-other"
              value={contact.howHeardOther}
              placeholder="e.g. flyer, church, TikTok"
              onChange={(event) => setContact({ ...contact, howHeardOther: event.target.value })}
            />
          </div>
        ) : null}
        <div className="field">
          <label htmlFor="eval-referral-name">Who else in recovery do you know that would like to do this tour?</label>
          <input
            id="eval-referral-name"
            value={contact.referralName}
            placeholder="Their name"
            onChange={(event) => setContact({ ...contact, referralName: event.target.value })}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="eval-referral-email">Their email</label>
            <input
              id="eval-referral-email"
              type="email"
              value={contact.referralEmail}
              onChange={(event) => setContact({ ...contact, referralEmail: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="eval-referral-phone">Their phone</label>
            <input
              id="eval-referral-phone"
              type="tel"
              value={contact.referralPhone}
              onChange={(event) => setContact({ ...contact, referralPhone: event.target.value })}
            />
          </div>
        </div>
        {error ? (
          <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
            <p>{error}</p>
          </div>
        ) : null}
        <div className="onboarding-nav">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setError("");
              setOnDetails(false);
              setOnContact(true);
            }}
          >
            Back
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const message = detailsError(contact);
              if (message) {
                setError(message);
                return;
              }
              setError("");
              setOnDetails(false);
            }}
          >
            Continue
          </button>
        </div>
      </OnboardingShell>
    );
  }

  const stacked = question.options.length > 2;

  return (
    <OnboardingShell
      title={question.prompt}
      subtitle="Tour evaluation"
      step={2 + index}
      totalSteps={totalSteps}
    >
      {error ? (
        <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
          <p>{error}</p>
        </div>
      ) : null}
      {question.multi ? (
        <>
          <p className="schedule-lead">Select every one that applies. This does not decide the tour by itself.</p>
          <DiagnosisChecklist
            value={answers.diagnoses || "[]"}
            otherDetail={otherDiagnosis}
            onOtherDetailChange={(value) => {
              setDiagnosisError("");
              setOtherDiagnosis(value);
            }}
            onChange={(value) => {
              setDiagnosisError("");
              setAnswers({ ...answers, diagnoses: value });
            }}
          />
          {diagnosisError ? (
            <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
              <p>{diagnosisError}</p>
            </div>
          ) : null}
          <div className="onboarding-nav">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (index === 0 ? setOnDetails(true) : goBack(steps[index - 1].id))}
            >
              Back
            </button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={continueDiagnoses}>
              {busy ? "Sending…" : "Continue"}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="schedule-lead">Select an answer, then tap Next.</p>
          {question.note ? <p className="quick-eval-note">{question.note}</p> : null}
          {question.radios ? (
            <fieldset className="tour-gift-choices">
              <legend>Choose one</legend>
              {question.options.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={question.id}
                    value={option}
                    checked={picked === option}
                    disabled={busy}
                    onChange={() => setPicked(option)}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          ) : (
          <div className={stacked ? "quick-eval-choices is-list" : "quick-eval-choices"}>
            {question.options.map((option) => (
              <button
                key={option}
                type="button"
                className={option === picked ? "quick-eval-choice is-selected" : "quick-eval-choice"}
                aria-pressed={option === picked}
                disabled={busy}
                onClick={() => setPicked(option)}
              >
                {option}
              </button>
            ))}
          </div>
          )}
          <div className="onboarding-nav">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (index === 0 ? setOnDetails(true) : goBack(steps[index - 1].id))}
            >
              Back
            </button>
            <button type="button" className="btn btn-primary" disabled={busy || !picked} onClick={() => choose(picked)}>
              {busy ? "Sending…" : "Next"}
            </button>
          </div>
        </>
      )}
    </OnboardingShell>
  );
}
