// Een Gemini-deellink lezen (docs/haakjes-intake/GEMINI-GESPREK.md). Nikki plakt de link van een gesprek dat
// ze zelf met Gemini voerde; deze functie haalt de tekst op en geeft die terug, zodat de regisseur hem kan
// gebruiken. Een deelpagina van Gemini toont zijn tekst pas in een browser, daarom gaat het via de
// browserdienst van Cloudflare (Browser Run, markdown). Alleen voor beheer, met de daglimiet van de
// gesprekken; er wordt niets bewaard en er gaat niets naar een taalmodel.
import {enter} from '../_shared/gate.mjs';
import {cleanChatText} from '../_shared/gesprek.mjs';
const MAX_BODY=4096, MIN_TEXT=80;
// Alleen een echte deellink van Gemini; nooit een ander adres (de server haalt de pagina op).
export function shareLink(raw){
  if(typeof raw!=='string'||raw.length>300)return null;
  let url;try{url=new URL(raw.trim());}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  const id=url.hostname==='gemini.google.com'?/^\/share\/([A-Za-z0-9_-]{6,64})\/?$/.exec(url.pathname)?.[1]
    :url.hostname==='g.co'?/^\/gemini\/share\/([A-Za-z0-9_-]{6,64})\/?$/.exec(url.pathname)?.[1]:null;
  return id?(url.hostname==='g.co'?'https://g.co/gemini/share/':'https://gemini.google.com/share/')+id:null;
}
export function createHandler({env,fetcher,log=message=>console.warn(message)}){
  return async req=>{
    const gate=await enter(req,{env,fetcher,maxBytes:MAX_BODY});
    if(gate.response)return gate.response;
    const {reply,body,consume}=gate;
    const account=env('CLOUDFLARE_ACCOUNT_ID'),token=env('CLOUDFLARE_BROWSER_TOKEN');
    if(!account||!token||!/^[a-f0-9]{32}$/.test(account))return reply(503,{error:'NOT_CONFIGURED'});
    const link=shareLink(body?.link);
    if(!link)return reply(400,{error:'BAD_LINK'});
    const limited=await consume('consume_haakje');if(limited)return limited;
    // Alleen een korte code in het logboek: nooit de link, de sleutel of de tekst.
    let result,answer;
    try{
      result=await fetcher('https://api.cloudflare.com/client/v4/accounts/'+account+'/browser-run/markdown',{method:'POST',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
        body:JSON.stringify({url:link,gotoOptions:{waitUntil:'networkidle0',timeout:30000}}),signal:AbortSignal.timeout(45000)});
      answer=await result.json().catch(()=>null);
    }catch(error){log('gesprek failed: '+(error?.name==='TimeoutError'?'TIMEOUT':'NETWORK'));return reply(504,{error:'READ_TIMEOUT'});}
    if(result.status===429){log('gesprek failed: BUSY');return reply(503,{error:'READ_BUSY'});}
    if(!result.ok||answer?.success!==true||typeof answer.result!=='string'){log('gesprek failed: HTTP_'+result.status);return reply(502,{error:'READ_FAILED'});}
    const tekst=cleanChatText(answer.result);
    // Een verlopen, verwijderde of privé link geeft alleen een kale pagina.
    if(tekst.length<MIN_TEXT)return reply(422,{error:'NOT_A_CHAT'});
    return reply(200,{tekst});
  };
}
