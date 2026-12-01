alter table public.assessment_attempts
    add column if not exists duration_seconds integer not null default 0
    check (duration_seconds between 0 and 28800);
