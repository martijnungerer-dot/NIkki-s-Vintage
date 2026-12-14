// Build transforms are contracts: never silently skip or ambiguously repeat a patch.
export function replaceExactly(source, anchor, replacement, {file, name=anchor, count=1}) {
  if(typeof anchor !== 'string' || !anchor || !Number.isInteger(count) || count<1) throw Error('Invalid build anchor contract');
  const found=source.split(anchor).length-1;
  if(found!==count) throw Error(`[build] ${file}: anchor ${JSON.stringify(name)} expected ${count} occurrence(s), found ${found}. Restore the anchor or update the integration and its tests.`);
  // split/join inserts source literally, including $&, $` and $$ in embedded code.
  return source.split(anchor).join(replacement);
}
