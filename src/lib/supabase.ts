import type { SupabaseClient } from '@supabase/supabase-js';
import { notifyOwner } from './notify';
import { sendWelcomeEmail } from './welcome';

/**
 * Waitlist persistence via Supabase.
 * Configure with env vars (see .env.example):
 *   VITE_SUPABASE_URL       (defaults to the Nimo project URL)
 *   VITE_SUPABASE_ANON_KEY  (required to actually write to the DB)
 *   VITE_WAITLIST_TABLE     (optional, default "waitlist")
 *
 * Until the anon key is set the site still works: emails are cached in
 * localStorage and the success state is shown. Once the key is present,
 * submissions are inserted into the `waitlist` table (see README for SQL).
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string) || 'https://ymzdchbgtkoiokgoqkdc.supabase.co';
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || 'sb_publishable_wcreCwzQjd3XLcpTk28KbQ_dfFiiEPt';
const TABLE = (import.meta.env.VITE_WAITLIST_TABLE as string) || 'waitlist';

const configured = Boolean(url && anon);
if (!configured) {
  console.warn('[Nimo] Supabase anon key not set — waitlist stores locally only. Set VITE_SUPABASE_ANON_KEY to persist.');
}

// supabase-js is ~60 KB gzipped, most of the site's JavaScript. It's only needed when
// someone submits a form or the count is fetched after load, so it's its own chunk,
// downloaded on first use instead of on every page load. null = unconfigured or failed to load.
let clientPromise: Promise<SupabaseClient | null> | null = null;
function getClient(): Promise<SupabaseClient | null> {
  if (!configured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => createClient(url, anon))
      .catch((e) => { console.error('[Nimo] Could not load Supabase:', e); clientPromise = null; return null; });
  }
  return clientPromise;
}

export interface WaitlistResult { ok: boolean; already?: boolean; error?: string }

export async function joinWaitlist(email: string, source = 'website'): Promise<WaitlistResult> {
  // Local safety-net copy (also used as the offline fallback).
  try {
    const list = JSON.parse(localStorage.getItem('nimo_waitlist') || '[]');
    list.push({ email, source, at: Date.now() });
    localStorage.setItem('nimo_waitlist', JSON.stringify(list));
  } catch { /* ignore */ }

  // Save in Supabase (primary store).
  const client = await getClient();
  let dbOk = !configured;          // if unconfigured, treat as ok (local-only)
  let already = false;
  let dbError: string | undefined = configured && !client ? 'Could not load the database client' : undefined;
  if (client) {
    const { error } = await client.from(TABLE).insert({ email, source });
    if (!error) {
      dbOk = true;
    } else {
      const code = (error as { code?: string }).code;
      if (code === '23505' || /duplicate|unique/i.test(error.message)) {
        dbOk = true; already = true;          // already subscribed
      } else {
        dbError = error.message;
        console.error('[Nimo] Supabase insert failed:', error.message);
      }
    }
  }

  // Email the owner about every submission (also a capture fallback if the DB write failed).
  const status: 'new' | 'already' | 'unsaved' = already ? 'already' : dbOk ? 'new' : 'unsaved';
  const emailed = await notifyOwner(email, { status, location: source });

  // Thank the person who just signed up. Only for genuinely new addresses —
  // re-submitting an address already on the list must not trigger a second
  // welcome. Never let a mail failure break the signup.
  if (status !== 'already') {
    void sendWelcomeEmail(email).catch(() => false);
  }

  if (dbOk) return { ok: true, already };
  if (emailed) return { ok: true };           // DB failed but owner was emailed — no lead lost
  return { ok: false, error: dbError || 'Could not submit' };
}

// Feedback button messages (supabase/feedback.sql). Insert-only backup of the email.
export async function saveFeedback(message: string, email: string, page: string): Promise<boolean> {
  const client = await getClient();
  if (!client) return false;
  try {
    const { error } = await client.from('feedback').insert({ message, email: email || null, page });
    if (error) console.warn('[Nimo] feedback save failed:', error.message);
    return !error;
  } catch {
    return false;
  }
}

// Post-signup survey answers (supabase/waitlist_survey.sql). Insert-only; failures are ignored.
export async function saveSurvey(email: string, answers: Record<string, unknown>, location: string): Promise<boolean> {
  const client = await getClient();
  if (!client) return false;
  try {
    const { error } = await client.from('waitlist_survey').insert({ email, answers, location });
    if (error) console.warn('[Nimo] survey save failed:', error.message);
    return !error;
  } catch {
    return false;
  }
}

// Real signup count via the `waitlist_count()` RPC (supabase/waitlist_count.sql).
// RLS blocks reading rows, so this function is the only way to count them. null = unavailable.
export async function fetchWaitlistCount(): Promise<number | null> {
  const client = await getClient();
  if (!client) return null;
  try {
    const { data, error } = await client.rpc('waitlist_count');
    if (error || data == null) return null;
    const n = Number(data);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}
