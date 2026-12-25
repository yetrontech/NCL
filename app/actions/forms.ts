"use server";

import { createClient } from "@supabase/supabase-js";
import { scoreApplication, scoreReferral } from "@/lib/favorability-score";
import { notifyAssignedManagerVisit, notifyNewSubmission } from "@/lib/notify";
import {
  APPLYING_FOR_OPTIONS,
  APPLYING_WITH_DEPENDANTS,
  APPLYING_WITH_SPOUSE,
  DEPENDENTS_ADULTS,
  DEPENDENTS_UNDERAGE,
  DEPENDENTS_WORKING,
  YES_NO,
} from "@/lib/residency-fields";
import { ensureReviewTask } from "@/lib/staff-tasks";
import { DIAGNOSIS_OTHER, listedDiagnosesFromRaw, withOtherDiagnosisNote } from "@/lib/listed-diagnoses";
import { isAllowedHousehold } from "@/lib/quick-eval";
import { limitPublicAction, rateLimitMessage } from "@/lib/request-guards";

const FORM_RATE = { limit: 8, windowMs: 60 * 60 * 1000 } as const;

async function guardFormSubmit(
  action: string,
  email?: string | null
): Promise<{ ok: false; error: string } | null> {
  const limited = await limitPublicAction(action, { ...FORM_RATE, email });
  if (!limited.ok) {
    return { ok: false, error: rateLimitMessage(limited.retryAfterSec) };
  }
  return null;
}

function isAllowed(value: string, options: readonly string[]) {
  return options.includes(value);
}

export type FormActionResult =
  | { ok: true; id?: string; houseName?: string }
  | { ok: false; error: string };

function newRowId(): string {
  return crypto.randomUUID();
}

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  return createClient(url, anonKey);
}

function text(formData: FormData, key: string, max = 2000): string {
  const value = formData.get(key);
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed.slice(0, max);
}

function answer(value: string | null | undefined): string {
  const trimmed = (value || "").trim();
  return trimmed || "—";
}

function requireYesExplain(
  answer: string,
  explanation: string,
  label: string
): string | null {
  if (answer === "Yes" && !explanation) {
    return `Please explain for: ${label}`;
  }
  return null;
}

function goalFields(formData: FormData) {
  const onProbation = text(formData, "on_probation");
  return {
    on_probation: onProbation,
    probation_years: onProbation === "Yes" ? text(formData, "probation_years", 20) : "",
    change_six_months: text(formData, "change_six_months", 800),
    first_seven_days: text(formData, "first_seven_days", 800),
    willing_goals: text(formData, "willing_goals"),
  };
}

function goalError(fields: ReturnType<typeof goalFields>): string | null {
  if (fields.on_probation !== "Yes" && fields.on_probation !== "No") {
    return "Please answer the probation question.";
  }
  if (fields.on_probation === "Yes") {
    const years = Number(fields.probation_years);
    if (!fields.probation_years || !Number.isFinite(years) || years < 0 || years > 40) {
      return "Please say how many years of probation are remaining.";
    }
  }
  if (fields.change_six_months.trim().length < 8) {
    return "Please answer what you want to change in the next 6 months.";
  }
  if (fields.first_seven_days.trim().length < 8) {
    return "Please answer what you will do in the first 7 days.";
  }
  if (fields.willing_goals !== "Yes" && fields.willing_goals !== "No") {
    return "Please answer whether you will set goals and check in.";
  }
  return null;
}

function storedBenefitType(benefitType: string, incomeSource: string): string {
  return benefitType === "Other" && incomeSource
    ? `Other — ${incomeSource}`
    : benefitType;
}

const MEDICARE_BENEFITS = ["SSI", "SSDI", "Social Security", "Job"];

function intakeFollowUp(formData: FormData, benefitType: string) {
  const mental = text(formData, "mental_limitations");
  const has_care_provider = mental === "Yes" ? text(formData, "has_care_provider") : "";
  const asksMedicare = MEDICARE_BENEFITS.includes(benefitType);
  const provider = has_care_provider === "Yes";
  return {
    former_address: text(formData, "former_address", 400),
    former_contact: text(formData, "former_contact", 200),
    promo_code: text(formData, "promo_code", 40).replace(/[^A-Za-z0-9 _-]/g, ""),
    has_care_provider,
    care_provider_name: provider ? text(formData, "care_provider_name", 120) : "",
    care_provider_phone: provider ? text(formData, "care_provider_phone", 40) : "",
    care_provider_address: provider ? text(formData, "care_provider_address", 400) : "",
    medicare_medicaid: asksMedicare ? text(formData, "medicare_medicaid", 16) : "",
    work_insurance: benefitType === "Job" ? text(formData, "work_insurance", 240) : "",
  };
}

