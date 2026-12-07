import {api} from '../lib/api.mjs';
export default {async fetch(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/api/board')return api(req,env);
 if(u.pathname.startsWith('/api/'))return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
 return env.ASSETS.fetch(req);
}};
