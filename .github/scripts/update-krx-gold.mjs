import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const SOURCE = 'https://apis.data.go.kr/1160100/GetGeneralProductInfoService_V3/getGoldPriceInfo_V3';
const target = new URL('../../gold-price/krx-close.json', import.meta.url);
const closingDate = (ms) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(ms);
const compact = (date) => date.replaceAll('-', '');

export function selectClose(doc, today, earliest) {
  const { header, body } = doc?.response ?? {};
  if (String(header?.resultCode) !== '00' && String(header?.resultCode) !== '0') throw new Error('Provider did not return success');
  const items = body?.items?.item;
  const rows = Array.isArray(items) ? items : items && typeof items === 'object' ? [items] : [];
  const matches = rows.flatMap((row) => {
    const product = String(row.itmsNm ?? '').trim().replace(/\s+/g, '');
    if (!/^(?:KRX)?금99\.99(?:_?1kg)?$/i.test(product)) return [];
    const d = String(row.basDt ?? '');
    const p = String(row.clpr ?? '');
    if (!/^\d{8}$/.test(d) || !/^\d{1,7}$/.test(p) || Number(p) < 1) return [];
    const tradeDate = d.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    const t = Date.parse(tradeDate);
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0,10) !== tradeDate || tradeDate > today || tradeDate < earliest) return [];
    return [{tradeDate, krwPerGram:Number(p)}];
  }).sort((a,b) => b.tradeDate.localeCompare(a.tradeDate));
  if (!matches.length) throw new Error('No valid recent 1kg benchmark close');
  const quote = matches[0];
  if (matches.some((r) => r.tradeDate === quote.tradeDate && r.krwPerGram !== quote.krwPerGram)) throw new Error('Conflicting closes for the same session');
  return { version: 1, ...quote, instrument: 'KRX_GOLD_9999_1KG', source: '금융위원회·한국거래소', license: '저작자표시-동일조건변경허락', sourceUrl: 'https://www.data.go.kr/data/15094805/openapi.do' };
}

async function run() {
  const key = process.env.DATA_GO_KR_GOLD_SERVICE_KEY?.trim();
  if (!key) { console.log('Gold quote not refreshed: repository secret not configured'); return; }
  const now = Date.now();
  const today = closingDate(now);
  const earliest = closingDate(now - 14 * 86400000);
  const url = new URL(SOURCE);
  url.search = new URLSearchParams({serviceKey:key, resultType:'json', numOfRows:'100', pageNo:'1', beginBasDt:compact(earliest), endBasDt:compact(today)});
  const res = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(20000)});
  if (!res.ok) throw new Error('Provider unavailable');
  const quote = selectClose(await res.json(),today,earliest);
  let prev;
  try { prev = JSON.parse(await readFile(target,'utf8')); } catch(e) { if (e.code !== 'ENOENT') throw e; }
  if (prev?.tradeDate > quote.tradeDate) throw new Error('Provider date is older than the published close');
  const json = JSON.stringify(quote) + '\n';
  if (prev && JSON.stringify(prev) === JSON.stringify(quote)) { console.log('Gold close already current: ' + quote.tradeDate); return; }
  await writeFile(target,json);
  console.log('Verified gold close for ' + quote.tradeDate);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  // Do not log exceptions, request URLs, headers or response bodies (they may expose the key).
  run().catch(() => { console.error('Gold data refresh failed safely; previous published value kept.'); process.exitCode = 1; });
}
