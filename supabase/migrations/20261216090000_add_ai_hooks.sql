-- Haakjes in elk stuk (Martijn, 15 December 2026): pieces saved before the haakjes-intake get hooks
-- from the regisseur, all in one round. Only additive: this function writes AI proposals as hooks for
-- a piece that has none yet. It never touches the garment, its version, its status (a sold piece stays
-- sold), its private fields or anything a person wrote. A piece that already has hooks is left alone,
-- so a later save by Nikki (save_garment_with_hooks) always wins and nothing is ever doubled.
create function public.add_ai_hooks(p_id uuid,p_hooks jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare item jsonb; internal jsonb; one jsonb; added integer;
begin
  perform public.require_staff();
  -- Lock the piece, so two devices doing the round at the same time cannot both add hooks.
  select data into item from public.garments where id=p_id for update;
  if item is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if exists(select 1 from public.garment_hooks where garment_id=p_id) then return 0; end if;
  select coalesce(internal_images,'[]'::jsonb) into internal from public.garment_private where id=p_id;
  -- Only AI proposals, without conversations or corrections: those always come from a person.
  if jsonb_typeof(p_hooks)<>'array' or jsonb_array_length(p_hooks)=0 then return 0; end if;
  for one in select jsonb_array_elements(p_hooks) loop
    if jsonb_typeof(one)<>'object' or one->>'origin' is distinct from 'ai' then raise exception 'INVALID_HOOKS' using errcode='22023'; end if;
  end loop;
  if public.valid_hooks(p_id,coalesce(item->'images','[]'::jsonb),coalesce(internal,'[]'::jsonb),
    jsonb_build_object('hooks',p_hooks,'messages','[]'::jsonb,'corrections','[]'::jsonb,'origins','{}'::jsonb)) is not true
  then raise exception 'INVALID_HOOKS' using errcode='22023'; end if;
  insert into public.garment_hooks(id,garment_id,photo,x,y,label,value,category,origin,finding,ai_original,position,part)
    select (v->>'id')::uuid,p_id,v->>'photo',(v->>'x')::numeric,(v->>'y')::numeric,btrim(v->>'label'),v->>'value',v->>'category','ai',
      null,case when jsonb_typeof(v->'ai')='object' then v->'ai' end,n,
      case when jsonb_typeof(v->'part')='string' and length(btrim(v->>'part')) between 1 and 40 then lower(btrim(v->>'part')) end
    from jsonb_array_elements(p_hooks) with ordinality as t(v,n);
  get diagnostics added=row_count;
  return added;
end; $$;
revoke all on function public.add_ai_hooks(uuid,jsonb) from public,anon;
grant execute on function public.add_ai_hooks(uuid,jsonb) to authenticated;
