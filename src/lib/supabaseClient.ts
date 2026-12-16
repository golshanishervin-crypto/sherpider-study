import { createClient } from '@supabase/supabase-js';

// آدرس پروکسی که توی vite.config.ts تنظیم کردیم
const supabaseUrl = window.location.origin + '/api/supabase'; 

const supabaseAnonKey = 'sb_publishable_wq73q-RDyIZGx6M4y-_J5Q_zrvQ-ANM'; // 👈 کلید خودت رو اینجا بذار

export const supabase = createClient(supabaseUrl, supabaseAnonKey);