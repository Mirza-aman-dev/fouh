-- Create Webhook Trigger for Insert (New Orders)
CREATE TRIGGER "send_push_notification_insert_trigger"
AFTER INSERT ON "public"."orders"
FOR EACH ROW
EXECUTE FUNCTION supabase_functions.http_request(
  'https://sqidrrmxjrsksabxhjia.supabase.co/functions/v1/send-push-notification',
  'POST',
  '{"Content-Type":"application/json"}',
  '{}',
  '1000'
);

-- Create Webhook Trigger for Update (Order Status Changes)
CREATE TRIGGER "send_push_notification_update_trigger"
AFTER UPDATE ON "public"."orders"
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION supabase_functions.http_request(
  'https://sqidrrmxjrsksabxhjia.supabase.co/functions/v1/send-push-notification',
  'POST',
  '{"Content-Type":"application/json"}',
  '{}',
  '1000'
);
