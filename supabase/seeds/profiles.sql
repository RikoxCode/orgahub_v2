-- Admin
INSERT INTO public.profiles (id, first_name, last_name, username, role, state)
SELECT id, 'Anna', 'Admin', 'admin_anna', 'admin', 'active' FROM auth.users WHERE email = 'admin@orgahub.test';

-- MuKo
INSERT INTO public.profiles (id, first_name, last_name, username, role, state)
SELECT id, 'Max', 'Music', 'muko_max', 'muko', 'active' FROM auth.users WHERE email = 'muko@orgahub.test';

-- Member
INSERT INTO public.profiles (id, first_name, last_name, username, role, state)
SELECT id, 'Melanie', 'Member', 'member_mel', 'member', 'active' FROM auth.users WHERE email = 'member@orgahub.test';
