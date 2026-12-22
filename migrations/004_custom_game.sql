alter table games add column if not exists custom_prompt text;
alter table games add column if not exists custom_categories jsonb;
