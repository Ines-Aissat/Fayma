// Translation dictionary: add a key once, give it three values.
export const translations = {
  fr: {
    dashboard: 'Tableau de bord', transactions: 'Transactions', futureEvents: 'Événements futurs', forecasts: 'Prévisions',
    hello: 'Bonjour ! Voici un aperçu de votre trésorerie.', loadDemo: 'Charger un scénario démo', loading: 'Chargement…',
    demoBadge: 'DONNÉES SYNTHÉTIQUES / SIMULÉES', demoNote: 'Ces données sont fictives et ne représentent aucun commerçant réel.',
    balance: 'Solde actuel', balanceDesc: 'Disponible aujourd’hui', monthIncome: 'Revenus du mois', monthIncomeDesc: 'Ventes et règlements reçus',
    monthExpenses: 'Dépenses du mois', monthExpensesDesc: 'Charges et achats payés', f7: 'Solde prévu à 7 jours', f30: 'Solde prévu à 30 jours',
    above: 'Au-dessus du seuil', below: 'Sous le seuil minimal', activeAlerts: 'Alertes actives', alertsDesc: 'Risques de manque de trésorerie',
    noAlerts: 'Aucune alerte', chartTitle: 'Prévision de trésorerie', days7: '7 jours', days30: '30 jours', horizon: 'Horizon',
    history: 'Historique', predicted: 'Prévision', rangeLabel: 'Intervalle P10–P90', threshold: 'Seuil minimal',
    p10p90: 'La zone colorée montre où votre solde a 80 % de chances de se situer : entre le scénario prudent (P10) et le scénario favorable (P90).',
    alertsTitle: 'Alertes de trésorerie', alertDate: 'Date', projected: 'Solde prévu', minThreshold: 'Seuil minimal', shortfall: 'Montant manquant',
    margin: 'Marge restante', cause: 'Cause possible', critical: 'Critique', warning: 'Attention', eventsTitle: 'Événements à venir',
    incoming: 'Entrée', outgoing: 'Sortie', assistant: 'Votre assistant Fayma', suggestion: 'Suggestion',
    advisory: 'Fayma est un outil de conseil : il n’exécute aucun paiement ni virement.',
    emptyTitle: 'Aucune donnée pour le moment', emptyText: 'Chargez le scénario démo pour découvrir vos prévisions.',
    soon: 'Cette page sera disponible dans une prochaine phase.', theme: 'Changer de thème', language: 'Langue', menu: 'Menu',
    notifications: 'Notifications', merchant: 'Commerçant démo', today: 'Aujourd’hui', openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu',
    uncertainty: 'Incertitude',
  },
  en: {
    dashboard: 'Dashboard', transactions: 'Transactions', futureEvents: 'Future Events', forecasts: 'Forecasts',
    hello: 'Hello! Here is an overview of your cash position.', loadDemo: 'Load a demo scenario', loading: 'Loading…',
    demoBadge: 'SYNTHETIC / SIMULATED DATA', demoNote: 'This data is fictional and does not represent any real merchant.',
    balance: 'Current balance', balanceDesc: 'Available today', monthIncome: 'Monthly income', monthIncomeDesc: 'Sales and payments received',
    monthExpenses: 'Monthly expenses', monthExpensesDesc: 'Costs and purchases paid', f7: 'Forecast balance in 7 days', f30: 'Forecast balance in 30 days',
    above: 'Above threshold', below: 'Below minimum threshold', activeAlerts: 'Active alerts', alertsDesc: 'Cash shortage risks',
    noAlerts: 'No alerts', chartTitle: 'Cash flow forecast', days7: '7 days', days30: '30 days', horizon: 'Horizon',
    history: 'History', predicted: 'Forecast', rangeLabel: 'P10–P90 range', threshold: 'Minimum threshold',
    p10p90: 'The shaded area shows where your balance has an 80% chance of falling: between the cautious (P10) and favourable (P90) scenarios.',
    alertsTitle: 'Treasury alerts', alertDate: 'Date', projected: 'Projected balance', minThreshold: 'Minimum threshold', shortfall: 'Shortfall',
    margin: 'Remaining margin', cause: 'Possible cause', critical: 'Critical', warning: 'Warning', eventsTitle: 'Upcoming events',
    incoming: 'Income', outgoing: 'Expense', assistant: 'Your Fayma assistant', suggestion: 'Suggestion',
    advisory: 'Fayma is an advisory tool: it never executes payments or transfers.',
    emptyTitle: 'No data yet', emptyText: 'Load the demo scenario to explore your forecasts.',
    soon: 'This page will be available in a later phase.', theme: 'Toggle theme', language: 'Language', menu: 'Menu',
    notifications: 'Notifications', merchant: 'Demo merchant', today: 'Today', openMenu: 'Open menu', closeMenu: 'Close menu',
    uncertainty: 'Uncertainty',
  },
  ar: {
    dashboard: 'لوحة القيادة', transactions: 'المعاملات', futureEvents: 'الأحداث القادمة', forecasts: 'التوقعات',
    hello: 'مرحباً! إليك نظرة عامة على خزينتك.', loadDemo: 'تحميل سيناريو تجريبي', loading: 'جارٍ التحميل…',
    demoBadge: 'بيانات اصطناعية / محاكاة', demoNote: 'هذه البيانات وهمية ولا تمثل أي تاجر حقيقي.',
    balance: 'الرصيد الحالي', balanceDesc: 'المتاح اليوم', monthIncome: 'إيرادات الشهر', monthIncomeDesc: 'المبيعات والمدفوعات المستلمة',
    monthExpenses: 'مصاريف الشهر', monthExpensesDesc: 'التكاليف والمشتريات المدفوعة', f7: 'الرصيد المتوقع بعد 7 أيام', f30: 'الرصيد المتوقع بعد 30 يوماً',
    above: 'فوق الحد الأدنى', below: 'أقل من الحد الأدنى', activeAlerts: 'التنبيهات النشطة', alertsDesc: 'مخاطر نقص السيولة',
    noAlerts: 'لا توجد تنبيهات', chartTitle: 'توقع التدفق النقدي', days7: '7 أيام', days30: '30 يوماً', horizon: 'الأفق',
    history: 'السجل', predicted: 'التوقع', rangeLabel: 'نطاق P10–P90', threshold: 'الحد الأدنى',
    p10p90: 'تُظهر المنطقة الملونة المجال الذي يوجد فيه رصيدك باحتمال 80%: بين السيناريو الحذر (P10) والسيناريو المتفائل (P90).',
    alertsTitle: 'تنبيهات الخزينة', alertDate: 'التاريخ', projected: 'الرصيد المتوقع', minThreshold: 'الحد الأدنى', shortfall: 'المبلغ الناقص',
    margin: 'الهامش المتبقي', cause: 'السبب المحتمل', critical: 'حرج', warning: 'تنبيه', eventsTitle: 'الأحداث القادمة',
    incoming: 'إيراد', outgoing: 'مصروف', assistant: 'مساعد فايمة', suggestion: 'اقتراح',
    advisory: 'فايمة أداة استشارية فقط: لا تنفذ أي دفع أو تحويل.',
    emptyTitle: 'لا توجد بيانات بعد', emptyText: 'حمّل السيناريو التجريبي لاستكشاف توقعاتك.',
    soon: 'ستتوفر هذه الصفحة في مرحلة لاحقة.', theme: 'تبديل المظهر', language: 'اللغة', menu: 'القائمة',
    notifications: 'الإشعارات', merchant: 'تاجر تجريبي', today: 'اليوم', openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة',
    uncertainty: 'عدم اليقين',
  },
}

