'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { LanguageCode } from '@contracts/shared-types';

const TRANSLATIONS: Record<string, { en: string; te: string }> = {
  'app.name': { en: 'SakhiSetu', te: 'సఖిసేతు' },
  'app.subtitle': { en: 'SHG Governance & Financial Platform', te: 'స్వయం సహాయక సంఘాల డిజిటల్ వేదిక' },
  'demo.banner': {
    en: 'Independent Implementation Prototype — Synthetic Demo Dataset. Not an official Govt of Telangana / LokOS / SERP / MEPMA portal.',
    te: 'స్వతంత్ర నమూనా వేదిక — కల్పిత డెమో డేటా మాత్రమే. ఇది అధికారిక తెలంగాణ ప్రభుత్వం / LokOS / SERP / MEPMA పోర్టల్ కాదు.',
  },
  'demo.bannerCompact': {
    en: 'Demo Prototype • Masked Privacy Protected Data',
    te: 'డెమో వేదిక • గోప్యత రక్షిత నమూనా డేటా',
  },
  'nav.overview': { en: 'Overview Dashboard', te: 'సమీక్ష డాష్‌బోర్డ్' },
  'nav.geography': { en: 'Geographical Management', te: 'భౌగోళిక నిర్వహణ' },
  'nav.organizations': { en: 'Organization Management', te: 'సంస్థల నిర్వహణ' },
  'nav.shgs': { en: 'SHG Registry', te: 'ఎస్‌హెచ్‌జీ రిజిస్ట్రీ' },
  'nav.members': { en: 'Member Management', te: 'సభ్యుల నిర్వహణ' },
  'nav.meetings': { en: 'Meetings & Attendance', te: 'సమావేశాలు & హాజరు' },
  'nav.savings': { en: 'Savings & Accounting', te: 'పొదుపు & ఖాతాలు' },
  'nav.loans': { en: 'Loan Management', te: 'రుణ నిర్వహణ' },
  'nav.emi': { en: 'EMI Monitoring', te: 'ఈఎంఐ పర్యవేక్షణ' },
  'nav.payments': { en: 'Payments & Reconciliation', te: 'చెల్లింపులు & రీకన్సిలియేషన్' },
  'nav.bankLinkage': { en: 'Bank Linkage', te: 'బ్యాంక్ అనుసంధానం' },
  'nav.schemes': { en: 'Government Schemes', te: 'ప్రభుత్వ పథకాలు' },
  'nav.businesses': { en: 'SHG Business & Marketplace', te: 'వ్యాపారం & మార్కెట్‌ప్లేస్' },
  'nav.training': { en: 'Training & Certification', te: 'శిక్షణ & ధృవపత్రాలు' },
  'nav.field': { en: 'Field Staff & Operations', te: 'ఫీల్డ్ సిబ్బంది & కార్యకలాపాలు' },
  'nav.inspections': { en: 'Inspections & Audits', te: 'తనిఖీలు & ఆడిట్' },
  'nav.grievances': { en: 'Grievance Management', te: 'ఫిర్యాదుల నిర్వహణ' },
  'nav.approvals': { en: 'Approvals (Maker-Checker)', te: 'ఆమోదాలు (మేకర్-చెకర్)' },
  'nav.mis': { en: 'MIS & Analytics', te: 'ఎంఐఎస్ & విశ్లేషణ' },
  'nav.integrations': { en: 'Integrations', te: 'ఇంటిగ్రేషన్లు' },
  'nav.users': { en: 'Users & Permissions', te: 'వినియోగదారులు & అనుమతులు' },
  'nav.audit': { en: 'Audit Logs', te: 'ఆడిట్ లాగ్స్' },
  'nav.settings': { en: 'System Settings', te: 'సిస్టమ్ సెట్టింగులు' },
  'member.home': { en: 'Home', te: 'హోమ్' },
  'member.myShg': { en: 'My SHG', te: 'నా సంఘం' },
  'member.savings': { en: 'Savings', te: 'పొదుపు' },
  'member.services': { en: 'Services', te: 'సేవలు' },
  'member.loans': { en: 'Loans', te: 'రుణాలు' },
  'member.payments': { en: 'Payments', te: 'చెల్లింపులు' },
  'member.meetings': { en: 'Meetings', te: 'సమావేశాలు' },
  'member.schemes': { en: 'Schemes', te: 'పథకాలు' },
  'member.business': { en: 'Business', te: 'వ్యాపారం' },
  'member.training': { en: 'Training', te: 'శిక్షణ' },
  'member.grievances': { en: 'Grievances', te: 'ఫిర్యాదులు' },
  'member.notifications': { en: 'Notifications', te: 'సూచనలు' },
  'member.profile': { en: 'Profile', te: 'ప్రొఫైల్' },
  'member.greeting': { en: 'Namaskaram, Welcome', te: 'నమస్కారం, స్వాగతం' },
  'member.portalLabel': { en: 'Member App', te: 'సభ్యురాలి యాప్' },
  'member.savingsOverview': { en: 'Accumulated Savings', te: 'మొత్తం పొదుపు' },
  'member.verifiedBalance': { en: 'Verified Ledger Balance', te: 'ధృవీకరించబడిన నిల్వ' },
  'member.pendingBalance': { en: 'Pending Verification', te: 'ధృవీకరణ పెండింగ్' },
  'member.monthlyContribution': { en: 'Monthly Contribution', te: 'నెలవారీ పొదుపు' },
  'member.monthlyTarget': { en: 'Monthly Target', te: 'నెలవారీ లక్ష్యం' },
  'member.loanOverview': { en: 'Loan Overview', te: 'రుణ వివరాలు' },
  'member.outstandingPrincipal': { en: 'Outstanding Principal', te: 'బాకీ అసలు' },
  'member.nextEmi': { en: 'Next EMI Due', te: 'తదుపరి ఈఎంఐ' },
  'member.noEmiDue': { en: 'No EMI Due', te: 'ఈఎంఐ బాకీ లేదు' },
  'member.repaymentProgress': { en: 'Repayment Progress', te: 'రుణ చెల్లింపు పురోగతి' },
  'member.quickActions': { en: 'Quick Actions', te: 'త్వరిత సేవలు' },
  'member.viewSavings': { en: 'View Savings', te: 'పొదుపు చూడండి' },
  'member.viewLoans': { en: 'View Loans', te: 'రుణాలు చూడండి' },
  'member.viewPayments': { en: 'View Payments', te: 'చెల్లింపులు చూడండి' },
  'member.viewMeetings': { en: 'View Meetings', te: 'సమావేశాలు చూడండి' },
  'member.recentActivity': { en: 'Recent Activity', te: 'ఇటీవలి లావాదేవీలు' },
  'member.shgSummary': { en: 'My SHG Group', te: 'నా సంఘం వివరాలు' },
  'member.meetingSchedule': { en: 'Meeting Schedule', te: 'సమావేశ షెడ్యూల్' },
  'member.passbookTitle': { en: 'Digital Savings Passbook', te: 'డిజిటల్ పొదుపు పాస్‌బుక్' },
  'member.ledgerReadOnly': {
    en: 'Verified ledger entries are immutable and protected from member edits.',
    te: 'ధృవీకరించబడిన పొదుపు ఎంట్రీలు సురక్షితమైనవి మరియు మార్చబడవు.',
  },
  'member.txHistory': { en: 'Transaction History', te: 'లావాదేవీల చరిత్ర' },
  'member.txDetails': { en: 'Transaction Receipt Details', te: 'లావాదేవీ రసీదు వివరాలు' },
  'member.loansTitle': { en: 'Loans & EMI Repayment Schedule', te: 'రుణాలు & ఈఎంఐ షెడ్యూల్' },
  'member.emiSchedule': { en: 'EMI Schedule & History', te: 'ఈఎంఐ షెడ్యూల్ & చరిత్ర' },
  'member.loanApps': { en: 'Submitted Loan Applications', te: 'సమర్పించిన రుణ దరఖాస్తులు' },
  'member.profileTitle': { en: 'Member Profile & Privacy Controls', te: 'సభ్యురాలి ప్రొఫైల్ & గోప్యత' },
  'member.maskedPhone': { en: 'Phone (Masked)', te: 'ఫోన్ నంబర్ (మాస్క్ చేయబడింది)' },
  'member.maskedBank': { en: 'Linked Bank Account (Masked)', te: 'బ్యాంక్ ఖాతా (మాస్క్ చేయబడింది)' },
  'member.dpdpConsent': { en: 'DPDP Privacy Consents', te: 'డిపిడిపి గోప్యత అనుమతులు' },
  'member.languagePref': { en: 'App Language', te: 'యాప్ భాష' },
  'member.servicesTitle': { en: 'Member Services & Directory', te: 'సభ్యుల సేవలు' },
  'member.servicesDesc': {
    en: 'Access loans, digital payments, group meetings, welfare schemes, livelihoods, training, and support.',
    te: 'రుణాలు, చెల్లింపులు, సమావేశాలు, ప్రభుత్వ పథకాలు, వ్యాపారం, శిక్షణ మరియు ఫిర్యాదుల సేవలు.',
  },
  'member.installApp': { en: 'Install Member App', te: 'యాప్‌ను ఇన్‌స్టాల్ చేయండి' },
  'member.thisMonthStatus': { en: "This Month's Payment Status", te: 'ఈ నెల చెల్లింపులు' },
  'member.slogan': {
    en: 'Group Strength • Member Financial Security',
    te: 'సంఘం బలం – సభ్యురాలి ఆర్థిక భద్రత',
  },
  'member.welcomeAppDesc': {
    en: 'Your digital savings passbook, EMI schedule, payment receipts, meetings, and welfare services in one mobile app.',
    te: 'మీ డిజిటల్ పొదుపు పాస్‌బుక్, రుణ ఈఎంఐ వివరాలు, చెల్లింపు రసీదులు, సమావేశాలు మరియు ప్రభుత్వ పథకాలు ఒకే మొబైల్ యాప్‌లో.',
  },
  'field.portalLabel': { en: 'Field Officer App', te: 'ఫీల్డ్ ఆఫీసర్ యాప్' },
  'common.signIn': { en: 'Sign In', te: 'సైన్ ఇన్' },
  'common.logout': { en: 'Sign out', te: 'లాగ్ అవుట్' },
  'common.loading': { en: 'Loading data...', te: 'డేటా లోడ్ అవుతోంది...' },
  'common.save': { en: 'Save', te: 'సేవ్ చేయండి' },
  'common.submit': { en: 'Submit', te: 'సమర్పించండి' },
  'common.back': { en: 'Back', te: 'వెనుకకు' },
  'common.retry': { en: 'Retry', te: 'మళ్లీ ప్రయత్నించండి' },
  'common.viewAll': { en: 'View all', te: 'అన్నీ చూడండి' },
  'common.offline': { en: 'Offline Mode', te: 'ఆఫ్‌లైన్ మోడ్' },
  'common.online': { en: 'Online', te: 'ఆన్‌లైన్' },
  'common.offlineNotice': {
    en: 'You are offline. Viewing last cached screens only; new financial postings require internet connectivity.',
    te: 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు. కొత్త ఆర్థిక లావాదేవీలకు ఇంటర్నెట్ కనెక్షన్ అవసరం.',
  },
};

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (l: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => undefined,
  t: (k, f) => f || k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('sakhisetu_lang');
      if (saved === 'te' || saved === 'en') return saved;
    }
    return 'en';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = (next: LanguageCode) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('sakhisetu_lang', next);
    }
  };

  const t = (key: string, fallback?: string): string => {
    const entry = TRANSLATIONS[key];
    if (!entry) return fallback || key;
    return entry[lang] || entry.en;
  };

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
