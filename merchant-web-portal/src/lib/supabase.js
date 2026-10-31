import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sqidrrmxjrsksabxhjia.supabase.co';
const supabaseAnonKey = 'sb_publishable_GkqOI7dlqfmtLtOOQED1og_1Nl23PG0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
