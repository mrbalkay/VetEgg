// App Store Connect API istemcisi. Depo herkese açık: günlüğe anahtar, kimlik ya da kişi bilgisi yazılmaz.
import { createPrivateKey, sign } from 'node:crypto';

const { KEY = '', KEY_ID = '', ISSUER = '', ASC_ADRES = 'https://api.appstoreconnect.apple.com' } = process.env;
export const ID = 'net.balkay.vetegg', keyText = KEY.trim();
export const die = m => { console.log(`::error::${m}`); process.exit(1); };
const missing = Object.entries({ APP_STORE_CONNECT_API_KEY: KEY, APP_STORE_CONNECT_KEY_ID: KEY_ID, APP_STORE_CONNECT_ISSUER_ID: ISSUER }).filter(([, v]) => !v.trim()).map(([k]) => k);
if (missing.length) die(`GitHub Secrets eksik: ${missing.join(', ')} (mobil/README.md, 4. bölüm)`);
let key; try { key = createPrivateKey(keyText); } catch { die('APP_STORE_CONNECT_API_KEY okunamadı. .p8 dosyasının tamamını, BEGIN ve END satırlarıyla yapıştır.'); }

let token = '', until = 0;
function jwt() { // en çok 20 dakika geçerli olabilir, uzun beklemede yenilenir
  const now = Math.floor(Date.now() / 1000); if (now < until - 60) return token;
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'); until = now + 600;
  const head = `${b({ alg: 'ES256', kid: KEY_ID.trim(), typ: 'JWT' })}.${b({ iss: ISSUER.trim(), iat: now, exp: until, aud: 'appstoreconnect-v1' })}`;
  return token = `${head}.${sign('sha256', Buffer.from(head), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
// Apple'ın yanıtında geçen e-posta ve kayıt numaraları günlükte görünmesin.
const clean = t => t.replace(/\S+@\S+/g, '(e-posta)').replace(/[0-9a-f]{8}-[0-9a-f-]{27,}|\b\d{7,}\b/gi, '(kimlik)');
export class AscError extends Error { constructor(status, errors) { super(`${status}: ${clean([...new Set((errors ?? []).flatMap(e => [e, ...Object.values(e.meta?.associatedErrors ?? {}).flat()]).map(e => e.detail ?? e.title))].join(' | '))}`); this.status = status; } }
export async function call(method, path, body) {
  for (let n = 0; ; n++) {
    const r = await fetch(ASC_ADRES + path, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    if ((r.status === 429 || (r.status >= 500 && method === 'GET')) && n < 4) { await new Promise(ok => setTimeout(ok, 3000 * 2 ** n)); continue; }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) die('App Store Connect anahtarı kabul edilmedi. Key ID, Issuer ID ve .p8 aynı anahtara ait olmalı.');
    if (!r.ok) throw new AscError(r.status, j.errors);
    return j;
  }
}
export const get = async path => (await call('GET', path)).data;
export const none = async p => { try { return await get(p); } catch (e) { if (e.status === 404) return null; throw e; } };
export const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY', 'READY_FOR_REVIEW'];
export const one = (type, id) => ({ data: { type, id } });
const doc = (type, attributes, relationships, id) => ({ data: { type, ...(id && { id }), ...(attributes && { attributes }), ...(relationships && { relationships }) } });
export const post = async (type, attributes, relationships, included) => (await call('POST', `/${VERSION[type] ?? 'v1'}/${type}`, { ...doc(type, attributes, relationships), ...(included && { included }) })).data;
export const patch = async (type, id, attributes, relationships) => (await call('PATCH', `/v1/${type}/${id}`, doc(type, attributes, relationships, id))).data;
const VERSION = { appAvailabilities: 'v2' };

// Filtre benzer kimlikleri de getirebilir, birebir eşleşen aranır.
export const findBundle = async () => (await get(`/v1/bundleIds?filter[identifier]=${ID}&limit=200`)).find(x => x.attributes.identifier === ID);
export const findApp = async () => (await get(`/v1/apps?filter[bundleId]=${ID}&limit=200`)).find(x => x.attributes.bundleId === ID);
