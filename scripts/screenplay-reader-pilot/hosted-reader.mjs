// Authenticated workspace reader only. No MCP tools, Chat widget, or question capture.
export const readerRoute = '/learn/screenplay-reader/the-second-chime/';
export function readerWorkspace({ files }) {
  const headers = {'cache-control':'private, no-store','x-content-type-options':'nosniff'};
  const csp = "default-src 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  return {
    async fetch(request) {
      const url=new URL(request.url);
      if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
      if(!url.pathname.startsWith(readerRoute))return new Response('Not found',{status:404,headers});
      if(!request.headers.get('oai-authenticated-user-id'))return Response.redirect(new URL('/signin-with-chatgpt?returnTo='+encodeURIComponent(url.pathname),url),302);
      const key=url.pathname.slice(readerRoute.length)||'index.html';
      if(!Object.hasOwn(files,key))return new Response('Not found',{status:404,headers});
      const asset=files[key];
      const data=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
      return new Response(request.method==='HEAD'?null:data,{headers:{...headers,'content-type':asset.type,'content-security-policy':csp,'content-length':String(data.length)}});
    },
  };
}
