import { test, expect } from '@playwright/test';
const origin='http://127.0.0.1:4176';
const photo='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMGYwMDAwIi8+PC9zdmc+';
const fixture={
 'khatapro-data':JSON.stringify([{id:'roundtrip-customer-1',name:'Roundtrip Customer',phone:'9876543210',photo,entries:[
 {id:'roundtrip-money-1',kind:'given',givenType:'money',amount:250,paymentMode:'Cash',date:'2027-01-02',note:'Money given'},
 {id:'roundtrip-goods-1',kind:'given',givenType:'goods',amount:425,paymentMode:'Udhaar',date:'2027-01-02',note:'Goods credit'},
 {id:'roundtrip-received-1',kind:'received',amount:100,paymentMode:'UPI',date:'2027-01-02',note:'Received'}]},
 {id:'roundtrip-customer-2',name:'Second Customer',phone:'9123456780',photo:'',entries:[{id:'roundtrip-money-2',kind:'given',givenType:'money',amount:80,paymentMode:'Bank',date:'2027-01-01'}]}]),
 'khatapro-cash-ledger':JSON.stringify({opening:1200,transactions:[{id:'cash-roundtrip-1',kind:'in',amount:300,date:'2027-01-02',note:'Opening adjustment'}]}),
 'khatapro-expenses':JSON.stringify([{id:'expense-roundtrip-1',amount:75,date:'2027-01-02',category:'Stock',note:'Shop expense'}]),
 'khatapro-self-entries':JSON.stringify([{id:'self-roundtrip-1',kind:'income',amount:900,date:'2027-01-02',paymentMode:'UPI',category:'Dukaan Sale',note:'Shop income'}]),
 'khatapro-opening-online':JSON.stringify({upi:500,card:0,bank:700}),
 'khatapro-expense-categories':JSON.stringify(['Stock','Transport']),
 'khatapro-upi-id':'merchant@upi',
 'khatapro-upi-name':'KhataPro Payments'
};
async function readState(page){return page.evaluate(async()=>{
 const keys=['khatapro-data','khatapro-cash-ledger','khatapro-expenses','khatapro-self-entries','khatapro-opening-online','khatapro-expense-categories','khatapro-upi-id','khatapro-upi-name'];
 const local=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));const dbs=await indexedDB.databases();let media=null;
 if(dbs.some(db=>db.name==='khatapro-media'))media=await new Promise((resolve,reject)=>{const r=indexedDB.open('khatapro-media',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains('photos')){resolve(null);return;}const tx=db.transaction('photos','readonly');const g=tx.objectStore('photos').get('customer:roundtrip-customer-1');g.onsuccess=()=>resolve(g.result?{mimeType:g.result.mimeType,hasData:!!(g.result.data||g.result.blob||g.result.photo)}:null);g.onerror=()=>reject(g.error);};});
 return {local,media};
});}
async function waitWorker(page,cache){await page.waitForFunction(async()=>{const r=await navigator.serviceWorker.getRegistration('/');return !!r?.active&&r.active.state==='activated';},null,{timeout:30000});await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/');if(!r)throw Error('SW missing');await r.update();});await page.waitForFunction(async c=>{const keys=await caches.keys();const r=await navigator.serviceWorker.getRegistration('/');return keys.some(k=>k.includes(c))&&!!r?.active&&r.active.state==='activated';},cache,{timeout:30000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});}
test('v114 -> v115 -> v114 same-origin service-worker data and photo roundtrip',async({page})=>{
 await page.addInitScript(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v);},fixture);
 await page.goto(origin);await waitWorker(page,'khatapro-v114');const baseline=await readState(page);
 expect(baseline.local['khatapro-data']).toContain('Roundtrip Customer');expect(baseline.local['khatapro-data']).toContain('roundtrip-goods-1');expect(baseline.local['khatapro-cash-ledger']).toContain('1200');expect(baseline.local['khatapro-expenses']).toContain('expense-roundtrip-1');expect(baseline.local['khatapro-self-entries']).toContain('self-roundtrip-1');expect(baseline.local['khatapro-data']).toContain(photo);
 await expect(page.getByText('KhataPro',{exact:true}).first()).toBeVisible();
 await page.request.post(origin+'/__switch',{data:'v115'});await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/');await r?.update();});await page.reload();await waitWorker(page,'khatapro-v115');await expect(page.getByText('KhataPro',{exact:true}).first()).toBeVisible();
 const upgraded=await readState(page);expect(upgraded.local).toEqual(baseline.local);expect(upgraded.media?.mimeType).toBe('image/svg+xml');expect(upgraded.media?.hasData).toBe(true);
 await page.request.post(origin+'/__switch',{data:'v114'});await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/');await r?.update();});await page.reload();await waitWorker(page,'khatapro-v114');await expect(page.getByText('KhataPro',{exact:true}).first()).toBeVisible();
 const rolledBack=await readState(page);expect(rolledBack.local).toEqual(baseline.local);expect(rolledBack.local['khatapro-data']).toContain(photo);expect(rolledBack.local['khatapro-data']).toContain('roundtrip-goods-1');
});
