import { put, head } from '@vercel/blob';

const out=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const homePath='site/home.json';
const jsonOptions={access:'public',contentType:'application/json',addRandomSuffix:false};

export async function GET(req) {
  const params=new URL(req.url).searchParams;
  const home=params.get('home')==='1';
  const id=params.get('id')||'';
  if(!home&&!/^[\w-]{36}$/.test(id))return out({error:'Invalid gift link.'},400);
  try{
    const {url,uploadedAt}=await head(home?homePath:'gifts/'+id+'.json');
    const res=await fetch(url+(home?'?v='+new Date(uploadedAt).getTime():''),{cache:'no-store'});
    if(!res.ok)return out({error:'Could not retrieve the story.'},502);
    return out(await res.json());
  }catch(error){
    if(error.name==='BlobNotFoundError'||error.statusCode===404||/not found|does not exist/i.test(error.message)){
      return home?out(null):out({error:'Gift not found.'},404);
    }
    return out({error:'Could not reach story storage.'},503);
  }
}

export async function POST(req){
  try{
    const {key,data,gift,publishHome}=await req.json();
    if(!process.env.EDIT_KEY||typeof key!=='string'||key!==process.env.EDIT_KEY)return out({error:'Check your editor password and try again.'},401);
    const id=crypto.randomUUID();
    if(gift&&typeof gift==='object'&&!Array.isArray(gift)){
      const payload=JSON.stringify(gift);
      if(payload.length>500000)return out({error:'Please reduce the size of your story.'},413);
      if(publishHome===true){
        await put(homePath,payload,{...jsonOptions,allowOverwrite:true,cacheControlMaxAge:60});
        return out({home:true});
      }
      await put('gifts/'+id+'.json',payload,jsonOptions);
      return out({id});
    }
    const match=/^data:([\w.+-]+\/[\w.+-]+);base64,([a-z0-9+/=]+)$/i.exec(String(data||''));
    if(!match)return out({error:'Invalid file.'},400);
    const [,type,encoded]=match;
    if(!/^(image\/(jpeg|png|webp)|audio\/[\w.+-]+|font\/[\w.+-]+|application\/(octet-stream|font-woff|x-font-ttf|x-font-opentype))$/i.test(type))return out({error:'Use a supported image, music file or font.'},415);
    const {url}=await put('files/'+id,Buffer.from(encoded,'base64'),{access:'public',contentType:type,addRandomSuffix:false});
    return out({url});
  }catch{
    return out({error:'Unable to save. Check your connection and Vercel Blob settings.'},500);
  }
}

