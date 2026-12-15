// Een gesprek dat Nikki zelf met Gemini voerde (docs/haakjes-intake/GEMINI-GESPREK.md): de tekst opschonen
// voordat hij naar een model gaat. Gedeeld door regisseur en gesprek.
export const MAX_CHAT_TEXT=30000;
// Bedragen uit de tekst halen voordat ze naar een model gaan: inkoop- en verkoopprijzen zijn privé
// (AGENTS.md). De prompt vraagt het daarnaast ook.
export function scrubAmounts(text){
  return String(text).replace(/(?:€|\beur\b|\beuro\b|\$|£)\s*\d+(?:[.,\s]\d+)*(?:,-)?|\d+(?:[.,\s]\d+)*\s*(?:€|euros?\b|eur\b)|\d+(?:[.,]\d+)*,-/gi,'[bedrag]');
}
// De gesprekstekst opgeschoond: geen stuurtekens, geen bedragen, ingekort. Leeg blijft leeg.
export function cleanChatText(raw){
  return scrubAmounts(String(raw).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,' ').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n')).trim().slice(0,MAX_CHAT_TEXT);
}
