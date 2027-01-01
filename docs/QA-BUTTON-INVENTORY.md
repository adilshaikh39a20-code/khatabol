# KhataPro — Button QA Inventory

Generated from `stable-v2` source. Status is PASS only when a Playwright test actually clicks and verifies the action; unexercised buttons remain NOT TESTED. The inventory is a source-level list, not proof that every action works.

## User PWA

| # | Source line | Button label / text | Handler | Status |
|---:|---:|---|---|---|
| 1 | 319 | Samajh gaya | `()=>setInstallHelpOpen(false)` | NOT TESTED |
| 2 | 321 | Add Customer | `openAdd` | NOT TESTED |
| 3 | 321 | Phone not added / entry / entries / · 0?'red':'green'}>₹ | `()=>setPerson(p.id)` | NOT TESTED |
| 4 | 321 | Aur 100 customers dekhein | `()=>setCustomerListLimit(limit=>Math.min(limit+100,visiblePeople.length))` | NOT TESTED |
| 5 | 321 | INSTALL APP | `()=>void handleInstallApp()` | NOT TESTED |
| 6 | 321 | Kamai Add Karein / ＋ | `()=>{setEditingSelfId(null);setSelfKind('income');setSelfAmount('');setSelfDate(today());setSelfMode('Cash');setSelfCategory('Dukaan Sale');setSelfNot` | NOT TESTED |
| 7 | 321 | Kharcha Add Karein / ＋ | `()=>{setEditingExpenseId(null);setExpenseAmount('');setExpenseDate(today());setExpenseCategory('Other');setExpenseNote('');setExpensePaymentMode('Cash` | NOT TESTED |
| 8 | 321 | ⋮ | `event=>{if(ledgerMenu?.id===e.id){setLedgerMenu(null);return}const rect=event.currentTarget.getBoundingClientRect();const menuWidth=124;const menuHeig` | NOT TESTED |
| 9 | 321 | Edit | `()=>{setLedgerMenu(null);editSelfEntry(e)}` | NOT TESTED |
| 10 | 321 | Delete | `()=>{setLedgerMenu(null);deleteSelfEntry(e.id)}` | NOT TESTED |
| 11 | 322 | Share Report | `()=>setShareReportOpen(true)` | NOT TESTED |
| 12 | 323 | (dynamic label; inspect handler) | `()=>setReportPeriod(x)` | NOT TESTED |
| 13 | 336 | (dynamic label; inspect handler) | `()=>setShareReportPeriod(p)` | NOT TESTED |
| 14 | 336 | Select All | `()=>setShareReportOptions({today:true,week:true,month:true,year:true,categories:true,entries:true,customers:true,cash:true,online:true,self:true,modes` | NOT TESTED |
| 15 | 336 | Clear All | `()=>setShareReportOptions({today:false,week:false,month:false,year:false,categories:false,entries:false,customers:false,cash:false,online:false,self:f` | NOT TESTED |
| 16 | 336 | Generate Report / Bill | `()=>{if(shareReportPeriod==='Custom'&&(!validLedgerDate(shareReportFrom)//!validLedgerDate(shareReportTo)//shareReportFrom>shareReportTo)){setShareRep` | NOT TESTED |
| 17 | 337 | WhatsApp Share | `shareReportWhatsApp` | NOT TESTED |
| 18 | 337 | Download PDF / Print | `openReportPrint` | NOT TESTED |
| 19 | 337 | Save as Image | `downloadReportImage` | NOT TESTED |
| 20 | 337 | Copy as Text | `copyReportText` | NOT TESTED |
| 21 | 339 | Share App | `()=>void shareAppWhatsApp()` | NOT TESTED |
| 22 | 339 | Backup | `backup` | NOT TESTED |
| 23 | 339 | Baad me | `dismissBackupReminder` | NOT TESTED |
| 24 | 339 | Backup / 1 tap JSON backup download | `backup` | NOT TESTED |
| 25 | 339 | Backup Share on WhatsApp / WhatsApp share sheet se apne chat me bhejein | `shareBackupWhatsApp` | NOT TESTED |
| 26 | 339 | Backup Restore / Import a KhataPro JSON backup · Merge only | `()=>restoreRef.current?.click()` | NOT TESTED |
| 27 | 339 | Restore Customer | `()=>restorePerson(p.id)` | NOT TESTED |
| 28 | 339 | Restore | `()=>restoreEntry(p.id,e.id)` | NOT TESTED |
| 29 | 339 | Share App / KhataPro ka link doston ke saath share karein. | `()=>void shareAppWhatsApp()` | NOT TESTED |
| 30 | 340 | (dynamic label; inspect handler) | `()=>{if(screenDepth>0)closeCurrentScreen();setTab(t)}` | NOT TESTED |
| 31 | 341 | Diya (Udhaar) | `()=>setQuickKind('given')` | NOT TESTED |
| 32 | 341 | Liya / Payment | `()=>setQuickKind('received')` | NOT TESTED |
| 33 | 341 | Naya Customer add karein | `()=>{setQuickAddCustomer(true);setQuickOpen(false);openAdd()}` | NOT TESTED |
| 34 | 341 | ₹ · | `()=>{setPerson(p.id);setKind(quickKind);setGivenType(null);setDate(today());setPaymentMode('Cash');setEntryDueDate('');setIsPartial(false);setNewEntry` | NOT TESTED |
| 35 | 342 | WhatsApp Share | `()=>void shareCustomerBill()` | NOT TESTED |
| 36 | 342 | Save as Image | `()=>void downloadCustomerBill()` | NOT TESTED |
| 37 | 343 | Edit Profile | `()=>openEdit(active)` | NOT TESTED |
| 38 | 343 | Share Statement Summary on WhatsApp | `()=>shareStatementWhatsApp(active)` | NOT TESTED |
| 39 | 343 | Share Full Statement | `()=>void shareHistoryImage(active)` | NOT TESTED |
| 40 | 343 | Reminder Screen / Due | `e=>{e.stopPropagation();openReminder(active)}` | NOT TESTED |
| 41 | 343 | Move Customer to Recycle Bin | `()=>movePersonToBin(active.id)` | NOT TESTED |
| 42 | 343 | Add Entry | `()=>{setEditingEntryId(null);setNewEntry(true)}` | NOT TESTED |
| 43 | 343 | Generating Bill... / Share Bill | `()=>void generateCustomerBill(active)` | NOT TESTED |
| 44 | 343 | Edit | `()=>editCustomerEntry(e)` | NOT TESTED |
| 45 | 343 | Recycle | `()=>moveEntryToBin(e.id)` | NOT TESTED |
| 46 | 344 | Payment QR Bhejo | `()=>sharePaymentQr(Math.max(0,bal(reminderActive)),reminderActive.name)` | NOT TESTED |
| 47 | 344 | Snooze | `()=>setSnoozeMenu(v=>!v)` | NOT TESTED |
| 48 | 344 | days | `()=>snooze(d)` | NOT TESTED |
| 49 | 344 | Save Payment | `markPayment` | NOT TESTED |
| 50 | 344 | Resume Reminders | `resumeReminders` | NOT TESTED |
| 51 | 344 | Hamesha Ke Liye Band Karo | `stopReminders` | NOT TESTED |
| 52 | 345 | Download QR | `()=>downloadPaymentQr()` | NOT TESTED |
| 53 | 345 | WhatsApp Bhejo | `()=>sharePaymentQr()` | NOT TESTED |
| 54 | 345 | Edit UPI | `()=>{setUpiModal(false);openUpiSetup()}` | NOT TESTED |
| 55 | 345 | Remove UPI | `()=>{if(confirm(tr("UPI details remove karein?","Remove UPI details?","UPI تفصیلات ہٹائیں؟"))){localStorage.removeItem('khatapro-upi-id');localStorage` | NOT TESTED |
| 56 | 346 | Save UPI & Generate QR | `saveUpi` | NOT TESTED |
| 57 | 347 | Camera | `()=>cameraRef.current?.click()` | NOT TESTED |
| 58 | 347 | Gallery | `()=>galleryRef.current?.click()` | NOT TESTED |
| 59 | 347 | Remove photo | `()=>setPhoto('')` | NOT TESTED |
| 60 | 347 | Set Current Location | `async()=>{try{const pos=Capacitor.isNativePlatform()?await Geolocation.getCurrentPosition({enableHighAccuracy:false,timeout:10000}):await new Promise<` | NOT TESTED |
| 61 | 347 | Update Customer / Save Customer | `addP` | NOT TESTED |
| 62 | 348 | Save Kamai | `()=>{if(saveSelfEntry())closeIncomeForm()}` | NOT TESTED |
| 63 | 348 | Cash In (+) | `()=>setCashKind("in")` | NOT TESTED |
| 64 | 348 | Cash Out (−) | `()=>setCashKind("out")` | NOT TESTED |
| 65 | 348 | ₹ | `()=>setCashAmount(String(v))` | NOT TESTED |
| 66 | 348 | Today | `()=>setCashDate(today())` | NOT TESTED |
| 67 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setCashDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(` | NOT TESTED |
| 68 | 348 | Save Cash Entry | `()=>{if(addCashTxn())setQuickCashOpen(false)}` | NOT TESTED |
| 69 | 348 | ₹ | `()=>setExpenseAmount(String(v))` | NOT TESTED |
| 70 | 348 | (dynamic label; inspect handler) | `()=>setExpenseCategory(c)` | NOT TESTED |
| 71 | 348 | Add | `addCategory` | NOT TESTED |
| 72 | 348 | Today | `()=>setExpenseDate(today())` | NOT TESTED |
| 73 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setExpenseDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+Stri` | NOT TESTED |
| 74 | 348 | Save Kharcha | `addExpense` | NOT TESTED |
| 75 | 348 | Change | `()=>{closeEntryForm();setQuickSearch('');setQuickOpen(true)}` | NOT TESTED |
| 76 | 348 | Diya (Customer ko diya) | `()=>setKind('given')` | NOT TESTED |
| 77 | 348 | Liya (Customer se mila) | `()=>setKind('received')` | NOT TESTED |
| 78 | 348 | ₹ | `()=>setAmount(String(v))` | NOT TESTED |
| 79 | 348 | Today | `()=>setDate(today())` | NOT TESTED |
| 80 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.ge` | NOT TESTED |
| 81 | 348 | Maal udhaar | `()=>setGivenType('goods')` | NOT TESTED |
| 82 | 348 | Paise diye | `()=>setGivenType('money')` | NOT TESTED |
| 83 | 348 | Camera / Gallery | `()=>entryPhotoRef.current?.click()` | NOT TESTED |
| 84 | 348 | Save / Add Entry | `addE` | NOT TESTED |
| 85 | 348 | Theek hai | `()=>setDemo(null)` | NOT TESTED |
| 86 | 348 | Verifying... / Unlock with Phone | `authenticatePhone` | NOT TESTED |
| 87 | 348 | days / No due date / No phone / · · ₹ | `()=>{setBatchReminderOpen(false);openReminder(p)}` | NOT TESTED |

## Owner PWA

| # | Source line | Button label | Handler / action | Status |
|---:|---:|---|---|---|
| 1 | 23 | App Install Karein | none | NOT TESTED |
| 2 | 23 | Jaankari Taaza Karein | none | NOT TESTED |
| 3 | 26 | UPI / Tip Save Karein | none | NOT TESTED |
| 4 | 27 | Ad Save Karein | none | NOT TESTED |
| 5 | 28 | Home Ad Save | none | NOT TESTED |
| 6 | 28 | + Naya Offer Jodein | none | NOT TESTED |
| 7 | 28 | Deals Save Karein | none | NOT TESTED |
| 8 | 29 | Notice Save Karein | none | NOT TESTED |
| 9 | 30 | App Share Link Copy | none | NOT TESTED |
| 10 | 31 | Sab Kuch Save Karein | none | NOT TESTED |

## Runtime coverage note

Critical flows covered by the current mobile Playwright suite include customer create/edit/restore, goods-credit entry, Mera Hisaab income/expense, backup export/restore, navigation Back, offline reload/cache v111, photo IndexedDB copy, four language choices/Urdu RTL, Owner dashboard refresh and primary section saves through a mocked API. The exact individual buttons not exercised by those tests remain NOT TESTED. Do not treat this inventory's initial NOT TESTED values as PASS.
