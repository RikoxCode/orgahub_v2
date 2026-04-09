-- Create an Event
INSERT INTO public.events (title, description, start_at, location, event_type) VALUES
('Spring Concert', 'Our main annual event at the city hall', now() + interval '30 days', 'City Hall Main Stage', 'concert'),
('Weekly Rehearsal', 'Standard rehearsal for all registers', now() + interval '7 days', 'Clubhouse', 'rehearsal');
