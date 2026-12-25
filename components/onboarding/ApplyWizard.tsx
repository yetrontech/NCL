"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { submitApplication } from "@/app/actions/forms";
import { useCopy } from "@/components/SiteContentProvider";
import { trackApplicationSubmitted, trackGoogleAdsContactConversion } from "@/lib/google-ads";
import { trackMetaSubmitApplication } from "@/lib/meta-pixel";
import {
  APPLYING_FOR_OPTIONS,
  APPLYING_WITH_DEPENDANTS,
  APPLYING_WITH_SPOUSE,
  BENEFIT_OPTIONS,
  GENDER_OPTIONS,
  HOW_HEARD_OPTIONS,
  MOVE_TIMELINE_OPTIONS,
  ROOMMATE_OPTIONS,
  YES_NO,
} from "@/lib/residency-fields";
import { listedDiagnosisError, otherDiagnosisDetailError } from "@/lib/listed-diagnoses";
import { isAllowedHousehold } from "@/lib/quick-eval";
import OnboardingShell from "./OnboardingShell";
import { DiagnosisChecklist } from "./DiagnosisChecklist";
import { NavButtons, RadioGroup, YesNoExplain } from "./FieldHelpers";

type Status = "idle" | "submitting" | "success" | "error";

const RECOVERY_ACK = "I am in recovery for alcohol or substance abuse.";

function acknowledgementCopy(value: string) {
  const text = value.trim();
  if (text.includes(RECOVERY_ACK)) return text;
  return `${text.replace(/\.?\s*$/, "")}. ${RECOVERY_ACK}`;
}

const STEPS = [
  "About you",
  "Benefits & timing",
  "Your situation",
  "Health & support",
  "Background",
  "Commitments",
  "Emergency contact",
] as const;

const initial = {
  first_name: "",
  last_name: "",
  phone: "",
  email: "",
  gender: "",
  date_of_birth: "",
  benefit_type: "",
  medicare_medicaid: "",
  income_source: "",
  monthly_benefit_amount: "",
  pay_days: "",
  move_timeline: "",
  how_heard: "",
  how_heard_other: "",
  promo_code: "",
  situation_explanation: "",
  former_address: "",
  former_contact: "",
  living_with_others: "",
  dependents_kind: "",
  dependent_name: "",
  dependent_income: "",
  spouse_live_separately: "",
  referring_party_info: "",
  mobility_limitations: "",
  mobility_explanation: "",
  mental_limitations: "",
  mental_explanation: "",
  has_care_provider: "",
  care_provider_name: "",
  care_provider_phone: "",
  care_provider_address: "",
  medications_independent: "",
  medical_prescriptions: "",
  medical_explanation: "",
  memory_loss: "",
  crime_conviction: "",
  crime_explanation: "",
  on_probation: "",
  probation_years: "",
  change_six_months: "",
  recovery_partner_name: "",
  recovery_partner_phone: "",
  recovery_partner_email: "",
  first_seven_days: "",
  willing_goals: "",
  substance_abuse_history: "",
  substance_abuse_explanation: "",
  sober_length: "",
  drug_free_commitment: "",
  value_understanding: "",
  home_not_short_term: "",
  roommate_commitment: "",
  work_insurance: "",
  emergency_contact: "",
  listed_diagnoses: "[]",
  listed_diagnoses_other: "",
};

function cleanPromoCode(value: string | undefined): string {
  return (value || "").replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 40).trim();
}

function payDaysFromValue(value: string): number[] {
  return value
    .split(",")
    .map((part) => Number(part))
    .filter((day) => Number.isInteger(day) && day >= 1 && day <= 31);
}

