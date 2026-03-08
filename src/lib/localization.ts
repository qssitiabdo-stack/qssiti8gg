export const APP_LANGUAGES = ["en", "ar", "fr"] as const;

export type AppLanguage = (typeof APP_LANGUAGES)[number];

type TranslationMap = Record<string, Partial<Record<Exclude<AppLanguage, "en">, string>>>;
type TranslationParams = Record<string, string | number | null | undefined>;

const RTL_LANGUAGES = new Set<AppLanguage>(["ar"]);

const LOCALES: Record<AppLanguage, string> = {
  en: "en-US",
  ar: "ar-MA",
  fr: "fr-MA",
};

const TRANSLATIONS: TranslationMap = {
  Appearance: { ar: "المظهر", fr: "Apparence" },
  "Switch manually between light, dark, or system theme.": {
    ar: "بدّل يدويًا بين الوضع الفاتح والداكن أو وضع النظام.",
    fr: "Basculez manuellement entre les modes clair, sombre ou système.",
  },
  System: { ar: "النظام", fr: "Système" },
  "Follow device setting": { ar: "اتبع إعداد الجهاز", fr: "Suivre le réglage de l'appareil" },
  Light: { ar: "فاتح", fr: "Clair" },
  "Always use light mode": { ar: "استخدم الوضع الفاتح دائمًا", fr: "Toujours utiliser le mode clair" },
  Dark: { ar: "داكن", fr: "Sombre" },
  "Always use dark mode": { ar: "استخدم الوضع الداكن دائمًا", fr: "Toujours utiliser le mode sombre" },
  "Current theme: {theme}": { ar: "المظهر الحالي: {theme}", fr: "Thème actuel : {theme}" },
  Language: { ar: "اللغة", fr: "Langue" },
  "Choose your app language.": {
    ar: "اختر لغة التطبيق.",
    fr: "Choisissez la langue de l'application.",
  },
  "Current language: {language}": {
    ar: "اللغة الحالية: {language}",
    fr: "Langue actuelle : {language}",
  },
  English: { ar: "الإنجليزية", fr: "Anglais" },
  Arabic: { ar: "العربية", fr: "Arabe" },
  French: { ar: "الفرنسية", fr: "Français" },
  "App content in English": { ar: "محتوى التطبيق بالإنجليزية", fr: "Contenu de l'application en anglais" },
  "Interface in Arabic with RTL layout": {
    ar: "واجهة عربية مع اتجاه من اليمين إلى اليسار",
    fr: "Interface en arabe avec mise en page RTL",
  },
  "App content in French": { ar: "محتوى التطبيق بالفرنسية", fr: "Contenu de l'application en français" },
  Home: { ar: "الرئيسية", fr: "Accueil" },
  Explore: { ar: "استكشاف", fr: "Explorer" },
  Bookings: { ar: "الحجوزات", fr: "Réservations" },
  Saved: { ar: "المحفوظات", fr: "Favoris" },
  Profile: { ar: "الملف الشخصي", fr: "Profil" },
  Dashboard: { ar: "لوحة التحكم", fr: "Tableau de bord" },
  Users: { ar: "المستخدمون", fr: "Utilisateurs" },
  Settings: { ar: "الإعدادات", fr: "Paramètres" },
  Administrator: { ar: "مدير", fr: "Administrateur" },
  "Admin Dashboard": { ar: "لوحة تحكم المدير", fr: "Tableau de bord admin" },
  "Total Users": { ar: "إجمالي المستخدمين", fr: "Total utilisateurs" },
  "Total Barbers": { ar: "إجمالي الحلاقين", fr: "Total barbiers" },
  "Active Bookings": { ar: "الحجوزات النشطة", fr: "Réservations actives" },
  Revenue: { ar: "الإيرادات", fr: "Revenus" },
  "Recent Activity": { ar: "النشاط الأخير", fr: "Activité récente" },
  "All Users": { ar: "جميع المستخدمين", fr: "Tous les utilisateurs" },
  "Search users...": { ar: "البحث عن المستخدمين...", fr: "Rechercher des utilisateurs..." },
  "All Bookings": { ar: "جميع الحجوزات", fr: "Toutes les réservations" },
  "No users found": { ar: "لم يتم العثور على مستخدمين", fr: "Aucun utilisateur trouvé" },
  "No bookings found": { ar: "لم يتم العثور على حجوزات", fr: "Aucune réservation trouvée" },
  "App Info": { ar: "معلومات التطبيق", fr: "Info application" },
  Version: { ar: "الإصدار", fr: "Version" },
  Build: { ar: "البنية", fr: "Build" },
  Platform: { ar: "المنصة", fr: "Plateforme" },
  Clients: { ar: "العملاء", fr: "Clients" },
  Barbers: { ar: "الحلاقون", fr: "Barbiers" },
  All: { ar: "الكل", fr: "Tous" },
  Pending: { ar: "قيد الانتظار", fr: "En attente" },
  Confirmed: { ar: "مؤكد", fr: "Confirmé" },
  Completed: { ar: "مكتمل", fr: "Terminé" },
  Canceled: { ar: "ملغي", fr: "Annulé" },
  Services: { ar: "الخدمات", fr: "Services" },
  Welcome: { ar: "مرحبًا", fr: "Bienvenue" },
  Barber: { ar: "حلاق", fr: "Barbier" },
  Client: { ar: "عميل", fr: "Client" },
  "Good morning": { ar: "صباح الخير", fr: "Bonjour" },
  "Good afternoon": { ar: "مساء الخير", fr: "Bon après-midi" },
  "Good evening": { ar: "مساء الخير", fr: "Bonsoir" },
  Skip: { ar: "تخطي", fr: "Passer" },
  Next: { ar: "التالي", fr: "Suivant" },
  "Get Started": { ar: "ابدأ الآن", fr: "Commencer" },
  "Your Barber,\nOn Demand": { ar: "حلاقك\nعند الطلب", fr: "Votre barbier,\nà la demande" },
  "Discover top-rated barbers near you. Book in seconds, arrive looking sharp.": {
    ar: "اكتشف أفضل الحلاقين بالقرب منك. احجز خلال ثوانٍ واذهب بمظهر أنيق.",
    fr: "Découvrez les meilleurs barbiers près de chez vous. Réservez en quelques secondes et arrivez impeccable.",
  },
  "1,200+ barbers": { ar: "+1200 حلاق", fr: "1 200+ barbiers" },
  "across Morocco": { ar: "عبر المغرب", fr: "à travers le Maroc" },
  "Skip the\nWaiting Room": { ar: "تجاوز\nغرفة الانتظار", fr: "Évitez\nla salle d'attente" },
  "Choose your time, pick your service. Show up when you're ready - no waiting.": {
    ar: "اختر وقتك وخدمتك، واحضر عندما تكون جاهزًا بدون انتظار.",
    fr: "Choisissez votre heure et votre service. Venez quand vous êtes prêt, sans attente.",
  },
  "Real-time slots": { ar: "مواعيد فورية", fr: "Créneaux en temps réel" },
  "always available": { ar: "متاحة دائمًا", fr: "toujours disponibles" },
  "Built for\nBarbers Too": { ar: "مصمم أيضًا\nللحلاقين", fr: "Conçu aussi\npour les barbiers" },
  "Manage your schedule, grow your clientele, and get paid faster - all in one place.": {
    ar: "نظّم جدولك، ووسّع قاعدة عملائك، واحصل على أرباحك أسرع في مكان واحد.",
    fr: "Gérez votre planning, développez votre clientèle et soyez payé plus vite, le tout au même endroit.",
  },
  "Join as barber": { ar: "انضم كحلاق", fr: "Rejoindre comme barbier" },
  "start earning today": { ar: "ابدأ الربح اليوم", fr: "commencez à gagner aujourd'hui" },
  "I am a...": { ar: "أنا...", fr: "Je suis..." },
  "Book barbers, manage appointments & discover top shops near you.": {
    ar: "احجز مع الحلاقين، وأدر مواعيدك، واكتشف أفضل المحلات القريبة منك.",
    fr: "Réservez chez des barbiers, gérez vos rendez-vous et découvrez les meilleurs salons près de chez vous.",
  },
  "Manage your calendar, grow your clientele & get paid faster.": {
    ar: "أدر جدولك، ووسّع قاعدة عملائك، واحصل على أرباحك أسرع.",
    fr: "Gérez votre agenda, développez votre clientèle et soyez payé plus vite.",
  },
  "Choose your role to get the right experience": {
    ar: "اختر دورك للحصول على التجربة المناسبة",
    fr: "Choisissez votre rôle pour obtenir la bonne expérience",
  },
  Continue: { ar: "متابعة", fr: "Continuer" },
  "Already have an account?": { ar: "لديك حساب بالفعل؟", fr: "Vous avez déjà un compte ?" },
  "Sign in": { ar: "تسجيل الدخول", fr: "Se connecter" },
  "Sign up": { ar: "إنشاء حساب", fr: "S'inscrire" },
  "Welcome\nback": { ar: "مرحبًا\nبعودتك", fr: "Bon\nretour" },
  "Sign in to your account to continue": {
    ar: "سجّل الدخول إلى حسابك للمتابعة",
    fr: "Connectez-vous à votre compte pour continuer",
  },
  "Email is required": { ar: "البريد الإلكتروني مطلوب", fr: "L'e-mail est requis" },
  "Invalid email address": { ar: "عنوان بريد إلكتروني غير صالح", fr: "Adresse e-mail invalide" },
  "Password is required": { ar: "كلمة المرور مطلوبة", fr: "Le mot de passe est requis" },
  "Sign In Failed": { ar: "فشل تسجيل الدخول", fr: "Échec de la connexion" },
  "Please check your credentials.": {
    ar: "يرجى التحقق من بيانات تسجيل الدخول.",
    fr: "Veuillez vérifier vos identifiants.",
  },
  Email: { ar: "البريد الإلكتروني", fr: "E-mail" },
  Password: { ar: "كلمة المرور", fr: "Mot de passe" },
  "Enter your password": { ar: "أدخل كلمة المرور", fr: "Entrez votre mot de passe" },
  "Don't have an account?": { ar: "ليس لديك حساب؟", fr: "Vous n'avez pas de compte ?" },
  "Create your\naccount": { ar: "أنشئ\nحسابك", fr: "Créez votre\ncompte" },
  "Join HALAQ and start your journey": {
    ar: "انضم إلى HALAQ وابدأ رحلتك",
    fr: "Rejoignez HALAQ et commencez votre parcours",
  },
  "Enter your full name": { ar: "أدخل اسمك الكامل", fr: "Entrez votre nom complet" },
  "Password must be at least 6 characters": {
    ar: "يجب أن تكون كلمة المرور 6 أحرف على الأقل",
    fr: "Le mot de passe doit contenir au moins 6 caractères",
  },
  "Sign Up Failed": { ar: "فشل إنشاء الحساب", fr: "Échec de l'inscription" },
  "Something went wrong.": { ar: "حدث خطأ ما.", fr: "Une erreur s'est produite." },
  "Create Account": { ar: "إنشاء حساب", fr: "Créer un compte" },
  "By signing up, you agree to our": {
    ar: "بإنشائك للحساب، فأنت توافق على",
    fr: "En vous inscrivant, vous acceptez nos",
  },
  "Terms of Service": { ar: "شروط الخدمة", fr: "Conditions d'utilisation" },
  "Privacy Policy": { ar: "سياسة الخصوصية", fr: "Politique de confidentialité" },
  "Full Name": { ar: "الاسم الكامل", fr: "Nom complet" },
  "Min. 6 characters": { ar: "6 أحرف على الأقل", fr: "6 caractères min." },
  "Search barbers, services...": { ar: "ابحث عن الحلاقين والخدمات...", fr: "Rechercher des barbiers, services..." },
  "Search by name, specialty...": { ar: "ابحث بالاسم أو التخصص...", fr: "Rechercher par nom, spécialité..." },
  All: { ar: "الكل", fr: "Tous" },
  Featured: { ar: "مميز", fr: "À la une" },
  "See all": { ar: "عرض الكل", fr: "Voir tout" },
  Results: { ar: "النتائج", fr: "Résultats" },
  "Nearby Barbers": { ar: "حلاقون قريبون", fr: "Barbiers à proximité" },
  "{count} found": { ar: "تم العثور على {count}", fr: "{count} trouvés" },
  "No barbers found": { ar: "لم يتم العثور على حلاقين", fr: "Aucun barbier trouvé" },
  "Try adjusting your search or filters": {
    ar: "جرّب تعديل البحث أو الفلاتر",
    fr: "Essayez d'ajuster votre recherche ou vos filtres",
  },
  "Top Rated": { ar: "الأعلى تقييمًا", fr: "Mieux notés" },
  Nearby: { ar: "قريب", fr: "Proche" },
  Available: { ar: "متاح", fr: "Disponible" },
  Offline: { ar: "غير متصل", fr: "Hors ligne" },
  "Low Price": { ar: "سعر منخفض", fr: "Petit prix" },
  "All Cities": { ar: "كل المدن", fr: "Toutes les villes" },
  "{count} barber found": { ar: "تم العثور على حلاق واحد", fr: "{count} barbier trouvé" },
  "{count} barbers found": { ar: "تم العثور على {count} حلاقين", fr: "{count} barbiers trouvés" },
  "Try adjusting filters": { ar: "جرّب تعديل الفلاتر", fr: "Essayez d'ajuster les filtres" },
  "No saved barbers yet": { ar: "لا يوجد حلاقون محفوظون بعد", fr: "Aucun barbier enregistré pour le moment" },
  "Tap the heart on any barber to save them for later": {
    ar: "اضغط على القلب عند أي حلاق لحفظه لاحقًا",
    fr: "Appuyez sur le cœur sur n'importe quel barbier pour l'enregistrer",
  },
  "Explore Barbers": { ar: "استكشف الحلاقين", fr: "Explorer les barbiers" },
  "From {price} MAD": { ar: "ابتداءً من {price} درهم", fr: "À partir de {price} MAD" },
  Upcoming: { ar: "القادمة", fr: "À venir" },
  Past: { ar: "السابقة", fr: "Passées" },
  Pending: { ar: "قيد الانتظار", fr: "En attente" },
  Confirmed: { ar: "مؤكد", fr: "Confirmé" },
  Completed: { ar: "مكتمل", fr: "Terminé" },
  Canceled: { ar: "ملغي", fr: "Annulé" },
  "No upcoming bookings": { ar: "لا توجد حجوزات قادمة", fr: "Aucune réservation à venir" },
  "No past bookings": { ar: "لا توجد حجوزات سابقة", fr: "Aucune réservation passée" },
  "Book a barber to get started": { ar: "احجز مع حلاق للبدء", fr: "Réservez un barbier pour commencer" },
  "Your completed bookings will appear here": {
    ar: "ستظهر حجوزاتك المكتملة هنا",
    fr: "Vos réservations terminées apparaîtront ici",
  },
  "Cancel Booking": { ar: "إلغاء الحجز", fr: "Annuler la réservation" },
  "Cancel your {serviceName} with {barberName}?": {
    ar: "إلغاء خدمة {serviceName} مع {barberName}؟",
    fr: "Annuler votre {serviceName} avec {barberName} ?",
  },
  "Keep It": { ar: "الاحتفاظ به", fr: "Garder" },
  Cancel: { ar: "إلغاء", fr: "Annuler" },
  "My Profile": { ar: "ملفي الشخصي", fr: "Mon profil" },
  "My Bookings": { ar: "حجوزاتي", fr: "Mes réservations" },
  "View all your appointments": { ar: "اعرض جميع مواعيدك", fr: "Voir tous vos rendez-vous" },
  "Saved Barbers": { ar: "الحلاقون المحفوظون", fr: "Barbiers enregistrés" },
  "Your favorite barbers": { ar: "الحلاقون المفضلون لديك", fr: "Vos barbiers favoris" },
  Notifications: { ar: "الإشعارات", fr: "Notifications" },
  "Manage your alerts": { ar: "تحكم في تنبيهاتك", fr: "Gérez vos alertes" },
  "Notification Preferences": { ar: "تفضيلات الإشعارات", fr: "Préférences de notification" },
  "Control which alerts you receive": {
    ar: "تحكم في التنبيهات التي تريد استقبالها",
    fr: "Contrôlez les alertes que vous recevez",
  },
  "Enable Notifications": { ar: "تفعيل الإشعارات", fr: "Activer les notifications" },
  "Turn all app notifications on or off": {
    ar: "تشغيل أو إيقاف جميع إشعارات التطبيق",
    fr: "Activer ou désactiver toutes les notifications de l'application",
  },
  "Booking Updates": { ar: "تحديثات الحجوزات", fr: "Mises à jour des réservations" },
  "Changes, confirmations, and cancellations": {
    ar: "التغييرات والتأكيدات والإلغاءات",
    fr: "Changements, confirmations et annulations",
  },
  "Appointment Reminders": { ar: "تذكيرات المواعيد", fr: "Rappels de rendez-vous" },
  "Reminders before your upcoming appointments": {
    ar: "تذكيرات قبل مواعيدك القادمة",
    fr: "Rappels avant vos prochains rendez-vous",
  },
  Messages: { ar: "الرسائل", fr: "Messages" },
  "Chats and direct updates": { ar: "المحادثات والتحديثات المباشرة", fr: "Discussions et mises à jour directes" },
  Promotions: { ar: "العروض", fr: "Promotions" },
  "Offers and marketing announcements": { ar: "العروض والإعلانات التسويقية", fr: "Offres et annonces marketing" },
  "Incoming Notifications": { ar: "الإشعارات الواردة", fr: "Notifications reçues" },
  "Mark all as read": { ar: "تحديد الكل كمقروء", fr: "Tout marquer comme lu" },
  "No notifications yet": { ar: "لا توجد إشعارات بعد", fr: "Aucune notification pour le moment" },
  "Notifications will appear here as bookings change.": {
    ar: "ستظهر الإشعارات هنا عند تغير الحجوزات.",
    fr: "Les notifications apparaîtront ici à mesure que les réservations changent.",
  },
  "Barber Live Tracking": { ar: "تتبع الحلاق المباشر", fr: "Suivi en direct du barbier" },
  "Barber is on the way": { ar: "الحلاق في الطريق إليك", fr: "Le barbier est en route" },
  "Distance left": { ar: "المسافة المتبقية", fr: "Distance restante" },
  ETA: { ar: "وقت الوصول", fr: "ETA" },
  "Arriving now": { ar: "سيصل الآن", fr: "Arrive maintenant" },
  "Enable location to see live tracking on the map.": {
    ar: "فعّل الموقع لرؤية التتبع المباشر على الخريطة.",
    fr: "Activez la localisation pour voir le suivi en direct sur la carte.",
  },
  "Loading route...": { ar: "جارٍ تحميل المسار...", fr: "Chargement de l'itinéraire..." },
  "Set EXPO_PUBLIC_GEOAPIFY_API_KEY to enable Geoapify route.": {
    ar: "أضف EXPO_PUBLIC_GEOAPIFY_API_KEY لتفعيل مسار Geoapify.",
    fr: "Ajoutez EXPO_PUBLIC_GEOAPIFY_API_KEY pour activer l'itinéraire Geoapify.",
  },
  "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to enable live tracking.": {
    ar: "أضف EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY لتفعيل التتبع المباشر.",
    fr: "Ajoutez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY pour activer le suivi en direct.",
  },
  "Waiting for barber to accept booking": {
    ar: "بانتظار الحلاق لتأكيد الحجز",
    fr: "En attente que le barbier accepte la réservation",
  },
  "Waiting for barber live location...": {
    ar: "بانتظار موقع الحلاق المباشر...",
    fr: "En attente de la position en direct du barbier...",
  },
  "Open Live Map": { ar: "افتح الخريطة المباشرة", fr: "Ouvrir la carte en direct" },
  Updated: { ar: "آخر تحديث", fr: "Mis à jour" },
  "Booking not found": { ar: "الحجز غير موجود", fr: "Réservation introuvable" },
  Back: { ar: "رجوع", fr: "Retour" },
  "Your location": { ar: "موقعك", fr: "Votre position" },
  "Booking Pending": { ar: "الحجز قيد الانتظار", fr: "Réservation en attente" },
  "Your {serviceName} request with {barberName} was sent for {date} at {time}.": {
    ar: "تم إرسال طلب {serviceName} مع {barberName} ليوم {date} على {time}.",
    fr: "Votre demande {serviceName} avec {barberName} a été envoyée pour le {date} à {time}.",
  },
  "Booking accepted": { ar: "تم قبول الحجز", fr: "Réservation acceptée" },
  "You accepted {serviceName} for {clientName} on {date} at {time}.": {
    ar: "لقد قبلت {serviceName} لـ {clientName} يوم {date} على {time}.",
    fr: "Vous avez accepté {serviceName} pour {clientName} le {date} à {time}.",
  },
  "Accept booking?": { ar: "قبول الحجز؟", fr: "Accepter la réservation ?" },
  "This will confirm the appointment and start live tracking.": {
    ar: "سيؤكد هذا الموعد ويبدأ التتبع المباشر.",
    fr: "Cela confirmera le rendez-vous et démarrera le suivi en direct.",
  },
  "New Booking": { ar: "حجز جديد", fr: "Nouvelle réservation" },
  "{clientName} booked {serviceName} for {date} at {time}.": {
    ar: "قام {clientName} بحجز {serviceName} في {date} على {time}.",
    fr: "{clientName} a réservé {serviceName} pour {date} à {time}.",
  },
  "Your {serviceName} with {barberName} is booked for {date} at {time} near {location}.": {
    ar: "تم حجز {serviceName} مع {barberName} في {date} على {time} قرب {location}.",
    fr: "Votre {serviceName} avec {barberName} est réservé pour {date} à {time} près de {location}.",
  },
  "Booking Canceled": { ar: "تم إلغاء الحجز", fr: "Réservation annulée" },
  "Your {serviceName} with {barberName} was canceled.": {
    ar: "تم إلغاء {serviceName} مع {barberName}.",
    fr: "Votre {serviceName} avec {barberName} a été annulé.",
  },
  "{clientName} canceled {serviceName} scheduled for {date} at {time}.": {
    ar: "ألغى {clientName} خدمة {serviceName} المبرمجة في {date} على {time}.",
    fr: "{clientName} a annulé {serviceName} prévu pour {date} à {time}.",
  },
  "Booking Completed": { ar: "اكتمل الحجز", fr: "Réservation terminée" },
  "Your {serviceName} with {barberName} was marked as completed.": {
    ar: "تم وضع {serviceName} مع {barberName} كمكتمل.",
    fr: "Votre {serviceName} avec {barberName} a été marqué comme terminé.",
  },
  "You marked {serviceName} for {clientName} as completed.": {
    ar: "قمت بوضع {serviceName} لـ {clientName} كمكتمل.",
    fr: "Vous avez marqué {serviceName} pour {clientName} comme terminé.",
  },
  "Privacy & Security": { ar: "الخصوصية والأمان", fr: "Confidentialité et sécurité" },
  "Manage your account security": { ar: "تحكم في أمان حسابك", fr: "Gérez la sécurité de votre compte" },
  "Help & Support": { ar: "المساعدة والدعم", fr: "Aide et support" },
  "Get help or contact us": { ar: "احصل على المساعدة أو تواصل معنا", fr: "Obtenir de l'aide ou nous contacter" },
  "About HALAQ": { ar: "حول HALAQ", fr: "À propos de HALAQ" },
  "App version 1.0.0": { ar: "إصدار التطبيق 1.0.0", fr: "Version 1.0.0 de l'application" },
  "HALAQ v1.0.0": { ar: "HALAQ الإصدار 1.0.0", fr: "HALAQ v1.0.0" },
  "Made with love in Morocco.\nYour trusted barber booking app.": {
    ar: "صُنع بحب في المغرب.\nتطبيقك الموثوق لحجز الحلاق.",
    fr: "Conçu avec amour au Maroc.\nVotre application fiable de réservation chez le barbier.",
  },
  "Sign Out": { ar: "تسجيل الخروج", fr: "Se déconnecter" },
  "Are you sure you want to sign out?": {
    ar: "هل أنت متأكد أنك تريد تسجيل الخروج؟",
    fr: "Êtes-vous sûr de vouloir vous déconnecter ?",
  },
  "Made in Morocco": { ar: "صُنع في المغرب", fr: "Fabriqué au Maroc" },
  "Edit Profile": { ar: "تعديل الملف الشخصي", fr: "Modifier le profil" },
  "Change Photo": { ar: "تغيير الصورة", fr: "Changer la photo" },
  "Remove Photo": { ar: "إزالة الصورة", fr: "Supprimer la photo" },
  "Picking...": { ar: "جارٍ الاختيار...", fr: "Sélection en cours..." },
  "Phone Number": { ar: "رقم الهاتف", fr: "Numéro de téléphone" },
  City: { ar: "المدينة", fr: "Ville" },
  "Email cannot be changed": { ar: "لا يمكن تغيير البريد الإلكتروني", fr: "L'e-mail ne peut pas être modifié" },
  "Save Changes": { ar: "حفظ التغييرات", fr: "Enregistrer les modifications" },
  Error: { ar: "خطأ", fr: "Erreur" },
  "Permission Required": { ar: "الإذن مطلوب", fr: "Autorisation requise" },
  "Please allow photo library access to change your profile photo.": {
    ar: "يرجى السماح بالوصول إلى الصور لتغيير صورة ملفك الشخصي.",
    fr: "Veuillez autoriser l'accès à la photothèque pour changer votre photo de profil.",
  },
  "Photo Error": { ar: "خطأ في الصورة", fr: "Erreur de photo" },
  "Could not select a photo. Please try again.": {
    ar: "تعذر اختيار الصورة. حاول مرة أخرى.",
    fr: "Impossible de sélectionner une photo. Veuillez réessayer.",
  },
  "Invalid Name": { ar: "اسم غير صالح", fr: "Nom invalide" },
  "Please enter your full name.": { ar: "يرجى إدخال اسمك الكامل.", fr: "Veuillez saisir votre nom complet." },
  "Could not save changes. Please try again.": {
    ar: "تعذر حفظ التغييرات. حاول مرة أخرى.",
    fr: "Impossible d'enregistrer les modifications. Veuillez réessayer.",
  },
  "Notification settings will be available soon.": {
    ar: "إعدادات الإشعارات ستكون متاحة قريبًا.",
    fr: "Les paramètres de notification seront bientôt disponibles.",
  },
  "Security settings will be available soon.": {
    ar: "إعدادات الأمان ستكون متاحة قريبًا.",
    fr: "Les paramètres de sécurité seront bientôt disponibles.",
  },
  "Contact us at support@halaq.ma": {
    ar: "تواصل معنا عبر support@halaq.ma",
    fr: "Contactez-nous sur support@halaq.ma",
  },
  "Notification settings coming soon.": {
    ar: "إعدادات الإشعارات قادمة قريبًا.",
    fr: "Les paramètres de notification arrivent bientôt.",
  },
  "Security settings coming soon.": {
    ar: "إعدادات الأمان قادمة قريبًا.",
    fr: "Les paramètres de sécurité arrivent bientôt.",
  },
  "Thank you for your support!": { ar: "شكرًا لدعمك!", fr: "Merci pour votre soutien !" },
  "Configure push alerts": { ar: "اضبط تنبيهات الإشعارات", fr: "Configurer les alertes push" },
  "Manage your account": { ar: "إدارة حسابك", fr: "Gérer votre compte" },
  Analytics: { ar: "التحليلات", fr: "Analytique" },
  "View your performance stats": { ar: "اعرض إحصاءات أدائك", fr: "Voir vos statistiques de performance" },
  "Advanced analytics coming soon.": { ar: "التحليلات المتقدمة قادمة قريبًا.", fr: "Analyses avancées bientôt disponibles." },
  "Rate HALAQ": { ar: "قيّم HALAQ", fr: "Noter HALAQ" },
  "Leave us a review": { ar: "اترك لنا تقييمًا", fr: "Laissez-nous un avis" },
  "Professional barber with years of experience.": {
    ar: "حلاق محترف بخبرة سنوات.",
    fr: "Barbier professionnel avec des années d'expérience.",
  },
  "Cuts Done": { ar: "قصات منجزة", fr: "Coupes réalisées" },
  "Total Earned": { ar: "إجمالي الأرباح", fr: "Total gagné" },
  "Avg Rating": { ar: "متوسط التقييم", fr: "Note moyenne" },
  "About Me": { ar: "نبذة عني", fr: "À propos de moi" },
  Save: { ar: "حفظ", fr: "Enregistrer" },
  Edit: { ar: "تعديل", fr: "Modifier" },
  "Weekly Availability": { ar: "التوفر الأسبوعي", fr: "Disponibilité hebdomadaire" },
  "{count} days active": { ar: "{count} أيام مفعلة", fr: "{count} jours actifs" },
  Closed: { ar: "مغلق", fr: "Fermé" },
  Today: { ar: "اليوم", fr: "Aujourd'hui" },
  "You are Online": { ar: "أنت متصل الآن", fr: "Vous êtes en ligne" },
  "You are Offline": { ar: "أنت غير متصل", fr: "Vous êtes hors ligne" },
  "Accepting new bookings": { ar: "تستقبل حجوزات جديدة", fr: "Accepte de nouvelles réservations" },
  "Not accepting bookings": { ar: "لا تستقبل حجوزات", fr: "N'accepte pas de réservations" },
  "Earned (MAD)": { ar: "الأرباح (درهم)", fr: "Gagné (MAD)" },
  "Today's Schedule": { ar: "جدول اليوم", fr: "Planning du jour" },
  "{count} appointment": { ar: "موعد واحد", fr: "{count} rendez-vous" },
  "{count} appointments": { ar: "{count} مواعيد", fr: "{count} rendez-vous" },
  "No appointments today": { ar: "لا توجد مواعيد اليوم", fr: "Aucun rendez-vous aujourd'hui" },
  "Enjoy your free day or share your availability": {
    ar: "استمتع بيومك الحر أو شارك مواعيد توفرك",
    fr: "Profitez de votre journée libre ou partagez vos disponibilités",
  },
  "Pro tip: Keep your availability up to date to attract more clients.": {
    ar: "نصيحة: حافظ على تحديث أوقات توفرك لجذب مزيد من العملاء.",
    fr: "Conseil : gardez vos disponibilités à jour pour attirer plus de clients.",
  },
  Done: { ar: "تم", fr: "Fait" },
  Appointments: { ar: "المواعيد", fr: "Rendez-vous" },
  "{count} total": { ar: "الإجمالي {count}", fr: "{count} au total" },
  "No appointments": { ar: "لا توجد مواعيد", fr: "Aucun rendez-vous" },
  "Bookings will appear here once clients book with you": {
    ar: "ستظهر الحجوزات هنا بمجرد أن يحجز العملاء لديك",
    fr: "Les réservations apparaîtront ici dès que des clients réserveront avec vous",
  },
  "Mark as Complete?": { ar: "وضع علامة كمكتمل؟", fr: "Marquer comme terminé ?" },
  "This will mark the appointment as completed.": {
    ar: "سيؤدي هذا إلى وضع علامة على الموعد كمكتمل.",
    fr: "Cela marquera le rendez-vous comme terminé.",
  },
  Complete: { ar: "إكمال", fr: "Terminer" },
  "Cancel Appointment?": { ar: "إلغاء الموعد؟", fr: "Annuler le rendez-vous ?" },
  "The client will be notified.": { ar: "سيتم إشعار العميل.", fr: "Le client sera informé." },
  Keep: { ar: "إبقاء", fr: "Garder" },
  "My Services": { ar: "خدماتي", fr: "Mes services" },
  "{count} service · {amount} MAD potential": {
    ar: "خدمة واحدة · {amount} درهم محتملة",
    fr: "{count} service · {amount} MAD de potentiel",
  },
  "{count} services · {amount} MAD potential": {
    ar: "{count} خدمات · {amount} درهم محتملة",
    fr: "{count} services · {amount} MAD de potentiel",
  },
  "Add your first service": { ar: "أضف خدمتك الأولى", fr: "Ajoutez votre premier service" },
  "Let clients know what you offer": { ar: "دع العملاء يعرفون ما تقدمه", fr: "Faites savoir aux clients ce que vous proposez" },
  "Edit Service": { ar: "تعديل الخدمة", fr: "Modifier le service" },
  "New Service": { ar: "خدمة جديدة", fr: "Nouveau service" },
  "Service Name": { ar: "اسم الخدمة", fr: "Nom du service" },
  "Description (optional)": { ar: "الوصف (اختياري)", fr: "Description (optionnelle)" },
  "Duration (min)": { ar: "المدة (دقيقة)", fr: "Durée (min)" },
  "Price (MAD)": { ar: "السعر (درهم)", fr: "Prix (MAD)" },
  "Update Service": { ar: "تحديث الخدمة", fr: "Mettre à jour le service" },
  "Add Service": { ar: "إضافة الخدمة", fr: "Ajouter le service" },
  "Service name is required": { ar: "اسم الخدمة مطلوب", fr: "Le nom du service est requis" },
  "Enter a valid duration": { ar: "أدخل مدة صالحة", fr: "Entrez une durée valide" },
  "Enter a valid price": { ar: "أدخل سعرًا صالحًا", fr: "Entrez un prix valide" },
  "Delete Service": { ar: "حذف الخدمة", fr: "Supprimer le service" },
  "Remove \"{serviceName}\" from your services?": {
    ar: "إزالة \"{serviceName}\" من خدماتك؟",
    fr: "Supprimer \"{serviceName}\" de vos services ?",
  },
  Delete: { ar: "حذف", fr: "Supprimer" },
  "Book Appointment": { ar: "حجز موعد", fr: "Réserver un rendez-vous" },
  Service: { ar: "الخدمة", fr: "Service" },
  "Date & Time": { ar: "التاريخ والوقت", fr: "Date et heure" },
  Confirm: { ar: "تأكيد", fr: "Confirmer" },
  "Choose a Service": { ar: "اختر خدمة", fr: "Choisissez un service" },
  "Pick a Date": { ar: "اختر التاريخ", fr: "Choisissez une date" },
  "Pick a Time": { ar: "اختر الوقت", fr: "Choisissez une heure" },
  "Review Your Booking": { ar: "راجع حجزك", fr: "Vérifiez votre réservation" },
  Date: { ar: "التاريخ", fr: "Date" },
  Time: { ar: "الوقت", fr: "Heure" },
  Duration: { ar: "المدة", fr: "Durée" },
  Total: { ar: "الإجمالي", fr: "Total" },
  "Cancellation is free up to 2 hours before the appointment.": {
    ar: "الإلغاء مجاني حتى ساعتين قبل الموعد.",
    fr: "L'annulation est gratuite jusqu'à 2 heures avant le rendez-vous.",
  },
  "Confirm Booking": { ar: "تأكيد الحجز", fr: "Confirmer la réservation" },
  "Continue to Secure Payment": { ar: "المتابعة إلى الدفع الآمن", fr: "Continuer vers le paiement sécurisé" },
  Payment: { ar: "الدفع", fr: "Paiement" },
  "Payment Method": { ar: "طريقة الدفع", fr: "Methode de paiement" },
  Cash: { ar: "نقدا", fr: "Especes" },
  "Cash on Arrival": { ar: "الدفع نقدا عند الوصول", fr: "Paiement en especes a l'arrivee" },
  Card: { ar: "بطاقة", fr: "Carte" },
  "Card (Secure Checkout)": { ar: "بطاقة (الدفع الآمن)", fr: "Carte (paiement securise)" },
  Paid: { ar: "مدفوع", fr: "Paye" },
  Failed: { ar: "فشل", fr: "Echoue" },
  "Complete payment in secure checkout. Booking payment status updates automatically.": {
    ar: "اكمل الدفع عبر صفحة الدفع الآمنة. سيتم تحديث حالة الدفع تلقائيا.",
    fr: "Terminez le paiement via la page securisee. Le statut sera mis a jour automatiquement.",
  },
  "You will pay in cash at appointment time.": {
    ar: "ستقوم بالدفع نقدا عند موعد الخدمة.",
    fr: "Vous paierez en especes au moment du rendez-vous.",
  },
  "Booking created, but secure payment link could not be opened. Payment stays pending.": {
    ar: "تم إنشاء الحجز لكن تعذر فتح رابط الدفع الآمن. حالة الدفع ستبقى قيد الانتظار.",
    fr: "La reservation est creee mais le lien de paiement securise n'a pas pu s'ouvrir. Le paiement reste en attente.",
  },
  "Your card details are handled by Stripe secure checkout (3D Secure supported).": {
    ar: "بيانات البطاقة تتم معالجتها عبر Stripe Checkout الآمن (يدعم 3D Secure).",
    fr: "Les donnees de carte sont traitees via Stripe Checkout securise (3D Secure pris en charge).",
  },
  "Booking Confirmed!": { ar: "تم تأكيد الحجز!", fr: "Réservation confirmée !" },
  "Your {serviceName} with {barberName} is booked for {date} at {time}.": {
    ar: "تم حجز {serviceName} مع {barberName} في {date} على الساعة {time}.",
    fr: "Votre {serviceName} avec {barberName} est réservé pour {date} à {time}.",
  },
  "Failed to create booking. Please try again.": {
    ar: "فشل إنشاء الحجز. حاول مرة أخرى.",
    fr: "Échec de la création de la réservation. Veuillez réessayer.",
  },
  "Barber not found": { ar: "الحلاق غير موجود", fr: "Barbier introuvable" },
  Reviews: { ar: "التقييمات", fr: "Avis" },
  About: { ar: "حول", fr: "À propos" },
  Rating: { ar: "التقييم", fr: "Note" },
  Experience: { ar: "الخبرة", fr: "Expérience" },
  Cuts: { ar: "القصات", fr: "Coupes" },
  Book: { ar: "احجز", fr: "Réserver" },
  "No reviews yet": { ar: "لا توجد تقييمات بعد", fr: "Aucun avis pour le moment" },
  "Review options": { ar: "خيارات التقييم", fr: "Options de l'avis" },
  "Delete review?": { ar: "حذف التقييم؟", fr: "Supprimer l'avis ?" },
  "This action cannot be undone.": {
    ar: "لا يمكن التراجع عن هذا الإجراء.",
    fr: "Cette action est irréversible.",
  },
  "Could not delete your review. Please try again.": {
    ar: "تعذر حذف تقييمك. حاول مرة أخرى.",
    fr: "Impossible de supprimer votre avis. Veuillez réessayer.",
  },
  "Edit your review": { ar: "عدّل تقييمك", fr: "Modifier votre avis" },
  "Rate this barber": { ar: "قيّم هذا الحلاق", fr: "Noter ce barbier" },
  Specialties: { ar: "التخصصات", fr: "Spécialités" },
  Availability: { ar: "التوفر", fr: "Disponibilité" },
  "Available for bookings": { ar: "متاح للحجوزات", fr: "Disponible pour les réservations" },
  "Not available right now": { ar: "غير متاح الآن", fr: "Indisponible pour le moment" },
  "Starting from": { ar: "يبدأ من", fr: "À partir de" },
  "Book Now": { ar: "احجز الآن", fr: "Réserver maintenant" },
  "Haircut": { ar: "قص شعر", fr: "Coupe" },
  "Beard": { ar: "لحية", fr: "Barbe" },
  "Fade": { ar: "فاد", fr: "Dégradé" },
  "Shave": { ar: "حلاقة", fr: "Rasage" },
  "Color": { ar: "صبغة", fr: "Coloration" },
  "Kids": { ar: "أطفال", fr: "Enfants" },
  "Beard Trim": { ar: "تهذيب اللحية", fr: "Taille de barbe" },
  "Classic scissor cut": { ar: "قصة كلاسيكية بالمقص", fr: "Coupe classique aux ciseaux" },
  "Shape and clean beard": { ar: "تشكيل وتنظيف اللحية", fr: "Structurer et nettoyer la barbe" },
  "Skin to desired length": { ar: "تدرج من الصفر للطول المطلوب", fr: "Dégradé de la peau à la longueur souhaitée" },
  "Classic Haircut": { ar: "قصة شعر كلاسيكية", fr: "Coupe classique" },
  "Scissor or clipper cut, includes wash & style": {
    ar: "قصة بالمقص أو الماكينة مع غسل وتصفيف",
    fr: "Coupe aux ciseaux ou à la tondeuse, avec lavage et coiffage",
  },
  "Skin Fade": { ar: "فاد جلدي", fr: "Dégradé à blanc" },
  "Precision fade from skin to desired length": {
    ar: "تدرج دقيق من الصفر إلى الطول المطلوب",
    fr: "Dégradé précis de la peau à la longueur souhaitée",
  },
  "Beard Sculpt": { ar: "نحت اللحية", fr: "Sculpture de barbe" },
  "Shape, line-up & oil treatment": {
    ar: "تشكيل وتحديد وعلاج بالزيت",
    fr: "Mise en forme, contours et soin à l'huile",
  },
  "Hot Towel Shave": { ar: "حلاقة بالمنشفة الساخنة", fr: "Rasage serviette chaude" },
  "Traditional straight razor shave with hot towel": {
    ar: "حلاقة تقليدية بالموس مع منشفة ساخنة",
    fr: "Rasage traditionnel au coupe-chou avec serviette chaude",
  },
  "Haircut + Beard": { ar: "قص شعر + لحية", fr: "Coupe + barbe" },
  "Full grooming package": { ar: "باقة عناية كاملة", fr: "Forfait complet de grooming" },
  Monday: { ar: "الاثنين", fr: "Lundi" },
  Tuesday: { ar: "الثلاثاء", fr: "Mardi" },
  Wednesday: { ar: "الأربعاء", fr: "Mercredi" },
  Thursday: { ar: "الخميس", fr: "Jeudi" },
  Friday: { ar: "الجمعة", fr: "Vendredi" },
  Saturday: { ar: "السبت", fr: "Samedi" },
  Sunday: { ar: "الأحد", fr: "Dimanche" },
  min: { ar: "د", fr: "min" },
  "Choose your time, pick your service. Show up when you're ready â€” no waiting.": {
    ar: "اختر وقتك وخدمتك، واحضر عندما تكون جاهزًا بدون انتظار.",
    fr: "Choisissez votre heure et votre service. Venez quand vous êtes prêt, sans attente.",
  },
  "Manage your schedule, grow your clientele, and get paid faster â€” all in one place.": {
    ar: "نظّم جدولك، ووسّع قاعدة عملائك، واحصل على أرباحك أسرع في مكان واحد.",
    fr: "Gérez votre planning, développez votre clientèle et soyez payé plus vite, le tout au même endroit.",
  },
  Tomorrow: { ar: "غدًا", fr: "Demain" },
  "Something went wrong": { ar: "حدث خطأ ما", fr: "Un problème est survenu" },
  "Please reload the app to continue.": {
    ar: "يرجى إعادة تحميل التطبيق للمتابعة.",
    fr: "Veuillez recharger l'application pour continuer.",
  },
  "Try Again": { ar: "حاول مرة أخرى", fr: "Réessayer" },
  "Error Details": { ar: "تفاصيل الخطأ", fr: "Détails de l'erreur" },
  "Oops!": { ar: "عذرًا!", fr: "Oups !" },
  "This screen doesn't exist.": { ar: "هذه الشاشة غير موجودة.", fr: "Cet écran n'existe pas." },
  "Go to home screen!": { ar: "اذهب إلى الشاشة الرئيسية!", fr: "Aller à l'accueil !" },
};

