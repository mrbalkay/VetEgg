// Uygulama içi satın alma: App Store ve Google Play. Pro'yu sunucu, mağazaya sorup açar;
// satın alım ancak sunucu tanıyınca mağazada tamamlanır, yarım kalırsa sonraki açılışta yeniden denenir.
import { inApp, platform, cloud, bought, verify } from './store.js';

const IDS = ['vetegg_pro_aylik', 'vetegg_pro_yillik'], DAY = 86400e3;
const P = inApp ? window.Capacitor.registerPlugin('NativePurchases') : null;
export const storeName = platform === 'ios' ? 'App Store' : 'Google Play';
export const onSale = () => inApp && cloud.market[platform] === true;
export let plans = null; // null: henüz sorulmadı, []: mağaza ürün vermedi

const refOf = t => String((platform === 'ios' ? t.transactionId : t.purchaseToken) ?? '');
const ours = l => (l ?? []).filter(t => IDS.includes(t.productIdentifier) && refOf(t));

export async function loadPlans() {
  try {
    const { products } = await P.getProducts({ productIdentifiers: IDS, productType: 'subs' });
    // Google her teklif için ayrı ürün döndürür; teklifsiz temel plan, yinelenen gerçek fiyattır.
    // Eklenti Android'de adları ters kullanır: ürün kimliği planIdentifier'da, temel plan identifier'dadır.
    plans = IDS.flatMap((id, i) => {
      const p = products.find(x => (platform === 'ios' ? x.identifier : x.planIdentifier) === id && !x.offerId);
      return p ? [{ id, yearly: i === 1, price: p.priceString, more: platform === 'ios' ? {} : { planIdentifier: p.identifier, offerToken: p.offerToken } }] : [];
    });
  } catch { plans = []; }
  return plans;
}

async function settle(t, byUser) {
  const ref = refOf(t), r = await verify(ref, byUser);
  // 400: mağaza bu alımı tanımıyor. Tamamlanmazsa her açılışta yeniden gelir.
  if (r.ok || r.status === 400) await P.finishTransaction({ transactionId: ref }).catch(() => { /* Android'de sunucu onaylamış olabilir */ });
  return r;
}

export async function buy(id) {
  await loadPlans(); // Google'ın teklif anahtarı eskiyebilir
  const p = plans.find(x => x.id === id); if (!p) return { ok: false, msg: `${storeName} şu an yanıt vermiyor. Biraz sonra yine dene.` };
  let t;
  try {
    t = await P.purchaseProduct({ productIdentifier: id, productType: 'subs', autoAcknowledgePurchases: false, ...p.more });
  } catch (e) {
    const why = `${e?.code ?? ''} ${e?.message ?? ''}`;
    if (/cancel/i.test(why)) return { ok: false, msg: '' };
    if (/pending/i.test(why)) return { ok: false, msg: 'Ödeme onay bekliyor. Onaylanınca Pro kendiliğinden açılır.' };
    if (/ALREADY_OWNED/.test(why)) return restore();
    return { ok: false, msg: `Satın alma tamamlanamadı. ${storeName} hesabını kontrol edip yine dene.` };
  }
  const r = await settle(t, true);
  if (r.ok && !r.until) return { ok: false, msg: 'Bu aboneliğin süresi dolmuş görünüyor. Geri yükle ile yine dene.' };
  return r.ok ? { ok: true, msg: 'Pro açıldı. Tadını çıkar!' } : { ok: false, msg: r.status === 0 ? 'Ödeme alındı ama sunucuya ulaşılamadı. İnternet gelince Pro kendiliğinden açılır.' : r.msg };
}

const owned = async () => ours((await P.getPurchases({ productType: 'subs', onlyCurrentEntitlements: true })).purchases);
export async function restore() {
  try {
    if (platform === 'ios') await P.restorePurchases();
    let last = null;
    for (const t of await owned()) { const r = await settle(t, true); if (r.ok && r.until) return { ok: true, msg: 'Aboneliğin geri yüklendi, Pro açık.' }; last = r; }
    return { ok: false, msg: last && !last.ok ? last.msg : `Bu ${storeName} hesabında etkin VetEgg Pro aboneliği yok.` };
  } catch (e) { return { ok: false, msg: /cancel/i.test(e?.message ?? '') ? '' : `${storeName} hesabına ulaşılamadı. Biraz sonra yine dene.` }; }
}
export const manage = () => P.manageSubscriptions().catch(() => {});

// Açılışta ve öne gelince: yarım kalan alımları bitirir, günde bir aboneliği yeniler. force: hesap değişti.
let checking = null;
export function check(force = false) {
  if (!onSale()) return Promise.resolve();
  return checking ??= (async () => {
    try {
      for (const t of ours((await P.getUnfinishedTransactions()).transactions)) await settle(t, false);
      if (force || Date.now() - bought.at > DAY || bought.until && bought.until * 1000 < Date.now() + 3600e3) {
        const l = await owned();
        if (l.length) for (const t of l) await settle(t, false);
        else if (bought.until) await verify(bought.ref); // mağazada görünmüyor: iade veya iptal olabilir
      }
    } catch { /* mağazaya ulaşılamadı, sonra yine denenir */ }
  })().finally(() => { checking = null; });
}
export function init(onChange) {
  if (inApp) P.addListener('transactionUpdated', t => { if (ours([t]).length) settle(t, false).then(onChange); });
}
