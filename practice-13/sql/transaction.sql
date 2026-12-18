-- Run only against the seeded practice test database, from psql.
-- The second UPDATE intentionally violates tasks_priority_allowed.
SELECT id, completed, priority FROM public.tasks WHERE id = 4;
BEGIN;
UPDATE public.tasks SET completed = NOT completed WHERE id = 4 RETURNING id, completed;
UPDATE public.tasks SET priority = 'invalid' WHERE id = 4;
ROLLBACK;
SELECT id, completed, priority FROM public.tasks WHERE id = 4;
