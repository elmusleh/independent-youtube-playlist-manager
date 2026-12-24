import type { LocaleCode } from "@/lib/i18n";

export interface PortalMessages {
  meta: {
    title: string;
    description: string;
  };
  navbar: {
    homeAriaLabel: string;
  };
  hero: {
    logoAlt: string;
    badge: string;
    headline: string;
    subheadline: string;
  };
  channels: {
    tablistLabel: string;
    stable: string;
    beta: string;
    betaTagFallback: string;
  };
  install: {
    chrome: string;
    firefox: string;
    firefoxSub: string;
    edge: string;
    betaChrome: string;
    betaFirefox: string;
    betaEdge: string;
    zipLoadUnpacked: string;
    signedXpiSideBySide: string;
    preReleasePackage: string;
    releaseNotesTemplate: string;
    howToInstallBeta: string;
  };
  betaGuide: {
    firefoxDesktopLabel: string;
    firefoxDesktopBefore: string;
    firefoxDesktopMiddle: string;
    firefoxDesktopAfter: string;
    firefoxAndroidLabel: string;
    firefoxAndroidBefore: string;
    firefoxAndroidMiddle: string;
    firefoxAndroidMenu: string;
    firefoxAndroidAfter: string;
    chromeEdgeLabel: string;
    chromeEdgeBefore: string;
    chromeEdgeMiddle: string;
    chromeEdgeOr: string;
    chromeEdgeAfter: string;
    chromeEdgeAction: string;
  };
  github: {
    starButton: string;
    caption: string;
  };
  footer: {
    navLabel: string;
    copyright: string;
    links: {
      support: string;
      changelog: string;
      bugReports: string;
      contributing: string;
      security: string;
      privacy: string;
      terms: string;
      impressum: string;
      license: string;
    };
  };
  controls: {
    languageHeading: string;
    languageAriaPrefix: string;
    themeGroupLabel: string;
    themeSystemLabel: string;
    themeSystemTitle: string;
    themeLightLabel: string;
    themeLightTitle: string;
    themeDarkLabel: string;
    themeDarkTitle: string;
  };
}

