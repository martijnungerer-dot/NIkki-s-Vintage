-- Specialisten per onderdeel (plan 14 December 2026, docs/AI-SAMENWERKING.md).
-- Every hook gets an open "part" next to its rough category: knopen, ritsen, voering, zakken, …
-- The knowledge base per part is built from these. Additive only: the column may be empty (older
-- hooks), the categories stay as they are, and the save function only learns to store the part.

alter table public.garment_hooks add column part text
  constraint hook_part check (part is null or (length(part) between 1 and 40 and part=lower(part)));
create index garment_hooks_part on public.garment_hooks(part) where origin='mens';

create or replace function public.save_garment_with_hooks(p_id uuid,p_data jsonb,p_version integer,p_internal jsonb,p_ai jsonb,p_hooks jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform public.require_staff();
  if public.valid_hooks(p_id,coalesce(p_data->'images','[]'::jsonb),p_internal,p_hooks) is not true then raise exception 'INVALID_HOOKS' using errcode='22023'; end if;
  result:=public.save_garment_with_private(p_id,p_data,p_version,p_internal,p_ai);
  delete from public.hook_messages where garment_id=p_id;
  delete from public.garment_hooks where garment_id=p_id;
  insert into public.garment_hooks(id,garment_id,photo,x,y,label,value,category,origin,finding,ai_original,position,part)
    select (v->>'id')::uuid,p_id,v->>'photo',(v->>'x')::numeric,(v->>'y')::numeric,btrim(v->>'label'),v->>'value',v->>'category',v->>'origin',
      nullif(btrim(coalesce(v->>'finding','')),''),case when jsonb_typeof(v->'ai')='object' then v->'ai' end,n,
      -- The part (knopen, voering, …): short, lower case; anything else is left out rather than refused.
      case when jsonb_typeof(v->'part')='string' and length(btrim(v->>'part')) between 1 and 40 then lower(btrim(v->>'part')) end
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
