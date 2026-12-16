import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ipagkuramdxouavavexr.supabase.co';
const supabaseAnonKey = 'sb_publishable_wq73q-RDyIZGx6M4y-_J5Q_zrvQ-ANM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);