import type { SupabaseClient } from "@supabase/supabase-js";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

const VERSES = [
  "Proverbs 4:25 — Let thine eyes look right on, and let thine eyelids look straight before thee.",
  "Proverbs 24:16 — For a just man falleth seven times, and riseth up again.",
  "Ecclesiastes 3:1 — To every thing there is a season, and a time to every purpose under the heaven.",
  "Proverbs 15:1 — A soft answer turneth away wrath.",
  "Ecclesiastes 9:10 — Whatsoever thy hand findeth to do, do it with thy might.",
  "Proverbs 16:32 — He that is slow to anger is better than the mighty.",
  "Proverbs 27:17 — Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.",
  "Galatians 6:9 — Let us not be weary in well doing: for in due season we shall reap, if we faint not.",
  "Proverbs 12:25 — Heaviness in the heart of man maketh it stoop: but a good word maketh it glad.",
  "Proverbs 17:22 — A merry heart doeth good like a medicine.",
  "Ecclesiastes 4:9 — Two are better than one; because they have a good reward for their labour.",
  "James 1:19 — Let every man be swift to hear, slow to speak, slow to wrath.",
  "Proverbs 14:23 — In all labour there is profit.",
  "Romans 12:21 — Be not overcome of evil, but overcome evil with good.",
  "Philippians 4:8 — Whatsoever things are true, honest, just, pure, and of good report, think on these things.",
];

const TIPS = [
  "Drink water before the craving peaks. Wait ten minutes, then choose the next small step.",
  "Tell one person where you will be tonight. A plan said out loud is harder to walk away from.",
  "If a place or a person pulls you backward, leave before you negotiate with yourself.",
  "Eat something real before the evening. An empty stomach makes a bad idea sound reasonable.",
  "Put your phone on the charger in the common room tonight, not in bed with old numbers.",
  "One meeting, one call, or one walk counts. Do not wait for a perfect day.",
  "Write down the thing you almost did, then the thing you did instead.",
  "Ask for a ride before you need one. Waiting until the last minute is how people slip.",
];

const QUOTES = [
  "The next right step is usually smaller than the worry in front of it.",
  "Steady beats perfect. Do the ordinary thing you said you would do.",
  "You can begin again this hour. Nobody has to approve the restart.",
  "A goal without a date is a wish. Give today one small piece of yours.",
  "Leave the room a little better than you found it.",
  "Your future self is helped by the choice you make before dinner.",
  "Kindness in a shared house is a daily practice, not a mood.",
  "Peace in the house starts with how you speak to the person next to you.",
];

type Push = { slot: string; tokens: string[]; title: string; body: string; data: Record<string, string> };

type Profile = { id: string; house_id: string | null; role: string };
type TokenRow = { profile_id: string; expo_token: string };
type House = { id: string; manager_id: string | null };
type TestRow = { house_id: string; round: number; tested_at: string };

function nyNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
  let hour = Number(get("hour"));
  if (hour === 24) hour = 0;
  const weekday = get("weekday").slice(0, 3);
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
  return { day: `${get("year")}-${get("month")}-${get("day")}`, hour, dow };
}

function weekStart(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, date));
  const dow = value.getUTCDay();
  value.setUTCDate(value.getUTCDate() - (dow === 0 ? 6 : dow - 1));
  return value.toISOString().slice(0, 10);
}

function addDays(day: string, count: number) {
  const [year, month, date] = day.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, date));
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}

function tokensFor(rows: TokenRow[], ids: Set<string>) {
  return rows.filter((row) => ids.has(row.profile_id)).map((row) => row.expo_token);
}

async function sendExpo(messages: { to: string; title: string; body: string; data: Record<string, string> }[]) {
  for (let index = 0; index < messages.length; index += 100) {
    const chunk = messages.slice(index, index + 100);
    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(chunk),
    });
    if (!response.ok) {
      throw new Error(`Expo push failed (${response.status}).`);
    }
  }
}

