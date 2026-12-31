export type FeaturePreview = { title: string; description: string; preview: string };
export type FeatureConfig = { implemented: boolean; title: string; previews: [FeaturePreview, FeaturePreview, FeaturePreview] };
export const featureRegistry: Record<string, FeatureConfig> = {
  "reports": { implemented: true, title: "Reports", previews: [
    { title: "Period reports", description: "Aaj, hafte, mahine, saal, custom aur all-time report.", preview: "Aaj · Hafte · Mahine · Saal · Custom · All Time" },
    { title: "Cash and expenses", description: "Cash in hand, cash entries aur category-wise kharcha.", preview: "Cash in Hand · Stock · Rent · Food · Transport" },
    { title: "Aaya vs Gaya", description: "Selected period ke incoming aur outgoing totals.", preview: "Total Aaya · Total Gaya · Net · Top Customers" }
  ]},
  "whatsapp-reminder": { implemented: true, title: "WhatsApp Reminder", previews: [
    { title: "Person reminder", description: "Ek person ko uske pending balance ka polite reminder.", preview: "Rahim bhai · ₹1,500 baaki · WhatsApp message preview" },
    { title: "Daily summary reminder", description: "Roz ka aaya, gaya aur baaki ka summary message.", preview: "Aaj aaya ₹2,500 · Gaya ₹1,200 · Total baaki ₹1,300" },
    { title: "Bulk reminder", description: "Kai logon ke pending balance ke reminders ek jagah review karein.", preview: "3 people selected · 3 message previews · Send later" }
  ]},
  "pin-lock": { implemented: true, title: "Phone Lock (Biometric / Device Lock)", previews: [
    { title: "Fingerprint / Face", description: "Supported phone par biometric verification se app unlock karein.", preview: "Fingerprint · Face authentication · Device verified" },
    { title: "Screen-lock fallback", description: "Biometric unavailable hone par supported device credential / screen lock use hota hai.", preview: "Device credential · Screen lock · Unlock" },
    { title: "No separate PIN / recovery", description: "KhataPro apna PIN ya recovery code store nahi karta; phone ka authentication use hota hai.", preview: "Phone authentication · No KhataPro PIN · No recovery code" }
  ]},
  "backup-restore": { implemented: true, title: "Backup Restore", previews: [
    { title: "Export JSON", description: "Current khata ka JSON backup banane ka preview; working export Settings mein available hai.", preview: "khatapro-backup.json · Export preview" },
    { title: "Import / Restore", description: "Existing JSON backup ko verify karke restore karne ka flow.", preview: "Choose backup file · Check data · Restore preview" },
    { title: "WhatsApp self-share", description: "Backup file ko apne WhatsApp chat mein share karne ka preview.", preview: "Backup file · Share with yourself · Ready" }
  ]},
  "photo-slip": { implemented: true, title: "Photo Slip", previews: [
    { title: "Receipt photo", description: "Entry ke saath bill ya receipt ki photo attach karein.", preview: "Receipt photo · ₹850 · Today" },
    { title: "Camera capture", description: "Phone camera se nayi slip capture karne ka flow.", preview: "Open camera · Capture slip · Attach to entry" },
    { title: "Photo gallery", description: "Purani slip ko gallery se choose karke entry se jodein.", preview: "Choose from gallery · 2 photos · Attach" }
  ]},
  "recycle-bin": { implemented: true, title: "Recycle Bin", previews: [
    { title: "Deleted entries", description: "Recently removed entries ko alag list mein dekhein.", preview: "Entry · ₹500 · Removed recently" },
    { title: "Restore entry", description: "Galti se delete hui entry ko wapas laane ka preview.", preview: "₹500 · Restore entry · No permanent delete" },
    { title: "Review deleted items", description: "Restore se pehle deleted details aur date check karein.", preview: "Person · Amount · Date · Review" }
  ]},
  "person-statement": { implemented: true, title: "Person Statement", previews: [
    { title: "Balance statement", description: "Person ka total diya, liya aur current balance.", preview: "Rahim · Diya ₹2,000 · Liya ₹500 · Baaki ₹1,500" },
    { title: "Date-wise history", description: "Selected date range ki saari entries ek list mein.", preview: "01–30 Dec · 8 entries · Date-wise" },
    { title: "Share statement", description: "Person ka readable hisaab statement share karne ka preview.", preview: "KhataPro statement · PDF / Share preview" }
  ]},
  "daily-summary": { implemented: true, title: "Daily Summary", previews: [
    { title: "Today overview", description: "Aaj ke total incoming, outgoing aur balance.", preview: "Aaj aaya ₹2,500 · Gaya ₹1,200 · Net ₹1,300" },
    { title: "Weekly snapshot", description: "Pichhle 7 din ka short hisaab summary.", preview: "7 days · 12 entries · Weekly trend" },
    { title: "Monthly report", description: "Mahine ka total len-den aur pending balance.", preview: "December · Aaya · Gaya · Baaki" }
  ]},
  "auto-reminder": { implemented: true, title: "Auto Reminder", previews: [
    { title: "Due-date schedule", description: "Due date par reminder ka schedule set karein.", preview: "Reminder date · 5th of every month" },
    { title: "Repeat reminder", description: "Weekly ya monthly repeat reminder ka preview.", preview: "Repeat · Weekly / Monthly · Enabled preview" },
    { title: "Reminder history", description: "Scheduled aur sent reminders ka record dekhein.", preview: "Upcoming · Sent · Reminder history" }
  ]},
  "tip-jar": { implemented: false, title: "Tip Jar (Pending)", previews: [
    { title: "Support KhataPro", description: "Optional support information ka preview.", preview: "Support KhataPro · Thank you!" },
    { title: "One-time tip", description: "Ek baar ka voluntary contribution flow.", preview: "One-time support · Optional · Preview only" },
    { title: "Thank-you note", description: "Support ke baad thank-you message ka preview.", preview: "Aapke support ke liye shukriya!" }
  ]},
  "referral": { implemented: false, title: "Referral (Pending)", previews: [
    { title: "Invite link", description: "Dedicated referral tracking abhi implement nahi hai; app ka normal Share App option alag hai.", preview: "Referral tracking · Not active" },
    { title: "Referral status", description: "Invite aur joined-user status tracking available nahi hai.", preview: "Invited · Joined · Status not available" },
    { title: "Invite message", description: "Referral attribution / rewards flow abhi available nahi hai.", preview: "Referral rewards · Not active" }
  ]},
  "hidden-promotion": { implemented: true, title: "Special Offers", previews: [
    { title: "New feature update", description: "App ke useful feature updates ka preview.", preview: "New update · What’s new in KhataPro" },
    { title: "Helpful tips", description: "Hisaab manage karne ke practical tips.", preview: "Daily tip · Keep your entries up to date" },
    { title: "Optional offers", description: "Relevant optional offers ko clearly label karke dikhayein.", preview: "Special offer · Details · Dismiss" }
  ]},
  "global-referral": { implemented: false, title: "Global Referral Leaderboard (Pending)", previews: [
    { title: "Global invite ranking", description: "Cross-device invite ranking needs a shared service; not available in local-only mode.", preview: "Global leaderboard · Coming soon" },
    { title: "Verified joined users", description: "Joined-user attribution requires online referral tracking.", preview: "Invited · Joined · Verified" },
    { title: "Referral rewards", description: "Reward tracking is not enabled; KhataPro remains free.", preview: "No paid plan · No reward claims" }
  ]},
  "admob": { implemented: false, title: "AdMob (Not Integrated)", previews: [
    { title: "Banner placement", description: "Real AdMob needs a native Android app; this PWA only shows a demo preview.", preview: "Ad preview · Not active" },
    { title: "Native ad card", description: "Content ke beech native ad ka sample layout.", preview: "Sponsored · Sample card · Not active" },
    { title: "Ad-free layout", description: "Ads na hone par screen ka clean layout.", preview: "No ads · Clean KhataPro experience" }
  ]}
};