let currentLanguage: AppLanguage = "en";

function interpolate(message: string, params?: TranslationParams) {
  if (!params) return message;

  return message.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = params[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function detectDefaultLanguage(): AppLanguage {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();

  if (locale.startsWith("ar")) return "ar";
  if (locale.startsWith("fr")) return "fr";
  return "en";
}

export function setCurrentLanguage(language: AppLanguage) {
  currentLanguage = language;
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function getLocale(language: AppLanguage = currentLanguage) {
  return LOCALES[language];
}

export function isRtlLanguage(language: AppLanguage = currentLanguage) {
  return RTL_LANGUAGES.has(language);
}

export function translate(
  key: string,
  params?: TranslationParams,
  language: AppLanguage = currentLanguage
) {
  const message = language === "en" ? key : TRANSLATIONS[key]?.[language] ?? key;
  return interpolate(message, params);
}

export function getLanguageLabel(
  value: AppLanguage,
  language: AppLanguage = currentLanguage
) {
  switch (value) {
    case "ar":
      return translate("Arabic", undefined, language);
    case "fr":
      return translate("French", undefined, language);
    default:
      return translate("English", undefined, language);
  }
}

export function formatLocalizedDate(
  dateStr: string,
  language: AppLanguage = currentLanguage,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  }
) {
  return new Intl.DateTimeFormat(getLocale(language), options).format(new Date(`${dateStr}T12:00:00`));
}

export function formatLocalizedFullDate(
  dateStr: string,
  language: AppLanguage = currentLanguage
) {
  return formatLocalizedDate(dateStr, language, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatLocalizedTime(
  timeStr: string,
  language: AppLanguage = currentLanguage
) {
  const [hour, minute] = timeStr.split(":").map(Number);
  const date = new Date(Date.UTC(2025, 0, 1, hour, minute));

  return new Intl.DateTimeFormat(getLocale(language), {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function isTodayString(dateStr: string) {
  return dateStr === new Date().toISOString().split("T")[0];
}

export function isTomorrowString(dateStr: string) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return dateStr === tomorrow.toISOString().split("T")[0];
}

export function formatLocalizedRelativeDate(
  dateStr: string,
  language: AppLanguage = currentLanguage
) {
  if (isTodayString(dateStr)) return translate("Today", undefined, language);
  if (isTomorrowString(dateStr)) return translate("Tomorrow", undefined, language);
  return formatLocalizedDate(dateStr, language);
}