export async function runHouseReminders(admin: SupabaseClient, now = new Date()) {
  const clock = nyNow(now);
  const week = weekStart(clock.day);
  const sentRows = await admin.from("reminder_log").select("slot");
  if (sentRows.error) throw new Error(sentRows.error.message);
  const sent = new Set((sentRows.data || []).map((row) => String(row.slot)));

  const [profiles, tokenRows, houses, surveys, tests, goals] = await Promise.all([
    admin.from("house_profiles").select("id, house_id, role").is("login_closed_at", null).is("moved_out_at", null),
    admin.from("house_push_tokens").select("profile_id, expo_token"),
    admin.from("houses").select("id, manager_id"),
    admin.from("manager_surveys").select("resident_id, house_id").eq("week_start", week),
    admin.from("drug_tests").select("house_id, round, tested_at").eq("week_start", week),
    admin.from("thrive_goals").select("resident_id").eq("status", "active"),
  ]);
  for (const result of [profiles, tokenRows, houses, surveys, tests, goals]) {
    if (result.error) throw new Error(result.error.message);
  }

  const people = (profiles.data || []) as Profile[];
  const tokens = (tokenRows.data || []) as TokenRow[];
  const houseRows = (houses.data || []) as House[];
  const submitted = new Set((surveys.data || []).map((row) => String(row.resident_id)));
  const planned = new Set((goals.data || []).map((row) => String(row.resident_id)));
  const testRows = (tests.data || []) as TestRow[];
  const pushes: Push[] = [];

  const remember = (push: Push) => {
    if (sent.has(push.slot) || push.tokens.length === 0) return;
    pushes.push(push);
  };

  if ((clock.dow === 6 || clock.dow === 0) && [8, 14, 20].includes(clock.hour) && !(clock.dow === 6 && clock.hour === 8)) {
    const waiting = people.filter((person) => person.role === "resident" && person.house_id && !submitted.has(person.id));
    for (const person of waiting) {
      remember({
        slot: `survey:${week}:${clock.day}:${clock.hour}:${person.id}`,
        tokens: tokensFor(tokens, new Set([person.id])),
        title: "House survey",
        body: "Open the survey and rate how the week went with your house manager.",
        data: { kind: "survey" },
      });
    }
  }

  if (clock.dow === 6 && clock.hour === 8) {
    for (const house of houseRows) {
      const id = `survey-${week}-${house.id}`.slice(0, 80);
      const slot = `survey-board:${week}:${house.id}`;
      if (sent.has(slot)) continue;
      await admin.from("house_announcements").upsert(
        {
          id,
          title: "This week's house survey",
          body: "Open the survey and rate how the week went with your house manager. It takes a few minutes.",
          house_id: house.id,
        },
        { onConflict: "id", ignoreDuplicates: true }
      );
      const residents = people.filter((person) => person.role === "resident" && person.house_id === house.id);
      remember({
        slot,
        tokens: tokensFor(tokens, new Set(residents.map((person) => person.id))),
        title: "This week's house survey",
        body: "Tap to fill it out. It asks how the week went with your house manager.",
        data: { kind: "survey" },
      });
    }
  }

  if (clock.dow === 1 && clock.hour === 9) {
    const staff = people.filter((person) => person.role === "owner" || person.role === "developer" || person.role === "administrator");
    remember({
      slot: `survey-results:${addDays(week, -7)}`,
      tokens: tokensFor(tokens, new Set(staff.map((person) => person.id))),
      title: "House survey results",
      body: "Last week’s resident survey is ready. Open Duties to see the average and who filled it out.",
      data: { kind: "duties" },
    });
  }

  if (clock.hour === 9) {
    for (const house of houseRows) {
      const managerIds = new Set(
        people
          .filter(
            (person) =>
              person.role === "house_manager" &&
              (person.house_id === house.id || house.manager_id === person.id)
          )
          .map((person) => person.id)
      );
      const houseTests = testRows.filter((row) => row.house_id === house.id);
      const first = houseTests
        .filter((row) => row.round === 1)
        .map((row) => new Date(row.tested_at).getTime())
        .sort((left, right) => left - right)[0];
      if (!first) {
        remember({
          slot: `drug1:${week}:${clock.day}:${house.id}`,
          tokens: tokensFor(tokens, managerIds),
          title: "Drug test reminder",
          body: "Log the first drug test for your residents this week.",
          data: { kind: "drug_test" },
        });
      } else if (!houseTests.some((row) => row.round === 2) && now.getTime() - first >= 2 * 24 * 60 * 60 * 1000) {
        remember({
          slot: `drug2:${week}:${clock.day}:${house.id}`,
          tokens: tokensFor(tokens, managerIds),
          title: "Second drug test",
          body: "Two days have passed since the first test. Log the second one.",
          data: { kind: "drug_test" },
        });
      }
    }
  }

  if (clock.hour === 10) {
    const waiting = people.filter((person) => person.role === "resident" && !planned.has(person.id));
    for (const person of waiting) {
      remember({
        slot: `thrive:${clock.day}:${person.id}`,
        tokens: tokensFor(tokens, new Set([person.id])),
        title: "Start a Thrive plan",
        body: "Pick a goal and start a plan. It gives you one next step instead of a blank week.",
        data: { kind: "thrive" },
      });
    }
  }

  const existingNote = await admin.from("daily_notes").select("kind, title, body, send_hour").eq("day", clock.day).maybeSingle();
  if (existingNote.error) throw new Error(existingNote.error.message);
  let note = existingNote.data as { kind: string; title: string; body: string; send_hour: number } | null;
  if (!note) {
    const kind = (["verse", "tip", "quote"] as const)[Math.floor(Math.random() * 3)];
    const body = kind === "verse" ? VERSES[Math.floor(Math.random() * VERSES.length)] : kind === "tip" ? TIPS[Math.floor(Math.random() * TIPS.length)] : QUOTES[Math.floor(Math.random() * QUOTES.length)];
    const title = kind === "verse" ? "A verse for today" : kind === "tip" ? "A sober tip" : "A word for today";
    const sendHour = 7 + Math.floor(Math.random() * 15);
    const inserted = await admin.from("daily_notes").insert({ day: clock.day, kind, title, body, send_hour: sendHour }).select("kind, title, body, send_hour").maybeSingle();
    if (inserted.error && !inserted.error.message.includes("duplicate")) throw new Error(inserted.error.message);
    note = (inserted.data as typeof note) || { kind, title, body, send_hour: sendHour };
  }
  if (note && clock.hour >= note.send_hour && clock.hour <= 22) {
    const residents = people.filter((person) => person.role === "resident");
    remember({
      slot: `daily:${clock.day}`,
      tokens: tokensFor(tokens, new Set(residents.map((person) => person.id))),
      title: note.title,
      body: note.body,
      data: { kind: "daily-note" },
    });
  }

  const messages = pushes.flatMap((push) =>
    [...new Set(push.tokens)].map((to) => ({ to, title: push.title, body: push.body.slice(0, 180), data: push.data, sound: "default" }))
  );
  if (messages.length > 0) await sendExpo(messages);
  if (pushes.length > 0) {
    const marked = await admin.from("reminder_log").upsert(pushes.map((push) => ({ slot: push.slot })));
    if (marked.error) throw new Error(marked.error.message);
  }
  return { sent: pushes.length, hour: clock.hour, day: clock.day };
}