// Authentication labels, written as key: [fr, en, ar] and merged into the dictionary above.
const AUTH = {
  authWelcome: ['Bienvenue sur Fayma', 'Welcome to Fayma', 'مرحباً بك في فايمة'],
  authTagline: ['Anticipez votre trésorerie, en toute sérénité.', 'Anticipate your cash flow with peace of mind.', 'توقّع خزينتك بكل اطمئنان.'],
  tabLogin: ['Se connecter', 'Log in', 'تسجيل الدخول'], tabRegister: ['Créer un compte', 'Sign up', 'إنشاء حساب'],
  shopName: ['Nom du commerçant ou de la boutique', 'Merchant or shop name', 'اسم التاجر أو المحل'], email: ['Adresse e-mail', 'Email address', 'البريد الإلكتروني'],
  password: ['Mot de passe', 'Password', 'كلمة المرور'], showPassword: ['Afficher le mot de passe', 'Show password', 'إظهار كلمة المرور'], hidePassword: ['Masquer le mot de passe', 'Hide password', 'إخفاء كلمة المرور'],
  authOr: ['ou', 'or', 'أو'], demoMode: ['Continuer en mode démo', 'Continue in demo mode', 'المتابعة في الوضع التجريبي'],
  demoHint: ['Explorez Fayma avec des données synthétiques, sans créer de compte.', 'Explore Fayma with synthetic data, no account needed.', 'استكشف فايمة ببيانات اصطناعية دون إنشاء حساب.'],
  errEmail: ['Adresse e-mail invalide.', 'Invalid email address.', 'بريد إلكتروني غير صالح.'], errPasswordLen: ['6 caractères minimum.', 'At least 6 characters.', '6 أحرف على الأقل.'],
  errCredentials: ['E-mail ou mot de passe incorrect.', 'Incorrect email or password.', 'بريد إلكتروني أو كلمة مرور غير صحيحة.'], errEmailExists: ['Un compte existe déjà avec cet e-mail.', 'An account already exists with this email.', 'يوجد حساب بهذا البريد بالفعل.'],
  errGeneric: ['Une erreur est survenue. Réessayez.', 'Something went wrong. Please try again.', 'حدث خطأ. حاول مرة أخرى.'],
  mockNote: ['Connexion simulée : les comptes sont enregistrés uniquement dans ce navigateur.', 'Simulated sign-in: accounts are stored in this browser only.', 'تسجيل دخول تجريبي: الحسابات محفوظة في هذا المتصفح فقط.'],
  switchAccount: ['Changer de compte', 'Switch account', 'تغيير الحساب'], logout: ['Se déconnecter', 'Log out', 'تسجيل الخروج'], profileMenu: ['Menu du profil', 'Profile menu', 'قائمة الملف الشخصي'],
}
Object.entries(AUTH).forEach(([key, [fr, en, ar]]) => { translations.fr[key] = fr; translations.en[key] = en; translations.ar[key] = ar })


