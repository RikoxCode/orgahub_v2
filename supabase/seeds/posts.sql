-- Create a News Post
INSERT INTO public.posts (creator_id, title, content)
SELECT id, 'Welcome to Orgahub!', 'This is our new digital home for sheet music and organization.' 
FROM public.profiles WHERE role = 'admin' LIMIT 1;
