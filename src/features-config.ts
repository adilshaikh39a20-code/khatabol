export type FeatureConfig = { implemented: boolean; title: string; description: string; preview: string; action: string };
export const featureRegistry: Record<string, FeatureConfig> = {
  "whatsapp-reminder": { implemented: false, title: "WhatsApp Reminder", description: "Person ko WhatsApp par reminder bhejein — 1 tap mein.", preview: "Reminder preview · Rahim bhai · ₹1,500 baaki", action: "Reminder bhejo" },
  "pin-lock": { implemented: false, title: "PIN Lock + Recovery", description: "App ko 4-digit PIN aur recovery option se secure karein.", preview: "••••  ·  Forgot PIN? · Recovery", action: "PIN set karein" },
  "backup-restore": { implemented: false, title: "Backup Restore", description: "Pehle banaya hua JSON backup wapas import karein.", preview: "khatapro-backup.json · Ready to restore", action: "Backup restore karein" },
  "photo-slip": { implemented: false, title: "Photo Slip", description: "Len-den ki photo ya receipt ko entry ke saath rakhein.", preview: "📷  Receipt photo · ₹850 · Aaj", action: "Photo jodein" },
  "recycle-bin": { implemented: false, title: "Recycle Bin", description: "Delete ki hui entries ko dekh kar restore karein.", preview: "Deleted entry · ₹500 · Restore", action: "Recycle Bin kholein" },
  "person-statement": { implemented: false, title: "Person Statement", description: "Har person ka poora hisaab ek statement mein dekhein.", preview: "Rahim · Diya ₹2,000 · Liya ₹500 · Baaki ₹1,500", action: "Statement dekhein" },
  "daily-summary": { implemented: false, title: "Daily Summary", description: "Roz ke len-den ka saaf summary report paayein.", preview: "Aaj aaya ₹2,500 · Gaya ₹1,200 · Net ₹1,300", action: "Summary dekhein" },
  "auto-reminder": { implemented: false, title: "Auto Reminder", description: "Due date par automatic reminder schedule karein.", preview: "Reminder schedule · Har mahine ki 5 tareekh", action: "Schedule karein" },
  "tip-jar": { implemented: false, title: "Tip Jar", description: "KhataPro ko support karne ka optional tareeqa.", preview: "Support KhataPro · Thank you!", action: "Support karein" },
  "referral": { implemented: false, title: "Referral", description: "Doston ko invite karein aur referral status dekhein.", preview: "Your invite link · 0 friends joined", action: "Invite karein" },
  "hidden-promotion": { implemented: false, title: "Special Offers", description: "Useful offers aur announcements yahan dekhein.", preview: "Aapke liye ek special update aa raha hai", action: "Offers dekhein" },
  "admob": { implemented: false, title: "AdMob", description: "Ads integration abhi available nahi hai.", preview: "Ad placement preview · Not active", action: "Preview dekhein" }
};
