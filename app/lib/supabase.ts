import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Supabase Schema for MockFrame
 * 
 * Run this SQL in your Supabase dashboard:
 * 
 * -- Templates table (for when you want DB-stored templates)
 * CREATE TABLE templates (
 *   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
 *   slug TEXT UNIQUE NOT NULL,
 *   label TEXT NOT NULL,
 *   description TEXT,
 *   category TEXT NOT NULL DEFAULT 'laptop',
 *   photo_url TEXT NOT NULL,
 *   thumbnail_url TEXT,
 *   corners JSONB NOT NULL,
 *   is_premium BOOLEAN DEFAULT false,
 *   tags TEXT[],
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
 * );
 * 
 * -- User exports tracking (for analytics / rate limiting)
 * CREATE TABLE exports (
 *   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
 *   template_id UUID REFERENCES templates(id),
 *   resolution TEXT DEFAULT '3200x2000',
 *   created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
 * );
 * 
 * -- Storage bucket for template photos
 * INSERT INTO storage.buckets (id, name, public)
 * VALUES ('mockup-templates', 'mockup-templates', true);
 */
