import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://sqidrrmxjrsksabxhjia.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_GkqOI7dlqfmtLtOOQED1og_1Nl23PG0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function run() {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(3);
  
  console.log('Latest 3 users:', JSON.stringify(data, null, 2));
  console.log('Error:', error);
}
run();
