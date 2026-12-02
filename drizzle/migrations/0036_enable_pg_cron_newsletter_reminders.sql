CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('newsletter-deadline-reminders', '0 6 * * 1-5', $$SELECT public.send_newsletter_deadline_reminders();$$);