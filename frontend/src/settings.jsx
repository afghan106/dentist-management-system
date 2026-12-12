import React, { createContext, useContext, useEffect, useState } from 'react';

// ============================================================
//  App settings: theme (light/dark), language (English/Pashto),
//  currency (Dollar/Afghani + exchange rate) and clinic name.
//  Saved in the browser, so every PC keeps its own choice.
//  Money is always STORED in dollars in the database; the
//  Afghani setting only changes what is shown and typed,
//  using the exchange rate from the Settings page.
// ============================================================

const STRINGS = {
  en: {
    tagline: 'Management System',
    dashboard: 'Dashboard', appointments: 'Appointments', patients: 'Patients',
    doctors: 'Doctors', treatments: 'Treatments', payments: 'Payments',
    reports: 'Reports', settings: 'Settings', logout: 'Log out', loggedInAs: 'Logged in as',
    login: 'Log in', loggingIn: 'Logging in…', username: 'Username', password: 'Password',
    firstLogin: 'First login:', serverUnreachable: 'Cannot reach the server. Is the backend running?',
    today: 'Today', loading: 'Loading…',
    statPatients: 'Patients', statApptsToday: 'Appointments today', statIncomeToday: 'Income today',
    statIncomeMonth: 'Income this month', statOwed: 'Still owed to clinic',
    todaysAppointments: "Today's appointments", comingUp: 'Coming up', debtorsTitle: 'Patients who still owe money',
    recentPayments: 'Recent payments', noApptsToday: 'No appointments today.', noUpcoming: 'No upcoming appointments.',
    nobodyOwes: 'Nobody owes money. 🎉', noPaymentsYet: 'No payments yet.', finish: '✓ Finish',
    colTime: 'Time', colPatient: 'Patient', colDoctor: 'Doctor', colTreatment: 'Treatment',
    colStatus: 'Status', colActions: 'Actions', colName: 'Name', colPhone: 'Phone', colAge: 'Age',
    colBilled: 'Total billed', colPaid: 'Paid', colBalance: 'Balance', colDate: 'Date',
    colMethod: 'Method', colNote: 'Note', colPrice: 'Price', colTimes: 'Times', colTotal: 'Total',
    colTooth: 'Tooth', colCost: 'Cost',
    stScheduled: 'scheduled', stDone: 'done', stCancelled: 'cancelled', stNoShow: 'no-show',
    bookAppt: 'Book appointment', book: 'Book', apptNotes: 'Notes', optional: 'Optional',
    anyDoctor: 'Any', notDecided: 'Not decided', choosePatient: 'Choose patient…', choose: 'Choose…',
    finishVisit: 'Finish visit', finishSave: 'Finish & save', toothLabel: 'Tooth (number or name)',
    costLabel: 'Cost', whatWasDone: 'What was done', treatmentDescPh: 'Treatment description',
    paymentNow: 'Payment received now (optional)', paymentNowHint: 'Leave empty if not paid yet',
    cancelBtn: 'Cancel', noShowBtn: 'No-show', deleteBtn: 'Delete', noApptsDay: 'No appointments on this day.',
    finishVisitBtn: '✓ Finish visit',
    addPatient: 'Add patient', searchPatients: 'Search name or phone…', owedLabel: 'owed', clearLabel: 'Clear',
    noPatients: 'No patients found.', fullName: 'Full name', patientNamePh: 'Patient name',
    gender: 'Gender', male: 'Male', female: 'Female', address: 'Address',
    medicalNotes: 'Medical notes (allergies, illnesses…)', save: 'Save', saving: 'Saving…',
    editPatient: 'Edit patient', allPatients: 'All patients', sinceLabel: 'since',
    editBtn: '✏️ Edit', deletePatientBtn: 'Delete patient', billedLabel: 'Total billed',
    paidLabel: 'Paid', balanceLabel: 'Balance', clearCheck: 'Clear ✓',
    addTreatmentBtn: '🦷 Add treatment', recordPaymentBtn: '💰 Record payment', bookApptBtn: '📅 Book appointment',
    treatmentHistory: 'Treatment history', noTreatmentsYet: 'No treatments yet.',
    appointmentsTitle: 'Appointments', addTreatmentRecord: 'Add treatment record',
    amountLabel: 'Amount', dateLabel: 'Date', recordPayment: 'Record payment',
    methodCash: 'Cash', methodCard: 'Card', methodTransfer: 'Bank transfer',
    addDoctor: 'Add doctor', specialization: 'Specialization', active: 'Active', inactive: 'Inactive',
    activate: 'Activate', deactivate: 'Deactivate', noDoctors: 'No doctors yet.',
    editDoctor: 'Edit doctor', doctorNamePh: 'Dr. …', specPh: 'General Dentist, Orthodontist…',
    treatmentsPrices: 'Treatments & prices', editTreatment: 'Edit treatment',
    treatmentName: 'Treatment name', treatmentNamePh: 'e.g. Root Canal', priceLabel: 'Price',
    recentTotal: 'recent total', income14: 'Income — last 14 days', visitsWord: 'visits',
    topTreatments: 'Most common treatments', allDebtors: 'All patients with a balance',
    billedMonth: 'Billed this month', incomeMonthLabel: 'Income this month',
    settingsTitle: 'Settings', themeLabel: 'Theme', lightTheme: '☀️ Light', darkTheme: '🌙 Dark',
    languageLabel: 'Language', currencyLabel: 'Currency', dollarOpt: '$ Dollar (USD)', afghaniOpt: '؋ Afghani (AFN)',
    rateLabel: 'Exchange rate', rateHint: 'How many Afghani is 1 Dollar? Used only to show and type amounts in Afghani — money in the database stays in Dollars.',
    clinicNameLabel: 'Clinic name', backupLabel: 'Backup', backupHint: 'Download one file with ALL your data (patients, payments, everything). Keep it somewhere safe.',
    backupBtn: '⬇️ Download backup', printBtn: '🖨 Print statement', statementTitle: 'Patient statement',
    closeBtn: 'Close', printAction: 'Print', confirmDeleteRecord: 'Delete this record?',
    actTitle: 'Activate your copy', actText: 'This copy is not activated yet. Send the request code below to your provider, then paste the license code you receive.',
    actHwid: 'Hardware ID of this PC', actRequest: 'Activation request code', actLicenseLabel: 'License code',
    actLicensePh: 'Paste the DM-LIC.… code here', actActivate: 'Activate', actActivating: 'Activating…',
    copyBtn: 'Copy', copiedBtn: 'Copied ✔',
    licTitle: 'License', licCustomer: 'Licensed to', licPlan: 'Plan', licExpires: 'Expires',
    licNever: 'Never (lifetime)', licFeatures: 'Features', licCloudSync: 'Cloud Sync',
    licIncluded: 'Included ✔', licNotIncluded: 'Not included ✘', licRemove: 'Remove license',
    planLifetime: 'Lifetime', planTrial: 'Trial', planMonthly: 'Monthly', planYearly: 'Yearly',
    syncTitle: 'Cloud Sync', syncLocked: 'Cloud Sync is not included in your license. Ask your provider for a license with Cloud Sync.',
    syncUrl: 'Cloud server address', syncKey: 'Sync key',
    syncKeyHint: 'Choose a secret key and use the same key on every PC of this clinic. The first push sets it.',
    syncSave: 'Save settings', syncPush: '⬆️ Push to cloud now', syncPull: '⬇️ Pull from cloud',
    syncPullWarn: 'Pulling REPLACES all data on this PC with the cloud backup. Continue?',
    syncLastPush: 'Last push', syncLastPull: 'Last pull', syncNeverSynced: 'Never', syncDone: 'Done ✔',
    expenses: 'Expenses', expAdd: 'Add expense', expTitle: 'Title', expCategory: 'Category',
    expTotal: 'Total', expNone: 'No expenses this month.',
    expCatRent: 'Rent', expCatSalary: 'Salaries', expCatMaterials: 'Materials',
    expCatEquipment: 'Equipment', expCatUtilities: 'Utilities', expCatOther: 'Other',
    expensesMonth: 'Expenses this month', profitMonth: 'Profit this month',
    monthExpenses: 'Expenses', monthProfit: 'Profit', byCategory: 'Expenses by category',
    excelBtn: '📊 Export Excel',
  },
  ps: {
    tagline: 'د مدیریت سیستم',
    dashboard: 'ډشبورډ', appointments: 'ملاقاتونه', patients: 'ناروغان',
    doctors: 'ډاکټران', treatments: 'درملنې', payments: 'تادیات',
    reports: 'راپورونه', settings: 'تنظیمات', logout: 'وتل', loggedInAs: 'ننوتی یاست په نوم',
    login: 'ننوتل', loggingIn: 'ننوځي…', username: 'کارن نوم', password: 'پاسورډ',
    firstLogin: 'لومړی ننوتل:', serverUnreachable: 'سرور ته لاسرسی نشته. ایا بیک اېنډ روان دی؟',
    today: 'نن', loading: 'لوډېږي…',
    statPatients: 'ناروغان', statApptsToday: 'د نن ملاقاتونه', statIncomeToday: 'د نن عاید',
    statIncomeMonth: 'د دې میاشتې عاید', statOwed: 'کلینیک ته پاتې پور',
    todaysAppointments: 'د نن ورځې ملاقاتونه', comingUp: 'راتلونکي', debtorsTitle: 'هغه ناروغان چې پور لري',
    recentPayments: 'وروستۍ تادیات', noApptsToday: 'نن ملاقات نشته.', noUpcoming: 'راتلونکی ملاقات نشته.',
    nobodyOwes: 'هیڅوک پور نه لري. 🎉', noPaymentsYet: 'تر اوسه تادیه نشته.', finish: '✓ بشپړ کړه',
    colTime: 'وخت', colPatient: 'ناروغ', colDoctor: 'ډاکټر', colTreatment: 'درملنه',
    colStatus: 'حالت', colActions: 'کړنې', colName: 'نوم', colPhone: 'ټلیفون', colAge: 'عمر',
    colBilled: 'ټول لګښت', colPaid: 'ورکړل شوي', colBalance: 'پاتې', colDate: 'نېټه',
    colMethod: 'طریقه', colNote: 'یادښت', colPrice: 'بیه', colTimes: 'ځلې', colTotal: 'ټول',
    colTooth: 'غاښ', colCost: 'لګښت',
    stScheduled: 'ټاکل شوی', stDone: 'بشپړ شو', stCancelled: 'لغوه شو', stNoShow: 'حاضر نه شو',
    bookAppt: 'ملاقات ثبتول', book: 'ثبت کړه', apptNotes: 'یادښتونه', optional: 'اختیاري',
    anyDoctor: 'هر یو', notDecided: 'نه دی ټاکل شوی', choosePatient: 'ناروغ وټاکئ…', choose: 'وټاکئ…',
    finishVisit: 'لیدنه بشپړه کړه', finishSave: 'بشپړ او خوندي کړه', toothLabel: 'غاښ (شمېره یا نوم)',
    costLabel: 'لګښت', whatWasDone: 'څه وشول', treatmentDescPh: 'د درملنې تشریح',
    paymentNow: 'اوس ترلاسه شوې تادیه (اختیاري)', paymentNowHint: 'که نه وي ورکړل شوې تش یې پرېږدئ',
    cancelBtn: 'لغوه', noShowBtn: 'حاضر نه شو', deleteBtn: 'حذف', noApptsDay: 'په دې ورځ ملاقات نشته.',
    finishVisitBtn: '✓ لیدنه بشپړه کړه',
    addPatient: 'ناروغ زیات کړه', searchPatients: 'نوم یا ټلیفون وپلټئ…', owedLabel: 'پور', clearLabel: 'خلاص',
    noPatients: 'ناروغ ونه موندل شو.', fullName: 'بشپړ نوم', patientNamePh: 'د ناروغ نوم',
    gender: 'جنس', male: 'نارینه', female: 'ښځینه', address: 'پته',
    medicalNotes: 'طبي یادښتونه (الرژی، ناروغۍ…)', save: 'خوندي کړه', saving: 'خوندي کېږي…',
    editPatient: 'ناروغ سمول', allPatients: 'ټول ناروغان', sinceLabel: 'له دې نېټې راهیسې',
    editBtn: '✏️ سمول', deletePatientBtn: 'ناروغ حذف کړه', billedLabel: 'ټول لګښت',
    paidLabel: 'ورکړل شوي', balanceLabel: 'پاتې پور', clearCheck: 'خلاص ✓',
    addTreatmentBtn: '🦷 درملنه زیاته کړه', recordPaymentBtn: '💰 تادیه ثبت کړه', bookApptBtn: '📅 ملاقات ثبت کړه',
    treatmentHistory: 'د درملنې تاریخ', noTreatmentsYet: 'تر اوسه درملنه نشته.',
    appointmentsTitle: 'ملاقاتونه', addTreatmentRecord: 'د درملنې ریکارډ زیات کړه',
    amountLabel: 'مبلغ', dateLabel: 'نېټه', recordPayment: 'تادیه ثبتول',
    methodCash: 'نغدې', methodCard: 'کارت', methodTransfer: 'بانکي لېږد',
    addDoctor: 'ډاکټر زیات کړه', specialization: 'تخصص', active: 'فعال', inactive: 'غیر فعال',
    activate: 'فعال کړه', deactivate: 'غیر فعال کړه', noDoctors: 'تر اوسه ډاکټر نشته.',
    editDoctor: 'ډاکټر سمول', doctorNamePh: 'ډاکټر …', specPh: 'عمومي ډاکټر، ارتودونټسټ…',
    treatmentsPrices: 'درملنې او بیې', editTreatment: 'درملنه سمول',
    treatmentName: 'د درملنې نوم', treatmentNamePh: 'لکه: د ریښې کانال', priceLabel: 'بیه',
    recentTotal: 'وروستی ټول', income14: 'عاید — تېرې ۱۴ ورځې', visitsWord: 'لیدنې',
    topTreatments: 'تر ټولو عامې درملنې', allDebtors: 'ټول ناروغان چې پور لري',
    billedMonth: 'د دې میاشتې لګښت', incomeMonthLabel: 'د دې میاشتې عاید',
    settingsTitle: 'تنظیمات', themeLabel: 'بڼه', lightTheme: '☀️ روښانه', darkTheme: '🌙 تیاره',
    languageLabel: 'ژبه', currencyLabel: 'اسعار', dollarOpt: '$ ډالر (USD)', afghaniOpt: '؋ افغانۍ (AFN)',
    rateLabel: 'د تبادلې نرخ', rateHint: 'یو ډالر څو افغانۍ کېږي؟ یوازې د افغانیو ښودلو او لیکلو لپاره کارېږي — په ډیټابېس کې پیسې په ډالرو پاتې کېږي.',
    clinicNameLabel: 'د کلینیک نوم', backupLabel: 'بیک اپ', backupHint: 'یو فایل ډاونلوډ کړئ چې ستاسو ټول معلومات پکې دي (ناروغان، تادیات، هر څه). په خوندي ځای کې یې وساتئ.',
    backupBtn: '⬇️ بیک اپ ډاونلوډ کړه', printBtn: '🖨 بیل چاپ کړه', statementTitle: 'د ناروغ بیل',
    closeBtn: 'بند کړه', printAction: 'چاپ', confirmDeleteRecord: 'دا ریکارډ حذف شي؟',
    actTitle: 'خپله کاپي فعاله کړئ', actText: 'دا کاپي لا فعاله شوې نه ده. لاندې د غوښتنې کوډ خپل چمتو کوونکي ته ولېږئ، بیا ترلاسه شوی لایسنس کوډ دلته ولګوئ.',
    actHwid: 'د دې کمپیوټر هارډویر آی ډي', actRequest: 'د فعالولو غوښتنې کوډ', actLicenseLabel: 'لایسنس کوډ',
    actLicensePh: 'د DM-LIC.… کوډ دلته ولګوئ', actActivate: 'فعال کړه', actActivating: 'فعالېږي…',
    copyBtn: 'کاپي', copiedBtn: 'کاپي شو ✔',
    licTitle: 'لایسنس', licCustomer: 'لایسنس د', licPlan: 'پلان', licExpires: 'پای نېټه',
    licNever: 'هیڅکله (ټول عمر)', licFeatures: 'ځانګړتیاوې', licCloudSync: 'کلاوډ سینک',
    licIncluded: 'شامل دی ✔', licNotIncluded: 'شامل نه دی ✘', licRemove: 'لایسنس لرې کړه',
    planLifetime: 'ټول عمر', planTrial: 'ازمایښتي', planMonthly: 'میاشتنی', planYearly: 'کلنی',
    syncTitle: 'کلاوډ سینک', syncLocked: 'کلاوډ سینک ستاسو په لایسنس کې شامل نه دی. له چمتو کوونکي څخه د کلاوډ سینک لرونکی لایسنس وغواړئ.',
    syncUrl: 'د کلاوډ سرور پته', syncKey: 'سینک کیلي',
    syncKeyHint: 'یو پټ کلی وټاکئ او د کلینیک په هر کمپیوټر کې هماغه وکاروئ. لومړی لیږل یې ټاکي.',
    syncSave: 'تنظیمات خوندي کړه', syncPush: '⬆️ اوس کلاوډ ته ولېږه', syncPull: '⬇️ له کلاوډ څخه راوړه',
    syncPullWarn: 'راوړل په دې کمپیوټر کې ټول معلومات د کلاوډ په بیک اپ بدلوي. دوام ورکړئ؟',
    syncLastPush: 'وروستی لیږل', syncLastPull: 'وروستی راوړل', syncNeverSynced: 'هیڅکله', syncDone: 'وشو ✔',
    expenses: 'لګښتونه', expAdd: 'لګښت زیات کړه', expTitle: 'عنوان', expCategory: 'کټګوري',
    expTotal: 'ټول', expNone: 'په دې میاشت کې لګښت نشته.',
    expCatRent: 'کرایه', expCatSalary: 'معاشونه', expCatMaterials: 'توکي',
    expCatEquipment: 'وسایل', expCatUtilities: 'خدمات', expCatOther: 'نور',
    expensesMonth: 'د دې میاشتې لګښتونه', profitMonth: 'د دې میاشتې ګټه',
    monthExpenses: 'لګښتونه', monthProfit: 'ګټه', byCategory: 'لګښتونه د کټګورۍ له مخې',
    excelBtn: '📊 ایکسل راپور',
  },
};

