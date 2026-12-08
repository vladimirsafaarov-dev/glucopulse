import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Droplets,
  Flame,
  Globe,
  Heart,
  Home,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings,
  Sparkles,
  Syringe,
  Trash2,
  Upload,
  User,
  Utensils,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
  CartesianGrid,
} from 'recharts';

// --- Jalali (Shamsi) Calendar Converter ---
function gregorianToJalali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

const JALALI_MONTHS_FA = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
const JALALI_MONTHS_EN = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
];

function formatDualDate(isoDateStr, lang = 'en') {
  const d = new Date(isoDateStr);
  if (isNaN(d.getTime())) return { greg: isoDateStr, jalali: '' };
  const gy = d.getFullYear();
  const gm = d.getMonth() + 1;
  const gd = d.getDate();
  const { jy, jm, jd } = gregorianToJalali(gy, gm, gd);
  const greg = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const jalali =
    lang === 'fa'
      ? `${jd} ${JALALI_MONTHS_FA[jm - 1]} ${jy}`
      : `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')} (${JALALI_MONTHS_EN[jm - 1]})`;
  return { greg, jalali, shortJalali: `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}` };
}

// --- Unit Helpers (internal storage always mg/dL) ---
const toDisplayGlucose = (mgdl, unit) => {
  if (mgdl == null || isNaN(mgdl)) return '--';
  if (unit === 'mmol/L') return (mgdl / 18.0182).toFixed(1);
  return Math.round(mgdl).toString();
};
const toMgdl = (val, unit) => {
  const n = parseFloat(val);
  if (isNaN(n)) return 0;
  return unit === 'mmol/L' ? Math.round(n * 18.0182) : Math.round(n);
};

// --- 28 Iranian & Everyday Foods Database ---
const IRANIAN_FOODS = [
  { id: 'f1', en: 'Chelo Kabab Koobideh (1 plate)', fa: 'چلوکباب کوبیده (یک پرس)', carbs: 68, protein: 34, cal: 650, unitEn: 'plate', unitFa: 'پرس' },
  { id: 'f2', en: 'Ghormeh Sabzi with Rice', fa: 'قورمه‌سبزی با برنج', carbs: 62, protein: 22, cal: 540, unitEn: 'plate', unitFa: 'پرس' },
  { id: 'f3', en: 'Gheimeh Stew with Rice', fa: 'خورشت قیمه با برنج', carbs: 66, protein: 21, cal: 560, unitEn: 'plate', unitFa: 'پرس' },
  { id: 'f4', en: 'Zereshk Polo ba Morgh', fa: 'زرشک‌پلو با مرغ', carbs: 70, protein: 32, cal: 590, unitEn: 'plate', unitFa: 'پرس' },
  { id: 'f5', en: 'Joojeh Kabab (Chicken Skewer)', fa: 'جوجه‌کباب (یک سیخ)', carbs: 3, protein: 38, cal: 280, unitEn: 'skewer', unitFa: 'سیخ' },
  { id: 'f6', en: 'Steamed White Rice (10 tbsp)', fa: 'برنج سفید پخته (۱۰ قاشق)', carbs: 45, protein: 4, cal: 210, unitEn: 'serving', unitFa: 'سهم' },
  { id: 'f7', en: 'Tahdig (Crispy Rice, 1 piece)', fa: 'تهدیگ برنج (یک تکه)', carbs: 26, protein: 2, cal: 185, unitEn: 'piece', unitFa: 'تکه' },
  { id: 'f8', en: 'Sangak Bread (1 palm / 30g)', fa: 'نان سنگک (یک کف دست / ۳۰ گرم)', carbs: 15, protein: 3, cal: 80, unitEn: 'palm', unitFa: 'کف دست' },
  { id: 'f9', en: 'Barbari Bread (1 palm / 30g)', fa: 'نان بربری (یک کف دست / ۳۰ گرم)', carbs: 17, protein: 3, cal: 85, unitEn: 'palm', unitFa: 'کف دست' },
  { id: 'f10', en: 'Lavash Bread (1 sheet / 30g)', fa: 'نان لواش (یک عدد کوچک / ۳۰ گرم)', carbs: 16, protein: 2.5, cal: 80, unitEn: 'sheet', unitFa: 'عدد' },
  { id: 'f11', en: 'Taftoon Bread (1 palm / 30g)', fa: 'نان تافتون (یک کف دست)', carbs: 16, protein: 3, cal: 82, unitEn: 'palm', unitFa: 'کف دست' },
  { id: 'f12', en: 'Ash Reshteh (1 bowl)', fa: 'آش رشته (یک کاسه)', carbs: 44, protein: 12, cal: 320, unitEn: 'bowl', unitFa: 'کاسه' },
  { id: 'f13', en: 'Mirza Ghasemi (1 serving)', fa: 'میرزاقاسمی (یک سهم)', carbs: 14, protein: 8, cal: 210, unitEn: 'serving', unitFa: 'سهم' },
  { id: 'f14', en: 'Kashke Bademjan (1 serving)', fa: 'کشک بادمجان (یک سهم)', carbs: 16, protein: 11, cal: 260, unitEn: 'serving', unitFa: 'سهم' },
  { id: 'f15', en: 'Kotlet (2 pieces)', fa: 'کتلت گوشت و سیب‌زمینی (۲ عدد)', carbs: 22, protein: 16, cal: 310, unitEn: '2 pcs', unitFa: '۲ عدد' },
  { id: 'f16', en: 'Kookoo Sabzi (1 slice)', fa: 'کوکو سبزی (یک برش)', carbs: 9, protein: 10, cal: 190, unitEn: 'slice', unitFa: 'برش' },
  { id: 'f17', en: 'Adas Polo (Lentil Rice)', fa: 'عدس‌پلو (یک بشقاب متوسط)', carbs: 64, protein: 14, cal: 430, unitEn: 'plate', unitFa: 'بشقاب' },
  { id: 'f18', en: 'Baghala Polo ba Mahicheh', fa: 'باقالی‌پلو با گوشت', carbs: 60, protein: 34, cal: 610, unitEn: 'plate', unitFa: 'پرس' },
  { id: 'f19', en: 'Fesenjan Stew (without rice)', fa: 'خورشت فسنجان (بدون برنج)', carbs: 18, protein: 16, cal: 390, unitEn: 'bowl', unitFa: 'کاسه' },
  { id: 'f20', en: 'Abgoosht / Dizi (without bread)', fa: 'آبگوشت / دیزی (بدون نان)', carbs: 28, protein: 26, cal: 450, unitEn: 'bowl', unitFa: 'کاسه' },
  { id: 'f21', en: 'Halim (1 bowl, no sugar)', fa: 'حلیم گندم بدون شکر (یک کاسه)', carbs: 36, protein: 18, cal: 310, unitEn: 'bowl', unitFa: 'کاسه' },
  { id: 'f22', en: 'Noon Panir Sabzi & Walnut', fa: 'نان و پنیر و سبزی و گردو', carbs: 24, protein: 10, cal: 250, unitEn: 'serving', unitFa: 'سهم' },
  { id: 'f23', en: 'Persian Tomato Omelette', fa: 'املت گوجه‌فرنگی (۲ تخم‌مرغ)', carbs: 8, protein: 14, cal: 220, unitEn: 'pan', unitFa: 'سهم' },
  { id: 'f24', en: 'Boiled Eggs (2 large)', fa: 'تخم‌مرغ آب‌پز (۲ عدد)', carbs: 1, protein: 13, cal: 155, unitEn: '2 eggs', unitFa: '۲ عدد' },
  { id: 'f25', en: 'Dates / Khorma (3 pieces)', fa: 'خرما (۳ عدد متوسط)', carbs: 18, protein: 1, cal: 72, unitEn: '3 pcs', unitFa: '۳ عدد' },
  { id: 'f26', en: 'Medium Apple', fa: 'سیب متوسط (یک عدد)', carbs: 19, protein: 0.5, cal: 80, unitEn: '1 pc', unitFa: '۱ عدد' },
  { id: 'f27', en: 'Plain Yogurt / Mast (1 bowl)', fa: 'ماست کم‌چرب (یک پیاله)', carbs: 9, protein: 8, cal: 110, unitEn: 'bowl', unitFa: 'پیاله' },
  { id: 'f28', en: 'Grilled Chicken Breast (150g)', fa: 'سینه مرغ گریل‌شده (۱۵۰ گرم)', carbs: 0, protein: 46, cal: 245, unitEn: '150g', unitFa: '۱۵۰ گرم' },
];

