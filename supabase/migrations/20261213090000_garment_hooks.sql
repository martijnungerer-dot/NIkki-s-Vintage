-- Haakjes-intake (docs/haakjes-intake/haakjes-intake-brief.md, Martijn 13 December 2026).
-- A hook is a point on a photo of one garment with a name and a short value. Hooks, the
-- conversations about them and every correction by a person are staff only and are written in the
-- same transaction as the garment itself, so there is never a hook without a garment.
-- Nothing here is part of garments.data: visitors and the shop never see it.

create table public.garment_hooks (
  id uuid primary key,
  garment_id uuid not null references public.garments(id) on delete cascade,
  -- The photo is named by its content hash (the file name in garment-photos); x and y are
  -- normalized to that photo: 0 is left/top, 1 is right/bottom. Never pixels.
  photo text not null check (photo ~ '^[a-f0-9]{64}$'),
  x numeric(5,4) not null check (x between 0 and 1),
  y numeric(5,4) not null check (y between 0 and 1),
  label text not null check (length(btrim(label)) between 1 and 60),
  value text not null default '' check (length(value) <= 200),
  category text not null check (category in ('materiaal','hardware','schade','label','constructie','overig')),
  -- 'ai' until a person changed the hook or opened a conversation about it; only 'mens' counts as an example to learn from.
  origin text not null check (origin in ('ai','mens')),
  finding text check (finding is null or length(finding) <= 1000),
  ai_original jsonb check (ai_original is null or (jsonb_typeof(ai_original)='object' and octet_length(ai_original::text) <= 2048)),
  position integer not null,
  created_at timestamptz not null default now()
);
create index garment_hooks_garment on public.garment_hooks(garment_id);

-- A conversation is the list of messages of one hook, or of one field (topic) when hook_id is null.
create table public.hook_messages (
  id uuid primary key,
  garment_id uuid not null references public.garments(id) on delete cascade,
  hook_id uuid references public.garment_hooks(id) on delete cascade,
  topic text check (topic is null or length(topic) <= 40),
  role text not null check (role in ('mens','ai')),
  body text not null check (length(body) between 1 and 2000),
  model text check (model is null or length(model) <= 80),
  position integer not null,
  created_at timestamptz not null default now(),
  constraint hook_or_topic check ((hook_id is null) <> (topic is null))
);
create index hook_messages_garment on public.hook_messages(garment_id);

-- Every change a person made to a proposal, with the proposal next to it. Append only: a later save
-- never removes or rewrites a correction. hook_id has no foreign key, because a removed hook is
-- itself a correction worth keeping.
create table public.hook_corrections (
  id uuid primary key,
  garment_id uuid not null references public.garments(id) on delete cascade,
  hook_id uuid,
  kind text not null check (kind in ('toegevoegd','hernoemd','waarde','verplaatst','verwijderd','bevinding','veld')),
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now(),
  constraint correction_size check (octet_length(coalesce(before,'null'::jsonb)::text) <= 4096 and octet_length(coalesce(after,'null'::jsonb)::text) <= 4096)
);
create index hook_corrections_garment on public.hook_corrections(garment_id);

-- Per field whether the saved value came from the AI unchanged ('ai') or from a person ('mens').
alter table public.garment_private add column field_origins jsonb not null default '{}'::jsonb
  constraint field_origins_object check (jsonb_typeof(field_origins)='object' and octet_length(field_origins::text) <= 2048);

alter table public.garment_hooks enable row level security;
alter table public.hook_messages enable row level security;
alter table public.hook_corrections enable row level security;
revoke all on public.garment_hooks,public.hook_messages,public.hook_corrections from public,anon,authenticated;
grant select on public.garment_hooks,public.hook_messages,public.hook_corrections to authenticated;
create policy garment_hooks_staff on public.garment_hooks for select to authenticated
  using (exists(select 1 from public.staff where user_id=(select auth.uid())));
create policy hook_messages_staff on public.hook_messages for select to authenticated
  using (exists(select 1 from public.staff where user_id=(select auth.uid())));
create policy hook_corrections_staff on public.hook_corrections for select to authenticated
  using (exists(select 1 from public.staff where user_id=(select auth.uid())));