const DEFAULTS = { theme: 'light', lang: 'en', currency: 'USD', rate: 70, clinicName: 'Dental Clinic' };
const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('dental-settings') || '{}') }; }
    catch (_) { return DEFAULTS; }
  });

  useEffect(() => {
    localStorage.setItem('dental-settings', JSON.stringify(settings));
    document.documentElement.setAttribute('data-bs-theme', settings.theme);
    document.documentElement.setAttribute('lang', settings.lang === 'ps' ? 'ps' : 'en');
    document.documentElement.setAttribute('dir', settings.lang === 'ps' ? 'rtl' : 'ltr');
  }, [settings]);

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));
  const t = (key) => (STRINGS[settings.lang] && STRINGS[settings.lang][key]) || STRINGS.en[key] || key;

  // Money: the database stores dollars. Display/typing converts via the rate.
  const rate = Number(settings.rate) > 0 ? Number(settings.rate) : 70;
  const money = (usd) => {
    const n = Number(usd) || 0;
    if (settings.currency === 'AFN') return `؋ ${Math.round(n * rate).toLocaleString('en-US')}`;
    return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };
  const fromBase = (usd) => (settings.currency === 'AFN' ? Math.round((Number(usd) || 0) * rate) : Number(usd) || 0);
  const toBase = (shown) => (settings.currency === 'AFN' ? (Number(shown) || 0) / rate : Number(shown) || 0);
  const currencySymbol = settings.currency === 'AFN' ? '؋' : '$';

  return (
    <SettingsContext.Provider value={{ settings, update, t, money, fromBase, toBase, currencySymbol }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