// --- Translations ---
const T = {
  en: {
    appName: 'GlucoPulse',
    tagline: 'Clinical Glycemic Companion',
    navHome: 'Home',
    navLog: 'Log',
    navFood: 'Food',
    navCharts: 'Charts',
    navDev: 'Anim Dev',
    bloodGlucose: 'Blood glucose',
    glucoseDesc: 'Record glucose & insulin doses to optimize daily Time-in-Range.',
    energyScore: 'Glycemic stability',
    energyDesc: 'Your metabolic score based on variability (CV%) and target range.',
    fitnessIndex: 'Insulin & Bolus balance',
    fitnessDesc: 'Track NovoRapid, Regular, and Lantus basal coverage accurately.',
    nutritionCard: 'Daily nutrition',
    carbs: 'Carbs',
    protein: 'Protein',
    calories: 'Calories',
    tir: 'Time in Range',
    estHba1c: 'GMI / Est. HbA1c',
    avgGlucose: 'eAG (Mean)',
    cvLabel: 'CV% Variability',
    loadSample: 'Load 30-Day Demo Data',
    clearData: 'Reset Data',
    replayWizard: 'Setup Wizard',
    quickLogTitle: 'Log Glucose & Insulin',
    glucoseValue: 'Blood Glucose',
    measurementTime: 'Time',
    contextTag: 'Context',
    fasting: 'Fasting',
    preMeal: 'Pre-meal',
    postMeal: 'Post-meal (2h)',
    bedtime: 'Bedtime',
    insulinSection: 'Insulin Administration',
    rapidInsulin: 'Short / Rapid-Acting (Bolus)',
    longInsulin: 'Long-Acting (Basal)',
    none: 'None',
    novorapid: 'NovoRapid (Aspart)',
    regular: 'Regular (Short)',
    lantus: 'Lantus (Glargine)',
    units: 'Units (U)',
    reportPhoto: 'Attach Report / Meter Photo',
    saveEntry: 'Save Entry',
    recentLogs: 'Daily Clinical Logbook',
    noLogs: 'No readings yet. Tap + or load 30-day demo data.',
    foodSearch: 'Search Iranian & daily foods...',
    addMeal: 'Add to Today',
    aiAnalyzer: 'AI Meal & Photo Estimator',
    aiDesc: 'Upload a meal photo or describe your dish to estimate carbs & protein.',
    analyzeBtn: 'Estimate Macros',
    hourly: 'Hourly (Today)',
    days7: '7 Days',
    days30: '30 Days',
    meanLine: 'Mean',
    targetRange: 'Target',
    animDevTitle: 'Animation Dev Studio',
    animDevDesc: 'Override any onboarding step or dashboard card with your own GIF, image, URL, or raw SVG code.',
    slotLabel: 'Target Slot',
    mediaType: 'Asset Type',
    uploadFile: 'Upload GIF / Image',
    pasteSvg: 'Raw SVG Markup',
    urlInput: 'Image / GIF URL',
    applyAsset: 'Apply Live to App',
    resetSlot: 'Reset Default',
    exportConfig: 'Export Anim JSON',
    backupJson: 'Backup Data (JSON)',
    settings: 'Profile & Sync Settings',
    geminiKeyLabel: 'Gemini API Key (Optional, saved locally)',
    firebaseSyncNote: 'Cloud Sync Ready: Local-first storage with JSON export/import & Firebase config hook.',
    // Onboarding
    obWelcomeTitle: 'Welcome!',
    obWelcomeSub: 'Your smart clinical companion for better blood sugar control',
    obGetStarted: 'Get Started',
    obAgeTitle: 'How old are you?',
    obAgeSub: 'Please tell us your age',
    obAgeUnit: 'years',
    obGenderTitle: 'What is your gender?',
    obGenderSub: 'Select your gender to personalize visuals & insights',
    obMale: 'Male',
    obFemale: 'Female',
    obOther: 'Other',
    obHeightTitle: 'What is your height?',
    obHeightSub: 'Adjust the stadiometer to your height',
    obWeightTitle: 'What is your weight?',
    obWeightSub: 'Step on the digital scale',
    obActivityTitle: 'Daily activity level?',
    obActivitySub: 'Helps calibrate glycemic & calorie baselines',
    obUnitTitle: 'Choose your blood sugar unit',
    obUnitSub: 'Select the clinical unit you prefer',
    obCongrats: 'Congratulations!',
    obAllSet: "You're all set! Let's take control of your health together",
    obStartApp: 'Start Using App',
    next: 'Next',
    back: 'Back',
    skip: 'Skip',
  },
  fa: {
    appName: 'گلوکوپالس',
    tagline: 'همراه هوشمند کنترل دیابت',
    navHome: 'خانه',
    navLog: 'ثبت قند',
    navFood: 'تغذیه',
    navCharts: 'نمودارها',
    navDev: 'انیمیشن',
    bloodGlucose: 'قند خون',
    glucoseDesc: 'ثبت دقیق قند خون و انسولین برای حفظ پایداری در محدوده هدف.',
    energyScore: 'امتیاز پایداری قند',
    energyDesc: 'امتیاز متابولیک روزانه بر اساس درصد زمان در محدوده هدف و نوسان.',
    fitnessIndex: 'تعادل انسولین',
    fitnessDesc: 'تفکیک دقیق انسولین کوتاه‌اثر (نوورپید/رگولار) و طولانی‌اثر (لانتوس).',
    nutritionCard: 'تغذیه امروز',
    carbs: 'کربوهیدرات',
    protein: 'پروتئین',
    calories: 'کالری',
    tir: 'در محدوده هدف (TIR)',
    estHba1c: 'تخمین HbA1c',
    avgGlucose: 'میانگین قند (eAG)',
    cvLabel: 'نوسان (CV%)',
    loadSample: 'بارگذاری داده نمونه ۳۰ روزه',
    clearData: 'پاکسازی داده‌ها',
    replayWizard: 'منوی ورود',
    quickLogTitle: 'ثبت قند خون و انسولین',
    glucoseValue: 'مقدار قند خون',
    measurementTime: 'ساعت اندازه‌گیری',
    contextTag: 'وضعیت وعده',
    fasting: 'ناشتا',
    preMeal: 'قبل از غذا',
    postMeal: '۲ ساعت بعد از غذا',
    bedtime: 'قبل از خواب',
    insulinSection: 'ثبت انسولین تزریقی',
    rapidInsulin: 'انسولین کوتاه‌اثر (قبل غذا)',
    longInsulin: 'انسولین طولانی‌اثر (پایه)',
    none: 'تزریق نشده',
    novorapid: 'نوورپید (NovoRapid)',
    regular: 'رگولار (Regular)',
    lantus: 'لانتوس (Lantus)',
    units: 'واحد (U)',
    reportPhoto: 'آپلود عکس دستگاه یا برگه گزارش',
    saveEntry: 'ذخیره گزارش',
    recentLogs: 'دفترچه گزارش روزانه',
    noLogs: 'هنوز گزارشی ثبت نشده. دکمه + را بزن یا داده نمونه ۳۰ روزه را بارگذاری کن.',
    foodSearch: 'جستجوی غذاهای ایرانی و روزمره...',
    addMeal: 'افزودن به امروز',
    aiAnalyzer: 'تخمین هوشمند غذا با هوش مصنوعی',
    aiDesc: 'عکس غذا را آپلود کن یا نامش را بنویس تا کربوهیدرات و پروتئین را تخمین بزند.',
    analyzeBtn: 'تحلیل غذا',
    hourly: 'ساعتی (امروز)',
    days7: '۷ روز اخیر',
    days30: '۳۰ روز اخیر',
    meanLine: 'میانگین',
    targetRange: 'محدوده هدف',
    animDevTitle: 'استودیوی توسعه‌دهنده انیمیشن',
    animDevDesc: 'برای هر مرحله از منوی ورود یا کارت‌های داشبورد، گیف، عکس، لینک یا کد SVG اختصاصی خودت را جایگزین کن.',
    slotLabel: 'بخش هدف (Slot)',
    mediaType: 'نوع فایل',
    uploadFile: 'آپلود گیف / تصویر',
    pasteSvg: 'کد مستقیم SVG',
    urlInput: 'لینک مستقیم گیف / تصویر',
    applyAsset: 'اعمال زنده در برنامه',
    resetSlot: 'بازگشت به پیش‌فرض',
    exportConfig: 'دانلود تنظیمات JSON',
    backupJson: 'پشتیبان‌گیری JSON',
    settings: 'پروفایل و همگام‌سازی',
    geminiKeyLabel: 'کلید Gemini API (اختیاری - ذخیره فقط روی گوشی)',
    firebaseSyncNote: 'آماده همگام‌سازی ابری: ذخیره امن محلی + خروجی و ورودی JSON.',
    // Onboarding
    obWelcomeTitle: 'خوش آمدید!',
    obWelcomeSub: 'همراه هوشمند شما برای کنترل دقیق‌تر قند خون',
    obGetStarted: 'شروع کنید',
    obAgeTitle: 'چند سالتان است؟',
    obAgeSub: 'لطفاً سن خود را وارد کنید',
    obAgeUnit: 'سال',
    obGenderTitle: 'جنسیت شما چیست؟',
    obGenderSub: 'برای شخصی‌سازی کاراکترها و شاخص‌ها انتخاب کنید',
    obMale: 'مرد',
    obFemale: 'زن',
    obOther: 'سایر',
    obHeightTitle: 'قد شما چقدر است؟',
    obHeightSub: 'قد خود را با خط‌کش تنظیم کنید',
    obWeightTitle: 'وزن شما چقدر است؟',
    obWeightSub: 'وزن دقیق خود را روی ترازو تنظیم کنید',
    obActivityTitle: 'میزان فعالیت بدنی روزانه؟',
    obActivitySub: 'برای تنظیم شاخص متابولیک و کالری روزانه',
    obUnitTitle: 'واحد قند خون را انتخاب کنید',
    obUnitSub: 'واحد مورد استفاده دستگاه قند خون شما',
    obCongrats: 'تبریک می‌گوییم!',
    obAllSet: 'همه‌چیز آماده است! بیایید با هم سلامتتان را کنترل کنیم',
    obStartApp: 'ورود به برنامه',
    next: 'بعدی',
    back: 'قبلی',
    skip: 'رد شدن',
  },
};

