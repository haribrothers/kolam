import type { Sample } from "./type-page.ts";

/** The words the Type page sets in each sample language: the specimen and the type scale. */
export interface SampleText {
  headline: string;
  lead: string;
  /** One line per type token, `.display-xl` to `.code`, in the panel's order. */
  scale: readonly string[];
}

export const sampleText: Record<Sample, SampleText> = {
  en: {
    headline: "Invoices in every language your customers read",
    lead: "Send a bill in English, Hindi or Tamil, collect it on UPI, and file the GST return from the same screen. Every font here is open and served from your own app.",
    scale: [
      "Books closed by the 5th",
      "GST returns, filed on time",
      "Quarterly report · Q3 FY27",
      "Invoices due this week",
      "Kaveri Textiles, Coimbatore",
      "Payment reminders",
      "Send reminders on WhatsApp and email, and see who has paid without opening the bank app.",
      "Each invoice keeps its own history: when it was sent, opened, part-paid and settled.",
      "Mark as paid",
      "Mark as paid",
      "Last synced 2 minutes ago from HDFC Bank",
      "Due 18 Dec 2026 · ₹1,24,560.40",
      "OUTSTANDING",
      "npx kolamui add data-table",
    ],
  },
  hi: {
    headline: "हर ग्राहक की भाषा में इनवॉइस",
    lead: "बिल हिन्दी या अंग्रेज़ी में भेजें, UPI से भुगतान लें और GST रिटर्न उसी स्क्रीन से भरें।",
    scale: [
      "तिमाही समापन, 5 तारीख़ तक",
      "GST रिटर्न, समय पर",
      "तिमाही रिपोर्ट · Q3 FY27",
      "इस हफ़्ते देय इनवॉइस",
      "कावेरी टेक्सटाइल्स, कोयंबटूर",
      "भुगतान रिमाइंडर",
      "WhatsApp और ईमेल पर रिमाइंडर भेजें, और बैंक ऐप खोले बिना देखें किसने भुगतान किया।",
      "हर इनवॉइस का अपना इतिहास रहता है: कब भेजा गया, कब खोला गया और कब भुगतान हुआ।",
      "भुगतान हुआ चिह्नित करें",
      "भुगतान हुआ चिह्नित करें",
      "2 मिनट पहले HDFC बैंक से सिंक हुआ",
      "देय 18 दिसं 2026 · ₹1,24,560.40",
      "बकाया",
      "npx kolamui add data-table",
    ],
  },
  ta: {
    headline: "உங்கள் வாடிக்கையாளர்களின் மொழியில் விலைப்பட்டியல்",
    lead: "ஆங்கிலம், இந்தி அல்லது தமிழில் பில் அனுப்புங்கள், UPI மூலம் பணம் பெறுங்கள், அதே திரையில் GST தாக்கல் செய்யுங்கள்.",
    scale: [
      "5ஆம் தேதிக்குள் கணக்கு முடிப்பு",
      "GST தாக்கல், சரியான நேரத்தில்",
      "காலாண்டு அறிக்கை · Q3 FY27",
      "இந்த வாரம் செலுத்த வேண்டியவை",
      "காவேரி டெக்ஸ்டைல்ஸ், கோயம்புத்தூர்",
      "கட்டண நினைவூட்டல்கள்",
      "WhatsApp, மின்னஞ்சலில் நினைவூட்டல் அனுப்புங்கள்; வங்கி ஆப்பைத் திறக்காமலே யார் செலுத்தினார்கள் என்று பாருங்கள்.",
      "ஒவ்வொரு விலைப்பட்டியலுக்கும் அதன் வரலாறு உண்டு: எப்போது அனுப்பப்பட்டது, திறக்கப்பட்டது, செலுத்தப்பட்டது.",
      "செலுத்தியதாகக் குறி",
      "செலுத்தியதாகக் குறி",
      "2 நிமிடங்களுக்கு முன் HDFC வங்கியிலிருந்து ஒத்திசைந்தது",
      "18 டிச. 2026 · ₹1,24,560.40",
      "நிலுவை",
      "npx kolamui add data-table",
    ],
  },
};

/** The specimen's three script lines: label, its language tag, the text and its script. */
export const scriptLines = [
  { label: "English", lang: "en", text: "Your order from Jaipur is on its way.", script: "Latin" },
  { label: "हिन्दी", lang: "hi", text: "अपनी टीम को आमंत्रित करें", script: "Devanagari" },
  { label: "தமிழ்", lang: "ta", text: "உங்கள் குழுவை அழைக்கவும்", script: "Tamil" },
] as const;

/**
 * The line a browsed family previews in: Hindi or Tamil when the list is filtered to that script
 * (or the sample is in it) or the family has no Latin letters, else English.
 */
export function previewLine(scripts: readonly string[], prefer: string): string {
  const hindi = "नमस्ते, आपका ऑर्डर रास्ते में है";
  const tamil = "வணக்கம், உங்கள் ஆர்டர் வந்துகொண்டிருக்கிறது";
  if (prefer === "Devanagari" && scripts.includes("Devanagari")) return hindi;
  if (prefer === "Tamil" && scripts.includes("Tamil")) return tamil;
  if (!scripts.includes("Latin")) {
    if (scripts.includes("Devanagari")) return hindi;
    if (scripts.includes("Tamil")) return tamil;
  }
  return "Your order from Jaipur is on its way.";
}
