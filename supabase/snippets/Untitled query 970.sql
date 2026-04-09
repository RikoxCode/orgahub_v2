-- 1. CLEANUP (In correct order of dependencies)

-- First, drop policies (Must specify the table for each)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Settings viewable by everyone" ON public.settings;
DROP POLICY IF EXISTS "Only admins can modify settings" ON public.settings;
DROP POLICY IF EXISTS "View published posts" ON public.posts;
DROP POLICY IF EXISTS "Privileged users manage posts" ON public.posts;
DROP POLICY IF EXISTS "View events" ON public.events;
DROP POLICY IF EXISTS "Privileged users manage events" ON public.events;
DROP POLICY IF EXISTS "Admins manage resources" ON public.resources;
DROP POLICY IF EXISTS "Members view permitted resources" ON public.resources;
DROP POLICY IF EXISTS "View groups" ON public.groups;
DROP POLICY IF EXISTS "Manage groups" ON public.groups;

-- Drop Junction Tables first (they depend on other tables)
DROP TABLE IF EXISTS public.profiles_groups;
DROP TABLE IF EXISTS public.resource_permissions;

-- Drop Main Tables
DROP TABLE IF EXISTS public.groups;
DROP TABLE IF EXISTS public.profiles;
DROP TABLE IF EXISTS public.settings;
DROP TABLE IF EXISTS public.posts;
DROP TABLE IF EXISTS public.events;
DROP TABLE IF EXISTS public.resources;

-- Drop Enums (Only if they exist, else recreation fails)
DROP TYPE IF EXISTS member_role;
DROP TYPE IF EXISTS member_state;

-- 2. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 3. ENUMS
CREATE TYPE member_role AS ENUM ('admin', 'muko', 'member');
CREATE TYPE member_state AS ENUM ('waiting_for_approval', 'active', 'inactive', 'hiatus');

-- 4. TABLES

CREATE TABLE public.settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  username text UNIQUE,
  avatar_url text,
  role member_role NOT NULL DEFAULT 'member',
  state member_state NOT NULL DEFAULT 'waiting_for_approval',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE public.groups (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  description text,
  is_private boolean DEFAULT false
);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  content text NOT NULL,
  header_image_url text,
  is_published boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  start_at timestamptz NOT NULL,
  end_at timestamptz,
  location text,
  event_type text, 
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  category text,
  file_path text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.profiles_groups (
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  group_id bigint REFERENCES public.groups(id) ON DELETE CASCADE,
  PRIMARY KEY (profile_id, group_id)
);

CREATE TABLE public.resource_permissions (
  resource_id uuid REFERENCES public.resources(id) ON DELETE CASCADE,
  group_id bigint REFERENCES public.groups(id) ON DELETE CASCADE,
  PRIMARY KEY (resource_id, group_id)
);

-- 5. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_permissions ENABLE ROW LEVEL SECURITY;

-- 6. FUNCTIONS (SECURITY DEFINER is important to bypass RLS when checking roles)

CREATE OR REPLACE FUNCTION is_admin() 
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_privileged() 
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'muko')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. POLICIES

-- PROFILES
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id OR is_admin());

-- SETTINGS
CREATE POLICY "Settings viewable by everyone" ON public.settings FOR SELECT USING (true);
CREATE POLICY "Only admins can modify settings" ON public.settings FOR ALL USING (is_admin());

-- POSTS
CREATE POLICY "View published posts" ON public.posts FOR SELECT USING (is_published = true OR is_privileged());
CREATE POLICY "Privileged users manage posts" ON public.posts FOR ALL USING (is_privileged());

-- EVENTS
CREATE POLICY "View events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Privileged users manage events" ON public.events FOR ALL USING (is_privileged());

-- RESOURCES
CREATE POLICY "Admins manage resources" ON public.resources FOR ALL USING (is_privileged());
CREATE POLICY "Members view permitted resources" ON public.resources FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.resource_permissions rp
    JOIN public.profiles_groups pg ON rp.group_id = pg.group_id
    WHERE rp.resource_id = public.resources.id AND pg.profile_id = auth.uid()
  ) OR is_privileged()
);

-- GROUPS
CREATE POLICY "View groups" ON public.groups FOR SELECT USING (true);
CREATE POLICY "Manage groups" ON public.groups FOR ALL USING (is_privileged());

-- JUNCTION TABLES (Needed for the resource policy to work for members)
CREATE POLICY "View group members" ON public.profiles_groups FOR SELECT USING (true);
CREATE POLICY "View permissions" ON public.resource_permissions FOR SELECT USING (true);