const ANIM_SLOTS = [
  { id: 'ob_welcome', label: 'Onboarding: Welcome Glucometer' },
  { id: 'ob_age', label: 'Onboarding: Age (3 Thinking Characters)' },
  { id: 'ob_gender_male', label: 'Onboarding: Gender Male Avatar' },
  { id: 'ob_gender_female', label: 'Onboarding: Gender Female Avatar' },
  { id: 'ob_gender_other', label: 'Onboarding: Gender Other Avatar' },
  { id: 'ob_height', label: 'Onboarding: Height Measurement' },
  { id: 'ob_weight', label: 'Onboarding: Weight Scale' },
  { id: 'ob_unit', label: 'Onboarding: Unit Celebration' },
  { id: 'card_glucose', label: 'Card: Blood Glucose RBC Animation' },
  { id: 'card_energy', label: 'Card: Glycemic Stability Flame' },
  { id: 'card_fitness', label: 'Card: Insulin Balance Pentagon' },
  { id: 'card_nutrition', label: 'Card: Nutrition Heart Rings' },
];

// --- Custom Slot Renderer (renders user GIF/Image/SVG override or default SVG) ---
function AnimSlot({ slotId, customAnims, fallback, className = '' }) {
  const custom = customAnims?.[slotId];
  if (custom?.type === 'svg' && custom.value) {
    return (
      <div
        className={`flex items-center justify-center overflow-hidden ${className}`}
        dangerouslySetInnerHTML={{ __html: custom.value }}
      />
    );
  }
  if ((custom?.type === 'image' || custom?.type === 'url') && custom.value) {
    return (
      <img
        src={custom.value}
        alt={slotId}
        className={`object-contain rounded-2xl ${className}`}
      />
    );
  }
  return fallback;
}

// --- Built-in Character & Medical SVG Animations ---
function CharacterFace({ gender = 'male', thinking = false, size = 72 }) {
  const palette =
    gender === 'female'
      ? { shirt: '#F4A29E', hair: '#2D2430', bg: '#FFF1F2', accent: '#EC4899' }
      : gender === 'other'
      ? { shirt: '#9A8CC4', hair: '#312E43', bg: '#F5F3FF', accent: '#8B5CF6' }
      : { shirt: '#3B4A5E', hair: '#2A2524', bg: '#EFF6FF', accent: '#3B82F6' };

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={thinking ? 'animate-think-bob' : ''}>
      <circle cx="50" cy="50" r="46" fill={palette.bg} />
      {/* Shoulders */}
      <path d="M22 92 C22 72 34 66 50 66 C66 66 78 72 78 92 Z" fill={palette.shirt} />
      {/* Neck */}
      <rect x="44" y="57" width="12" height="13" rx="5" fill="#F6C8A8" />
      {/* Hair back */}
      {gender === 'female' && (
        <path d="M26 42 C24 68 30 76 34 74 L66 74 C70 76 76 68 74 42 C74 22 26 22 26 42 Z" fill={palette.hair} />
      )}
      {gender === 'other' && (
        <path d="M24 44 C20 56 26 66 32 62 L68 62 C74 66 80 56 76 44 C78 22 22 22 24 44 Z" fill={palette.hair} />
      )}
      {/* Face */}
      <ellipse cx="50" cy="43" rx="17" ry="19" fill="#FAD2B6" />
      {/* Hair front */}
      {gender === 'male' && (
        <path d="M32 38 C32 22 68 20 68 38 C63 31 54 28 45 31 C39 33 35 35 32 38 Z" fill={palette.hair} />
      )}
      {gender === 'female' && (
        <path d="M32 38 C35 23 65 23 68 38 C60 28 42 28 32 38 Z" fill={palette.hair} />
      )}
      {gender === 'other' && (
        <path d="M30 37 C30 20 70 20 70 37 C63 32 58 29 50 32 C42 29 36 32 30 37 Z" fill={palette.hair} />
      )}
      {/* Eyes */}
      <circle cx="43.5" cy="43" r="2.2" fill="#1F2937" />
      <circle cx="56.5" cy="43" r="2.2" fill="#1F2937" />
      {/* Mouth */}
      {thinking ? (
        <path d="M46 53 Q50 51 54 53" stroke="#9A5B47" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M45 52 Q50 56 55 52" stroke="#9A5B47" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
      {/* Thinking hand on chin */}
      {thinking && (
        <g>
          <path d="M52 57 L58 67 L50 69 L47 59 Z" fill="#FAD2B6" stroke="#E2B08F" strokeWidth="1" />
          <text x="73" y="28" fontSize="18" fontWeight="800" fill={palette.accent} className="animate-float-slow">
            ?
          </text>
        </g>
      )}
    </svg>
  );
}

function GlucometerWelcomeSVG() {
  return (
    <svg viewBox="0 0 220 185" className="w-52 h-44 mx-auto">
      <ellipse cx="110" cy="166" rx="74" ry="12" fill="#DCE7F5" />
      {/* Pulsing blood drop badge */}
      <g className="animate-float-slow">
        <path
          d="M110 8 C110 8 88 32 88 47 C88 59 98 68 110 68 C122 68 132 59 132 47 C132 32 110 8 110 8 Z"
          fill="#E16552"
        />
        <path d="M96 47 H103 L107 37 L113 55 L117 44 L120 47 H124" fill="none" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Glucometer device */}
      <g transform="translate(58 76) rotate(-7)">
        <rect x="0" y="0" width="84" height="86" rx="22" fill="#3C506B" />
        <rect x="11" y="12" width="62" height="40" rx="10" fill="#E9F2FA" />
        <text x="42" y="34" textAnchor="middle" fontSize="20" fontWeight="800" fill="#1E293B">98</text>
        <text x="42" y="46" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#475569">mg/dL</text>
        <circle cx="42" cy="67" r="7" fill="#597294" />
        <rect x="36" y="84" width="12" height="16" rx="3" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
      </g>
      {/* Floating red drop */}
      <g className="animate-float-delayed">
        <path d="M168 114 C168 114 152 134 152 146 C152 155 159 162 168 162 C177 162 184 155 184 146 C184 134 168 114 168 114 Z" fill="#D9534F" />
        <ellipse cx="163" cy="144" rx="3" ry="6" fill="#FF9E9B" opacity="0.6" />
      </g>
    </svg>
  );
}

function HeightStadiometerSVG({ gender, heightCm }) {
  const accent = gender === 'female' ? '#EC4899' : gender === 'other' ? '#8B5CF6' : '#3B82F6';
  const normalized = Math.max(0, Math.min(1, (heightCm - 130) / 80));
  const barY = 128 - normalized * 78;
  return (
    <svg viewBox="0 0 220 180" className="w-56 h-44 mx-auto">
      <ellipse cx="110" cy="166" rx="82" ry="11" fill="#E2ECF7" />
      {/* Ruler pole */}
      <rect x="52" y="24" width="10" height="138" rx="4" fill="#CBD5E1" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1="52" y1={34 + i * 20} x2="60" y2={34 + i * 20} stroke="#64748B" strokeWidth="1.5" />
      ))}
      {/* Sliding height arm */}
      <g style={{ transition: 'transform 0.25s ease', transform: `translateY(${barY - 50}px)` }}>
        <rect x="48" y="46" width="58" height="7" rx="3.5" fill={accent} />
        <rect x="148" y="34" width="56" height="24" rx="10" fill={accent} />
        <text x="176" y="50" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700">{heightCm} cm</text>
      </g>
      {/* Person standing */}
      <g transform="translate(68 42)">
        <CharacterFace gender={gender} size={56} />
        <rect x="18" y="52" width="20" height="36" rx="8" fill={accent} opacity="0.85" />
        <rect x="19" y="86" width="7" height="32" rx="3.5" fill="#334155" />
        <rect x="30" y="86" width="7" height="32" rx="3.5" fill="#334155" />
      </g>
      {/* Base plate */}
      <rect x="44" y="158" width="96" height="8" rx="4" fill="#475569" />
    </svg>
  );
}

function WeightScaleSVG({ gender, weightKg }) {
  const accent = gender === 'female' ? '#F472B6' : gender === 'other' ? '#A78BFA' : '#38BDF8';
  return (
    <svg viewBox="0 0 220 175" className="w-56 h-44 mx-auto">
      <ellipse cx="110" cy="158" rx="82" ry="12" fill="#E2ECF7" />
      {/* Scale Body */}
      <rect x="36" y="42" width="148" height="114" rx="22" fill="#475569" />
      <rect x="46" y="52" width="128" height="94" rx="16" fill="#64748B" />
      {/* Feet silhouettes */}
      <ellipse cx="84" cy="82" rx="17" ry="28" fill="#FDE6D8" />
      <ellipse cx="136" cy="82" rx="17" ry="28" fill="#FDE6D8" />
      {/* Digital Display */}
      <rect x="66" y="114" width="88" height="26" rx="8" fill="#0F172A" stroke={accent} strokeWidth="2" />
      <text x="110" y="132" textAnchor="middle" fontSize="15" fontWeight="800" fill="#F8FAFC">
        {Number(weightKg).toFixed(1)} kg
      </text>
    </svg>
  );
}

