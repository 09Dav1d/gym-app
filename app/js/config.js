// Verbindungsdaten zu Supabase.
//
// Ist das nicht geheim? Nein: Der "publishable key" ist ausdrücklich dafür
// gedacht, in der App zu stehen. Er erlaubt nur das, was die Datenbank
// erlaubt – und dort schützen Row Level Security + abgeschaltete
// Registrierung die Daten. GEHEIM wäre der "secret"/"service_role"-Key –
// der kommt NIE in die App oder ins Repo.

export const SUPABASE_URL = 'https://cbskkulpekuflylprfkt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_09oIO0osX11JuMUR8B_N_A_srbdOc9U';
