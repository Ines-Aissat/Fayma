// Phase 3 labels, key: [fr, en, ar], merged into the main dictionary (same pattern as phase2).
import { translations } from './translations'

const K = {
  chatbot: ['Chatbot', 'Chatbot', 'المساعد الذكي'],
  comingSoon: ['Bientôt disponible', 'Coming soon', 'قريباً'],
  accountSettings: ['Paramètres du compte', 'Account settings', 'إعدادات الحساب'],
  errNumberAny: ['Entrez un nombre valide.', 'Enter a valid number.', 'أدخل رقماً صالحاً.'],
}
Object.entries(K).forEach(([key, [fr, en, ar]]) => { translations.fr[key] = fr; translations.en[key] = en; translations.ar[key] = ar })