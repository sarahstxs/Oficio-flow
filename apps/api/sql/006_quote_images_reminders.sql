BEGIN;
ALTER TABLE preco_certo.order_documents ADD COLUMN IF NOT EXISTS image_bytes bytea;

CREATE OR REPLACE FUNCTION preco_certo.reschedule_pending_reminders()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    UPDATE preco_certo.reminders r
       SET scheduled_at = ((o.delivery_date - rule.days_before::integer) + o.delivery_time)
                          AT TIME ZONE pref.timezone_name
      FROM preco_certo.orders o
      JOIN preco_certo.business_preferences pref ON pref.business_id = o.business_id,
           preco_certo.reminder_rules rule
     WHERE r.order_id = o.id
       AND r.reminder_rule_id = rule.id
       AND r.reminder_status = 'scheduled'
       AND o.business_id = NEW.business_id
       AND o.delivery_date IS NOT NULL
       AND o.delivery_time IS NOT NULL;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS after_reminder_days_change ON preco_certo.reminder_rules;
CREATE TRIGGER after_reminder_days_change
AFTER UPDATE OF days_before ON preco_certo.reminder_rules
FOR EACH ROW WHEN (OLD.days_before IS DISTINCT FROM NEW.days_before)
EXECUTE FUNCTION preco_certo.reschedule_pending_reminders();

DROP TRIGGER IF EXISTS after_reminder_timezone_change ON preco_certo.business_preferences;
CREATE TRIGGER after_reminder_timezone_change
AFTER UPDATE OF timezone_name ON preco_certo.business_preferences
FOR EACH ROW WHEN (OLD.timezone_name IS DISTINCT FROM NEW.timezone_name)
EXECUTE FUNCTION preco_certo.reschedule_pending_reminders();
COMMIT;