const MONTH_DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export default function ApplyWizard({ promoCode }: { promoCode?: string }) {
  const copy = useCopy();
  const [step, setStep] = useState(0);
  const [ack, setAck] = useState(false);
  const [data, setData] = useState({ ...initial, promo_code: cleanPromoCode(promoCode) });
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const notAFit =
    data.gender === "Female" ||
    (data.living_with_others !== "" && !isAllowedHousehold(data.living_with_others));

  function setField<K extends keyof typeof initial>(key: K, value: string) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  function validateStep(): string | null {
    if (step === 0) {
      if (!ack) return "Please acknowledge the housing statement.";
      if (!data.first_name || !data.last_name || !data.phone || !data.email || !data.gender || !data.date_of_birth) {
        return "Please complete all fields on this step.";
      }
      if (data.gender === "Female") {
        return "Unfortunately we aren't the best fit for you.";
      }
    }
    if (step === 1) {
      if (!data.how_heard) return "Please tell us how you heard about us.";
      if (data.how_heard === "Other" && !data.how_heard_other.trim()) {
        return "Please tell us how you heard about us.";
      }
      if (!data.referring_party_info.trim()) {
        return "Please complete the referral question. Type N/A if none.";
      }
      if (!data.situation_explanation.trim()) {
        return "Please give a quick explanation of your current situation.";
      }
      if (!data.benefit_type || !data.monthly_benefit_amount || !data.move_timeline) {
        return "Please complete all fields on this step.";
      }
      if (!payDaysFromValue(data.pay_days).length) {
        return "Please tell us which days of the month you get paid.";
      }
      if (data.benefit_type === "Other" && !data.income_source) {
        return "Please tell us how you are receiving income.";
      }
      if (
        ["SSI", "SSDI", "Social Security", "Job"].includes(data.benefit_type) &&
        !data.medicare_medicaid
      ) {
        return "Please answer the Medicare or Medicaid question.";
      }
      if (data.benefit_type === "Job" && !data.work_insurance.trim()) {
        return "Please tell us what work insurance you are receiving.";
      }
    }
    if (step === 2) {
      if (!data.living_with_others) {
        return "Please complete all fields on this step.";
      }
      if (!isAllowedHousehold(data.living_with_others)) {
        return "Unfortunately we aren't the best fit for you.";
      }
      if (!data.former_address.trim() || !data.former_contact.trim()) {
        return "Please share the most recent address and a contact there.";
      }
    }
    if (step === 3) {
      if (
        !data.mobility_limitations ||
        !data.mental_limitations ||
        !data.medications_independent ||
        !data.medical_prescriptions ||
        !data.memory_loss
      ) {
        return "Please complete all fields on this step.";
      }
      if (data.mobility_limitations === "Yes" && !data.mobility_explanation) {
        return "Please explain your mobility issues.";
      }
      if (data.mental_limitations === "Yes" && !data.mental_explanation) {
        return "Please say what mental diagnosis you have.";
      }
      if (data.mental_limitations === "Yes" && !data.has_care_provider) {
        return "Please say whether you have a therapist or doctor.";
      }
      if (
        data.has_care_provider === "Yes" &&
        (!data.care_provider_name.trim() ||
          !data.care_provider_phone.trim() ||
          !data.care_provider_address.trim())
      ) {
        return "Please share your therapist or doctor's name, phone number, and address.";
      }
      if (data.medical_prescriptions === "Yes" && !data.medical_explanation) {
        return "Please explain your medical prescriptions/diagnosis.";
      }
      const diagnosisError = listedDiagnosisError(data.listed_diagnoses);
      if (diagnosisError) return diagnosisError;
      const otherDiagnosisError = otherDiagnosisDetailError(data.listed_diagnoses, data.listed_diagnoses_other);
      if (otherDiagnosisError) return otherDiagnosisError;
    }
    if (step === 4) {
      if (!data.crime_conviction) return "Please answer the conviction question.";
      if (data.crime_conviction === "Yes" && !data.crime_explanation) {
        return "Please explain the conviction.";
      }
      if (!data.substance_abuse_history) return "Please answer the drug or alcohol abuse question.";
      if (data.substance_abuse_history === "Yes" && !data.substance_abuse_explanation) {
        return "Please explain the drug or alcohol abuse history.";
      }
      if (
        data.substance_abuse_history === "Yes" &&
        data.sober_length !== "Less than 2 years" &&
        data.sober_length !== "Over 2 years"
      ) {
        return "Please say how long you have been sober.";
      }
      if (data.on_probation !== "Yes" && data.on_probation !== "No") {
        return "Please answer the probation question.";
      }
      if (data.on_probation === "Yes") {
        const years = Number(data.probation_years);
        if (!data.probation_years.trim() || !Number.isFinite(years) || years < 0 || years > 40) {
          return "Please say how many years of probation are remaining.";
        }
      }
    }
    if (step === 5) {
      if (
        !data.drug_free_commitment ||
        !data.value_understanding ||
        !data.home_not_short_term ||
        !data.roommate_commitment
      ) {
        return "Please complete all commitment questions.";
      }
      if (data.change_six_months.trim().length < 8) {
        return "Please answer what you want to change in the next 6 months.";
      }
      if (!data.recovery_partner_name.trim() || !data.recovery_partner_phone.trim() || !data.recovery_partner_email.trim()) {
        return "Please share their name, phone number, and email.";
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.recovery_partner_email.trim())) {
        return "Enter a valid email for the person you may want to do this with.";
      }
      if (data.recovery_partner_phone.replace(/\D/g, "").length < 7) {
        return "Enter a phone number for the person you may want to do this with.";
      }
      if (data.first_seven_days.trim().length < 8) {
        return "Please answer what you will do in your first 7 days.";
      }
      if (data.willing_goals !== "Yes" && data.willing_goals !== "No") {
        return "Please answer whether you will set goals and check in.";
      }
    }
    return null;
  }

  async function handleContinue(e: FormEvent) {
    e.preventDefault();
    setError("");
    const validationError = validateStep();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    setStatus("submitting");
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => formData.set(key, value));

    const result = await submitApplication(formData);
    if (result.ok) {
      const lead = {
        email: data.email,
        phone: data.phone,
        firstName: data.first_name,
        lastName: data.last_name,
      };
      trackGoogleAdsContactConversion(lead);
      trackApplicationSubmitted(lead);
      trackMetaSubmitApplication();
      setStatus("success");
    } else {
      setStatus("error");
      setError(result.error || "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <OnboardingShell title="Application received" subtitle="You're all set" step={STEPS.length - 1} totalSteps={STEPS.length}>
        <div className="confirm-box show" style={{ display: "block" }}>
          <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8">
            <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
            <path d="M22 4L12 14.01l-3-3" />
          </svg>
          <h4>Thank you</h4>
          <p>
            Our team will follow up shortly. For anything urgent, call (404) 731-2371.
          </p>
          <Link href="/#apply-options" className="btn btn-primary" style={{ marginTop: 20 }}>
            Back to site
          </Link>
        </div>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      title={STEPS[step]}
      subtitle="Apply for yourself"
      step={step}
      totalSteps={STEPS.length}
    >
      <form noValidate onSubmit={handleContinue}>
        {step === 0 && (
          <>
            <label className={`ack-check${error && !ack ? " ack-check--missing" : ""}`}>
              <input
                type="checkbox"
                checked={ack}
                onChange={(event) => {
                  setAck(event.target.checked);
                  if (event.target.checked) setError("");
                }}
                aria-required="true"
              />
              <span>
                <strong>I acknowledge</strong> that {acknowledgementCopy(copy("apply.ack"))}
              </span>
            </label>
            <div className="field-row">
              <div className="field">
                <label htmlFor="first_name">{copy("apply.first_name")}</label>
                <input
                  id="first_name"
                  required
                  value={data.first_name}
                  onChange={(e) => setField("first_name", e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="last_name">{copy("apply.last_name")}</label>
                <input
                  id="last_name"
                  required
                  value={data.last_name}
                  onChange={(e) => setField("last_name", e.target.value)}
                />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="phone">{copy("apply.phone")}</label>
                <input
                  id="phone"
                  type="tel"
                  required
                  value={data.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="email">{copy("apply.email")}</label>
                <input
                  id="email"
                  type="text"
                  required
                  value={data.email}
                  onChange={(e) => setField("email", e.target.value)}
                />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="date_of_birth">{copy("apply.dob")}</label>
                <input
                  id="date_of_birth"
                  type="date"
                  required
                  value={data.date_of_birth}
                  onChange={(e) => setField("date_of_birth", e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="gender">{copy("apply.gender")}</label>
                <select
                  id="gender"
                  required
                  value={data.gender}
                  onChange={(e) => setField("gender", e.target.value)}
                >
                  <option value="">Select one</option>
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
                <p className="male-only-note">{copy("apply.male_only")}</p>
              </div>
            </div>
            {data.gender === "Female" ? (
              <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
                <p>{copy("apply.not_fit")}</p>
              </div>
            ) : null}
          </>
        )}

        {step === 1 && (
          <>
            <div className="field">
              <label htmlFor="how_heard">{copy("apply.how_heard")}</label>
              <select
                id="how_heard"
                required
                value={data.how_heard}
                onChange={(e) => {
                  setField("how_heard", e.target.value);
                  if (e.target.value !== "Other") setField("how_heard_other", "");
                }}
              >
                <option value="">Select one</option>
                {HOW_HEARD_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            {data.how_heard === "Other" && (
              <div className="field">
                <label htmlFor="how_heard_other">{copy("apply.how_heard_other")}</label>
                <input
                  id="how_heard_other"
                  required
                  placeholder="e.g. flyer, church, TikTok"
                  value={data.how_heard_other}
                  onChange={(e) => setField("how_heard_other", e.target.value)}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="promo_code">{copy("apply.promo")}</label>
              <input
                id="promo_code"
                value={data.promo_code}
                onChange={(e) => setField("promo_code", e.target.value)}
                placeholder="From an event, flyer or ad"
              />
            </div>
            <div className="field">
              <label htmlFor="referring_party_info">{copy("apply.referral")}</label>
              <textarea
                id="referring_party_info"
                rows={3}
                required
                value={data.referring_party_info}
                onChange={(e) => setField("referring_party_info", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="situation_explanation">{copy("apply.situation")}</label>
              <textarea
                id="situation_explanation"
                rows={4}
                required
                value={data.situation_explanation}
                onChange={(e) => setField("situation_explanation", e.target.value)}
              />
            </div>
            <RadioGroup
              name="benefit_type"
              label={copy("apply.income_type")}
              options={BENEFIT_OPTIONS}
              value={data.benefit_type}
              onChange={(v) => {
                setField("benefit_type", v);
                if (v !== "Other") setField("income_source", "");
                if (!["SSI", "SSDI", "Social Security", "Job"].includes(v)) setField("medicare_medicaid", "");
                if (v !== "Job") setField("work_insurance", "");
              }}
            />
            {data.benefit_type === "Other" && (
              <div className="field">
                <label htmlFor="income_source">{copy("apply.income_other")}</label>
                <input
                  id="income_source"
                  required
                  value={data.income_source}
                  onChange={(e) => setField("income_source", e.target.value)}
                />
              </div>
            )}
            <div className="field">
              <label htmlFor="monthly_benefit_amount">{copy("apply.monthly")}</label>
              <input
                id="monthly_benefit_amount"
                required
                placeholder="e.g. $943"
                value={data.monthly_benefit_amount}
                onChange={(e) => setField("monthly_benefit_amount", e.target.value)}
              />
            </div>
            <div className="field">
              <label>{copy("apply.pay_days")}</label>
              <p className="field-hint">{copy("apply.pay_days_hint")}</p>
              <div className="pay-day-grid">
                {MONTH_DAYS.map((day) => {
                  const selected = payDaysFromValue(data.pay_days).includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      className={selected ? "pay-day is-on" : "pay-day"}
                      aria-pressed={selected}
                      onClick={() => {
                        const current = payDaysFromValue(data.pay_days);
                        const next = selected
                          ? current.filter((item) => item !== day)
                          : [...current, day].sort((left, right) => left - right);
                        setField("pay_days", next.join(","));
                      }}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
            {["SSI", "SSDI", "Social Security", "Job"].includes(data.benefit_type) && (
              <RadioGroup
                name="medicare_medicaid"
                label={copy("apply.medicare")}
                options={YES_NO}
                value={data.medicare_medicaid}
                onChange={(v) => setField("medicare_medicaid", v)}
              />
            )}
            {data.benefit_type === "Job" && (
              <div className="field">
                <label htmlFor="work_insurance">{copy("apply.work_insurance")}</label>
                <p className="field-hint">If you have more than one, list them.</p>
                <input
                  id="work_insurance"
                  required
                  value={data.work_insurance}
                  onChange={(e) => setField("work_insurance", e.target.value)}
                />
              </div>
            )}
            <RadioGroup
              name="move_timeline"
              label={copy("apply.move_timeline")}
              options={MOVE_TIMELINE_OPTIONS}
              value={data.move_timeline}
              onChange={(v) => setField("move_timeline", v)}
            />
          </>
        )}

        {step === 2 && (
          <>
            <div className="field">
              <label htmlFor="former_address">{copy("apply.former_address")}</label>
              <textarea
                id="former_address"
                rows={2}
                required
                value={data.former_address}
                onChange={(e) => setField("former_address", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="former_contact">{copy("apply.former_contact")}</label>
              <input
                id="former_contact"
                required
                value={data.former_contact}
                onChange={(e) => setField("former_contact", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="living_with_others">{copy("apply.household")}</label>
              <select
                id="living_with_others"
                required
                value={data.living_with_others}
                onChange={(e) => {
                  const value = e.target.value;
                  setData((prev) => ({
                    ...prev,
                    living_with_others: value,
                    dependents_kind: value === APPLYING_WITH_DEPENDANTS ? prev.dependents_kind : "",
                    dependent_name: value === APPLYING_WITH_DEPENDANTS ? prev.dependent_name : "",
                    dependent_income:
                      value === APPLYING_WITH_DEPENDANTS ? prev.dependent_income : "",
                    spouse_live_separately:
                      value === APPLYING_WITH_SPOUSE ? prev.spouse_live_separately : "",
                  }));
                }}
              >
                <option value="">Select one</option>
                {APPLYING_FOR_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            {data.living_with_others && !isAllowedHousehold(data.living_with_others) ? (
              <div className="field onboarding-callout" style={{ borderColor: "var(--gold)" }}>
                <p>{copy("apply.not_fit")}</p>
              </div>
            ) : null}
          </>
        )}

        {step === 3 && (
          <>
            <YesNoExplain
              name="mobility_limitations"
              label={copy("apply.mobility")}
              value={data.mobility_limitations}
              explainValue={data.mobility_explanation}
              onChange={(v) => setField("mobility_limitations", v)}
              onExplainChange={(v) => setField("mobility_explanation", v)}
            />
            <YesNoExplain
              name="mental_limitations"
              label={copy("apply.mental")}
              explainLabel={copy("apply.mental_explain")}
              value={data.mental_limitations}
              explainValue={data.mental_explanation}
              onChange={(v) => {
                setField("mental_limitations", v);
                if (v !== "Yes") {
                  setField("has_care_provider", "");
                  setField("care_provider_name", "");
                  setField("care_provider_phone", "");
                  setField("care_provider_address", "");
                }
              }}
              onExplainChange={(v) => setField("mental_explanation", v)}
            />
            {data.mental_limitations === "Yes" && (
              <>
                <RadioGroup
                  name="has_care_provider"
                  label={copy("apply.care_provider")}
                  options={YES_NO}
                  value={data.has_care_provider}
                  onChange={(v) => {
                    setField("has_care_provider", v);
                    if (v !== "Yes") {
                      setField("care_provider_name", "");
                      setField("care_provider_phone", "");
                      setField("care_provider_address", "");
                    }
                  }}
                />
                {data.has_care_provider === "Yes" && (
                  <>
                    <div className="field">
                      <label htmlFor="care_provider_name">{copy("apply.care_name")}</label>
                      <input
                        id="care_provider_name"
                        required
                        value={data.care_provider_name}
                        onChange={(e) => setField("care_provider_name", e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="care_provider_phone">{copy("apply.care_phone")}</label>
                      <input
                        id="care_provider_phone"
                        type="tel"
                        required
                        value={data.care_provider_phone}
                        onChange={(e) => setField("care_provider_phone", e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="care_provider_address">{copy("apply.care_address")}</label>
                      <textarea
                        id="care_provider_address"
                        rows={2}
                        required
                        value={data.care_provider_address}
                        onChange={(e) => setField("care_provider_address", e.target.value)}
                      />
                    </div>
                  </>
                )}
              </>
            )}
            <DiagnosisChecklist
              value={data.listed_diagnoses}
              otherDetail={data.listed_diagnoses_other}
              onOtherDetailChange={(value) => {
                setError("");
                setField("listed_diagnoses_other", value);
              }}
              onChange={(value) => setField("listed_diagnoses", value)}
            />
            <RadioGroup
              name="medications_independent"
              label={copy("apply.medications")}
              options={YES_NO}
              value={data.medications_independent}
              onChange={(v) => setField("medications_independent", v)}
            />
            <YesNoExplain
              name="medical_prescriptions"
              label={copy("apply.prescriptions")}
              value={data.medical_prescriptions}
              explainValue={data.medical_explanation}
              onChange={(v) => setField("medical_prescriptions", v)}
              onExplainChange={(v) => setField("medical_explanation", v)}
            />
            <RadioGroup
              name="memory_loss"
              label={copy("apply.memory")}
              options={YES_NO}
              value={data.memory_loss}
              onChange={(v) => setField("memory_loss", v)}
            />
          </>
        )}

        {step === 4 && (
          <>
            <YesNoExplain
              name="crime_conviction"
              label={copy("apply.crime")}
              value={data.crime_conviction}
              explainValue={data.crime_explanation}
              onChange={(v) => setField("crime_conviction", v)}
              onExplainChange={(v) => setField("crime_explanation", v)}
            />
            <RadioGroup
              name="on_probation"
              label={copy("apply.probation")}
              options={YES_NO}
              value={data.on_probation}
              onChange={(v) => {
                setField("on_probation", v);
                if (v !== "Yes") setField("probation_years", "");
              }}
            />
            {data.on_probation === "Yes" && (
              <div className="field">
                <label htmlFor="probation_years">{copy("apply.probation_years")}</label>
                <input
                  id="probation_years"
                  inputMode="decimal"
                  required
                  value={data.probation_years}
                  onChange={(e) => setField("probation_years", e.target.value)}
                />
              </div>
            )}
            <YesNoExplain
              name="substance_abuse_history"
              label={copy("apply.substance")}
              value={data.substance_abuse_history}
              explainValue={data.substance_abuse_explanation}
              onChange={(v) => {
                setField("substance_abuse_history", v);
                if (v !== "Yes") setField("sober_length", "");
              }}
              onExplainChange={(v) => setField("substance_abuse_explanation", v)}
            />
            {data.substance_abuse_history === "Yes" && (
              <div className="field">
                <label htmlFor="sober_length">{copy("apply.sober_length")}</label>
                <select
                  id="sober_length"
                  required
                  value={data.sober_length}
                  onChange={(e) => setField("sober_length", e.target.value)}
                >
                  <option value="">Select one</option>
                  <option value="Less than 2 years">Less than 2 years</option>
                  <option value="Over 2 years">Over 2 years</option>
                </select>
              </div>
            )}
          </>
        )}

        {step === 5 && (
          <>
            <RadioGroup
              name="drug_free_commitment"
              label={copy("apply.drug_free")}
              options={YES_NO}
              value={data.drug_free_commitment}
              onChange={(v) => setField("drug_free_commitment", v)}
            />
            <div className="field">
              <label htmlFor="recovery_partner_name">{copy("apply.recovery")}</label>
              <input
                id="recovery_partner_name"
                required
                maxLength={120}
                placeholder="Name"
                autoComplete="off"
                value={data.recovery_partner_name}
                onChange={(e) => setField("recovery_partner_name", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="recovery_partner_phone">Phone number</label>
              <input
                id="recovery_partner_phone"
                type="tel"
                required
                maxLength={40}
                placeholder="Phone number"
                autoComplete="off"
                value={data.recovery_partner_phone}
                onChange={(e) => setField("recovery_partner_phone", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="recovery_partner_email">Email</label>
              <input
                id="recovery_partner_email"
                type="email"
                required
                maxLength={120}
                placeholder="Email"
                autoComplete="off"
                value={data.recovery_partner_email}
                onChange={(e) => setField("recovery_partner_email", e.target.value)}
              />
            </div>
            <RadioGroup
              name="value_understanding"
              label={copy("apply.value")}
              options={YES_NO}
              value={data.value_understanding}
              onChange={(v) => setField("value_understanding", v)}
            />
            <RadioGroup
              name="home_not_short_term"
              label={copy("apply.home")}
              options={YES_NO}
              value={data.home_not_short_term}
              onChange={(v) => setField("home_not_short_term", v)}
            />
            <div className="field onboarding-callout roommate-privacy">
              {copy("apply.roommate_intro")
                .split("\n")
                .filter((line) => line.trim())
                .map((line) =>
                  line.trim().startsWith("- ") ? (
                    <p key={line}>{line.trim().slice(2)}</p>
                  ) : (
                    <p key={line}>{line}</p>
                  )
                )}
            </div>
            <RadioGroup
              name="roommate_commitment"
              label={copy("apply.roommate")}
              options={ROOMMATE_OPTIONS}
              value={data.roommate_commitment}
              onChange={(v) => setField("roommate_commitment", v)}
            />
            <div className="field">
              <label htmlFor="change_six_months">{copy("apply.change")}</label>
              <textarea
                id="change_six_months"
                rows={4}
                required
                maxLength={800}
                value={data.change_six_months}
                onChange={(e) => setField("change_six_months", e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="first_seven_days">{copy("apply.first_week")}</label>
              <textarea
                id="first_seven_days"
                rows={4}
                required
                maxLength={800}
                value={data.first_seven_days}
                onChange={(e) => setField("first_seven_days", e.target.value)}
              />
            </div>
            <RadioGroup
              name="willing_goals"
              label="NCL residents set goals and check in the app. Are you willing to do that?"
              options={YES_NO}
              value={data.willing_goals}
              onChange={(v) => setField("willing_goals", v)}
            />
          </>
        )}

        {step === 6 && (
          <>
            <div className="field">
              <label htmlFor="emergency_contact">
                Emergency contact (optional — type N/A if you do not have one)
              </label>
              <textarea
                id="emergency_contact"
                rows={3}
                placeholder="Name, phone, relationship — or N/A"
                value={data.emergency_contact}
                onChange={(e) => setField("emergency_contact", e.target.value)}
              />
            </div>
            <p className="form-note">
              Almost done. Submit your application and our team will follow up within a few hours
              during business hours. We use this information to review housing fit as described in
              our <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </>
        )}

        {error && (
          <p className="form-note" style={{ color: "#C0392B" }}>
            {error}
          </p>
        )}

        <NavButtons
          showBack={step > 0}
          showNext={!notAFit}
          onBack={() => {
            setError("");
            setStep((s) => s - 1);
          }}
          nextLabel={step === STEPS.length - 1 ? "Submit Application" : "Continue"}
          submitting={status === "submitting"}
        />
      </form>
    </OnboardingShell>
  );
}