-- The shape of what the intake sends: {hooks:[…], messages:[…], corrections:[…], origins:{…}}.
-- A hook must point at a photo of this garment (public or internal).
create function public.valid_hooks(p_id uuid,p_public jsonb,p_internal jsonb,h jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare v jsonb; k text; ids uuid[]:='{}'; seen uuid[]:='{}'; photos text[]:='{}';
begin
  if jsonb_typeof(h)<>'object' or octet_length(h::text)>524288 then return false; end if;
  for k in select jsonb_object_keys(h) loop
    if not k=any(array['hooks','messages','corrections','origins']) then return false; end if;
  end loop;
  if jsonb_typeof(h->'hooks')<>'array' or jsonb_array_length(h->'hooks')>40 then return false; end if;
  if jsonb_typeof(h->'messages')<>'array' or jsonb_array_length(h->'messages')>500 then return false; end if;
  if jsonb_typeof(h->'corrections')<>'array' or jsonb_array_length(h->'corrections')>500 then return false; end if;
  if jsonb_typeof(h->'origins')<>'object' then return false; end if;
  for k in select jsonb_object_keys(h->'origins') loop
    if length(k)>40 or (h->'origins'->>k) not in ('ai','mens') then return false; end if;
  end loop;
  for v in select jsonb_array_elements(coalesce(p_public,'[]'::jsonb)||coalesce(p_internal,'[]'::jsonb)) loop
    photos:=photos||substring(v->>'path' from '/([a-f0-9]{64})\.');
  end loop;
  for v in select jsonb_array_elements(h->'hooks') loop
    if jsonb_typeof(v)<>'object' or not(v ?& array['id','photo','x','y','label','value','category','origin']) then return false; end if;
    if not (v->>'photo')=any(photos) then return false; end if;
    if jsonb_typeof(v->'x')<>'number' or jsonb_typeof(v->'y')<>'number' or (v->>'x')::numeric not between 0 and 1 or (v->>'y')::numeric not between 0 and 1 then return false; end if;
    if jsonb_typeof(v->'label')<>'string' or length(btrim(v->>'label')) not between 1 and 60 then return false; end if;
    if jsonb_typeof(v->'value')<>'string' or length(v->>'value')>200 then return false; end if;
    if (v->>'category') not in ('materiaal','hardware','schade','label','constructie','overig') or (v->>'origin') not in ('ai','mens') then return false; end if;
    if v ? 'finding' and jsonb_typeof(v->'finding') not in ('null','string') then return false; end if;
    if (v->>'id')::uuid=any(ids) then return false; end if;
    ids:=ids||(v->>'id')::uuid;
  end loop;
  for v in select jsonb_array_elements(h->'messages') loop
    if jsonb_typeof(v)<>'object' or not(v ?& array['id','role','body']) then return false; end if;
    if (v->>'role') not in ('mens','ai') or jsonb_typeof(v->'body')<>'string' or length(v->>'body') not between 1 and 2000 then return false; end if;
    -- Exactly one of hook and topic; the hook must be one of the hooks sent along.
    if ((v->>'hook') is null)=((v->>'topic') is null) then return false; end if;
    if (v->>'hook') is not null and not (v->>'hook')::uuid=any(ids) then return false; end if;
    if (v->>'id')::uuid=any(seen) then return false; end if;
    seen:=seen||(v->>'id')::uuid;
  end loop;
  for v in select jsonb_array_elements(h->'corrections') loop
    if jsonb_typeof(v)<>'object' or not(v ?& array['id','kind']) or (v->>'id')::uuid is null then return false; end if;
    if (v->>'kind') not in ('toegevoegd','hernoemd','waarde','verplaatst','verwijderd','bevinding','veld') then return false; end if;
    if (v->>'hook') is not null and (v->>'hook')::uuid is null then return false; end if;
  end loop;
  return true;
exception when others then return false;
end; $$;

-- Saves the garment exactly as save_garment_with_private does (every existing check, the version
-- and the sold status stay as they are) and, in the same transaction, replaces the hooks and their
-- conversations and adds the new corrections. If anything fails, nothing is written.
create function public.save_garment_with_hooks(p_id uuid,p_data jsonb,p_version integer,p_internal jsonb,p_ai jsonb,p_hooks jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform public.require_staff();
  if public.valid_hooks(p_id,coalesce(p_data->'images','[]'::jsonb),p_internal,p_hooks) is not true then raise exception 'INVALID_HOOKS' using errcode='22023'; end if;
  result:=public.save_garment_with_private(p_id,p_data,p_version,p_internal,p_ai);
  delete from public.hook_messages where garment_id=p_id;
  delete from public.garment_hooks where garment_id=p_id;
  insert into public.garment_hooks(id,garment_id,photo,x,y,label,value,category,origin,finding,ai_original,position)
    select (v->>'id')::uuid,p_id,v->>'photo',(v->>'x')::numeric,(v->>'y')::numeric,btrim(v->>'label'),v->>'value',v->>'category',v->>'origin',
      nullif(btrim(coalesce(v->>'finding','')),''),case when jsonb_typeof(v->'ai')='object' then v->'ai' end,n
    from jsonb_array_elements(p_hooks->'hooks') with ordinality as t(v,n);
  insert into public.hook_messages(id,garment_id,hook_id,topic,role,body,model,position)
    select (v->>'id')::uuid,p_id,(v->>'hook')::uuid,v->>'topic',v->>'role',v->>'body',left(v->>'model',80),n
    from jsonb_array_elements(p_hooks->'messages') with ordinality as t(v,n);
  insert into public.hook_corrections(id,garment_id,hook_id,kind,before,after)
    select (v->>'id')::uuid,p_id,(v->>'hook')::uuid,v->>'kind',v->'before',v->'after'
    from jsonb_array_elements(p_hooks->'corrections') as t(v)
    on conflict(id) do nothing;
  update public.garment_private set field_origins=p_hooks->'origins',updated_at=now() where id=p_id;
  return result;
end; $$;
revoke all on function public.save_garment_with_hooks(uuid,jsonb,integer,jsonb,jsonb,jsonb),public.valid_hooks(uuid,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.save_garment_with_hooks(uuid,jsonb,integer,jsonb,jsonb,jsonb) to authenticated;

-- Daily limits for the two paid functions of the haakjes-intake, in the same counter table as the
-- photo analysis with their own scopes. The regisseur runs by itself whenever the photos change, so
-- it gets its own limit: 150 in total and 100 per staff member per day. Conversations are short
-- text with at most one small crop: 600 in total and 300 per staff member. Server only.
create function public.consume_regisseur(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare n integer; today date=(now() at time zone 'UTC')::date;
begin
  if not exists(select 1 from public.staff where user_id=p_user) then raise exception 'STAFF_REQUIRED' using errcode='42501'; end if;
  insert into public.analysis_usage values(today,'regisseur:global',1)
  on conflict(day,scope) do update set calls=public.analysis_usage.calls+1 where public.analysis_usage.calls<150
  returning calls into n;
  if n is null then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
  n=null;
  insert into public.analysis_usage values(today,'regisseur:'||p_user::text,1)
  on conflict(day,scope) do update set calls=public.analysis_usage.calls+1 where public.analysis_usage.calls<100
  returning calls into n;
  if n is null then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
end; $$;
create function public.consume_haakje(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare n integer; today date=(now() at time zone 'UTC')::date;
begin
  if not exists(select 1 from public.staff where user_id=p_user) then raise exception 'STAFF_REQUIRED' using errcode='42501'; end if;
  insert into public.analysis_usage values(today,'haakje:global',1)
  on conflict(day,scope) do update set calls=public.analysis_usage.calls+1 where public.analysis_usage.calls<600
  returning calls into n;
  if n is null then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
  n=null;
  insert into public.analysis_usage values(today,'haakje:'||p_user::text,1)
  on conflict(day,scope) do update set calls=public.analysis_usage.calls+1 where public.analysis_usage.calls<300
  returning calls into n;
  if n is null then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
end; $$;
revoke all on function public.consume_regisseur(uuid),public.consume_haakje(uuid) from public,anon,authenticated;
grant execute on function public.consume_regisseur(uuid),public.consume_haakje(uuid) to service_role;
