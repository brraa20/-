alter table public.support_tickets
    add column if not exists ticket_number integer;

with ranked as (
    select ticket_code,
           10000 + ((row_number() over (order by created_at, ticket_code) - 1) % 90000) as assigned_number
    from public.support_tickets
    where ticket_number is null
)
update public.support_tickets as ticket
set ticket_number = ranked.assigned_number
from ranked
where ticket.ticket_code = ranked.ticket_code;

create unique index if not exists support_tickets_ticket_number_idx
    on public.support_tickets (ticket_number);

create or replace function public.next_support_ticket_number()
returns integer
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
    candidate integer;
begin
    select coalesce(max(ticket_number), 99999) + 1
    into candidate
    from public.support_tickets;

    if candidate > 99999 then
        candidate := 10000;
    end if;

    while exists (
        select 1
        from public.support_tickets
        where ticket_number = candidate
    ) loop
        candidate := candidate + 1;
        if candidate > 99999 then
            candidate := 10000;
        end if;
    end loop;

    return candidate;
end;
$$;
