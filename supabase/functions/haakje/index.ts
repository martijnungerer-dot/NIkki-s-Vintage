import Anthropic from 'npm:@anthropic-ai/sdk@1.20.0';
import {createHandler} from './handler.mjs';
Deno.serve(createHandler({env:name=>Deno.env.get(name),fetcher:fetch,Anthropic}));