function intakeFollowUpError(
  fields: ReturnType<typeof intakeFollowUp>,
  benefitType: string,
  mentalLimitations: string
): string | null {
  if (!fields.former_address || !fields.former_contact) {
    return "Please share the most recent address and a contact there.";
  }
  if (mentalLimitations === "Yes" && !isAllowed(fields.has_care_provider, YES_NO)) {
    return "Please say whether there is a therapist or doctor.";
  }
  if (
    fields.has_care_provider === "Yes" &&
    (!fields.care_provider_name || !fields.care_provider_phone || !fields.care_provider_address)
  ) {
    return "Please share the therapist or doctor's name, phone number, and address.";
  }
  if (MEDICARE_BENEFITS.includes(benefitType) && !isAllowed(fields.medicare_medicaid, YES_NO)) {
    return "Please answer the Medicare or Medicaid question.";
  }
  if (benefitType === "Job" && !fields.work_insurance.trim()) {
    return "Please tell us what work insurance is being received.";
  }
  return null;
}

function intakeFollowUpDetails(fields: ReturnType<typeof intakeFollowUp>) {
  return {
    "Most recent address": fields.former_address,
    "Contact at that address": fields.former_contact,
    "Promo code": fields.promo_code ? answer(fields.promo_code) : undefined,
    "Do you have a therapist or doctor?": fields.has_care_provider || undefined,
    "Therapist or doctor name": fields.care_provider_name
      ? answer(fields.care_provider_name)
      : undefined,
    "Therapist or doctor phone": fields.care_provider_phone
      ? answer(fields.care_provider_phone)
      : undefined,
    "Therapist or doctor address": fields.care_provider_address
      ? answer(fields.care_provider_address)
      : undefined,
    "Do you have Medicare or Medicaid?": fields.medicare_medicaid || undefined,
    "What work insurance are you receiving?": fields.work_insurance || undefined,
  };
}

function storedHowHeard(howHeard: string, howHeardOther: string): string {
  return howHeard === "Other" && howHeardOther
    ? `Other — ${howHeardOther}`
    : howHeard;
}

function payDaysFromForm(formData: FormData): number[] {
  const raw = text(formData, "pay_days", 120);
  return [
    ...new Set(
      raw
        .split(/[,\s]+/)
        .map((part) => Number(part))
        .filter((day) => Number.isInteger(day) && day >= 1 && day <= 31)
    ),
  ].sort((left, right) => left - right);
}

function formatPayDays(days: number[]): string {
  return days.join(", ");
}

function listedDiagnosesFromForm(formData: FormData): string[] {
  return listedDiagnosesFromRaw(text(formData, "listed_diagnoses", 4000));
}

function applicationDiagnoses(formData: FormData): { labels: string[]; error: string | null } {
  const labels = listedDiagnosesFromForm(formData);
  const note = text(formData, "listed_diagnoses_other", 200);
  if (labels.includes(DIAGNOSIS_OTHER) && !note) {
    return { labels, error: "Type the other psychotic disorder." };
  }
  return { labels: withOtherDiagnosisNote(labels, note), error: null };
}

