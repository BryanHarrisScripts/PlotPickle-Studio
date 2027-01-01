/* Local-only Cloudflare WASM import adapter. Compile the real unchanged module;
   don't emulate voices or modify the hosted runtime. */
import {registerHooks} from 'node:module';
registerHooks({load(url, context, nextLoad) {
  if (url.endsWith('/voice/pocket-payload.wasm')) return {
    format:'module', shortCircuit:true,
    source:"import {readFileSync} from 'node:fs'; export default new WebAssembly.Module(readFileSync(new URL(import.meta.url)));"
  };
  return nextLoad(url,context);
}});
