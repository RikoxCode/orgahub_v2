-- Link Profiles to Groups
INSERT INTO public.profiles_groups (profile_id, group_id)
SELECT p.id, g.id FROM public.profiles p, public.groups g 
WHERE p.username = 'muko_max' AND g.title = 'Trumpets';
