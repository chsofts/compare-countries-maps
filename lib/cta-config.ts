export type CtaLanguageId = 'en' | 'ur' | 'hi' | 'ar' | 'de' | 'fr';

export interface CtaLanguageSpec {
  id: CtaLanguageId;
  label: string;
  nativeLabel: string;
  rtl?: boolean;
  audioUrl: string;
  audioDurationSec: number;
  ctaDurationSec: number;
  badgeText: string;
  headline: string;
  subline: string;
  commentHint: string;
}

export const CTA_LANGUAGES: CtaLanguageSpec[] = [
  {
    id: 'en',
    label: 'English',
    nativeLabel: 'English',
    audioUrl: '/audio/cta/en.wav',
    audioDurationSec: 5.08,
    ctaDurationSec: 6.0,
    badgeText: 'YOUR TURN IN COMMENTS',
    headline: 'Want another country comparison?',
    subline: 'Paste both country names in the comments below!',
    commentHint: 'Example: "Turkey vs Mexico" or "Japan vs Germany"',
  },
  {
    id: 'ur',
    label: 'Urdu',
    nativeLabel: 'اردو',
    rtl: true,
    audioUrl: '/audio/cta/ur.wav',
    audioDurationSec: 6.09,
    ctaDurationSec: 7.0,
    badgeText: 'NEXT COMPARISON REQUEST',
    headline: 'مزید کسی ملک کا موازنہ دیکھنا چاہتے ہیں؟',
    subline: 'کمنٹس میں دونوں ممالک کے نام لکھ دیں!',
    commentHint: 'Paste both country names in the comments below',
  },
  {
    id: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    audioUrl: '/audio/cta/hi.wav',
    audioDurationSec: 5.59,
    ctaDurationSec: 6.5,
    badgeText: 'NEXT COMPARISON REQUEST',
    headline: 'किसी और देश की तुलना वाला वीडियो चाहिए?',
    subline: 'कमेंट में दोनों देशों के नाम लिख दें!',
    commentHint: 'Paste both country names in the comments below',
  },
  {
    id: 'ar',
    label: 'Arabic',
    nativeLabel: 'العربية',
    rtl: true,
    audioUrl: '/audio/cta/ar.wav',
    audioDurationSec: 6.35,
    ctaDurationSec: 7.2,
    badgeText: 'NEXT COMPARISON REQUEST',
    headline: 'هل تريد مقارنة بين دولتين أخريين؟',
    subline: 'اكتب اسم الدولتين في التعليقات بالأسفل!',
    commentHint: 'Paste both country names in the comments below',
  },
  {
    id: 'de',
    label: 'German',
    nativeLabel: 'Deutsch',
    audioUrl: '/audio/cta/de.wav',
    audioDurationSec: 5.2,
    ctaDurationSec: 6.2,
    badgeText: 'DEIN VERGLEICH IN DEN KOMMENTAREN',
    headline: 'Noch einen Ländervergleich sehen?',
    subline: 'Schreib einfach beide Ländernamen in die Kommentare!',
    commentHint: 'Beispiel: "Deutschland vs Japan"',
  },
  {
    id: 'fr',
    label: 'French',
    nativeLabel: 'Français',
    audioUrl: '/audio/cta/fr.wav',
    audioDurationSec: 5.06,
    ctaDurationSec: 6.0,
    badgeText: 'PROCHAINE COMPARAISON',
    headline: 'Tu veux une autre comparaison de pays ?',
    subline: 'Écris les deux noms de pays dans les commentaires !',
    commentHint: 'Exemple : "France vs Brésil"',
  },
];

export function getCtaLanguage(id: CtaLanguageId | string | undefined): CtaLanguageSpec {
  return CTA_LANGUAGES.find((lang) => lang.id === id) ?? CTA_LANGUAGES[0];
}