// --- Samsung Health Card Decorative Animated SVGs ---
function GlucoseCardAnim() {
  return (
    <svg viewBox="0 0 110 90" className="w-24 h-20 opacity-95">
      <defs>
        <radialGradient id="rbcGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FF7A59" />
          <stop offset="65%" stopColor="#D62828" />
          <stop offset="100%" stopColor="#8B0000" />
        </radialGradient>
        <radialGradient id="gluDot" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFDE7" />
          <stop offset="100%" stopColor="#FBBF24" />
        </radialGradient>
      </defs>
      <g className="animate-float-slow">
        <circle cx="38" cy="48" r="22" fill="url(#rbcGrad)" />
        <ellipse cx="38" cy="48" rx="11" ry="9" fill="#9B1C1C" opacity="0.55" />
      </g>
      <g className="animate-float-delayed">
        <circle cx="82" cy="52" r="19" fill="url(#rbcGrad)" />
        <ellipse cx="82" cy="52" rx="9" ry="7" fill="#9B1C1C" opacity="0.55" />
      </g>
      <circle cx="24" cy="24" r="7" fill="url(#gluDot)" className="animate-pulse-ring" />
      <circle cx="58" cy="70" r="8" fill="url(#gluDot)" className="animate-float-slow" />
      <circle cx="94" cy="26" r="6" fill="url(#gluDot)" className="animate-float-delayed" />
    </svg>
  );
}

function EnergyFlameAnim() {
  return (
    <svg viewBox="0 0 90 90" className="w-20 h-20">
      <defs>
        <radialGradient id="flameG" cx="50%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <g className="animate-pulse-ring">
        <path
          d="M45 10 C55 28 74 36 74 56 C74 72 61 82 45 82 C29 82 16 72 16 56 C16 40 28 32 34 20 C36 28 40 24 45 10 Z"
          fill="url(#flameG)"
        />
      </g>
    </svg>
  );
}

function FitnessPentagonAnim() {
  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20">
      <g className="animate-pulse-ring">
        <polygon points="50,6 92,36 76,88 24,88 8,36" fill="#047857" opacity="0.35" />
        <polygon points="50,18 80,40 68,78 32,78 20,40" fill="#10B981" opacity="0.55" />
        <polygon points="50,30 68,44 61,68 39,68 32,44" fill="#A7F3D0" opacity="0.8" />
      </g>
    </svg>
  );
}

function HeartRingsAnim() {
  return (
    <svg viewBox="0 0 100 90" className="w-20 h-18">
      <path d="M50 78 C20 58 10 38 18 22 C26 8 43 12 50 24 C57 12 74 8 82 22 C90 38 80 58 50 78 Z" fill="none" stroke="#86EFAC" strokeWidth="7" className="animate-pulse-ring" />
      <path d="M50 67 C28 52 20 38 26 27 C32 17 44 20 50 29 C56 20 68 17 74 27 C80 38 72 52 50 67 Z" fill="none" stroke="#93C5FD" strokeWidth="6" />
      <path d="M50 56 C36 46 31 37 35 31 C39 25 46 27 50 33 C54 27 61 25 65 31 C69 37 64 46 50 56 Z" fill="none" stroke="#F0ABFC" strokeWidth="5.5" />
    </svg>
  );
}

// --- Sample 30-Day Data Generator ---
function generate30DaySample() {
  const now = new Date();
  const logs = [];
  const contexts = ['fasting', 'preMeal', 'postMeal', 'bedtime'];
  const times = ['07:30', '12:45', '15:00', '22:15'];
  for (let d = 29; d >= 0; d--) {
    const dt = new Date(now);
    dt.setDate(now.getDate() - d);
    const dateStr = dt.toISOString().slice(0, 10);
    const count = d === 0 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const base = i === 0 ? 102 : i === 2 ? 148 : 124;
      const jitter = Math.round((Math.sin(d * 2.1 + i * 1.7) * 24) + ((d % 5) * 4 - 8));
      const mgdl = Math.max(66, Math.min(235, base + jitter));
      logs.push({
        id: `sample-${d}-${i}`,
        date: dateStr,
        time: times[i],
        mgdl,
        context: contexts[i],
        rapidType: i === 1 ? 'novorapid' : i === 0 ? 'regular' : 'none',
        rapidUnits: i === 1 ? 6 : i === 0 ? 4 : 0,
        longType: i === 3 ? 'lantus' : 'none',
        longUnits: i === 3 ? 18 : 0,
        note: '',
        photo: null,
      });
    }
  }
  return logs.reverse();
}

