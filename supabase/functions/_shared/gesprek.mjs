// Een gesprek dat Nikki zelf met Gemini voerde (docs/haakjes-intake/GEMINI-GESPREK.md): de tekst opschonen
// voordat hij naar een model gaat. Gedeeld door regisseur en gesprek.
export const MAX_CHAT_TEXT=30000;
// Privégegevens uit de tekst halen voordat ze naar een model gaan (AGENTS.md: inkoop- en verkoopprijzen,
// klantgegevens nooit naar een AI). Weg gaan: bedragen met een valuta, kale getallen vlak na een prijswoord
// (inkoop 80, verkocht voor 250), e-mailadressen, telefoonnummers, IBAN's en postcodes. Namen zijn niet
// betrouwbaar te herkennen; de prompt vraagt ze niet over te nemen en er wordt niets van het gesprek bewaard.
const PRICE_WORDS='(?:inkoop(?:prijs)?|verkoop(?:prijs)?|vraagprijs|prijs|kosten|kost|kostte|betaald|betaalde|gekocht voor|verkocht voor|waarde|waard|bod|marge|winst)';
export function scrubAmounts(text){
  return String(text)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[e-mail]')
    .replace(/\b[A-Z]{2}\d{2}\s?(?:[A-Z0-9]{4}\s?){2,7}[A-Z0-9]{1,4}\b/g,'[rekening]')
    .replace(/(?:\+|00)\d{1,3}[\s-]?\(?\d{1,4}\)?(?:[\s-]?\d{2,4}){2,4}|\b0\d{1,3}[\s-]?\d{6,8}\b|\b06[\s-]?\d{8}\b/g,'[telefoon]')
    .replace(/\b\d{4}\s?[A-Z]{2}\b/g,'[postcode]')
    .replace(/(?:€|\beur\b|\beuro\b|\$|£)\s*\d+(?:[.,\s]\d+)*(?:,-)?|\d+(?:[.,\s]\d+)*\s*(?:€|euros?\b|eur\b)|\d+(?:[.,]\d+)*,-/gi,'[bedrag]')
    .replace(new RegExp('\\b('+PRICE_WORDS+')(\\s*(?:is|was|van|voor|rond|ongeveer|zo\'n|:|=|-)?\\s*(?:is|was|van|voor|rond|ongeveer|zo\'n)?\\s*)\\d+(?:[.,]\\d+)*','gi'),'$1$2[bedrag]')
    .replace(/\d+(?:[.,]\d+)*(?=\s*(?:waard|gekost|betaald|opgebracht)\b)/gi,'[bedrag]');
}
// De gesprekstekst opgeschoond: geen stuurtekens, geen bedragen, ingekort. Leeg blijft leeg.
export function cleanChatText(raw){
  return scrubAmounts(String(raw).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,' ').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n')).trim().slice(0,MAX_CHAT_TEXT);
}
