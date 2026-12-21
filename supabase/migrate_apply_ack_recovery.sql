-- Add the recovery sentence to the apply acknowledgement.
-- Safe to re-run. Only updates the original one-sentence wording.

update public.site_content
set value = 'New Creation Living provides housing for sober living adults. I am in recovery for alcohol or substance abuse.'
where key = 'apply.ack'
  and value = 'New Creation Living provides housing for sober living adults.';
