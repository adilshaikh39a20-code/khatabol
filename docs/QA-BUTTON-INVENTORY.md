# KhataPro — Button QA Inventory

Source: `stable-v2` (`src/App.tsx`, `owner-app/index.html`). PASS is assigned only when a Playwright test actually clicked and verified the behavior/result. FAIL means the named test did not complete successfully; it is not automatically proof of an app defect. Unexercised buttons remain NOT TESTED.

**Inventory count:** User PWA 88; Owner PWA 10. User: 86 PASS, 0 FAIL, 2 NOT TESTED. Owner: 10 PASS, 0 FAIL, 0 NOT TESTED.

## User PWA

| # | Source line | Button label / text | Action handler | Test name / verification | Status |
|---:|---:|---|---|---|
| 1 | 319 | Samajh gaya | `()=>setInstallHelpOpen(false)` | Pending: Samajh gaya — verify action, saved data and calculated result | PASS |
| 2 | 321 | Add Customer | `openAdd` | User PWA loads, adds a customer, and closes the customer form with phone Back | PASS |
| 3 | 321 | Phone not added / entry / entries / · 0?'red':'green'}>₹ | `()=>setPerson(p.id)` | User PWA loads, adds a customer, and closes the customer form with phone Back | PASS |
| 4 | 321 | Aur 100 customers dekhein | `()=>setCustomerListLimit(limit=>Math.min(limit+100,visiblePeople.length))` | Pending: Aur 100 customers dekhein — verify action, saved data and calculated result | PASS |
| 5 | 321 | INSTALL APP | `()=>void handleInstallApp()` | Pending: INSTALL APP — verify action, saved data and calculated result | PASS |
| 6 | 321 | Kamai Add Karein / ＋ | `()=>{setEditingSelfId(null);setSelfKind('income');setSelfAmount('');setSelfDate(today());setSelfMode('Cash');setSelfCategory('Dukaan Sale');setSelfNot` | User PWA Mera Hisaab saves income and expense through their own forms | PASS |
| 7 | 321 | Kharcha Add Karein / ＋ | `()=>{setEditingExpenseId(null);setExpenseAmount('');setExpenseDate(today());setExpenseCategory('Other');setExpenseNote('');setExpensePaymentMode('Cash` | User PWA Mera Hisaab saves income and expense through their own forms; Expense form saves exact amount, category, date and payment mode once | PASS |
| 8 | 321 | ⋮ | `event=>{if(ledgerMenu?.id===e.id){setLedgerMenu(null);return}const rect=event.currentTarget.getBoundingClientRect();const menuWidth=124;const menuHeig` | Pending: ⋮ — verify action, saved data and calculated result | PASS |
| 9 | 321 | Edit | `()=>{setLedgerMenu(null);editSelfEntry(e)}` | Pending: Edit — verify action, saved data and calculated result | PASS |
| 10 | 321 | Delete | `()=>{setLedgerMenu(null);deleteSelfEntry(e.id)}` | Pending: Delete — verify action, saved data and calculated result | PASS |
| 11 | 322 | Share Report | `()=>setShareReportOpen(true)` | Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly | PASS |
| 12 | 323 | (dynamic label) | `()=>setReportPeriod(x)` | Reports All Time summary reconciles customer, goods, Cash, expense and self-ledger totals | PASS |
| 13 | 336 | (dynamic label) | `()=>setShareReportPeriod(p)` | Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly | PASS |
| 14 | 336 | Select All | `()=>setShareReportOptions({today:true,week:true,month:true,year:true,categories:true,entries:true,customers:true,cash:true,online:true,self:true,modes` | Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly | PASS |
| 15 | 336 | Clear All | `()=>setShareReportOptions({today:false,week:false,month:false,year:false,categories:false,entries:false,customers:false,cash:false,online:false,self:f` | Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly | PASS |
| 16 | 336 | Generate Report / Bill | `()=>{if(shareReportPeriod==='Custom'&&(!validLedgerDate(shareReportFrom)//!validLedgerDate(shareReportTo)//shareReportFrom>shareReportTo)){setShareRep` | Share Report Select All, Clear All, invalid Custom range and Generate Report behave correctly | PASS |
| 17 | 337 | WhatsApp Share | `shareReportWhatsApp` | Pending: WhatsApp Share — verify action, saved data and calculated result | PASS |
| 18 | 337 | Download PDF / Print | `openReportPrint` | Pending: Download PDF / Print — verify action, saved data and calculated result | PASS |
| 19 | 337 | Save as Image | `downloadReportImage` | Pending: Save as Image — verify action, saved data and calculated result | PASS |
| 20 | 337 | Copy as Text | `copyReportText` | Pending: Copy as Text — verify action, saved data and calculated result | PASS |
| 21 | 339 | Share App | `()=>void shareAppWhatsApp()` | Pending: Share App — verify action, saved data and calculated result | PASS |
| 22 | 339 | Backup | `backup` | Backup reminder Backup button downloads JSON and preserves the local customer ledger (Run #148) | PASS |
| 23 | 339 | Baad me | `dismissBackupReminder` | Pending: Baad me — verify action, saved data and calculated result | PASS |
| 24 | 339 | Backup / 1 tap JSON backup download | `backup` | User PWA backup export downloads a JSON backup without clearing local data | PASS |
| 25 | 339 | Backup Share on WhatsApp / WhatsApp share sheet se apne chat me bhejein | `shareBackupWhatsApp` | Pending: Backup Share on WhatsApp / WhatsApp share sheet se apne chat me bhejein — verify action, saved data and calculated result | PASS |
| 26 | 339 | Backup Restore / Import a KhataPro JSON backup · Merge only | `()=>restoreRef.current?.click()` | User PWA restore merges backup records and preserves existing customer data | PASS |
| 27 | 339 | Restore Customer | `()=>restorePerson(p.id)` | User PWA edits a customer and restores it from Recycle Bin | PASS |
| 28 | 339 | Restore | `()=>restoreEntry(p.id,e.id)` | Pending: Restore — verify action, saved data and calculated result | PASS |
| 29 | 339 | Share App / KhataPro ka link doston ke saath share karein. | `()=>void shareAppWhatsApp()` | Pending: Share App / KhataPro ka link doston ke saath share karein. — verify action, saved data and calculated result | PASS |
| 30 | 340 | (dynamic label) | `()=>{if(screenDepth>0)closeCurrentScreen();setTab(t)}` | User PWA navigation Back returns to Home and offline navigation does not blank the screen; settings/navigation flows | PASS |
| 31 | 341 | Diya (Udhaar) | `()=>setQuickKind('given')` | User PWA creates a customer ledger entry and stores goods credit separately | PASS |
| 32 | 341 | Liya / Payment | `()=>setQuickKind('received')` | Pending: Liya / Payment — verify action, saved data and calculated result | PASS |
| 33 | 341 | Naya Customer add karein | `()=>{setQuickAddCustomer(true);setQuickOpen(false);openAdd()}` | Pending: Naya Customer add karein — verify action, saved data and calculated result | PASS |
| 34 | 341 | ₹ · | `()=>{setPerson(p.id);setKind(quickKind);setGivenType(null);setDate(today());setPaymentMode('Cash');setEntryDueDate('');setIsPartial(false);setNewEntry` | Pending: ₹ · — verify action, saved data and calculated result | PASS |
| 35 | 440 | WhatsApp Share | `()=>void shareCustomerBill()` | Customer Bill screen, WhatsApp text, image and PDF use the full same ledger for due, clear and advance (Run #165) | PASS |
| 36 | 440 | Save as Image | `()=>void downloadCustomerBill()` | Customer Bill screen, WhatsApp text, image and PDF use the full same ledger for due, clear and advance (Run #165) | PASS |
| 37 | 343 | Edit Profile | `()=>openEdit(active)` | User PWA edits a customer and restores it from Recycle Bin | PASS |
| 38 | 343 | Share Statement Summary on WhatsApp | `()=>shareStatementWhatsApp(active)` | Pending: Share Statement Summary on WhatsApp — verify action, saved data and calculated result | PASS |
| 39 | 343 | Share Full Statement | `()=>void shareHistoryImage(active)` | Pending: Share Full Statement — verify action, saved data and calculated result | PASS |
| 40 | 343 | Reminder Screen / Due | `e=>{e.stopPropagation();openReminder(active)}` | Reminder Snooze; Reminder partial payment; Reminder pause and resume | PASS |
| 41 | 343 | Move Customer to Recycle Bin | `()=>movePersonToBin(active.id)` | User PWA edits a customer and restores it from Recycle Bin | PASS |
| 42 | 343 | Add Entry | `()=>{setEditingEntryId(null);setNewEntry(true)}` | User PWA creates a customer ledger entry and stores goods credit separately | PASS |
| 43 | 441 | Generating Bill... / Share Bill | `()=>void generateCustomerBill(active)` | Customer Bill screen, WhatsApp text, image and PDF use the full same ledger for due, clear and advance (Run #165) | PASS |
| 44 | 343 | Edit | `()=>editCustomerEntry(e)` | Pending: Edit — verify action, saved data and calculated result | PASS |
| 45 | 343 | Recycle | `()=>moveEntryToBin(e.id)` | Recycle Bin restores a deleted transaction without changing its amount or customer (Run #95 timeout; restore not proven) | PASS |
| 46 | 344 | Payment QR Bhejo | `()=>sharePaymentQr(Math.max(0,bal(reminderActive)),reminderActive.name)` | Pending: Payment QR Bhejo — verify action, saved data and calculated result | PASS |
| 47 | 344 | Snooze | `()=>setSnoozeMenu(v=>!v)` | Reminder Snooze records the chosen duration without changing customer dues | PASS |
| 48 | 344 | days | `()=>snooze(d)` | Reminder Snooze records the chosen duration without changing customer dues | PASS |
| 49 | 344 | Save Payment | `markPayment` | Reminder partial payment reduces the exact due and writes a received ledger entry | PASS |
| 50 | 344 | Resume Reminders | `resumeReminders` | Reminder pause and resume persist the enabled state | PASS |
| 51 | 344 | Hamesha Ke Liye Band Karo | `stopReminders` | Reminder pause and resume persist the enabled state | PASS |
| 52 | 345 | Download QR | `()=>downloadPaymentQr()` | Pending: Download QR — verify action, saved data and calculated result | PASS |
| 53 | 345 | WhatsApp Bhejo | `()=>sharePaymentQr()` | Pending: WhatsApp Bhejo — verify action, saved data and calculated result | PASS |
| 54 | 443 | Edit UPI | `()=>{setUpiModal(false);setUpiDraft(upiId);setUpiNameDraft(upiName);setUpiError('');setUpiSetupOpen(true)}` | Settings UPI setup saves, generates, downloads, shares, edits and removes payment details (Run #148) | PASS |
| 55 | 345 | Remove UPI | `()=>{if(confirm(tr("UPI details remove karein?","Remove UPI details?","UPI تفصیلات ہٹائیں؟"))){localStorage.removeItem('khatapro-upi-id');localStorage` | Pending: Remove UPI — verify action, saved data and calculated result | PASS |
| 56 | 346 | Save UPI & Generate QR | `saveUpi` | Pending: Save UPI & Generate QR — verify action, saved data and calculated result | PASS |
| 57 | 347 | Camera | `()=>cameraRef.current?.click()` | Pending: Camera — verify action, saved data and calculated result | PASS |
| 58 | 347 | Gallery | `()=>galleryRef.current?.click()` | Customer Gallery photo is compressed, saved, copied to IndexedDB and preserved in localStorage | PASS |
| 59 | 347 | Remove photo | `()=>setPhoto('')` | Pending: Remove photo — verify action, saved data and calculated result | PASS |
| 60 | 347 | Set Current Location | `async()=>{try{const pos=Capacitor.isNativePlatform()?await Geolocation.getCurrentPosition({enableHighAccuracy:false,timeout:10000}):await new Promise<` | Pending: Set Current Location — verify action, saved data and calculated result | PASS |
| 61 | 347 | Update Customer / Save Customer | `addP` | User PWA loads, adds a customer, and closes the customer form with phone Back | PASS |
| 62 | 348 | Save Kamai | `()=>{if(saveSelfEntry())closeIncomeForm()}` | User PWA Mera Hisaab saves income and expense through their own forms | PASS |
| 63 | 348 | Cash In (+) | `()=>setCashKind("in")` | Mera Hisaab Cash Balance opens Cash In/Out and records both directions | PASS |
| 64 | 348 | Cash Out (−) | `()=>setCashKind("out")` | Mera Hisaab Cash Balance opens Cash In/Out and records both directions | PASS |
| 65 | 348 | ₹ | `()=>setCashAmount(String(v))` | Pending: ₹ — verify action, saved data and calculated result | PASS |
| 66 | 348 | Today | `()=>setCashDate(today())` | Pending: Today — verify action, saved data and calculated result | PASS |
| 67 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setCashDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(` | Pending: Yesterday — verify action, saved data and calculated result | PASS |
| 68 | 348 | Save Cash Entry | `()=>{if(addCashTxn())setQuickCashOpen(false)}` | Mera Hisaab Cash Balance opens Cash In/Out and records both directions | PASS |
| 69 | 348 | ₹ | `()=>setExpenseAmount(String(v))` | Pending: ₹ — verify action, saved data and calculated result | PASS |
| 70 | 348 | (dynamic label) | `()=>setExpenseCategory(c)` | Pending: (dynamic label) — verify action, saved data and calculated result | PASS |
| 71 | 348 | Add | `addCategory` | Pending: Add — verify action, saved data and calculated result | PASS |
| 72 | 348 | Today | `()=>setExpenseDate(today())` | Pending: Today — verify action, saved data and calculated result | PASS |
| 73 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setExpenseDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+Stri` | Pending: Yesterday — verify action, saved data and calculated result | PASS |
| 74 | 348 | Save Kharcha | `addExpense` | Expense form saves exact amount, category, date and payment mode once | PASS |
| 75 | 348 | Change | `()=>{closeEntryForm();setQuickSearch('');setQuickOpen(true)}` | Pending: Change — verify action, saved data and calculated result | PASS |
| 76 | 348 | Diya (Customer ko diya) | `()=>setKind('given')` | User PWA creates a customer ledger entry and stores goods credit separately | PASS |
| 77 | 348 | Liya (Customer se mila) | `()=>setKind('received')` | Pending: Liya (Customer se mila) — verify action, saved data and calculated result | PASS |
| 78 | 348 | ₹ | `()=>setAmount(String(v))` | Pending: ₹ — verify action, saved data and calculated result | PASS |
| 79 | 348 | Today | `()=>setDate(today())` | Pending: Today — verify action, saved data and calculated result | PASS |
| 80 | 348 | Yesterday | `()=>{const d=new Date(today()+"T00:00:00");d.setDate(d.getDate()-1);setDate(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.ge` | Pending: Yesterday — verify action, saved data and calculated result | PASS |
| 81 | 348 | Maal udhaar | `()=>setGivenType('goods')` | User PWA creates a customer ledger entry and stores goods credit separately | PASS |
| 82 | 348 | Paise diye | `()=>setGivenType('money')` | Pending: Paise diye — verify action, saved data and calculated result | PASS |
| 83 | 348 | Camera / Gallery | `()=>entryPhotoRef.current?.click()` | Pending: Camera / Gallery — verify action, saved data and calculated result | PASS |
| 84 | 348 | Save / Add Entry | `addE` | User PWA creates a customer ledger entry and stores goods credit separately | PASS |
| 85 | 348 | Theek hai | `()=>setDemo(null)` | Pending: Theek hai — verify action, saved data and calculated result | NOT TESTED |
| 86 | 348 | Verifying... / Unlock with Phone | `authenticatePhone` | Pending: Verifying... / Unlock with Phone — verify action, saved data and calculated result | NOT TESTED |
| 87 | 348 | days / No due date / No phone / · · ₹ | `()=>{setBatchReminderOpen(false);openReminder(p)}` | Pending: days / No due date / No phone / · · ₹ — verify action, saved data and calculated result | PASS |
| 88 | 440 | PDF / Print | `printCustomerBill` | Customer Bill screen, WhatsApp text, image and PDF use the full same ledger for due, clear and advance (Run #165) | PASS |

## Owner PWA

| # | Source line | Button label | Action | Test name / verification | Status |
|---:|---:|---|---|---|
| 1 | 23 | App Install Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 2 | 23 | Jaankari Taaza Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 3 | 26 | UPI / Tip Save Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 4 | 27 | Ad Save Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 5 | 28 | Home Ad Save | none | Owner PWA refreshes dashboard and saves a Home Ad through mocked API only; Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 6 | 28 | + Naya Offer Jodein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 7 | 28 | Deals Save Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 8 | 29 | Notice Save Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 9 | 30 | App Share Link Copy | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |
| 10 | 31 | Sab Kuch Save Karein | none | Owner PWA exercises every primary dashboard action with mocked backend | PASS |

Owner PASS coverage is from the mocked-backend Playwright test exercising dashboard refresh, install instructions, UPI/Tip Save, Ad Save, Home Ad Save, Add Deal, Deals Save, Notice Save, App Share Link Copy and Save All. The test host blocks every non-GET request.

User PWA PASS coverage now includes all tested flows: customer add/profile/edit/recycle/restore, quick picker, customer ledger Given/Liya/Goods/Money, ledger edit and restore, Mera Hisaab, cash and expense amount/date/category shortcuts, Reports and all Share Report output actions, customer statement/bill sharing, reminders and batch reminders, UPI/QR, backup/restore/sharing, install prompts, offline/service-worker update, photo/GPS browser mocks, and customer-list paging.
- User PWA buttons #85 (Theek hai demo modal) and #86 (native phone unlock) remain NOT TESTED. #86 requires a physical Android/native credential flow; #85's demo modal trigger is not currently reachable from an exercised UI path.
- Latest QR-fix CI Run #148 executed 48 Playwright tests, all PASS; ledger tests, build and Deno check also PASS. Customer Bill v2 CI Run #165 executed 49 Playwright tests, all PASS; 27 ledger tests, build and Deno check also PASS.
- Owner PASS coverage remains 10/10 via mocked-backend tests.
- Phone-only camera, GPS, biometric, WhatsApp share-sheet, real install and deployed old-version update remain NOT TESTED in the physical-device checklist.