export const PORTAL_MESSAGES: Record<LocaleCode, PortalMessages> = {
  en: {
    meta: {
      title: "Independent YouTube Playlist Manager | Offline-First Playlist Editor",
      description:
        "Curate, bulk-reorder, and sync 500+ video playlists with zero quota limits. Local-first speed with multi-tier scraping, IndexedDB persistence, and cross-device cloud sync.",
    },
    navbar: { homeAriaLabel: "Independent YouTube Playlist Manager Home" },
    hero: {
      logoAlt: "Independent YouTube Playlist Manager logo",
      badge: "Browser Extension",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "Take full control of your YouTube experience with a privacy-first, client-side playlist manager that syncs across devices: no servers, no quotas, no compromises.",
    },
    channels: {
      tablistLabel: "Extension release channel",
      stable: "Stable",
      beta: "Beta",
      betaTagFallback: "Beta",
    },
    install: {
      chrome: "Add to Chrome",
      firefox: "Add to Firefox",
      firefoxSub: "Desktop & Android",
      edge: "Add to Edge",
      betaChrome: "Chrome Beta",
      betaFirefox: "Firefox Beta",
      betaEdge: "Edge Beta",
      zipLoadUnpacked: "ZIP · Load unpacked",
      signedXpiSideBySide: "Signed .xpi · Side-by-side",
      preReleasePackage: "Pre-release package",
      releaseNotesTemplate: "{tag} release notes",
      howToInstallBeta: "How to install Beta",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox Desktop:",
      firefoxDesktopBefore: "Click",
      firefoxDesktopMiddle: "above to install the signed",
      firefoxDesktopAfter: "side-by-side with Stable. Updates arrive automatically.",
      firefoxAndroidLabel: "Firefox Android:",
      firefoxAndroidBefore: "Download the",
      firefoxAndroidMiddle: "file, then open Firefox Settings, choose",
      firefoxAndroidMenu: "Install extension from file",
      firefoxAndroidAfter: ", and pick the downloaded file.",
      chromeEdgeLabel: "Chrome & Edge:",
      chromeEdgeBefore: "Unzip the",
      chromeEdgeMiddle: ", open",
      chromeEdgeOr: "or",
      chromeEdgeAfter: ", enable Developer mode, and click",
      chromeEdgeAction: "Load unpacked",
    },
    github: {
      starButton: "Star on GitHub",
      caption:
        "Free and open source. If this project saves you time, a GitHub star helps keep it growing.",
    },
    footer: {
      navLabel: "Footer",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "Support & FAQ",
        changelog: "Changelog",
        bugReports: "Bug Reports",
        contributing: "Contributing",
        security: "Security Policy",
        privacy: "Privacy Policy",
        terms: "Terms of Service",
        impressum: "Impressum",
        license: "License",
      },
    },
    controls: {
      languageHeading: "Language",
      languageAriaPrefix: "Language",
      themeGroupLabel: "Theme",
      themeSystemLabel: "System theme",
      themeSystemTitle: "Follow system",
      themeLightLabel: "Light theme",
      themeLightTitle: "Light",
      themeDarkLabel: "Dark theme",
      themeDarkTitle: "Dark",
    },
  },
  es: {
    meta: {
      title: "Independent YouTube Playlist Manager | Editor de listas sin conexión",
      description:
        "Organiza, reordena en lote y sincroniza listas de más de 500 vídeos sin límites de cuota. Velocidad local con extracción multinivel, IndexedDB y sincronización cifrada.",
    },
    navbar: { homeAriaLabel: "Inicio de Independent YouTube Playlist Manager" },
    hero: {
      logoAlt: "Logotipo de Independent YouTube Playlist Manager",
      badge: "Extensión de navegador",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "Toma el control total de tu experiencia en YouTube con un gestor de listas centrado en la privacidad que funciona en tu navegador y se sincroniza entre dispositivos: sin servidores, sin cuotas y sin concesiones.",
    },
    channels: {
      tablistLabel: "Canal de lanzamiento de la extensión",
      stable: "Estable",
      beta: "Beta",
      betaTagFallback: "Beta",
    },
    install: {
      chrome: "Añadir a Chrome",
      firefox: "Añadir a Firefox",
      firefoxSub: "Escritorio y Android",
      edge: "Añadir a Edge",
      betaChrome: "Chrome Beta",
      betaFirefox: "Firefox Beta",
      betaEdge: "Edge Beta",
      zipLoadUnpacked: "ZIP · Cargar descomprimida",
      signedXpiSideBySide: ".xpi firmado · En paralelo",
      preReleasePackage: "Paquete preliminar",
      releaseNotesTemplate: "Notas de la versión {tag}",
      howToInstallBeta: "Cómo instalar Beta",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox Escritorio:",
      firefoxDesktopBefore: "Haz clic en",
      firefoxDesktopMiddle: "arriba para instalar el archivo firmado",
      firefoxDesktopAfter: "junto con la versión estable. Las actualizaciones son automáticas.",
      firefoxAndroidLabel: "Firefox Android:",
      firefoxAndroidBefore: "Descarga el archivo",
      firefoxAndroidMiddle: ", abre la configuración de Firefox, elige",
      firefoxAndroidMenu: "Instalar complemento desde archivo",
      firefoxAndroidAfter: " y selecciona el archivo descargado.",
      chromeEdgeLabel: "Chrome y Edge:",
      chromeEdgeBefore: "Descomprime el",
      chromeEdgeMiddle: ", abre",
      chromeEdgeOr: "o",
      chromeEdgeAfter: ", activa el modo para desarrolladores y pulsa",
      chromeEdgeAction: "Cargar descomprimida",
    },
    github: {
      starButton: "Estrella en GitHub",
      caption:
        "Gratuito y de código abierto. Si este proyecto te ahorra tiempo, una estrella en GitHub ayuda a que siga creciendo.",
    },
    footer: {
      navLabel: "Pie de página",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "Soporte y FAQ",
        changelog: "Cambios",
        bugReports: "Reportar errores",
        contributing: "Contribuir",
        security: "Seguridad",
        privacy: "Privacidad",
        terms: "Términos",
        impressum: "Aviso legal",
        license: "Licencia",
      },
    },
    controls: {
      languageHeading: "Idioma",
      languageAriaPrefix: "Idioma",
      themeGroupLabel: "Tema",
      themeSystemLabel: "Tema del sistema",
      themeSystemTitle: "Seguir al sistema",
      themeLightLabel: "Tema claro",
      themeLightTitle: "Claro",
      themeDarkLabel: "Tema oscuro",
      themeDarkTitle: "Oscuro",
    },
  },
  fr: {
    meta: {
      title: "Independent YouTube Playlist Manager | Éditeur de playlists hors ligne",
      description:
        "Organisez, réordonnez en masse et synchronisez des playlists de 500+ vidéos sans limite de quota. Rapidité locale avec IndexedDB et synchronisation chiffrée.",
    },
    navbar: { homeAriaLabel: "Accueil Independent YouTube Playlist Manager" },
    hero: {
      logoAlt: "Logo Independent YouTube Playlist Manager",
      badge: "Extension de navigateur",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "Prenez le contrôle total de votre expérience YouTube grâce à un gestionnaire de playlists axé sur la confidentialité qui fonctionne localement et se synchronise entre vos appareils : sans serveur, sans quota, sans compromis.",
    },
    channels: {
      tablistLabel: "Canal de diffusion de l'extension",
      stable: "Stable",
      beta: "Bêta",
      betaTagFallback: "Bêta",
    },
    install: {
      chrome: "Ajouter à Chrome",
      firefox: "Ajouter à Firefox",
      firefoxSub: "Ordinateur et Android",
      edge: "Ajouter à Edge",
      betaChrome: "Chrome Bêta",
      betaFirefox: "Firefox Bêta",
      betaEdge: "Edge Bêta",
      zipLoadUnpacked: "ZIP · Charger non empaqueté",
      signedXpiSideBySide: ".xpi signé · Côte à côte",
      preReleasePackage: "Paquet préliminaire",
      releaseNotesTemplate: "Notes de version {tag}",
      howToInstallBeta: "Comment installer la Bêta",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox Ordinateur :",
      firefoxDesktopBefore: "Cliquez sur",
      firefoxDesktopMiddle: "ci-dessus pour installer le fichier signé",
      firefoxDesktopAfter: "en parallèle de la version stable. Les mises à jour sont automatiques.",
      firefoxAndroidLabel: "Firefox Android :",
      firefoxAndroidBefore: "Téléchargez le fichier",
      firefoxAndroidMiddle: ", ouvrez les paramètres de Firefox, choisissez",
      firefoxAndroidMenu: "Installer une extension depuis un fichier",
      firefoxAndroidAfter: " et sélectionnez le fichier téléchargé.",
      chromeEdgeLabel: "Chrome et Edge :",
      chromeEdgeBefore: "Décompressez le",
      chromeEdgeMiddle: ", ouvrez",
      chromeEdgeOr: "ou",
      chromeEdgeAfter: ", activez le mode développeur puis cliquez sur",
      chromeEdgeAction: "Charger l'extension non empaquetée",
    },
    github: {
      starButton: "Étoile sur GitHub",
      caption:
        "Gratuit et open source. Si ce projet vous fait gagner du temps, une étoile sur GitHub l'aide à grandir.",
    },
    footer: {
      navLabel: "Pied de page",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "Support et FAQ",
        changelog: "Nouveautés",
        bugReports: "Signaler un bug",
        contributing: "Contribuer",
        security: "Sécurité",
        privacy: "Confidentialité",
        terms: "Conditions",
        impressum: "Mentions légales",
        license: "Licence",
      },
    },
    controls: {
      languageHeading: "Langue",
      languageAriaPrefix: "Langue",
      themeGroupLabel: "Thème",
      themeSystemLabel: "Thème système",
      themeSystemTitle: "Suivre le système",
      themeLightLabel: "Thème clair",
      themeLightTitle: "Clair",
      themeDarkLabel: "Thème sombre",
      themeDarkTitle: "Sombre",
    },
  },
  de: {
    meta: {
      title: "Independent YouTube Playlist Manager | Offline-First Playlist-Editor",
      description:
        "Kuratieren, stapelweise sortieren und synchronisieren Sie Playlists mit 500+ Videos ohne API-Quotas. Lokal, schnell mit IndexedDB und verschlüsselter Synchronisierung.",
    },
    navbar: { homeAriaLabel: "Independent YouTube Playlist Manager Startseite" },
    hero: {
      logoAlt: "Logo von Independent YouTube Playlist Manager",
      badge: "Browser-Erweiterung",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "Behalte die volle Kontrolle über dein YouTube-Erlebnis mit einem datenschutzfreundlichen, clientseitigen Playlist-Manager mit geräteübergreifender Synchronisierung: ohne Server, ohne Quotas, ohne Kompromisse.",
    },
    channels: {
      tablistLabel: "Veröffentlichungskanal der Erweiterung",
      stable: "Stabil",
      beta: "Beta",
      betaTagFallback: "Beta",
    },
    install: {
      chrome: "Zu Chrome hinzufügen",
      firefox: "Zu Firefox hinzufügen",
      firefoxSub: "Desktop & Android",
      edge: "Zu Edge hinzufügen",
      betaChrome: "Chrome Beta",
      betaFirefox: "Firefox Beta",
      betaEdge: "Edge Beta",
      zipLoadUnpacked: "ZIP · Entpackt laden",
      signedXpiSideBySide: "Signierte .xpi · Parallel",
      preReleasePackage: "Vorabversion",
      releaseNotesTemplate: "Versionshinweise {tag}",
      howToInstallBeta: "Beta installieren",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox Desktop:",
      firefoxDesktopBefore: "Klicke oben auf",
      firefoxDesktopMiddle: ", um die signierte Datei",
      firefoxDesktopAfter:
        "parallel zur stabilen Version zu installieren. Updates erfolgen automatisch.",
      firefoxAndroidLabel: "Firefox Android:",
      firefoxAndroidBefore: "Lade die Datei",
      firefoxAndroidMiddle: "herunter, öffne die Firefox-Einstellungen, wähle",
      firefoxAndroidMenu: "Add-on aus Datei installieren",
      firefoxAndroidAfter: " und wähle die heruntergeladene Datei aus.",
      chromeEdgeLabel: "Chrome & Edge:",
      chromeEdgeBefore: "Entpacke die",
      chromeEdgeMiddle: "-Datei, öffne",
      chromeEdgeOr: "oder",
      chromeEdgeAfter: ", aktiviere den Entwicklermodus und klicke auf",
      chromeEdgeAction: "Entpackte Erweiterung laden",
    },
    github: {
      starButton: "Stern auf GitHub",
      caption:
        "Kostenlos und Open Source. Wenn dir dieses Projekt Zeit spart, hilft ein Stern auf GitHub beim Weiterwachsen.",
    },
    footer: {
      navLabel: "Fußzeile",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "Support & FAQ",
        changelog: "Änderungen",
        bugReports: "Fehler melden",
        contributing: "Mitwirken",
        security: "Sicherheit",
        privacy: "Datenschutz",
        terms: "Nutzungsbedingungen",
        impressum: "Impressum",
        license: "Lizenz",
      },
    },
    controls: {
      languageHeading: "Sprache",
      languageAriaPrefix: "Sprache",
      themeGroupLabel: "Design",
      themeSystemLabel: "System-Design",
      themeSystemTitle: "Systemeinstellung",
      themeLightLabel: "Helles Design",
      themeLightTitle: "Hell",
      themeDarkLabel: "Dunkles Design",
      themeDarkTitle: "Dunkel",
    },
  },
  ar: {
    meta: {
      title: "Independent YouTube Playlist Manager | محرر قوائم تشغيل يعمل محليًا",
      description:
        "نظّم قوائم التشغيل التي تضم أكثر من 500 فيديو وأعد ترتيبها وزامنها عبر أجهزتك بدون قيود حصص API. سرعة محلية وتخزين IndexedDB ومزامنة مشفّرة.",
    },
    navbar: { homeAriaLabel: "الصفحة الرئيسية لـ Independent YouTube Playlist Manager" },
    hero: {
      logoAlt: "شعار Independent YouTube Playlist Manager",
      badge: "إضافة متصفح",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "تحكّم بالكامل في تجربتك على يوتيوب مع مدير قوائم تشغيل يحترم الخصوصية ويعمل محليًا في متصفحك مع مزامنة بين أجهزتك: بلا خوادم، بلا حدود حصص، وبلا تنازلات.",
    },
    channels: {
      tablistLabel: "قناة إصدار الإضافة",
      stable: "مستقر",
      beta: "تجريبي",
      betaTagFallback: "تجريبي",
    },
    install: {
      chrome: "إضافة إلى Chrome",
      firefox: "إضافة إلى Firefox",
      firefoxSub: "سطح المكتب وAndroid",
      edge: "إضافة إلى Edge",
      betaChrome: "Chrome تجريبي",
      betaFirefox: "Firefox تجريبي",
      betaEdge: "Edge تجريبي",
      zipLoadUnpacked: "ZIP · تحميل غير مضغوط",
      signedXpiSideBySide: "ملف .xpi موقّع · جنبًا إلى جنب",
      preReleasePackage: "حزمة إصدار تجريبي",
      releaseNotesTemplate: "ملاحظات الإصدار {tag}",
      howToInstallBeta: "كيفية تثبيت النسخة التجريبية",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox لسطح المكتب:",
      firefoxDesktopBefore: "انقر على",
      firefoxDesktopMiddle: "أعلاه لتثبيت ملف",
      firefoxDesktopAfter: "الموقّع جنبًا إلى جنب مع الإصدار المستقر. تصل التحديثات تلقائيًا.",
      firefoxAndroidLabel: "Firefox لنظام Android:",
      firefoxAndroidBefore: "نزّل ملف",
      firefoxAndroidMiddle: "ثم افتح إعدادات Firefox واختر",
      firefoxAndroidMenu: "تثبيت إضافة من ملف",
      firefoxAndroidAfter: " وحدّد الملف الذي تم تنزيله.",
      chromeEdgeLabel: "Chrome وEdge:",
      chromeEdgeBefore: "فكّ ضغط ملف",
      chromeEdgeMiddle: "ثم افتح",
      chromeEdgeOr: "أو",
      chromeEdgeAfter: "، وفعّل وضع المطوّر ثم انقر على",
      chromeEdgeAction: "تحميل إضافة غير مضغوطة",
    },
    github: {
      starButton: "أضف نجمة على GitHub",
      caption:
        "مجاني ومفتوح المصدر. إذا كان هذا المشروع يوفّر وقتك، فإن نجمة على GitHub تساعده على الاستمرار والنمو.",
    },
    footer: {
      navLabel: "تذييل الصفحة",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "الدعم والأسئلة",
        changelog: "سجل التغييرات",
        bugReports: "الإبلاغ عن الأخطاء",
        contributing: "المساهمة",
        security: "سياسة الأمان",
        privacy: "الخصوصية",
        terms: "شروط الخدمة",
        impressum: "الإشعار القانوني",
        license: "الرخصة",
      },
    },
    controls: {
      languageHeading: "اللغة",
      languageAriaPrefix: "اللغة",
      themeGroupLabel: "المظهر",
      themeSystemLabel: "مظهر النظام",
      themeSystemTitle: "حسب النظام",
      themeLightLabel: "المظهر الفاتح",
      themeLightTitle: "فاتح",
      themeDarkLabel: "المظهر الداكن",
      themeDarkTitle: "داكن",
    },
  },
  ja: {
    meta: {
      title: "Independent YouTube Playlist Manager | オフライン対応プレイリストエディター",
      description:
        "500本以上の動画プレイリストをAPI制限なしで整理・一括並び替え・同期。ローカル優先の高速動作、IndexedDB保存、クロスデバイス暗号化同期に対応。",
    },
    navbar: { homeAriaLabel: "Independent YouTube Playlist Manager ホーム" },
    hero: {
      logoAlt: "Independent YouTube Playlist Manager ロゴ",
      badge: "ブラウザ拡張機能",
      headline: "Independent YouTube Playlist Manager",
      subheadline:
        "プライバシー重視のクライアントサイド・プレイリスト管理ツールでYouTube体験を自在にコントロール。サーバー不要、API制限なし、妥協なしで複数デバイスと同期できます。",
    },
    channels: {
      tablistLabel: "拡張機能のリリースチャンネル",
      stable: "安定版",
      beta: "ベータ版",
      betaTagFallback: "ベータ版",
    },
    install: {
      chrome: "Chrome に追加",
      firefox: "Firefox に追加",
      firefoxSub: "デスクトップ & Android",
      edge: "Edge に追加",
      betaChrome: "Chrome ベータ",
      betaFirefox: "Firefox ベータ",
      betaEdge: "Edge ベータ",
      zipLoadUnpacked: "ZIP · 展開して読み込み",
      signedXpiSideBySide: "署名済み .xpi · 併用可能",
      preReleasePackage: "プレリリース版",
      releaseNotesTemplate: "{tag} リリースノート",
      howToInstallBeta: "ベータ版のインストール方法",
    },
    betaGuide: {
      firefoxDesktopLabel: "Firefox デスクトップ:",
      firefoxDesktopBefore: "上の",
      firefoxDesktopMiddle: "をクリックして署名済み",
      firefoxDesktopAfter: "をインストールすると安定版と併用できます。更新は自動で行われます。",
      firefoxAndroidLabel: "Firefox Android:",
      firefoxAndroidBefore: "",
      firefoxAndroidMiddle: "ファイルをダウンロードし、Firefox 設定から",
      firefoxAndroidMenu: "ファイルから拡張機能をインストール",
      firefoxAndroidAfter: "を選んでファイルを選択してください。",
      chromeEdgeLabel: "Chrome & Edge:",
      chromeEdgeBefore: "",
      chromeEdgeMiddle: "を展開し、",
      chromeEdgeOr: "または",
      chromeEdgeAfter: "を開いてデベロッパーモードを有効にし、",
      chromeEdgeAction: "パッケージ化されていない拡張機能を読み込む",
    },
    github: {
      starButton: "GitHub でスターを付ける",
      caption:
        "無料のオープンソースです。このプロジェクトが役に立ったら、GitHub でのスターが開発の励みになります。",
    },
    footer: {
      navLabel: "フッター",
      copyright: "© 2026 Independent YouTube Playlist Manager.",
      links: {
        support: "サポート & FAQ",
        changelog: "変更履歴",
        bugReports: "バグ報告",
        contributing: "コントリビュート",
        security: "セキュリティ",
        privacy: "プライバシー",
        terms: "利用規約",
        impressum: "法的表記",
        license: "ライセンス",
      },
    },
    controls: {
      languageHeading: "言語",
      languageAriaPrefix: "言語",
      themeGroupLabel: "テーマ",
      themeSystemLabel: "システムテーマ",
      themeSystemTitle: "システム設定に従う",
      themeLightLabel: "ライトテーマ",
      themeLightTitle: "ライト",
      themeDarkLabel: "ダークテーマ",
      themeDarkTitle: "ダーク",
    },
  },
};

export function getPortalMessages(locale: LocaleCode): PortalMessages {
  return PORTAL_MESSAGES[locale] ?? PORTAL_MESSAGES.en;
}

export function formatReleaseNotesLabel(template: string, tag: string): string {
  return template.replace("{tag}", tag);
}
