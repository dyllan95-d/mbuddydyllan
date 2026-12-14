export type QuickMode =
  | "chat"
  | "picture"
  | "qrcode"
  | "saving"
  | "song"
  | "letter"
  | "code"
  | "video"
  | "gaming"
  | "study"
  | "bible"
  | "languages";

export type LanguageVibe = "auto" | "sheng" | "swahili" | "english";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: QuickMode;
  createdAt: number;
  error?: boolean;
  statusText?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface QuickContact {
  id: string;
  name: string;
  phone: string;
}

export interface ModeDefinition {
  id: QuickMode;
  label: string;
  shortLabel: string;
  placeholder: string;
  helperText: string;
  starters: {
    label: string;
    prompt: string;
  }[];
}

export const DEFAULT_CONTACTS: QuickContact[] = [
  { id: "c-mum", name: "Mum", phone: "+254712345678" },
  { id: "c-bro", name: "Bro", phone: "+254722112233" },
  { id: "c-bestie", name: "Bestie", phone: "+254733445566" },
  { id: "c-office", name: "Office", phone: "+254700998877" },
];

export const MODE_DEFINITIONS: ModeDefinition[] = [
  {
    id: "chat",
    label: "AI Mode",
    shortLabel: "AI Mode",
    placeholder: "Message Mbuddy in English, Swahili, or Sheng...",
    helperText: "Replies in English by default, or matches Swahili & Sheng.",
    starters: [
      {
        label: "Motivation boost",
        prompt: "Hey Mbuddy! Give me some solid motivation for my week.",
      },
      {
        label: "Chat in Sheng",
        prompt: "Sasa Mbuddy! Form ni gani leo? Nipatie motisha ya wiki.",
      },
      {
        label: "Swahili proverb",
        prompt: "Nipe msemo mmoja mzito wa Kiswahili na maana yake kwa maisha.",
      },
    ],
  },
  {
    id: "picture",
    label: "Make Picture",
    shortLabel: "Picture",
    placeholder: "Describe the cartoon picture you want Mbuddy to draw...",
    helperText: "Creates cute, colorful Mbuddy Cartoon Style art right in your chat.",
    starters: [
      {
        label: "Cute cartoon red car",
        prompt: "Draw a cute, colorful cartoon red sports car driving on a sunny road with big round wheels, bright windows, and happy headlights.",
      },
      {
        label: "Happy cartoon lion",
        prompt: "Draw an adorable smiling cartoon lion cub sitting in a bright sunny Kenyan savannah.",
      },
      {
        label: "Diani beach cartoon",
        prompt: "Draw a cheerful cartoon Diani beach morning with bright palm trees, smiling sun, and blue ocean.",
      },
    ],
  },
  {
    id: "qrcode",
    label: "Make QR Code",
    shortLabel: "QR Code",
    placeholder: "Paste a link, phone number, Wi-Fi, or text for your QR code...",
    helperText: "Generates a crisp, scannable QR code image you can download.",
    starters: [
      {
        label: "Website link QR",
        prompt: "Make a QR code for https://mbuddy.co.ke",
      },
      {
        label: "WhatsApp / Phone QR",
        prompt: "Make a QR code for https://wa.me/254712345678",
      },
      {
        label: "M-Pesa Paybill note QR",
        prompt: "Make a QR code for M-Pesa Paybill 247247 Account 123456",
      },
    ],
  },
  {
    id: "saving",
    label: "Saving Helper",
    shortLabel: "Saving",
    placeholder: "Say 'help me save' or share your KSh goal, item, and deadline...",
    helperText: "Builds a simple daily & weekly KSh saving plan with smart tips.",
    starters: [
      {
        label: "Start a saving plan",
        prompt: "Help me save!",
      },
      {
        label: "Save KSh 15,000 in 3 months",
        prompt: "Help me save KSh 15,000 for a new phone in 3 months.",
      },
      {
        label: "Save KSh 50,000 for hustle",
        prompt: "Help me save KSh 50,000 for my small business stock by 6 months from now.",
      },
    ],
  },
  {
    id: "song",
    label: "Make Song",
    shortLabel: "Song",
    placeholder: "Tell Mbuddy the vibe, topic, or genre for your track...",
    helperText: "Writes original Kenyan lyrics with a playable backing groove.",
    starters: [
      {
        label: "Hustle Afrobeats",
        prompt: "Write an uplifting Kenyan Afrobeats song in Sheng & Swahili about staying focused on the hustle.",
      },
      {
        label: "Nairobi love song",
        prompt: "Compose a smooth Swahili & English love song set in Nairobi rain.",
      },
      {
        label: "Weekend Gengetone",
        prompt: "Drop a fun, clean Sheng party anthem for Friday evening with the squad.",
      },
    ],
  },
  {
    id: "letter",
    label: "Write Letter",
    shortLabel: "Letter",
    placeholder: "Who are we writing to, and what's the message?",
    helperText: "Drafts polished formal, official, or heartfelt personal letters.",
    starters: [
      {
        label: "Job cover letter",
        prompt: "Write a sharp, confident cover letter for a Software Developer role in Nairobi.",
      },
      {
        label: "Heartfelt appreciation",
        prompt: "Write a warm thank-you letter in Swahili and English to my mum for her support.",
      },
      {
        label: "Polite landlord note",
        prompt: "Draft a polite formal letter requesting a 5-day rent extension.",
      },
    ],
  },
  {
    id: "code",
    label: "Write Code",
    shortLabel: "Code",
    placeholder: "What code or bug should we tackle together?",
    helperText: "Clean, copy-ready code with friendly Kenyan dev explanations.",
    starters: [
      {
        label: "M-Pesa STK helper",
        prompt: "Write a clean TypeScript helper function to format Kenyan phone numbers (2547...) and validate M-Pesa amounts.",
      },
      {
        label: "React dark modal",
        prompt: "Build an accessible React + Tailwind modal component with Escape key support.",
      },
      {
        label: "Python CSV cleaner",
        prompt: "Write a Python script that reads a CSV, removes duplicate rows, and exports clean JSON.",
      },
    ],
  },
  {
    id: "video",
    label: "Make Video",
    shortLabel: "Video",
    placeholder: "Describe the video idea, hook, or platform (TikTok, Reels, YouTube)...",
    helperText: "Builds a scene-by-scene storyboard, camera shots, and voiceover.",
    starters: [
      {
        label: "Street food reel",
        prompt: "Make a 30-second TikTok storyboard reviewing Nairobi smokie pasua and mutura.",
      },
      {
        label: "Tech tip short",
        prompt: "Create a punchy YouTube Short script in Sheng about 3 productivity shortcuts.",
      },
      {
        label: "Matatu culture doc",
        prompt: "Plan a 45-second cinematic mini-documentary storyboard on Nairobi matatu culture.",
      },
    ],
  },
  {
    id: "gaming",
    label: "Gaming Assist",
    shortLabel: "Gaming",
    placeholder: "Ask about eFootball formations, PUBG sensitivity, or CODM loadouts...",
    helperText: "Pro tactics, gunsmiths, and sensitivity tips for eFootball, PUBG & CODM.",
    starters: [
      {
        label: "eFootball Division 1",
        prompt: "Give me the best eFootball Quick Counter formation, manager setup, and player instructions to reach Division 1.",
      },
      {
        label: "PUBG Gyro & Recoil",
        prompt: "Share pro PUBG Mobile gyroscope sensitivity settings and close-range squad tips.",
      },
      {
        label: "CODM Ranked Loadout",
        prompt: "Give me the meta CODM gunsmith loadout and perks for Ranked Search & Destroy.",
      },
    ],
  },
  {
    id: "study",
    label: "Study Help",
    shortLabel: "Study",
    placeholder: "Paste a homework question or KCSE topic you want broken down...",
    helperText: "Step-by-step homework & KCSE revision help across all subjects.",
    starters: [
      {
        label: "KCSE Math Quadratics",
        prompt: "Explain how to solve quadratic equations step by step for KCSE Paper 1 with an example.",
      },
      {
        label: "KCSE Biology Osmosis",
        prompt: "Break down osmosis vs active transport for KCSE Biology with common exam questions.",
      },
      {
        label: "Kiswahili Insha Tips",
        prompt: "Nipatie muundo bora wa kuandika Insha ya barua rasmi kwa KCSE Kiswahili.",
      },
    ],
  },
  {
    id: "bible",
    label: "Biblical Stuff",
    shortLabel: "Bible",
    placeholder: "Ask for today's verse, a prayer topic, or Scripture encouragement...",
    helperText: "Daily Bible verse in English & Swahili plus a heartfelt Kenyan prayer.",
    starters: [
      {
        label: "Daily Verse & Prayer",
        prompt: "Give me today's encouraging Bible verse in English and Swahili plus a morning prayer for peace and focus.",
      },
      {
        label: "Strength in tough times",
        prompt: "Share a Bible verse and prayer for someone feeling stressed about exams or hustle.",
      },
      {
        label: "Gratitude & Thanksgiving",
        prompt: "Give me a thanksgiving psalm and short evening prayer for my family.",
      },
    ],
  },
  {
    id: "languages",
    label: "All Languages",
    shortLabel: "Languages",
    placeholder: "Type anything to translate or ask Mbuddy to teach you any language...",
    helperText: "Translates and teaches any language with pronunciation & examples.",
    starters: [
      {
        label: "Learn French basics",
        prompt: "Teach me 5 essential French greetings and polite phrases with pronunciation.",
      },
      {
        label: "Translate to Kikuyu & Luo",
        prompt: "Translate 'Good morning my friend, how is work today?' into Kiswahili, Kikuyu, and Dholuo with pronunciation.",
      },
      {
        label: "Japanese travel phrases",
        prompt: "Teach me useful Japanese phrases for ordering food and saying thank you.",
      },
    ],
  },
];

export const LANGUAGE_VIBES: { id: LanguageVibe; label: string }[] = [
  { id: "auto", label: "Auto Match" },
  { id: "english", label: "English" },
  { id: "swahili", label: "Swahili" },
  { id: "sheng", label: "Sheng" },
];
