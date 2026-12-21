-- Apply once after schema.sql, before deploying the updated worker.
ALTER TABLE editorial_daily_photo ADD COLUMN title_ar TEXT;
ALTER TABLE editorial_daily_photo ADD COLUMN title_fr TEXT;
ALTER TABLE editorial_daily_photo ADD COLUMN image_credit_fr TEXT;
ALTER TABLE editorial_daily_photo ADD COLUMN source_url TEXT;
