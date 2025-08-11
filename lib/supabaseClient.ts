import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

const supabaseUrl = 'https://cfbqnanfqzixbjqhoytz.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmYnFuYW5mcXppeGJqcWhveXR6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzNDAzNTYsImV4cCI6MjA2OTkxNjM1Nn0.ot5EGI_nxwoxkslRPJvz_LlSjmJ954BQpVSnx-7BeqU';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase URL and Anon Key are required.');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);