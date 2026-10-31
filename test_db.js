import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://sqidrrmxjrsksabxhjia.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' // I need to get the real anon key from the project
)