export default function GlucoPulse() {
  const [lang, setLang] = useState(() => localStorage.getItem('gp_lang') || 'en');
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('gp_profile');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      completed: false,
      age: 24,
      gender: 'male',
      height: 178,
      weight: 76,
      activity: 'moderate',
      unit: 'mg/dL',
      targetMin: 70,
      targetMax: 180,
      geminiKey: '',
    };
  });

  const [logs, setLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('gp_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [meals, setMeals] = useState(() => {
    try {
      const saved = localStorage.getItem('gp_meals');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [customAnims, setCustomAnims] = useState(() => {
    try {
      const saved = localStorage.getItem('gp_anims');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [activeTab, setActiveTab] = useState('home');
  const [showOnboarding, setShowOnboarding] = useState(!profile.completed);
  const [obStep, setObStep] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  // Quick Log Form State
  const todayISO = new Date().toISOString().slice(0, 10);
  const [logForm, setLogForm] = useState({
    date: todayISO,
    time: new Date().toTimeString().slice(0, 5),
    glucose: '',
    context: 'preMeal',
    rapidType: 'novorapid',
    rapidUnits: '',
    longType: 'none',
    longUnits: '',
    photo: null,
  });

  // Food & AI State
  const [foodQuery, setFoodQuery] = useState('');
  const [aiMealText, setAiMealText] = useState('');
  const [aiMealPhoto, setAiMealPhoto] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Chart range
  const [chartRange, setChartRange] = useState('7d');

  // Anim Dev State
  const [devSlot, setDevSlot] = useState('ob_welcome');
  const [devType, setDevType] = useState('image');
  const [devValue, setDevValue] = useState('');
  const [devCustomSlotName, setDevCustomSlotName] = useState('');
  const [extraSlots, setExtraSlots] = useState([]);

  const t = T[lang];
  const isRTL = lang === 'fa';
  const unit = profile.unit || 'mg/dL';

  useEffect(() => {
    localStorage.setItem('gp_lang', lang);
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, isRTL]);

  useEffect(() => {
    localStorage.setItem('gp_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('gp_logs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('gp_meals', JSON.stringify(meals));
  }, [meals]);

  useEffect(() => {
    localStorage.setItem('gp_anims', JSON.stringify(customAnims));
  }, [customAnims]);

  // --- Clinical Analytics Calculations ---
  const clinical = useMemo(() => {
    if (!logs.length) {
      return { mean: null, tir: 0, hba1c: null, cv: null, latest: null, todayBolus: 0, todayBasal: 0 };
    }
    const vals = logs.map((l) => l.mgdl);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const inRange = vals.filter((v) => v >= profile.targetMin && v <= profile.targetMax).length;
    const tir = Math.round((inRange / vals.length) * 100);
    const variance = vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length;
    const sd = Math.sqrt(variance);
    const cv = mean > 0 ? Math.round((sd / mean) * 100) : 0;
    const hba1c = (3.31 + 0.02392 * mean).toFixed(1);
    const todayLogs = logs.filter((l) => l.date === todayISO);
    const todayBolus = todayLogs.reduce((s, l) => s + (Number(l.rapidUnits) || 0), 0);
    const todayBasal = todayLogs.reduce((s, l) => s + (Number(l.longUnits) || 0), 0);
    return { mean, tir, hba1c, cv, latest: logs[0], todayBolus, todayBasal };
  }, [logs, profile.targetMin, profile.targetMax, todayISO]);

  const todayNutrition = useMemo(() => {
    const todays = meals.filter((m) => m.date === todayISO);
    return todays.reduce(
      (acc, m) => ({
        carbs: acc.carbs + m.carbs,
        protein: acc.protein + m.protein,
        cal: acc.cal + m.cal,
      }),
      { carbs: 0, protein: 0, cal: 0 }
    );
  }, [meals, todayISO]);

  const bmi = useMemo(() => {
    const hm = (profile.height || 175) / 100;
    return hm > 0 ? ((profile.weight || 70) / (hm * hm)).toFixed(1) : '--';
  }, [profile.height, profile.weight]);

  // --- Chart Data Preparation ---
  const chartData = useMemo(() => {
    if (chartRange === 'hourly') {
      const todayItems = logs
        .filter((l) => l.date === todayISO)
        .sort((a, b) => a.time.localeCompare(b.time));
      return todayItems.map((l) => ({
        label: l.time,
        value: Number(toDisplayGlucose(l.mgdl, unit)),
        mgdl: l.mgdl,
        jalali: formatDualDate(l.date, lang).shortJalali,
      }));
    }
    const daysCount = chartRange === '7d' ? 7 : 30;
    const map = {};
    const now = new Date();
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      map[iso] = [];
    }
    logs.forEach((l) => {
      if (map[l.date]) map[l.date].push(l.mgdl);
    });
    return Object.entries(map).map(([iso, arr]) => {
      const avg = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
      const dual = formatDualDate(iso, lang);
      return {
        label: lang === 'fa' ? dual.shortJalali.slice(5) : iso.slice(5),
        fullDate: `${iso} • ${dual.shortJalali}`,
        value: arr.length ? Number(toDisplayGlucose(avg, unit)) : 0,
        mgdl: Math.round(avg),
        count: arr.length,
      };
    });
  }, [logs, chartRange, todayISO, unit, lang]);

  const chartMean = useMemo(() => {
    const valid = chartData.filter((d) => d.value > 0);
    if (!valid.length) return 0;
    return Number((valid.reduce((s, d) => s + d.value, 0) / valid.length).toFixed(1));
  }, [chartData]);

  // --- Handlers ---
  const handleSaveLog = (e) => {
    e.preventDefault();
    const mgdl = toMgdl(logForm.glucose, unit);
    if (!mgdl || mgdl < 20 || mgdl > 700) return;
    const entry = {
      id: `log-${Date.now()}`,
      date: logForm.date || todayISO,
      time: logForm.time || '12:00',
      mgdl,
      context: logForm.context,
      rapidType: logForm.rapidType,
      rapidUnits: logForm.rapidType === 'none' ? 0 : Number(logForm.rapidUnits) || 0,
      longType: logForm.longType,
      longUnits: logForm.longType === 'none' ? 0 : Number(logForm.longUnits) || 0,
      photo: logForm.photo,
    };
    setLogs((prev) => [entry, ...prev]);
    setLogForm((prev) => ({ ...prev, glucose: '', rapidUnits: '', longUnits: '', photo: null }));
    setActiveTab('home');
  };

  const handleFileUpload = (file, cb) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(reader.result);
    reader.readAsDataURL(file);
  };

  const handleAddFood = (food) => {
    setMeals((prev) => [
      {
        id: `meal-${Date.now()}`,
        date: todayISO,
        time: new Date().toTimeString().slice(0, 5),
        name: lang === 'fa' ? food.fa : food.en,
        carbs: food.carbs,
        protein: food.protein,
        cal: food.cal,
      },
      ...prev,
    ]);
  };

  const handleAiAnalyze = async () => {
    if (!aiMealText.trim() && !aiMealPhoto) return;
    setAiLoading(true);
    try {
      if (profile.geminiKey?.trim()) {
        const parts = [
          {
            text: `Estimate nutrition for this meal (${aiMealText || 'uploaded food image'}). Reply ONLY as compact JSON: {"name":"...", "carbs":number, "protein":number, "cal":number}`,
          },
        ];
        if (aiMealPhoto && aiMealPhoto.includes(',')) {
          const [meta, b64] = aiMealPhoto.split(',');
          const mime = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
          parts.push({ inline_data: { mime_type: mime, data: b64 } });
        }
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(profile.geminiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }] }),
          }
        );
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          setAiResult({
            name: parsed.name || aiMealText || 'AI Meal',
            carbs: Math.round(Number(parsed.carbs) || 35),
            protein: Math.round(Number(parsed.protein) || 18),
            cal: Math.round(Number(parsed.cal) || 360),
            source: 'Gemini AI',
          });
          setAiLoading(false);
          return;
        }
      }
      // Smart local Iranian/international estimator fallback
      const q = aiMealText.toLowerCase();
      const matched = IRANIAN_FOODS.find(
        (f) => q.includes(f.en.toLowerCase().split(' ')[0]) || (aiMealText && f.fa.includes(aiMealText.trim()))
      );
      if (matched) {
        setAiResult({
          name: lang === 'fa' ? matched.fa : matched.en,
          carbs: matched.carbs,
          protein: matched.protein,
          cal: matched.cal,
          source: 'Local Clinical DB',
        });
      } else {
        const hasRice = /rice|polo|chelo|برنج|پلو|چلو/.test(q);
        const hasMeat = /kabab|chicken|meat|کباب|مرغ|گوشت/.test(q);
        setAiResult({
          name: aiMealText || (lang === 'fa' ? 'وعده غذایی تصویری' : 'Photo Meal Estimate'),
          carbs: hasRice ? 58 : 34,
          protein: hasMeat ? 30 : 14,
          cal: hasRice && hasMeat ? 560 : 340,
          source: 'Smart Estimator',
        });
      }
    } catch {
      setAiResult({
        name: aiMealText || 'Estimated Meal',
        carbs: 40,
        protein: 18,
        cal: 380,
        source: 'Offline Fallback',
      });
    }
    setAiLoading(false);
  };

  const exportBackup = () => {
    const payload = { profile, logs, meals, customAnims, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glucopulse-backup-${todayISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const todayDual = formatDualDate(todayISO, lang);
  const allSlots = [...ANIM_SLOTS, ...extraSlots];

  // --- ONBOARDING WIZARD (7 Continuous Animated Steps) ---
  if (showOnboarding) {
    const totalSteps = 7;
    const finishOnboarding = () => {
      setProfile((p) => ({ ...p, completed: true }));
      setShowOnboarding(false);
    };

    return (
      <div
        className={`min-h-screen bg-gradient-to-b from-[#F8FAFC] via-[#F2F7FB] to-[#EAF5F1] flex items-center justify-center p-4 ${
          isRTL ? 'font-fa' : 'font-en'
        }`}
      >
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-[34px] shadow-[0_24px_60px_rgba(15,23,42,0.08)] border border-white p-6 flex flex-col justify-between min-h-[640px]">
          {/* Top Bar: Dots + Lang + Skip */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setLang(lang === 'en' ? 'fa' : 'en')}
              className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-200 transition"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'en' ? 'فارسی' : 'EN'}
            </button>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <span
                  key={i}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === obStep ? 'w-6 bg-slate-800' : i < obStep ? 'w-2 bg-emerald-500' : 'w-2 bg-slate-200'
                  }`}
                />
              ))}
            </div>
            {obStep < totalSteps - 1 ? (
              <button onClick={finishOnboarding} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                {t.skip}
              </button>
            ) : (
              <span className="w-8" />
            )}
          </div>

          {/* Step Body */}
          <div className="my-auto py-4 text-center space-y-5">
            {obStep === 0 && (
              <>
                <AnimSlot slotId="ob_welcome" customAnims={customAnims} fallback={<GlucometerWelcomeSVG />} className="w-56 h-44 mx-auto" />
                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold text-slate-900">{t.obWelcomeTitle}</h1>
                  <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">{t.obWelcomeSub}</p>
                </div>
              </>
            )}

            {obStep === 1 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obAgeTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obAgeSub}</p>
                </div>
                <AnimSlot
                  slotId="ob_age"
                  customAnims={customAnims}
                  className="w-full h-36 mx-auto"
                  fallback={
                    <div className="flex items-center justify-center gap-2 py-2 bg-slate-50/90 rounded-3xl">
                      <CharacterFace gender="male" thinking size={86} />
                      <CharacterFace gender="female" thinking size={92} />
                      <CharacterFace gender="other" thinking size={86} />
                    </div>
                  }
                />
                <div className="flex items-center justify-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 max-w-xs mx-auto">
                  <Calendar className="w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    min="5"
                    max="110"
                    value={profile.age}
                    onChange={(e) => setProfile((p) => ({ ...p, age: Number(e.target.value) }))}
                    className="w-24 text-center text-2xl font-bold text-slate-900 bg-transparent outline-none ltr-nums"
                  />
                  <span className="text-sm font-semibold text-slate-500">{t.obAgeUnit}</span>
                </div>
              </>
            )}

            {obStep === 2 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obGenderTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obGenderSub}</p>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[
                    { id: 'male', label: t.obMale, slot: 'ob_gender_male' },
                    { id: 'female', label: t.obFemale, slot: 'ob_gender_female' },
                    { id: 'other', label: t.obOther, slot: 'ob_gender_other' },
                  ].map((g) => {
                    const selected = profile.gender === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setProfile((p) => ({ ...p, gender: g.id }))}
                        className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                          selected
                            ? 'border-blue-500 bg-blue-50/70 shadow-md scale-[1.03]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <AnimSlot
                          slotId={g.slot}
                          customAnims={customAnims}
                          fallback={<CharacterFace gender={g.id} size={68} />}
                          className="w-16 h-16"
                        />
                        <span className="text-xs font-bold text-slate-800">{g.label}</span>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            selected ? 'bg-blue-500 border-blue-500 text-white' : 'border-slate-300'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {obStep === 3 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obHeightTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obHeightSub}</p>
                </div>
                <AnimSlot
                  slotId="ob_height"
                  customAnims={customAnims}
                  fallback={<HeightStadiometerSVG gender={profile.gender} heightCm={profile.height} />}
                  className="w-56 h-44 mx-auto"
                />
                <div className="max-w-xs mx-auto space-y-2">
                  <input
                    type="range"
                    min="120"
                    max="220"
                    value={profile.height}
                    onChange={(e) => setProfile((p) => ({ ...p, height: Number(e.target.value) }))}
                    className="w-full accent-slate-800"
                  />
                  <div className="text-xl font-extrabold text-slate-800 ltr-nums">{profile.height} cm</div>
                </div>
              </>
            )}

            {obStep === 4 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obWeightTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obWeightSub}</p>
                </div>
                <AnimSlot
                  slotId="ob_weight"
                  customAnims={customAnims}
                  fallback={<WeightScaleSVG gender={profile.gender} weightKg={profile.weight} />}
                  className="w-56 h-44 mx-auto"
                />
                <div className="max-w-xs mx-auto space-y-2">
                  <input
                    type="range"
                    min="35"
                    max="160"
                    step="0.5"
                    value={profile.weight}
                    onChange={(e) => setProfile((p) => ({ ...p, weight: Number(e.target.value) }))}
                    className="w-full accent-slate-800"
                  />
                  <div className="text-sm text-slate-500 ltr-nums">BMI: {bmi}</div>
                </div>
              </>
            )}

            {obStep === 5 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obActivityTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obActivitySub}</p>
                </div>
                <div className="space-y-2.5 text-start">
                  {[
                    { id: 'sedentary', en: 'Sedentary (Desk / Low movement)', fa: 'کم‌تحرک (کار پشت میز)' },
                    { id: 'light', en: 'Lightly Active (1–2 workouts/wk)', fa: 'فعالیت سبک (۱ تا ۲ جلسه در هفته)' },
                    { id: 'moderate', en: 'Moderately Active (3–4 workouts/wk)', fa: 'فعالیت متوسط (۳ تا ۴ جلسه در هفته)' },
                    { id: 'athlete', en: 'Very Active / Athlete (5+ workouts/wk)', fa: 'بسیار فعال / ورزشکار (۵+ جلسه)' },
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setProfile((p) => ({ ...p, activity: act.id }))}
                      className={`w-full p-3.5 rounded-2xl border-2 text-sm font-semibold flex items-center justify-between transition ${
                        profile.activity === act.id
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <span>{lang === 'fa' ? act.fa : act.en}</span>
                      {profile.activity === act.id && <Check className="w-4 h-4 text-emerald-600" />}
                    </button>
                  ))}
                </div>
              </>
            )}

            {obStep === 6 && (
              <>
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-slate-900">{t.obUnitTitle}</h2>
                  <p className="text-sm text-slate-500">{t.obUnitSub}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {[
                    { id: 'mmol/L', sub: 'Millimoles per liter' },
                    { id: 'mg/dL', sub: 'Milligrams per deciliter' },
                  ].map((u) => {
                    const active = profile.unit === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setProfile((p) => ({ ...p, unit: u.id }))}
                        className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-1.5 ${
                          active ? 'border-blue-500 bg-blue-50/70 shadow-sm' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <Droplets className={`w-6 h-6 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span className="text-lg font-extrabold text-slate-900 ltr-nums">{u.id}</span>
                        <span className="text-[11px] text-slate-500">{u.sub}</span>
                      </button>
                    );
                  })}
                </div>
                <AnimSlot
                  slotId="ob_unit"
                  customAnims={customAnims}
                  className="h-24 mx-auto"
                  fallback={
                    <div className="pt-2 animate-confetti">
                      <div className="text-4xl">🎉</div>
                      <h3 className="text-xl font-extrabold text-slate-900 mt-1">{t.obCongrats}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{t.obAllSet}</p>
                    </div>
                  }
                />
              </>
            )}
          </div>

          {/* Bottom Nav Buttons */}
          <div className="flex items-center gap-2.5 pt-2">
            {obStep > 0 && (
              <button
                type="button"
                onClick={() => setObStep((s) => s - 1)}
                className="px-4 py-3.5 rounded-full bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition"
              >
                {t.back}
              </button>
            )}
            <button
              type="button"
              onClick={() => (obStep < totalSteps - 1 ? setObStep((s) => s + 1) : finishOnboarding())}
              className="flex-1 py-3.5 rounded-full bg-[#3A4D6B] hover:bg-[#2E3F59] text-white font-bold text-sm shadow-lg shadow-slate-900/15 flex items-center justify-center gap-2 transition active:scale-[0.99]"
            >
              <span>{obStep === 0 ? t.obGetStarted : obStep === totalSteps - 1 ? t.obStartApp : t.next}</span>
              {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- MAIN APPLICATION (Samsung Health Light Pastel Style) ---
  return (
    <div
      className={`min-h-screen bg-gradient-to-b from-[#FAFCE8] via-[#EDF8FA] to-[#E6F7F2] pb-28 ${
        isRTL ? 'font-fa' : 'font-en'
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-white/65 border-b border-white/70">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
                <Droplets className="w-4 h-4" />
              </span>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">{t.appName}</h1>
            </div>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 ltr-nums">
              {todayDual.greg} • {todayDual.jalali}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'fa' : 'en')}
              className="px-3 py-1.5 rounded-full bg-white shadow-sm border border-slate-200/80 text-xs font-bold text-slate-700 flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              {lang === 'en' ? 'فارسی' : 'EN'}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="w-9 h-9 rounded-full bg-white shadow-sm border border-slate-200/80 flex items-center justify-center overflow-hidden"
              title={t.settings}
            >
              <CharacterFace gender={profile.gender} size={34} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <>
            {/* Clinical KPI Pill Strip */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: t.tir, val: logs.length ? `${clinical.tir}%` : '--', tone: 'text-emerald-700 bg-emerald-50/90' },
                { label: t.estHba1c, val: clinical.hba1c ? `${clinical.hba1c}%` : '--', tone: 'text-blue-700 bg-blue-50/90' },
                { label: t.avgGlucose, val: clinical.mean ? toDisplayGlucose(clinical.mean, unit) : '--', tone: 'text-orange-700 bg-orange-50/90' },
                { label: t.cvLabel, val: clinical.cv != null ? `${clinical.cv}%` : '--', tone: 'text-purple-700 bg-purple-50/90' },
              ].map((kpi) => (
                <div key={kpi.label} className={`rounded-2xl p-2.5 border border-white/90 shadow-sm ${kpi.tone}`}>
                  <div className="text-[10px] font-semibold opacity-80 truncate">{kpi.label}</div>
                  <div className="text-base font-extrabold mt-0.5 ltr-nums">{kpi.val}</div>
                </div>
              ))}
            </div>

            {/* Demo Loader Banner if empty */}
            {logs.length === 0 && (
              <div className="bg-white/90 rounded-3xl p-4 border border-white shadow-sm flex items-center justify-between gap-3">
                <div className="text-xs text-slate-600 leading-relaxed">{t.noLogs}</div>
                <button
                  onClick={() => setLogs(generate30DaySample())}
                  className="shrink-0 px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold shadow-sm hover:bg-emerald-700 transition"
                >
                  {t.loadSample}
                </button>
              </div>
            )}

            {/* Samsung Health Card 1: Blood Glucose (Orange/Coral) */}
            <div
              onClick={() => setActiveTab('log')}
              className="cursor-pointer rounded-[28px] p-5 bg-gradient-to-r from-[#F6926A] to-[#EF7D57] text-white shadow-[0_14px_32px_rgba(239,125,87,0.28)] flex items-center justify-between gap-3 active:scale-[0.99] transition"
            >
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-semibold opacity-90">{t.bloodGlucose}</div>
                <div className="text-3xl font-extrabold ltr-nums">
                  {clinical.latest ? `${toDisplayGlucose(clinical.latest.mgdl, unit)} ` : '-- '}
                  <span className="text-sm font-semibold opacity-90">{unit}</span>
                </div>
                <p className="text-xs opacity-90 leading-relaxed max-w-xs">{t.glucoseDesc}</p>
              </div>
              <AnimSlot slotId="card_glucose" customAnims={customAnims} fallback={<GlucoseCardAnim />} className="w-24 h-20 shrink-0" />
            </div>

            {/* Samsung Health Card 2: Glycemic Stability / Energy Score (Blue) */}
            <div
              onClick={() => setActiveTab('charts')}
              className="cursor-pointer rounded-[28px] p-5 bg-gradient-to-r from-[#6795FA] to-[#5681F5] text-white shadow-[0_14px_32px_rgba(86,129,245,0.28)] flex items-center justify-between gap-3 active:scale-[0.99] transition"
            >
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-semibold opacity-90">{t.energyScore}</div>
                <div className="text-3xl font-extrabold ltr-nums">
                  {logs.length ? Math.min(100, Math.max(40, clinical.tir + (clinical.cv < 36 ? 12 : -5))) : '--'}
                  <span className="text-sm font-semibold opacity-85"> / 100</span>
                </div>
                <p className="text-xs opacity-90 leading-relaxed max-w-xs">{t.energyDesc}</p>
              </div>
              <AnimSlot slotId="card_energy" customAnims={customAnims} fallback={<EnergyFlameAnim />} className="w-20 h-20 shrink-0" />
            </div>

            {/* Samsung Health Card 3: Insulin & Bolus Index (Teal/Emerald) */}
            <div
              onClick={() => setActiveTab('log')}
              className="cursor-pointer rounded-[28px] p-5 bg-gradient-to-r from-[#2DB193] to-[#239C81] text-white shadow-[0_14px_32px_rgba(35,156,129,0.26)] flex items-center justify-between gap-3 active:scale-[0.99] transition"
            >
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-semibold opacity-90">{t.fitnessIndex}</div>
                <div className="flex items-center gap-4 text-sm font-bold pt-1 ltr-nums">
                  <span>Bolus: {clinical.todayBolus}U</span>
                  <span>•</span>
                  <span>Basal: {clinical.todayBasal}U</span>
                </div>
                <p className="text-xs opacity-90 leading-relaxed max-w-xs">{t.fitnessDesc}</p>
              </div>
              <AnimSlot slotId="card_fitness" customAnims={customAnims} fallback={<FitnessPentagonAnim />} className="w-20 h-20 shrink-0" />
            </div>

            {/* 2-Column Compact Cards: Nutrition + Daily Profile */}
            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={() => setActiveTab('food')}
                className="cursor-pointer rounded-[26px] p-4 bg-white/95 border border-white shadow-sm flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">{t.nutritionCard}</span>
                  <Utensils className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex justify-center py-1">
                  <AnimSlot slotId="card_nutrition" customAnims={customAnims} fallback={<HeartRingsAnim />} className="w-20 h-16" />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] font-bold text-slate-700 ltr-nums">
                  <div className="bg-amber-50 text-amber-800 rounded-xl px-2 py-1 text-center">{todayNutrition.carbs}g C</div>
                  <div className="bg-emerald-50 text-emerald-800 rounded-xl px-2 py-1 text-center">{todayNutrition.protein}g P</div>
                </div>
              </div>

              <div
                onClick={() => { setObStep(0); setShowOnboarding(true); }}
                className="cursor-pointer rounded-[26px] p-4 bg-gradient-to-br from-[#F472B6] to-[#EC4899] text-white shadow-sm flex flex-col justify-between"
              >
                <div className="text-xs font-bold opacity-95">{t.replayWizard}</div>
                <div className="space-y-1 text-xs opacity-95 ltr-nums">
                  <div>{profile.height} cm • {profile.weight} kg</div>
                  <div>BMI: {bmi} • {unit}</div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/20 px-2.5 py-1 rounded-full w-fit">
                  <RefreshCw className="w-3 h-3" /> {t.replayWizard}
                </span>
              </div>
            </div>

            {/* Recent Daily Logbook */}
            <div className="bg-white/95 rounded-[28px] p-4 border border-white shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800">{t.recentLogs}</h3>
                {logs.length > 0 && (
                  <button
                    onClick={exportBackup}
                    className="text-xs font-bold text-emerald-600 flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> JSON
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {logs.slice(0, 12).map((l) => {
                  const dual = formatDualDate(l.date, lang);
                  const badgeColor =
                    l.mgdl < profile.targetMin
                      ? 'bg-rose-100 text-rose-700'
                      : l.mgdl > profile.targetMax
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800';
                  return (
                    <div key={l.id} className="p-3 rounded-2xl bg-slate-50 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1.5 rounded-xl text-sm font-extrabold ltr-nums ${badgeColor}`}>
                          {toDisplayGlucose(l.mgdl, unit)}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-slate-800">
                            {t[l.context] || l.context} • <span className="ltr-nums">{l.time}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 ltr-nums">
                            {l.date} ({dual.shortJalali})
                            {l.rapidUnits > 0 ? ` • ${l.rapidType}: ${l.rapidUnits}U` : ''}
                            {l.longUnits > 0 ? ` • Lantus: ${l.longUnits}U` : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setLogs((prev) => prev.filter((x) => x.id !== l.id))}
                        className="text-slate-400 hover:text-rose-500 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* LOG GLUCOSE & INSULIN TAB */}
        {activeTab === 'log' && (
          <form onSubmit={handleSaveLog} className="bg-white/95 rounded-[30px] p-5 border border-white shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                <Syringe className="w-5 h-5" />
              </span>
              <h2 className="text-base font-extrabold text-slate-900">{t.quickLogTitle}</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t.glucoseValue} ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'mmol/L' ? '0.1' : '1'}
                  required
                  placeholder={unit === 'mmol/L' ? '5.8' : '105'}
                  value={logForm.glucose}
                  onChange={(e) => setLogForm((f) => ({ ...f, glucose: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-lg font-extrabold text-slate-900 outline-none focus:border-emerald-500 ltr-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">{t.measurementTime}</label>
                <input
                  type="time"
                  value={logForm.time}
                  onChange={(e) => setLogForm((f) => ({ ...f, time: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 outline-none ltr-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.contextTag}</label>
              <div className="grid grid-cols-4 gap-2">
                {['fasting', 'preMeal', 'postMeal', 'bedtime'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setLogForm((f) => ({ ...f, context: c }))}
                    className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
                      logForm.context === c
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {t[c]}
                  </button>
                ))}
              </div>
            </div>

            {/* Insulin Section */}
            <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-100 space-y-3">
              <div className="text-xs font-extrabold text-teal-900">{t.insulinSection}</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-teal-800 mb-1">{t.rapidInsulin}</label>
                  <select
                    value={logForm.rapidType}
                    onChange={(e) => setLogForm((f) => ({ ...f, rapidType: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-xl bg-white border border-teal-200 text-xs font-bold"
                  >
                    <option value="none">{t.none}</option>
                    <option value="novorapid">{t.novorapid}</option>
                    <option value="regular">{t.regular}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-teal-800 mb-1">{t.units}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0"
                    disabled={logForm.rapidType === 'none'}
                    value={logForm.rapidUnits}
                    onChange={(e) => setLogForm((f) => ({ ...f, rapidUnits: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-teal-200 text-xs font-bold ltr-nums disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-teal-800 mb-1">{t.longInsulin}</label>
                  <select
                    value={logForm.longType}
                    onChange={(e) => setLogForm((f) => ({ ...f, longType: e.target.value }))}
                    className="w-full px-2.5 py-2 rounded-xl bg-white border border-teal-200 text-xs font-bold"
                  >
                    <option value="none">{t.none}</option>
                    <option value="lantus">{t.lantus}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-teal-800 mb-1">{t.units}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="0"
                    disabled={logForm.longType === 'none'}
                    value={logForm.longUnits}
                    onChange={(e) => setLogForm((f) => ({ ...f, longUnits: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-teal-200 text-xs font-bold ltr-nums disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            {/* Report Photo */}
            <div>
              <label className="flex items-center justify-center gap-2 p-3 rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-400 cursor-pointer text-xs font-bold text-slate-600">
                <Camera className="w-4 h-4 text-emerald-600" />
                <span>{t.reportPhoto}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], (url) => setLogForm((f) => ({ ...f, photo: url })))}
                />
              </label>
              {logForm.photo && (
                <img src={logForm.photo} alt="report" className="mt-2 h-24 rounded-xl object-cover border" />
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 transition"
            >
              {t.saveEntry}
            </button>
          </form>
        )}

        {/* FOOD & AI TAB */}
        {activeTab === 'food' && (
          <div className="space-y-4">
            {/* Today Macro Summary */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white/95 rounded-2xl p-3 text-center border border-white shadow-sm">
                <div className="text-[11px] font-bold text-amber-600">{t.carbs}</div>
                <div className="text-xl font-extrabold text-slate-900 ltr-nums">{todayNutrition.carbs}g</div>
              </div>
              <div className="bg-white/95 rounded-2xl p-3 text-center border border-white shadow-sm">
                <div className="text-[11px] font-bold text-emerald-600">{t.protein}</div>
                <div className="text-xl font-extrabold text-slate-900 ltr-nums">{todayNutrition.protein}g</div>
              </div>
              <div className="bg-white/95 rounded-2xl p-3 text-center border border-white shadow-sm">
                <div className="text-[11px] font-bold text-blue-600">{t.calories}</div>
                <div className="text-xl font-extrabold text-slate-900 ltr-nums">{todayNutrition.cal}</div>
              </div>
            </div>

            {/* AI Food Analyzer */}
            <div className="bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-[28px] p-4 shadow-md space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <h3 className="text-sm font-extrabold">{t.aiAnalyzer}</h3>
              </div>
              <p className="text-xs opacity-90">{t.aiDesc}</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiMealText}
                  onChange={(e) => setAiMealText(e.target.value)}
                  placeholder={lang === 'fa' ? 'مثلاً: یک بشقاب قورمه‌سبزی با ۷ قاشق برنج' : 'e.g., Ghormeh Sabzi with 7 tbsp rice'}
                  className="flex-1 px-3 py-2 rounded-xl bg-white/15 placeholder:text-white/70 text-xs font-medium outline-none border border-white/25"
                />
                <label className="px-3 py-2 rounded-xl bg-white/20 cursor-pointer flex items-center">
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], setAiMealPhoto)}
                  />
                </label>
              </div>
              {aiMealPhoto && <img src={aiMealPhoto} alt="meal" className="h-20 rounded-xl object-cover border border-white/30" />}
              <button
                type="button"
                onClick={handleAiAnalyze}
                disabled={aiLoading}
                className="w-full py-2.5 rounded-full bg-white text-indigo-700 font-extrabold text-xs hover:bg-indigo-50 transition"
              >
                {aiLoading ? '...' : t.analyzeBtn}
              </button>
              {aiResult && (
                <div className="bg-white/15 rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <div className="font-extrabold">{aiResult.name}</div>
                    <div className="opacity-90 ltr-nums">
                      C: {aiResult.carbs}g • P: {aiResult.protein}g • {aiResult.cal} kcal ({aiResult.source})
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      handleAddFood({ en: aiResult.name, fa: aiResult.name, carbs: aiResult.carbs, protein: aiResult.protein, cal: aiResult.cal });
                      setAiResult(null);
                      setAiMealText('');
                      setAiMealPhoto(null);
                    }}
                    className="px-3 py-1.5 rounded-full bg-emerald-400 text-slate-950 font-extrabold text-xs"
                  >
                    + {t.addMeal}
                  </button>
                </div>
              )}
            </div>

            {/* Iranian Food Table */}
            <div className="bg-white/95 rounded-[28px] p-4 border border-white shadow-sm space-y-3">
              <div className="flex items-center gap-2 bg-slate-100 rounded-2xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={foodQuery}
                  onChange={(e) => setFoodQuery(e.target.value)}
                  placeholder={t.foodSearch}
                  className="w-full bg-transparent text-xs font-semibold outline-none"
                />
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {IRANIAN_FOODS.filter(
                  (f) =>
                    f.en.toLowerCase().includes(foodQuery.toLowerCase()) ||
                    f.fa.includes(foodQuery)
                ).map((food) => (
                  <div key={food.id} className="p-3 rounded-2xl bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-800">{lang === 'fa' ? food.fa : food.en}</div>
                      <div className="text-[11px] text-slate-500 ltr-nums">
                        {t.carbs}: {food.carbs}g • {t.protein}: {food.protein}g • {food.cal} kcal
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddFood(food)}
                      className="px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CHARTS TAB */}
        {activeTab === 'charts' && (
          <div className="space-y-4">
            <div className="bg-white/95 rounded-[28px] p-4 border border-white shadow-sm space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-full">
                  {[
                    { id: 'hourly', label: t.hourly },
                    { id: '7d', label: t.days7 },
                    { id: '30d', label: t.days30 },
                  ].map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setChartRange(r.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                        chartRange === r.id ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="text-xs font-extrabold text-emerald-700 ltr-nums">
                  {t.meanLine}: {chartMean} {unit}
                </div>
              </div>

              <div className="h-64 w-full ltr-nums">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{ borderRadius: '14px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.08)', fontSize: '12px' }}
                    />
                    {chartMean > 0 && (
                      <ReferenceLine y={chartMean} stroke="#10B981" strokeDasharray="4 4" strokeWidth={2} />
                    )}
                    <Bar dataKey="value" radius={[8, 8, 2, 2]}>
                      {chartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.mgdl === 0
                              ? '#E2E8F0'
                              : entry.mgdl < profile.targetMin
                              ? '#F43F5E'
                              : entry.mgdl > profile.targetMax
                              ? '#F59E0B'
                              : '#10B981'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {logs.length === 0 && (
                <button
                  onClick={() => setLogs(generate30DaySample())}
                  className="w-full py-2.5 rounded-full bg-emerald-600 text-white font-bold text-xs"
                >
                  {t.loadSample}
                </button>
              )}
            </div>

            {/* Averages Table */}
            <div className="bg-white/95 rounded-[28px] p-4 border border-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-100">
                      <th className="py-2 text-start">Date (Greg / Jalali)</th>
                      <th className="py-2 text-end">Mean ({unit})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData
                      .filter((d) => d.value > 0)
                      .slice(-10)
                      .reverse()
                      .map((row, i) => (
                        <tr key={i} className="border-b border-slate-50">
                          <td className="py-2 font-semibold text-slate-700 ltr-nums">{row.fullDate || row.label}</td>
                          <td className="py-2 text-end font-extrabold text-slate-900 ltr-nums">{row.value}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ANIMATION DEV STUDIO TAB */}
        {activeTab === 'dev' && (
          <div className="bg-white/95 rounded-[28px] p-5 border border-white shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <Code2 className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">{t.animDevTitle}</h2>
                  <p className="text-[11px] text-slate-500">{t.animDevDesc}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.slotLabel}</label>
                <select
                  value={devSlot}
                  onChange={(e) => setDevSlot(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold"
                >
                  {allSlots.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={devCustomSlotName}
                  onChange={(e) => setDevCustomSlotName(e.target.value)}
                  placeholder="New custom slot ID (optional)..."
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!devCustomSlotName.trim()) return;
                    const id = devCustomSlotName.trim().toLowerCase().replace(/\s+/g, '_');
                    setExtraSlots((p) => [...p, { id, label: `Custom: ${id}` }]);
                    setDevSlot(id);
                    setDevCustomSlotName('');
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                >
                  + Slot
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'image', label: t.uploadFile },
                  { id: 'svg', label: t.pasteSvg },
                  { id: 'url', label: t.urlInput },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => { setDevType(m.id); setDevValue(''); }}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold border ${
                      devType === m.id ? 'bg-violet-600 text-white border-violet-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {devType === 'image' && (
                <label className="flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/40 cursor-pointer text-xs font-bold text-violet-700">
                  <Upload className="w-4 h-4" />
                  <span>Select GIF / PNG / SVG file</span>
                  <input
                    type="file"
                    accept="image/*,.gif,.svg"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], setDevValue)}
                  />
                </label>
              )}

              {devType === 'svg' && (
                <textarea
                  rows={4}
                  value={devValue}
                  onChange={(e) => setDevValue(e.target.value)}
                  placeholder="<svg viewBox='0 0 100 100'>...</svg>"
                  className="w-full p-3 rounded-2xl bg-slate-900 text-emerald-300 font-mono text-xs outline-none ltr-nums"
                />
              )}

              {devType === 'url' && (
                <input
                  type="url"
                  value={devValue}
                  onChange={(e) => setDevValue(e.target.value)}
                  placeholder="https://example.com/animation.gif"
                  className="w-full px-3 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs ltr-nums"
                />
              )}

              {devValue && (
                <div className="p-3 rounded-2xl bg-slate-50 flex justify-center">
                  {devType === 'svg' ? (
                    <div className="w-28 h-28" dangerouslySetInnerHTML={{ __html: devValue }} />
                  ) : (
                    <img src={devValue} alt="preview" className="h-28 rounded-xl object-contain" />
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!devValue) return;
                    setCustomAnims((prev) => ({ ...prev, [devSlot]: { type: devType, value: devValue } }));
                  }}
                  className="flex-1 py-3 rounded-full bg-violet-600 text-white font-bold text-xs shadow-sm"
                >
                  {t.applyAsset}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomAnims((prev) => {
                      const next = { ...prev };
                      delete next[devSlot];
                      return next;
                    })
                  }
                  className="px-4 py-3 rounded-full bg-slate-100 text-slate-700 font-bold text-xs"
                >
                  {t.resetSlot}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Samsung Health Floating Glass Bottom Navigation + Quick-Log Circle */}
      <nav className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none">
        <div className="max-w-md mx-auto flex items-center justify-center gap-2.5 pointer-events-auto">
          <div className="flex-1 bg-white/80 backdrop-blur-xl border border-white shadow-[0_12px_36px_rgba(15,23,42,0.12)] rounded-full px-2 py-1.5 flex items-center justify-around">
            {[
              { id: 'home', icon: Home, label: t.navHome },
              { id: 'food', icon: Utensils, label: t.navFood },
              { id: 'charts', icon: BarChart3, label: t.navCharts },
              { id: 'dev', icon: Layers, label: t.navDev },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition ${
                    active ? 'bg-slate-900/10 text-slate-950 font-extrabold' : 'text-slate-500 font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] mt-0.5">{item.label}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setActiveTab('log')}
            className="w-14 h-14 rounded-full bg-white/90 backdrop-blur-xl border border-white shadow-[0_12px_30px_rgba(16,185,129,0.28)] flex items-center justify-center text-emerald-600 hover:scale-105 active:scale-95 transition"
            title={t.navLog}
          >
            <Plus className="w-6 h-6 stroke-[2.6]" />
          </button>
        </div>
      </nav>

      {/* Profile & Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-[30px] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">{t.settings}</h3>
              <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-full bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t.geminiKeyLabel}</label>
                <input
                  type="password"
                  value={profile.geminiKey || ''}
                  onChange={(e) => setProfile((p) => ({ ...p, geminiKey: e.target.value }))}
                  placeholder="AIza..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 ltr-nums"
                />
              </div>

              <p className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl">{t.firebaseSyncNote}</p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => { setShowSettings(false); setObStep(0); setShowOnboarding(true); }}
                  className="py-2.5 rounded-xl bg-slate-100 font-bold text-slate-800"
                >
                  {t.replayWizard}
                </button>
                <button
                  onClick={exportBackup}
                  className="py-2.5 rounded-xl bg-emerald-600 font-bold text-white"
                >
                  {t.backupJson}
                </button>
              </div>
              <button
                onClick={() => { setLogs(generate30DaySample()); setShowSettings(false); }}
                className="w-full py-2.5 rounded-xl bg-blue-50 text-blue-700 font-bold"
              >
                {t.loadSample}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
