-- Create a Resource (Sheet Music)
INSERT INTO public.resources (creator_id, title, category, file_path)
SELECT id, 'Bohemian Rhapsody', 'sheets', 'sheets/bohemian_rhapsody_full.pdf'
FROM public.profiles WHERE role = 'muko' LIMIT 1;
