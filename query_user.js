import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://sqidrrmxjrsksabxhjia.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_GkqOI7dlqfmtLtOOQED1og_1Nl23PG0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  const { data, error } = await supabase.from('users').select('*').eq('email', 'mzawyd@gmail.com');
  console.log('Data:', JSON.stringify(data, null, 2));
  console.log('Error:', error);
}
run();
