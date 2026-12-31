import { put, head } from '@vercel/blob';
const out = (b, status = 200) => Response.json(b, { status });
export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[\w-]{36}$/.test(id)) return out({ error: 'Bad link' }, 400);
  try {
    const { url } = await head(`gifts/${id}.json`);
    return out(await (await fetch(url)).json());
  } catch { return out({ error: 'Gift not found' }, 404); }
}
export async function POST(req) {
  try {
    const { key, data, gift } = await req.json();
    if (!process.env.EDIT_KEY || key !== process.env.EDIT_KEY) return out({ error: 'Wrong password' }, 401);
    const id = crypto.randomUUID();
    if (gift) {
      await put(`gifts/${id}.json`, JSON.stringify(gift), { access: 'public', contentType: 'application/json' });
      return out({ id });
    }
    const m = /^data:([^;,]*)[^,]*;base64,(.*)$/s.exec(data);
    const type = /^(image\/jpeg|audio\/|font\/)/.test(m[1]) ? m[1] : 'application/octet-stream';
    const { url } = await put(`files/${id}`, Buffer.from(m[2], 'base64'), { access: 'public', contentType: type });
    return out({ url });
  } catch (e) { return out({ error: e.message }, 500); }
}