export async function submitApplication(formData: FormData): Promise<FormActionResult> {
  const blocked = await guardFormSubmit("application", text(formData, "email"));
  if (blocked) return blocked;

  const income_source = text(formData, "income_source");
  const how_heard_other = text(formData, "how_heard_other");
  const followUp = intakeFollowUp(formData, text(formData, "benefit_type"));
  const diagnoses = applicationDiagnoses(formData);
  if (diagnoses.error) return { ok: false, error: diagnoses.error };
  const payload = {
    first_name: text(formData, "first_name"),
    last_name: text(formData, "last_name"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
    gender: text(formData, "gender"),
    date_of_birth: text(formData, "date_of_birth"),
    benefit_type: text(formData, "benefit_type"),
    situation_explanation: text(formData, "situation_explanation"),
    mobility_limitations: text(formData, "mobility_limitations"),
    mobility_explanation: text(formData, "mobility_explanation"),
    mental_limitations: text(formData, "mental_limitations"),
    mental_explanation: text(formData, "mental_explanation"),
    medications_independent: text(formData, "medications_independent"),
    crime_conviction: text(formData, "crime_conviction"),
    crime_explanation: text(formData, "crime_explanation"),
    substance_abuse_history: text(formData, "substance_abuse_history"),
    substance_abuse_explanation: text(formData, "substance_abuse_explanation"),
    sober_length:
      text(formData, "substance_abuse_history") === "Yes" ? text(formData, "sober_length") : "",
    monthly_benefit_amount: text(formData, "monthly_benefit_amount"),
    pay_days: payDaysFromForm(formData),
    medical_prescriptions: text(formData, "medical_prescriptions"),
    medical_explanation: text(formData, "medical_explanation"),
    drug_free_commitment: text(formData, "drug_free_commitment"),
    value_understanding: text(formData, "value_understanding"),
    living_with_others: text(formData, "living_with_others"),
    dependents_kind: text(formData, "dependents_kind"),
    dependent_name: text(formData, "dependent_name"),
    dependent_income: text(formData, "dependent_income"),
    spouse_live_separately: text(formData, "spouse_live_separately"),
    memory_loss: text(formData, "memory_loss"),
    home_not_short_term: text(formData, "home_not_short_term"),
    roommate_commitment: text(formData, "roommate_commitment"),
    ...goalFields(formData),
    referring_party_info: text(formData, "referring_party_info"),
    how_heard: text(formData, "how_heard"),
    move_timeline: text(formData, "move_timeline"),
    emergency_contact: text(formData, "emergency_contact"),
    recovery_partner_name: text(formData, "recovery_partner_name", 120),
    recovery_partner_phone: text(formData, "recovery_partner_phone", 40),
    recovery_partner_email: text(formData, "recovery_partner_email", 120).toLowerCase(),
    listed_diagnoses: diagnoses.labels,
    ...followUp,
  };

  const required: (keyof typeof payload)[] = [
    "first_name",
    "last_name",
    "phone",
    "email",
    "gender",
    "date_of_birth",
    "benefit_type",
    "situation_explanation",
    "mobility_limitations",
    "mental_limitations",
    "medications_independent",
    "crime_conviction",
    "on_probation",
    "change_six_months",
    "first_seven_days",
    "willing_goals",
    "substance_abuse_history",
    "monthly_benefit_amount",
    "medical_prescriptions",
    "memory_loss",
    "drug_free_commitment",
    "value_understanding",
    "living_with_others",
    "home_not_short_term",
    "roommate_commitment",
    "referring_party_info",
    "how_heard",
    "move_timeline",
    "recovery_partner_name",
    "recovery_partner_phone",
    "recovery_partner_email",
  ];

  if (required.some((key) => !payload[key])) {
    return { ok: false, error: "Please fill in all required fields." };
  }

  if (payload.benefit_type === "Other" && !income_source) {
    return { ok: false, error: "Please tell us how you are receiving income." };
  }

  if (payload.pay_days.length === 0) {
    return { ok: false, error: "Please tell us which days of the month you get paid." };
  }

  if (payload.listed_diagnoses.length === 0) {
    return { ok: false, error: "Please select any diagnoses that apply, or None of these." };
  }

  if (payload.how_heard === "Other" && !how_heard_other) {
    return { ok: false, error: "Please tell us how you heard about us." };
  }

  if (!isAllowed(payload.living_with_others, APPLYING_FOR_OPTIONS)) {
    return { ok: false, error: "Please select who you are applying for." };
  }

  if (payload.gender === "Female" || !isAllowedHousehold(payload.living_with_others)) {
    return { ok: false, error: "Unfortunately we aren't the best fit for you." };
  }

  if (!isAllowed(payload.memory_loss, YES_NO)) {
    return { ok: false, error: "Please answer the memory loss question." };
  }

  const applyingWithDependants = payload.living_with_others === APPLYING_WITH_DEPENDANTS;
  if (applyingWithDependants) {
    if (payload.dependents_kind === DEPENDENTS_UNDERAGE) {
      return {
        ok: false,
        error: "Unfortunately we aren't the best fit for households with underage dependents.",
      };
    }
    if (
      payload.dependents_kind !== DEPENDENTS_ADULTS &&
      payload.dependents_kind !== DEPENDENTS_WORKING
    ) {
      return {
        ok: false,
        error: "Please tell us whether the dependants are adults on a fixed income, working adults, or underage.",
      };
    }
    if (
      payload.dependents_kind === DEPENDENTS_ADULTS &&
      (!payload.dependent_name || !payload.dependent_income)
    ) {
      return {
        ok: false,
        error: "Please share the adult dependant's name and how much they receive.",
      };
    }
  }

  const applyingWithSpouse = payload.living_with_others === APPLYING_WITH_SPOUSE;
  if (applyingWithSpouse) {
    if (payload.spouse_live_separately === "No") {
      return { ok: false, error: "Unfortunately we aren't the best fit for you." };
    }
    if (payload.spouse_live_separately !== "Yes") {
      return {
        ok: false,
        error: "Please answer whether you are willing to live separately from your spouse.",
      };
    }
  }

  const explainError =
    requireYesExplain(payload.mobility_limitations, payload.mobility_explanation, "mobility issues") ||
    requireYesExplain(payload.mental_limitations, payload.mental_explanation, "mental diagnosis") ||
    requireYesExplain(payload.crime_conviction, payload.crime_explanation, "crime conviction") ||
    requireYesExplain(
      payload.substance_abuse_history,
      payload.substance_abuse_explanation,
      "drug or alcohol abuse history"
    ) ||
    requireYesExplain(payload.medical_prescriptions, payload.medical_explanation, "medical prescriptions");

  if (explainError) return { ok: false, error: explainError };

  const goals = goalError(payload);
  if (goals) return { ok: false, error: goals };

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.recovery_partner_email)) {
    return { ok: false, error: "Enter a valid email for the person you may want to do this with." };
  }
  if (payload.recovery_partner_phone.replace(/\D/g, "").length < 7) {
    return { ok: false, error: "Enter a phone number for the person you may want to do this with." };
  }

  if (
    payload.substance_abuse_history === "Yes" &&
    payload.sober_length !== "Less than 2 years" &&
    payload.sober_length !== "Over 2 years"
  ) {
    return { ok: false, error: "Please say how long you have been sober." };
  }

  const followError = intakeFollowUpError(followUp, payload.benefit_type, payload.mental_limitations);
  if (followError) return { ok: false, error: followError };

  const favorability = scoreApplication(payload);
  const benefit_type = storedBenefitType(payload.benefit_type, income_source);
  const how_heard = storedHowHeard(payload.how_heard, how_heard_other);

  try {
    const rowId = newRowId();
    const { error } = await getServerSupabase().from("applications").insert({
      id: rowId,
      ...payload,
      benefit_type,
      how_heard,
      mobility_explanation: payload.mobility_explanation || null,
      mental_explanation: payload.mental_explanation || null,
      crime_explanation: payload.crime_explanation || null,
      substance_abuse_explanation: payload.substance_abuse_explanation || null,
      sober_length: payload.sober_length || null,
      medical_explanation: payload.medical_explanation || null,
      emergency_contact: payload.emergency_contact || null,
      dependents_kind: applyingWithDependants ? payload.dependents_kind : null,
      dependent_name:
        applyingWithDependants && payload.dependents_kind === DEPENDENTS_ADULTS
          ? payload.dependent_name
          : null,
      dependent_income:
        applyingWithDependants && payload.dependents_kind === DEPENDENTS_ADULTS
          ? payload.dependent_income
          : null,
      spouse_live_separately: applyingWithSpouse ? "Yes" : null,
      favorability_score: favorability.score,
      favorability_max_score: favorability.max_score,
      favorability_percent: favorability.percent,
      favorability_label: favorability.label,
    });

    if (error) {
      console.error("Application submission failed:", error);
      return { ok: false, error: error.message };
    }

    await ensureReviewTask("application", rowId);
    await notifyNewSubmission({
      kind: "application",
      rowId,
      summary: `${payload.first_name} ${payload.last_name} (${favorability.display})`,
      userEmail: payload.email,
      userName: payload.first_name,
      details: {
        "Favorability score": `${favorability.display} — ${favorability.label}`,
        "First name": payload.first_name,
        "Last name": payload.last_name,
        "Phone number": payload.phone,
        "Email address": payload.email,
        "Date of birth": payload.date_of_birth,
        Gender: payload.gender,
        "Income Type": benefit_type,
        "How are you receiving income?":
          payload.benefit_type === "Other" ? income_source : undefined,
        "How much are you receiving from your Income monthly?":
          payload.monthly_benefit_amount,
        "Which days of the month do you get paid?": formatPayDays(payload.pay_days),
        "How soon are you looking to move into one of our homes?":
          payload.move_timeline,
        "How did you hear about us?": how_heard,
        "Please give us a quick explanation of your current situation":
          payload.situation_explanation,
        "Are you applying for yourself only, or will others be living with you?":
          payload.living_with_others,
        "Are you willing to live separately from your spouse?": applyingWithSpouse
          ? "Yes"
          : undefined,
        "Are the dependants adults on a fixed income, working adults or underage?": applyingWithDependants
          ? payload.dependents_kind
          : undefined,
        "Dependent's name":
          applyingWithDependants && payload.dependents_kind === DEPENDENTS_ADULTS
            ? payload.dependent_name
            : undefined,
        "How much do they receive?":
          applyingWithDependants && payload.dependents_kind === DEPENDENTS_ADULTS
            ? payload.dependent_income
            : undefined,
        "If this is a referral, please state the referring party, phone number, and organization":
          payload.referring_party_info,
        "Do you have any mobility issues?": payload.mobility_limitations,
        "Mobility limitations explanation": answer(payload.mobility_explanation),
        "Do you have a mental diagnosis?": payload.mental_limitations,
        "What mental diagnosis do you have? (Please list prescriptions as well)": answer(payload.mental_explanation),
        "Listed diagnoses": payload.listed_diagnoses.join(", "),
        "Do you manage medications independently?":
          payload.medications_independent,
        "Do you have any medical prescriptions/diagnosis?":
          payload.medical_prescriptions,
        "Medical prescriptions/diagnosis explanation": answer(
          payload.medical_explanation
        ),
        "Have you ever been diagnosed with memory loss, dementia, Alzheimer’s disease, or another condition that affects your memory or ability to remember things?":
          payload.memory_loss,
        "Have you been convicted of a crime within the past 7 years?":
          payload.crime_conviction,
        "Conviction explanation": answer(payload.crime_explanation),
        "Are you on probation?": payload.on_probation,
        "How many years of probation are remaining?":
          payload.on_probation === "Yes" ? answer(payload.probation_years) : undefined,
        "What is one thing you want to change in the next 6 months, and what is one step you've already taken toward it?":
          payload.change_six_months,
        "Who do you know that you may want to recover with? Name": payload.recovery_partner_name,
        "Who do you know that you may want to recover with? Phone": payload.recovery_partner_phone,
        "Who do you know that you may want to recover with? Email": payload.recovery_partner_email,
        "What will you do in your first 7 days at NCL to move toward that goal?":
          payload.first_seven_days,
        "NCL residents set goals and check in the app. Are you willing to do that?":
          payload.willing_goals,
        "Have you had a history of drug or alcohol abuse?":
          payload.substance_abuse_history,
        "Drug or alcohol abuse explanation": answer(payload.substance_abuse_explanation),
        "Can you commit to a drug- and alcohol-free home? Random drug testing is part of house rules.":
          payload.drug_free_commitment,
        "Do you understand that at just $26.60 a day, New Creation Living provides you a home with more value than any other housing solution/shelter? The average motel is $60 a night, which is $1,800 a month, not including all-inclusive options. Though homeless shelters are resourceful, they cost you safety, stability, and security. It is NOT a home. Are you willing to pay a flat bill $798 a month?":
          payload.value_understanding,
        "Do you understand that this is a home and not short-term housing?":
          payload.home_not_short_term,
        "Roommate-style housing commitment": payload.roommate_commitment,
        "Emergency contact": answer(payload.emergency_contact),
        ...intakeFollowUpDetails(followUp),
      },
    });

    return { ok: true };
  } catch (err) {
    console.error("Application submission failed:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Submission failed.",
    };
  }
}

