-- Kennisbank per onderdeel (docs/SPECIALISTEN-PLAN.md, PR 2; Martijn 15 December 2026).
-- The specialists learn from what Nikki established earlier: her hooks (origin 'mens'), the AI
-- proposal she corrected or removed, and knowledge notes in her own words ("onthoud: hoornknopen
-- voelen koud"). Additive only: one new table and two server-only functions. Nothing here reaches
-- garments.data, visitors or the shop, and nothing existing is changed or removed.

-- A note is general knowledge about one part, in Nikki's own words. The AI never writes one on its
-- own: the haakje function only keeps text that literally comes from Nikki's message. source says
-- where it came from: 'gesprek' (a conversation in the haakjes-intake); later for example 'gemini'
-- (an uploaded Gemini conversation of Nikki). Always a person's knowledge, so always 'mens'.
create table public.part_notes (
  id uuid primary key default gen_random_uuid(),
  part text not null check (length(part) between 1 and 40 and part=lower(part)),
  note text not null check (length(note) between 3 and 300 and note=btrim(note)),
  source text not null default 'gesprek' check (source ~ '^[a-z-]{1,30}$'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
-- The same note for the same part is kept once, however often Nikki says it.
create unique index part_notes_once on public.part_notes(part,md5(lower(note)));
create index part_notes_part on public.part_notes(part,created_at desc);

alter table public.part_notes enable row level security;
revoke all on public.part_notes from public,anon,authenticated;
grant select on public.part_notes to authenticated;
create policy part_notes_staff on public.part_notes for select to authenticated
  using (exists(select 1 from public.staff where user_id=(select auth.uid())));

-- Server only (the haakje function, with the server key): adds one note for a staff member.
-- Returns true when the note is new, false when it was already known. Spaces are tidied; a note
-- that is too short or too long, or a part that is not a short lower-case name, is refused.
create function public.add_part_note(p_user uuid,p_part text,p_note text,p_source text default 'gesprek') returns boolean language plpgsql security definer set search_path='' as $$
declare n uuid; v_part text=lower(btrim(coalesce(p_part,''))); v_note text=btrim(regexp_replace(coalesce(p_note,''),'\s+',' ','g'));
begin
  if not exists(select 1 from public.staff where user_id=p_user) then raise exception 'STAFF_REQUIRED' using errcode='42501'; end if;
  if length(v_part) not between 1 and 40 or length(v_note) not between 3 and 300 or coalesce(p_source,'') !~ '^[a-z-]{1,30}$' then raise exception 'INVALID_NOTE' using errcode='22023'; end if;
  insert into public.part_notes(part,note,source,created_by) values(v_part,v_note,p_source,p_user)
  on conflict (part,md5(lower(note))) do nothing returning id into n;
  return n is not null;
end; $$;

-- Server only: what the specialist of one part gets from the knowledge base.
-- p_parts: the part and its other names (knopen, knoop, …); p_kind: the model of the piece
-- (Autojas, Mantel, …); p_words: a few words of the hook. Returns at most 6 examples (most
-- similar first: same kind of piece, then matching words; at equal score the newest) and at most
-- 10 notes (newest first). Only part, name, value, finding, the AI proposal and the kind of piece:
-- never price, cost, storage, private notes, customers or photos.
create function public.part_knowledge(p_parts text[],p_kind text,p_words text[]) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  parts text[]=coalesce((select array_agg(distinct lower(btrim(p))) from unnest(coalesce(p_parts,'{}')) as p where length(btrim(p)) between 1 and 40),'{}');
  words text[]=coalesce((select array_agg(distinct lower(btrim(w))) from (select w from unnest(coalesce(p_words,'{}')) as w where length(btrim(w)) between 3 and 30 limit 20) t),'{}');
  kind text=lower(btrim(coalesce(p_kind,'')));
  examples jsonb; notes jsonb;
begin
  with found as (
    -- What Nikki established on a hook: her own hook, or a proposal she changed, confirmed or talked about.
    -- Older hooks (saved before hook_parts) have no part: then their name counts, as with a removed proposal (Codex review #87).
    select coalesce(h.part,lower(btrim(h.label))) as part,h.label as naam,h.value as waarde,h.finding as bevinding,g.data->>'model' as stuk,
      case when jsonb_typeof(h.ai_original)='object' and (h.ai_original->>'naam' is distinct from h.label or coalesce(h.ai_original->>'waarde','') is distinct from h.value)
        then jsonb_build_object('naam',left(h.ai_original->>'naam',60),'waarde',left(coalesce(h.ai_original->>'waarde',''),200)) end as voorstel,
      false as verwijderd,h.created_at
    from public.garment_hooks h join public.garments g on g.id=h.garment_id
    where h.origin='mens' and (h.part=any(parts) or (h.part is null and lower(btrim(h.label))=any(parts)))
    union all
    -- A proposal Nikki removed: the AI saw something that was not there.
    select lower(coalesce(c.before->>'onderdeel',c.before->>'naam')),left(c.before->>'naam',60),left(coalesce(c.before->>'waarde',''),200),null,g.data->>'model',null,true,c.created_at
    from public.hook_corrections c join public.garments g on g.id=c.garment_id
    where c.kind='verwijderd' and jsonb_typeof(c.before)='object' and jsonb_typeof(c.before->'naam')='string'
      and (lower(c.before->>'onderdeel')=any(parts) or lower(c.before->>'naam')=any(parts))
  ), ranked as (
    select f.*,(case when kind<>'' and lower(f.stuk)=kind then 2 else 0 end)
      +(select count(*) from unnest(words) as w where position(w in lower(concat_ws(' ',f.naam,f.waarde,f.bevinding,f.stuk)))>0) as score
    from found f
  ), best as (select * from ranked order by score desc,created_at desc limit 6)
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('onderdeel',b.part,'naam',b.naam,'waarde',nullif(b.waarde,''),'bevinding',left(b.bevinding,300),
      'stuk',left(b.stuk,40),'ai_voorstel',b.voorstel,'verwijderd',case when b.verwijderd then true end)) order by b.score desc,b.created_at desc)
    into examples from best b;
  select jsonb_agg(jsonb_build_object('onderdeel',n.part,'tekst',n.note) order by n.created_at desc) into notes
    from (select part,note,created_at from public.part_notes where part=any(parts) order by created_at desc limit 10) n;
  return jsonb_build_object('voorbeelden',coalesce(examples,'[]'::jsonb),'notities',coalesce(notes,'[]'::jsonb));
end; $$;

revoke all on function public.add_part_note(uuid,text,text,text),public.part_knowledge(text[],text,text[]) from public,anon,authenticated;
grant execute on function public.add_part_note(uuid,text,text,text),public.part_knowledge(text[],text,text[]) to service_role;
