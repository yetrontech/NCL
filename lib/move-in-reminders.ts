import type { SupabaseClient } from "@supabase/supabase-js";

import { notifyMoveInReminder } from "@/lib/notify";

const WINDOWS = [
  {
    key: "48",
    maxHours: 48,
    minHours: 24,
    subject: "Your move-in is in 48 hours",
    message: (when: string) => `Hey, this is NCL. This is a reminder that your move-in is on ${when}.`,
  },
  {
    key: "24",
    maxHours: 24,
    minHours: 12,
    subject: "Confirming your move-in",
    message: (when: string) => `Hey, this is NCL confirming your move-in to NCL on ${when}.`,
  },
  {
    key: "12",
    maxHours: 12,
    minHours: 4,
    subject: "The countdown has started",
    message: () => "The countdown has started! See you in 12 hours!",
  },
  {
    key: "4",
    maxHours: 4,
    minHours: 0,
    subject: "You are 4 hours from move-in",
    message: () =>
      "Are you ready for a new chapter in your life? You are 4 hours away from the accountability and community you need to thrive!",
  },
] as const;

type Person = {
  id: string;
  table: "applications" | "referrals";
  firstName: string;
  email: string;
  moveInAt: string;
};

function easternWhen(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function windowFor(hoursUntil: number) {
  return WINDOWS.find((item) => hoursUntil <= item.maxHours && hoursUntil > item.minHours) ?? null;
}

export async function runMoveInReminders(admin: SupabaseClient, now = new Date()) {
  const soon = new Date(now.getTime() + 49 * 60 * 60 * 1000).toISOString();
  const [applications, referrals, sent] = await Promise.all([
    admin
      .from("applications")
      .select("id, first_name, email, move_in_at, deleted_at")
      .eq("status", "scheduled")
      .gt("move_in_at", now.toISOString())
      .lte("move_in_at", soon),
    admin
      .from("referrals")
      .select("id, referee_first_name, referee_email, move_in_at, deleted_at")
      .eq("status", "scheduled")
      .gt("move_in_at", now.toISOString())
      .lte("move_in_at", soon),
    admin.from("reminder_log").select("slot"),
  ]);
  if (applications.error) throw new Error(applications.error.message);
  if (referrals.error) throw new Error(referrals.error.message);
  if (sent.error) throw new Error(sent.error.message);

  const sentSlots = new Set((sent.data || []).map((row) => String(row.slot)));
  const people: Person[] = [
    ...(applications.data || [])
      .filter((row) => !row.deleted_at && row.email && row.move_in_at)
      .map((row) => ({
        id: row.id as string,
        table: "applications" as const,
        firstName: (row.first_name as string) || "",
        email: row.email as string,
        moveInAt: row.move_in_at as string,
      })),
    ...(referrals.data || [])
      .filter((row) => !row.deleted_at && row.referee_email && row.move_in_at)
      .map((row) => ({
        id: row.id as string,
        table: "referrals" as const,
        firstName: (row.referee_first_name as string) || "",
        email: row.referee_email as string,
        moveInAt: row.move_in_at as string,
      })),
  ];

  let emailed = 0;
  for (const person of people) {
    const hoursUntil = (Date.parse(person.moveInAt) - now.getTime()) / (60 * 60 * 1000);
    const slotWindow = windowFor(hoursUntil);
    if (!slotWindow) continue;
    const slot = `move-in:${slotWindow.key}:${person.table}:${person.id}:${person.moveInAt}`;
    if (sentSlots.has(slot)) continue;
    const when = `${easternWhen(person.moveInAt)} Eastern`;
    await notifyMoveInReminder({
      firstName: person.firstName,
      email: person.email,
      subject: slotWindow.subject,
      message: slotWindow.message(when),
    });
    const logged = await admin.from("reminder_log").upsert({ slot });
    if (logged.error) throw new Error(logged.error.message);
    sentSlots.add(slot);
    emailed += 1;
  }
  return { emailed };
}