export async function submitReferral(formData: FormData): Promise<FormActionResult> {
  const blocked = await guardFormSubmit("referral", text(formData, "email"));
  if (blocked) return blocked;

  const income_source = text(formData, "income_source");
  const how_heard_other = text(formData, "how_heard_other");
  const followUp = intakeFollowUp(formData, text(formData, "benefit_type"));
  const payload = {
    referrer_name: text(formData, "referrer_name"),
    referrer_role: text(formData, "referrer_role"),
    organization: text(formData, "organization"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
    referee_first_name: text(formData, "referee_first_name"),
    referee_last_name: text(formData, "referee_last_name"),
    referee_phone: text(formData, "referee_phone"),
    referee_email: text(formData, "referee_email"),
    gender: text(formData, "gender"),
    date_of_birth: text(formData, "date_of_birth"),
    benefit_type: text(formData, "benefit_type"),
    situation_explanation: text(formData, "situation_explanation"),
    mobility_limitations: text(formData, "mobility_limitations"),
    mobility_explanation: text(formData, "mobility_explanation"),
    mental_limitations: text(formData, "mental_limitations"),
    mental_explanation: text(formData, "mental_explanation"),
    medications_independent: text(formData, "medications_independent"),
    crime_conviction: text(formData, "crime_conviction"),
    crime_explanation: text(formData, "crime_explanation"),
    substance_abuse_history: text(formData, "substance_abuse_history"),
    substance_abuse_explanation: text(formData, "substance_abuse_explanation"),
    sober_length:
      text(formData, "substance_abuse_history") === "Yes" ? text(formData, "sober_length") : "",
    aggression_history: text(formData, "aggression_history"),
    elopement_risk: text(formData, "elopement_risk"),
    communal_living_interference: text(formData, "communal_living_interference"),
    monthly_benefit_amount: text(formData, "monthly_benefit_amount"),
    medical_prescriptions: text(formData, "medical_prescriptions"),
    medical_explanation: text(formData, "medical_explanation"),
    drug_free_commitment: text(formData, "drug_free_commitment"),
    value_understanding: text(formData, "value_understanding"),
    living_with_others: text(formData, "living_with_others"),
    home_not_short_term: text(formData, "home_not_short_term"),
    roommate_commitment: text(formData, "roommate_commitment"),
    ...goalFields(formData),
    how_heard: text(formData, "how_heard"),
    move_timeline: text(formData, "move_timeline"),
    emergency_contact: text(formData, "emergency_contact"),
    listed_diagnoses: listedDiagnosesFromForm(formData),
    ...followUp,
  };

  const required: (keyof typeof payload)[] = [
    "referrer_name",
    "referrer_role",
    "phone",
    "email",
    "referee_first_name",
    "referee_last_name",
    "gender",
    "date_of_birth",
    "benefit_type",
    "situation_explanation",
    "mobility_limitations",
    "mental_limitations",
    "medications_independent",
    "crime_conviction",
    "on_probation",
    "change_six_months",
    "first_seven_days",
    "willing_goals",
    "substance_abuse_history",
    "aggression_history",
    "elopement_risk",
    "communal_living_interference",
    "monthly_benefit_amount",
    "medical_prescriptions",
    "drug_free_commitment",
    "value_understanding",
    "living_with_others",
    "home_not_short_term",
    "roommate_commitment",
    "how_heard",
    "move_timeline",
  ];

  if (required.some((key) => !payload[key])) {
    return { ok: false, error: "Please fill in all required fields." };
  }

  if (payload.benefit_type === "Other" && !income_source) {
    return { ok: false, error: "Please tell us how the referee is receiving income." };
  }

  if (payload.how_heard === "Other" && !how_heard_other) {
    return { ok: false, error: "Please tell us how you heard about us." };
  }

  const explainError =
    requireYesExplain(payload.mobility_limitations, payload.mobility_explanation, "mobility issues") ||
    requireYesExplain(payload.mental_limitations, payload.mental_explanation, "mental diagnosis") ||
    requireYesExplain(payload.crime_conviction, payload.crime_explanation, "crime conviction") ||
    requireYesExplain(
      payload.substance_abuse_history,
      payload.substance_abuse_explanation,
      "drug or alcohol abuse history"
    ) ||
    requireYesExplain(payload.medical_prescriptions, payload.medical_explanation, "medical prescriptions");

  if (explainError) return { ok: false, error: explainError };

  const goals = goalError(payload);
  if (goals) return { ok: false, error: goals };

  if (
    payload.substance_abuse_history === "Yes" &&
    payload.sober_length !== "Less than 2 years" &&
    payload.sober_length !== "Over 2 years"
  ) {
    return { ok: false, error: "Please say how long the referee has been sober." };
  }

  const followError = intakeFollowUpError(followUp, payload.benefit_type, payload.mental_limitations);
  if (followError) return { ok: false, error: followError };

  if (payload.listed_diagnoses.length === 0) {
    return { ok: false, error: "Please select any diagnoses that apply, or None of these." };
  }

  const favorability = scoreReferral(payload);
  const benefit_type = storedBenefitType(payload.benefit_type, income_source);
  const how_heard = storedHowHeard(payload.how_heard, how_heard_other);

  try {
    const rowId = newRowId();
    const { error } = await getServerSupabase().from("referrals").insert({
      id: rowId,
      ...payload,
      benefit_type,
      how_heard,
      organization: payload.organization || null,
      referee_phone: payload.referee_phone || null,
      referee_email: payload.referee_email || null,
      mobility_explanation: payload.mobility_explanation || null,
      mental_explanation: payload.mental_explanation || null,
      crime_explanation: payload.crime_explanation || null,
      substance_abuse_explanation: payload.substance_abuse_explanation || null,
      sober_length: payload.sober_length || null,
      medical_explanation: payload.medical_explanation || null,
      emergency_contact: payload.emergency_contact || null,
      favorability_score: favorability.score,
      favorability_max_score: favorability.max_score,
      favorability_percent: favorability.percent,
      favorability_label: favorability.label,
    });

    if (error) {
      console.error("Referral submission failed:", error);
      return { ok: false, error: error.message };
    }

    await ensureReviewTask("referral", rowId);
    await notifyNewSubmission({
      kind: "referral",
      rowId,
      summary: `${payload.referrer_name} referred ${payload.referee_first_name} ${payload.referee_last_name} (${favorability.display})`,
      userEmail: payload.email,
      userName: payload.referrer_name,
      details: {
        "Favorability score": `${favorability.display} — ${favorability.label}`,
        "Referrer name": payload.referrer_name,
        "Referrer role": payload.referrer_role,
        Organization: answer(payload.organization),
        "Referrer phone": payload.phone,
        "Referrer email": payload.email,
        "Referee first name": payload.referee_first_name,
        "Referee last name": payload.referee_last_name,
        "Referee phone": answer(payload.referee_phone),
        "Referee email": answer(payload.referee_email),
        "Referee date of birth": payload.date_of_birth,
        "Referee gender": payload.gender,
        "Referee's income type": benefit_type,
        "How are you receiving income?":
          payload.benefit_type === "Other" ? income_source : undefined,
        "How much is the referee receiving from Income monthly?":
          payload.monthly_benefit_amount,
        "How soon is the referee looking to move in?": payload.move_timeline,
        "How did you hear about us?": how_heard,
        "Please give us a quick explanation of the referee's current situation":
          payload.situation_explanation,
        "Is the individual applying for themselves only, or will others be living with them?":
          payload.living_with_others,
        "Does the referee have any mobility issues?":
          payload.mobility_limitations,
        "Mobility limitations explanation": answer(payload.mobility_explanation),
        "Does the referee have a mental diagnosis?":
          payload.mental_limitations,
        "What mental diagnosis does the referee have?": answer(payload.mental_explanation),
        "Listed diagnoses": payload.listed_diagnoses.join(", "),
        "Does the referee manage medications independently?":
          payload.medications_independent,
        "Does the referee have any medical prescriptions/diagnosis?":
          payload.medical_prescriptions,
        "Medical prescriptions/diagnosis explanation": answer(
          payload.medical_explanation
        ),
        "Has the referee been convicted of a crime within the past 7 years?":
          payload.crime_conviction,
        "Conviction explanation": answer(payload.crime_explanation),
        "Is the referee on probation?": payload.on_probation,
        "How many years of probation are remaining?":
          payload.on_probation === "Yes" ? answer(payload.probation_years) : undefined,
        "What is one thing the referee wants to change in the next 6 months, and what is one step they have already taken toward it?":
          payload.change_six_months,
        "What will the referee do in the first 7 days at NCL to move toward that goal?":
          payload.first_seven_days,
        "NCL residents set goals and check in the app. Is the referee willing to do that?":
          payload.willing_goals,
        "Has the referee had a history of drug or alcohol abuse?":
          payload.substance_abuse_history,
        "Drug or alcohol abuse explanation": answer(payload.substance_abuse_explanation),
        "Have they had any history of Aggression?": payload.aggression_history,
        "Do they have any elopement (wandering) risk?": payload.elopement_risk,
        "Have they shown any behaviors that would interfere with communal living?":
          payload.communal_living_interference,
        "Is the referee able to commit to a drug- and alcohol-free home? Random drug testing is part of house rules.":
          payload.drug_free_commitment,
        "Does the referee understand that at $26.60 a day, NCL provides more value than a motel (~$1,800/month) or shelter — a real home with peace and stability?":
          payload.value_understanding,
        "Does the referee understand that this is a home and not short-term housing?":
          payload.home_not_short_term,
        "Roommate-style housing commitment": payload.roommate_commitment,
        "Emergency contact": answer(payload.emergency_contact),
        ...intakeFollowUpDetails(followUp),
      },
    });

    return { ok: true };
  } catch (err) {
    console.error("Referral submission failed:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Submission failed.",
    };
  }
}

function formatTourTime(value: string) {
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function tourRpcMissing(message: string) {
  return /public_list_tour_houses|public_list_tour_slots|public_book_tour|schema cache|could not find the function/i.test(
    message
  );
}

const TOUR_SQL_HINT = "Run supabase/migrate_tour_availability.sql in Supabase, then try again.";

export async function listTourSlots(
  date: string
): Promise<{ ok: true; slots: string[]; configured: boolean } | { ok: false; error: string }> {
  try {
    const { data, error } = await getServerSupabase().rpc("public_list_tour_slots", {
      p_date: date,
    });
    if (error) {
      return {
        ok: false,
        error: tourRpcMissing(error.message) ? TOUR_SQL_HINT : error.message,
      };
    }
    const row = data as { ok?: boolean; error?: string; slots?: unknown; configured?: boolean } | null;
    if (!row?.ok) return { ok: false, error: row?.error || "Could not load times." };
    const slots = Array.isArray(row.slots) ? row.slots.filter((slot): slot is string => typeof slot === "string") : [];
    return { ok: true, slots, configured: row.configured !== false };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not load times." };
  }
}

export async function submitTourRequest(formData: FormData): Promise<FormActionResult> {
  const first_name = text(formData, "tour-first");
  const last_name = text(formData, "tour-last");
  const phone = text(formData, "tour-phone");
  const email = text(formData, "tour-email");
  const preferred_date = text(formData, "tour-date");
  const gender = text(formData, "tour-gender");
  const tour_time = text(formData, "tour-time");
  const tour_gift = text(formData, "tour-gift");

  const blocked = await guardFormSubmit("tour", email);
  if (blocked) return blocked;

  if (!first_name || !last_name || !phone || !email || !preferred_date || !gender || !tour_time) {
    return { ok: false, error: "Please fill in all required fields." };
  }

  try {
    const { data, error } = await getServerSupabase().rpc("public_book_tour", {
      p_first_name: first_name,
      p_last_name: last_name,
      p_phone: phone,
      p_email: email,
      p_gender: gender,
      p_date: preferred_date,
      p_time: tour_time,
    });

    if (error) {
      console.error("Tour request submission failed:", error);
      return {
        ok: false,
        error: tourRpcMissing(error.message) ? TOUR_SQL_HINT : error.message,
      };
    }

    const row = data as {
      ok?: boolean;
      error?: string;
      id?: string;
      houseName?: string | null;
      managerId?: string | null;
      managerEmail?: string | null;
      personName?: string | null;
      ackId?: string | null;
      startsAt?: string | null;
    } | null;
    if (!row?.ok) {
      return { ok: false, error: row?.error || "Could not book that tour." };
    }

    const timeLabel = formatTourTime(tour_time);
    await notifyNewSubmission({
      kind: "tour_request",
      rowId: typeof row.id === "string" ? row.id : null,
      summary: `${first_name} ${last_name} — ${preferred_date} ${timeLabel}`,
      userEmail: email,
      userName: first_name,
      notifyAllStaff: false,
      staffEmail: row.managerEmail || null,
      details: {
        "First name": first_name,
        "Last name": last_name,
        "Phone number": phone,
        "Email address": email,
        Gender: gender,
        "Preferred tour date": preferred_date,
        Time: timeLabel,
        "Tour gift": tour_gift || undefined,
      },
    });

    if (typeof row.managerId === "string" && row.managerId) {
      try {
        await notifyAssignedManagerVisit({
          managerId: row.managerId,
          kind: "tour",
          personName: row.personName || `${first_name} ${last_name}`.trim(),
          houseName: row.houseName,
          whenLabel: `${preferred_date} ${timeLabel}`,
          ackId: typeof row.ackId === "string" ? row.ackId : null,
        });
      } catch (err) {
        console.error("Manager tour push failed:", err);
      }
    }

    return { ok: true, id: typeof row.id === "string" ? row.id : undefined };
  } catch (err) {
    console.error("Tour request submission failed:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Submission failed.",
    };
  }
}

export async function submitBenefitsScreening(
  formData: FormData
): Promise<FormActionResult> {
  const first_name = text(formData, "ben-first");
  const last_name = text(formData, "ben-last");
  const phone = text(formData, "ben-phone");
  const email = text(formData, "ben-email");
  const benefit_type = text(formData, "ben-type");
  const applied_before = text(formData, "ben-applied");
  const notes = text(formData, "ben-notes");
  const served_military = text(formData, "ben-military");
  const disability_12_months = text(formData, "ben-disability");
  const ss_work_history = text(formData, "ben-ss-history");
  const last_worked = text(formData, "ben-last-worked");
  const monthly_income_assets = text(formData, "ben-income-assets");

  const blocked = await guardFormSubmit("benefits", email);
  if (blocked) return blocked;

  if (
    !first_name ||
    !last_name ||
    !phone ||
    !email ||
    !benefit_type ||
    !applied_before ||
    !served_military ||
    !disability_12_months ||
    !ss_work_history ||
    !last_worked ||
    !monthly_income_assets
  ) {
    return { ok: false, error: "Please fill in all required fields." };
  }

  try {
    const rowId = newRowId();
    const { error } = await getServerSupabase().from("benefits_screenings").insert({
      id: rowId,
      first_name,
      last_name,
      phone,
      email,
      benefit_type,
      applied_before,
      notes: notes || null,
      served_military,
      disability_12_months,
      ss_work_history,
      last_worked,
      monthly_income_assets,
    });

    if (error) {
      console.error("Benefits screening submission failed:", error);
      return { ok: false, error: error.message };
    }

    await notifyNewSubmission({
      kind: "benefits_screening",
      rowId,
      summary: `${first_name} ${last_name}`,
      userEmail: email,
      userName: first_name,
      details: {
        "First name": first_name,
        "Last name": last_name,
        "Phone number": phone,
        "Email address": email,
        "Which benefit are you seeking help with?": benefit_type,
        "Have you ever applied for this benefit in the past?": applied_before,
        "Have you ever served in the U.S. military?": served_military,
        "Do you have a disability or medical condition that prevents you from working, lasting (or expected to last) at least 12 months?":
          disability_12_months,
        "How long have you worked and paid into Social Security?":
          ss_work_history,
        "When was the last time you worked?": last_worked,
        "What is your total monthly income and the rough value of your assets?":
          monthly_income_assets,
        "Briefly describe your situation or health conditions": answer(notes),
      },
    });

    return { ok: true };
  } catch (err) {
    console.error("Benefits screening submission failed:", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Submission failed.",
    };
  }
}
