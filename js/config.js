/*  S Executor — Configuration
 *  Auth mode: 'local' uses browser localStorage (no backend needed).
 *  Set to 'supabase' and fill in the keys to use Supabase instead.
 */
const AUTH_MODE = 'local';

const SUPABASE_URL  = '';
const SUPABASE_ANON = '';

let _supabase = null;

function getSupabase() {
    if (AUTH_MODE !== 'supabase') return null;
    if (!_supabase && SUPABASE_URL) {
        _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
    }
    return _supabase;
}

function isLocalAuth() {
    return AUTH_MODE === 'local' || !getSupabase();
}