// Home page labels (friendlier wording), key: [fr, en, ar].
const HOME = {
  helloName: ['Bonjour, {name} 👋', 'Hello, {name} 👋', 'مرحباً، {name} 👋'],
  statusOk: ['Tout va bien cette semaine', 'All good this week', 'كل شيء على ما يرام هذا الأسبوع'],
  watchPoints: ['point(s) à surveiller', 'thing(s) to watch', 'نقطة للمتابعة'], planEvent: ['Prévoir un événement', 'Plan an event', 'تخطيط حدث'],
  next7: ['Prévision à 7 jours', 'Next 7 days', 'توقع 7 أيام'], vsToday: ['par rapport à aujourd’hui', 'compared to today', 'مقارنة باليوم'], nextDue: ['Prochaine échéance', 'Next due date', 'الموعد القادم'],
  seeAll: ['Voir tout', 'See all', 'عرض الكل'], checkEvents: ['Voir mes échéances', 'View my due dates', 'عرض مواعيدي'], watchTitle: ['Points à surveiller', 'Things to watch', 'نقاط تستحق المتابعة'],
  tipTitle: ['Le conseil du jour', 'Today’s tip', 'نصيحة اليوم'],
  onbTitle: ['Bienvenue sur Fayma', 'Welcome to Fayma', 'مرحباً بك في فايمة'], onbSub: ['Commencez en 1 minute.', 'Get started in 1 minute.', 'ابدأ في دقيقة واحدة.'],
  onbOwnTitle: ['Utiliser mes données', 'Use my own data', 'استخدام بياناتي'], onbOwnText: ['Créez votre caisse, puis ajoutez ou importez vos transactions (CSV / Excel).', 'Create your cash register, then add or import your transactions (CSV / Excel).', 'أنشئ صندوقك ثم أضف معاملاتك أو استوردها (CSV / Excel).'],
  onbOwnBtn: ['Créer ma première caisse', 'Create my first account', 'إنشاء أول صندوق'], onbDemoTitle: ['Essayer la démo', 'Try the demo', 'جرّب النسخة التجريبية'],
  onbDemoText: ['Découvrez Fayma avec un commerce fictif déjà rempli.', 'Discover Fayma with a ready-made fictional shop.', 'اكتشف فايمة مع محل وهمي جاهز.'],
  chartTitle: ['Évolution prévue de votre caisse', 'Expected evolution of your cash', 'تطوّر صندوقك المتوقع'], rangeLabel: ['Fourchette probable', 'Likely range', 'المجال المحتمل'],
}
Object.entries(HOME).forEach(([key, [fr, en, ar]]) => { translations.fr[key] = fr; translations.en[key] = en; translations.ar[key] = ar })

export const languages = [
  { code: 'fr', label: 'FR', dir: 'ltr', locale: 'fr-FR' },
  { code: 'ar', label: 'AR', dir: 'rtl', locale: 'ar-DZ' },
  { code: 'en', label: 'EN', dir: 'ltr', locale: 'en-GB' },
]
