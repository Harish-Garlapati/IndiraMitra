'use client';

import React, { createContext, useContext, useState } from 'react';
import type { LanguageCode } from '@sakhisetu/shared-types';

const TRANSLATIONS: Record<string, { en: string; te: string }> = {
  'app.name': { en: 'SakhiSetu', te: 'సఖిసేతు' },
  'app.subtitle': { en: 'SHG Governance & Financial Platform', te: 'స్వయం సహాయక సంఘాల డిజిటల్ వేదిక' },
  'demo.banner': {
    en: 'Independent Implementation Prototype — Synthetic Demo Dataset. Not an official Govt of Telangana / LokOS / SERP / MEPMA portal.',
    te: 'స్వతంత్ర నమూనా వేదిక — కల్పిత డెమో డేటా మాత్రమే. ఇది అధికారిక తెలంగాణ ప్రభుత్వం / LokOS / SERP / MEPMA పోర్టల్ కాదు.',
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
  'member.loans': { en: 'Loans', te: 'రుణాలు' },
  'member.payments': { en: 'Payments', te: 'చెల్లింపులు' },
  'member.meetings': { en: 'Meetings', te: 'సమావేశాలు' },
  'member.schemes': { en: 'Schemes', te: 'పథకాలు' },
  'member.business': { en: 'Business', te: 'వ్యాపారం' },
  'member.training': { en: 'Training', te: 'శిక్షణ' },
  'member.grievances': { en: 'Grievances', te: 'ఫిర్యాదులు' },
  'member.notifications': { en: 'Notifications', te: 'సూచనలు' },
  'member.profile': { en: 'Profile', te: 'ప్రొఫైల్' },
  'common.logout': { en: 'Sign out', te: 'లాగ్ అవుట్' },
  'common.loading': { en: 'Loading data...', te: 'డేటా లోడ్ అవుతోంది...' },
  'common.save': { en: 'Save', te: 'సేవ్ చేయండి' },
  'common.submit': { en: 'Submit', te: 'సమర్పించండి' },
  'common.offline': { en: 'Offline Mode', te: 'ఆఫ్‌లైన్ మోడ్' },
  'common.online': { en: 'Online Connected', te: 'ఆన్‌లైన్ కనెక్ట్ చేయబడింది' },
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
