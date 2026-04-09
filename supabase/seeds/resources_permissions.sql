-- Set Permissions for the Resource (Only Trumpets can see this)
INSERT INTO public.resource_permissions (resource_id, group_id)
SELECT r.id, g.id FROM public.resources r, public.groups g
WHERE r.title = 'Bohemian Rhapsody' AND g.title = 'Trumpets';