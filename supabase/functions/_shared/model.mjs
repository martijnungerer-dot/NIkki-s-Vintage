// One way to ask a model for JSON, for Gemini and for Claude (docs/haakjes-intake). Which model
// answers is a setting per function (a Supabase secret), so switching needs no code change.
// Keys stay on the server: GEMINI_API_KEY and ANTHROPIC_API_KEY are read here and never returned.
// Errors are short codes (TIMEOUT, NETWORK, BUSY, HTTP_…, EMPTY, NOT_JSON, REFUSED); nothing of
// the request or the answer goes into them, so they are safe to log.
export const providerOf=model=>typeof model!=='string'?null:/^gemini-[a-z0-9.-]+$/.test(model)?'gemini':/^claude-[a-z0-9-]+$/.test(model)?'claude':null;
// Claude models that accept the server-side refusal fallback ("default" picks Anthropic's own choice).
const FALLBACK=/^claude-(sonnet-5-5|opus-5-5|opus-5|fable-5-[12])$/;
const fail=code=>Object.assign(Error(code),{code});
// The schemas in this folder are plain JSON Schema. Gemini wants upper-case types and "nullable".
export function geminiSchema(s){
  if(!s||typeof s!=='object')return s;
  const types=Array.isArray(s.type)?s.type:[s.type], type=types.find(t=>t!=='null');
  const out={type:String(type).toUpperCase()};
  if(types.includes('null'))out.nullable=true;
  if(s.enum)out.enum=s.enum.filter(v=>v!==null);
  if(s.properties)out.properties=Object.fromEntries(Object.entries(s.properties).map(([k,v])=>[k,geminiSchema(v)]));
  if(s.items)out.items=geminiSchema(s.items);
  if(s.required)out.required=s.required;
  return out;
}
export function stripFence(text){
  const m=/^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i.exec(text);
  return m?m[1]:text;
}
const parse=text=>{try{return JSON.parse(stripFence(text));}catch{throw fail('NOT_JSON');}};
// The size Claude sees an image at (high-resolution tier: Claude 4.7 and later). Pixel coordinates
// in an answer refer to this size, so they are divided by it to get 0..1.
export function seenSize(width,height,maxEdge=2576,maxTokens=4784){
  const fits=(w,h)=>Math.ceil(w/28)*28<=maxEdge&&Math.ceil(h/28)*28<=maxEdge&&Math.ceil(w/28)*Math.ceil(h/28)<=maxTokens;
  if(fits(width,height))return [width,height];
  if(height>width){const [h,w]=seenSize(height,width,maxEdge,maxTokens);return [w,h];}
  // Round halves to even, as the API does.
  const round=n=>{const f=Math.floor(n),d=n-f;return d>0.5?f+1:d<0.5?f:f%2?f+1:f;};
  const aspect=width/height;let lo=1,hi=width;
  while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(fits(mid,Math.max(round(mid/aspect),1)))lo=mid;else hi=mid;}
  return [lo,Math.max(round(lo/aspect),1)];
}
// messages: [{role:'user'|'assistant', parts:[{text}|{image:{mimeType,data}}]}]
export function createModels({env,fetcher,Anthropic=null}){
  const noThinking=new Set();
  function configured(model){
    const p=providerOf(model);
    return p==='gemini'?!!env('GEMINI_API_KEY'):p==='claude'?!!env('ANTHROPIC_API_KEY')&&!!Anthropic:false;
  }
  async function gemini({model,system,messages,schema,maxTokens,ms}){
    const body=brief=>JSON.stringify({systemInstruction:{parts:[{text:system}]},
      contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:m.parts.map(p=>p.image?{inlineData:p.image}:{text:p.text})})),
      generationConfig:{responseMimeType:'application/json',responseSchema:geminiSchema(schema),maxOutputTokens:maxTokens,temperature:1,...(brief?{thinkingConfig:{thinkingLevel:'low'}}:{})}});
    const once=brief=>fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',
      {method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env('GEMINI_API_KEY')},body:body(brief),signal:AbortSignal.timeout(ms)});
    let result,answer;
    try{
      result=await once(!noThinking.has(model));answer=await result.json().catch(()=>null);
      // An older model rejects the thinking setting with 400, at no token cost: ask again without it.
      if(result.status===400&&/thinking/i.test(String(answer?.error?.message||''))){noThinking.add(model);result=await once(false);answer=await result.json().catch(()=>null);}
    }catch(error){throw fail(error?.name==='TimeoutError'?'TIMEOUT':'NETWORK');}
    if(result.status===429||result.status===503)throw fail('BUSY');
    if(!result.ok)throw fail('HTTP_'+result.status);
    const candidate=answer?.candidates?.[0];
    const text=candidate?.content?.parts?.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('');
    if(!text)throw fail(answer?.promptFeedback?.blockReason?'REFUSED':'EMPTY');
    return parse(text);
  }
  async function claude({model,system,messages,schema,maxTokens,ms,effort}){
    const client=new Anthropic({apiKey:env('ANTHROPIC_API_KEY'),fetch:fetcher,maxRetries:1,timeout:ms});
    const request={model,max_tokens:maxTokens,system,
      messages:messages.map(m=>({role:m.role,content:m.parts.map(p=>p.image?{type:'image',source:{type:'base64',media_type:p.image.mimeType,data:p.image.data}}:{type:'text',text:p.text})})),
      output_config:{effort,format:{type:'json_schema',schema}}};
    let response;
    try{
      // A safety decline is re-run on Anthropic's recommended fallback model inside the same call.
      response=FALLBACK.test(model)
        ? await client.beta.messages.create({...request,betas:['server-side-fallback-2026-07-01'],fallbacks:'default'})
        : await client.messages.create(request);
    }catch(error){
      if(error instanceof Anthropic.RateLimitError)throw fail('BUSY');
      if(error instanceof Anthropic.APIConnectionTimeoutError)throw fail('TIMEOUT');
      if(error instanceof Anthropic.APIConnectionError)throw fail('NETWORK');
      if(error instanceof Anthropic.APIError)throw fail(error.status===529||error.status===503?'BUSY':'HTTP_'+(Number(error.status)||0));
      throw fail(error?.name==='TimeoutError'?'TIMEOUT':'NETWORK');
    }
    if(response?.stop_reason==='refusal')throw fail('REFUSED');
    const text=(response?.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
    if(!text)throw fail('EMPTY');
    return parse(text);
  }
  // ask({model, system, messages, schema, maxTokens, ms, effort}) -> the parsed JSON answer.
  function ask(options){
    const p=providerOf(options.model);
    if(!configured(options.model))throw fail('NOT_CONFIGURED');
    return p==='gemini'?gemini(options):claude(options);
  }
  return {configured,ask};
}
