/*  S Executor — Supabase configuration
 *  Replace these values with your Supabase project credentials.
 *  Get them from: supabase.com → your project → Settings → API
 */
const SUPABASE_URL  = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON = 'YOUR_SUPABASE_ANON_KEY';

let _supabase = null;

function getSupabase() {
    if (!_supabase) {
        if (SUPABASE_URL === 'YOUR_SUPABASE_URL') {
            console.warn('[S Executor] Supabase not configured. Set SUPABASE_URL and SUPABASE_ANON in config.js');
            return null;
        }
        _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
    }
    return _supabase;
}
