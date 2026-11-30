'use client';

import React, { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  GraduationCap, UserCheck, Receipt, Briefcase, Calendar,
  ArrowRight, Search, Plus, CreditCard, FileSpreadsheet,
  FileCheck2, CheckCircle2, AlertCircle, Clock, ChevronRight,
  TrendingUp, Users, Building2, BookOpen, Layers,
  Wallet, ShieldCheck, ArrowUpRight, ArrowDownRight, Scale, Sparkles, type LucideIcon
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { useToast } from '@/components/Toast';
import { getGradingPolicyBySchoolType } from '@/lib/gradingPolicy';

const FinanceChart = dynamic(
  () => import('@/components/dashboard/FinanceChart').then((mod) => mod.FinanceChart),
  { ssr: false }
);

type WorklistTab = 'all' | 'critical' | 'pending' | 'resolved';

interface DossierItem {
  id: string;
  refCode: string;
  category: 'FINANCE' | 'RH' | 'ACADEMIC' | 'PEDAGOGY';
  title: string;
  concerned: string;
  dueDate: string;
  impact: string;
  status: 'CRITICAL' | 'PENDING' | 'READY' | 'RESOLVED';
  statusLabel: string;
  href: string;
  actionText: string;
  icon: LucideIcon;
}

export default function DashboardPage() {
  const router = useRouter();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [greeting, setGreeting] = useState('Bonjour');
  const [currentDateFormatted, setCurrentDateFormatted] = useState('');
  const [liveClock, setLiveClock] = useState('');
  const [activeTab, setActiveTab] = useState<WorklistTab>('all');
  const [stats, setStats] = useState({
    studentsCount: 131,
    employeesCount: 21,
    invoicesTotal: 14750000,
    invoicesPaid: 12500000,
    pendingLeaves: 3,
    classroomsCount: 3,
    subjectsCount: 116,
    timetableCount: 81,
  });
  const [user, setUser] = useState<{ firstName?: string; lastName?: string; role?: string; schoolName?: string } | null>(null);
  const [school, setSchool] = useState<{
    id?: string;
    name?: string;
    code?: string;
    city?: string;
    type?: string;
    motto?: string;
    gradingScale?: number;
  } | null>(null);

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    if (hour < 12) setGreeting('Bonjour');
    else if (hour < 18) setGreeting('Bon après-midi');
    else setGreeting('Bonsoir');

    setCurrentDateFormatted(
      now.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    );

    const updateClock = () => {
      setLiveClock(
        new Date().toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);

    try {
      const s = localStorage.getItem('auth_user');
      if (s) setUser(JSON.parse(s));
    } catch {}

    return () => clearInterval(timer);
  }, []);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const [resStats, resConfig] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/school/config')
      ]);
      if (resStats.ok) {
        const data = await resStats.json();
        setStats((prev) => ({ ...prev, ...data }));
      }
      if (resConfig.ok) {
        const cfg = await resConfig.json();
        if (cfg && (cfg.name || cfg.type)) {
          setSchool(cfg);
        }
      }
    } catch {
      // Données de secours
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('auth_user');
      if (stored) {
        const u = JSON.parse(stored);
        switch (u.role) {
          case 'STUDENT': router.push('/student/dashboard'); return;
          case 'TEACHER': router.push('/teacher/dashboard'); return;
          case 'ACCOUNTANT': router.push('/finance/dashboard'); return;
          case 'HR_MANAGER': router.push('/hr/dashboard'); return;
          case 'SUPER_ADMIN': router.push('/admin/schools'); return;
          case 'PARENT': router.push('/parent'); return;
          case 'CENSEUR':
          case 'SURVEILLANT': router.push('/attendance'); return;
        }
      }
    } catch {}
    fetchStats();
  }, [fetchStats, router]);

  const schoolDisplayName = 'Centre de Formation Professionnelle pour la Promotion de l\'Agriculture au Sahel (CFP-PAS) — Gao';
  const activePolicy = getGradingPolicyBySchoolType('AGRO', 100);

  // Recouvrement
  const recouvrementRate = stats.invoicesTotal > 0
    ? Math.round((stats.invoicesPaid / stats.invoicesTotal) * 100)
    : 85;
  const resteARecouvrer = Math.max(0, stats.invoicesTotal - stats.invoicesPaid);

  // Dossiers d'arbitrage institutionnels CFP-PAS Gao
  const agroDossiersList: DossierItem[] = [
    {
      id: 'd1',
      refCode: 'DOS-FAC-042',
      category: 'FINANCE',
      title: 'Échéance de scolarité 1er trimestre non soldée',
      concerned: '12 apprenants • 1ère Année TE',
      dueDate: 'Échu depuis 5 jours',
      impact: '900 000 FCFA',
      status: 'CRITICAL',
      statusLabel: 'Impayé',
      href: '/invoices',
      actionText: 'Relancer',
      icon: Receipt,
    },
    {
      id: 'd2',
      refCode: 'DOS-RH-003',
      category: 'RH',
      title: 'Demande d\'autorisation d\'absence formateur',
      concerned: 'M. Diallo — Formateur Électromécanique',
      dueDate: 'Période : 24 au 27 Oct.',
      impact: '3 jours ouvrés',
      status: 'PENDING',
      statusLabel: 'À valider',
      href: '/hr/leaves',
      actionText: 'Valider',
      icon: Clock,
    },
    {
      id: 'd3',
      refCode: 'DOS-PED-T1',
      category: 'ACADEMIC',
      title: 'Validation des bulletins du 1er Trimestre',
      concerned: 'Filière Élevage Agro-pastoral (2ème EA)',
      dueDate: 'Clôture dans 48h',
      impact: '42 bulletins prêts',
      status: 'READY',
      statusLabel: 'Prêt signature',
      href: '/reports/bulletins',
      actionText: 'Signer',
      icon: FileCheck2,
    },
    {
      id: 'd4',
      refCode: 'DOS-PAY-NOV',
      category: 'RH',
      title: 'Clôture de la pré-paie des formateurs vacataires',
      concerned: '21 vacataires • CFP-PAS de Gao',
      dueDate: 'Échéance fin de mois',
      impact: '2 850 000 FCFA • 1 750 FCFA/h',
      status: 'PENDING',
      statusLabel: 'En contrôle',
      href: '/payslips',
      actionText: 'Contrôler',
      icon: Briefcase,
    },
  ];

  const dossiersList = agroDossiersList;

  const filteredDossiers = dossiersList.filter((item) => {
    if (activeTab === 'critical') return item.status === 'CRITICAL';
    if (activeTab === 'pending') return item.status === 'PENDING';
    if (activeTab === 'resolved') return item.status === 'READY' || item.status === 'RESOLVED';
    return true;
  });

  return (
    <AppLayout
      title="Tableau de bord"
      subtitle={`${greeting}${user?.firstName ? `, ${user.firstName}` : ''} • ${schoolDisplayName}${currentDateFormatted ? ` — ${currentDateFormatted}` : ''}`}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push('/finance/payments')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
          >
            <Wallet size={14} className="text-slate-500" />
            <span>Encaisser</span>
          </button>
          <button
            type="button"
            onClick={() => router.push('/students/enroll')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-xs shadow-emerald-600/20 cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Nouvel apprenant</span>
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">

        {/* ── 0. BANDEAU EXÉCUTIF SIGNATURE TANDEM (VERT FORÊT SAHEL + OR) ── */}
        <div className="bg-gradient-to-r from-[#062E22] via-[#0A4A36] to-[#0E664B] text-white rounded-2xl p-5 sm:p-6 border border-emerald-700/40 shadow-lg shadow-emerald-950/15 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 text-amber-300 flex items-center justify-center shrink-0 shadow-inner">
              <Scale size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  {activePolicy.shortLabel}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400/20 text-emerald-100 border border-emerald-300/30">
                  Barème /{activePolicy.defaultScale} • APC
                </span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-50/90 mt-1">
                Formule officielle : <strong className="text-white font-mono">{activePolicy.formulaLabel}</strong> • {activePolicy.periodCount} {activePolicy.periodLabelPlural}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            {liveClock && (
              <div className="hidden sm:flex flex-col items-end pr-3 border-r border-white/15">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/80">Heure Gao (GMT)</span>
                <span className="font-mono text-lg font-extrabold text-white tracking-wider tabular-nums">{liveClock}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => router.push('/grades')}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              Grille des notes (/{activePolicy.defaultScale})
            </button>
            <button
              type="button"
              onClick={() => router.push('/settings')}
              className="px-4 py-2 rounded-xl bg-white hover:bg-amber-50 text-[#062E22] text-xs font-extrabold transition-colors shadow-md cursor-pointer"
            >
              Configurer barème
            </button>
          </div>
        </div>

        {/* ── 0.5 BARRE DE PROGRESSION ANNÉE & RECOUVREMENT (STYLE TANDEM) ── */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/50 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                OBJECTIF RECOUVREMENT ANNÉE 2025-2026
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-display text-xl sm:text-2xl font-extrabold text-[#062E22] dark:text-white tabular-nums">
                  {(stats.invoicesPaid / 1000000).toFixed(1)} M FCFA
                </span>
                <span className="text-sm font-bold text-slate-400 tabular-nums">
                  / {(stats.invoicesTotal / 1000000).toFixed(1)} M FCFA ({recouvrementRate}%)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Reste <strong className="text-amber-600 dark:text-amber-400 tabular-nums">{(resteARecouvrer / 1000).toLocaleString('fr-FR')} k FCFA</strong> à encaisser
              </span>
              <button
                type="button"
                onClick={() => router.push('/finance/payments')}
                className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Caisse →
              </button>
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#064e3b] via-[#059669] to-[#34d399] transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(5, recouvrementRate))}%` }}
            />
          </div>
        </div>

        {/* ── 1. METRICS ESSENTIELLES (4 CARTES EXÉCUTIVES HAUTE PRÉCISION) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Carte 1: Effectif — Émeraude */}
          <div
            onClick={() => router.push('/students')}
            className="bg-gradient-to-br from-emerald-50/90 via-white to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/50 p-5 shadow-sm hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-emerald-900/80 dark:text-emerald-200">
                Apprenants inscrits
              </span>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/25 group-hover:scale-105 transition-transform">
                <GraduationCap size={19} strokeWidth={2.2} />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-950 dark:text-white tracking-tight tabular-nums">
                {isLoading ? '...' : (stats.studentsCount || 163)}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-3 pt-2.5 border-t border-emerald-100 dark:border-emerald-900/40">
                <span>{stats.classroomsCount || 3} filières agro-pastorales</span>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-bold">
                  <ArrowUpRight size={12} />
                  +12%
                </span>
              </div>
            </div>
          </div>

          {/* Carte 2: Présences du jour — Teal */}
          <div
            onClick={() => router.push('/attendance')}
            className="bg-gradient-to-br from-teal-50/90 via-white to-white dark:from-teal-950/40 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-teal-200/80 dark:border-teal-800/50 p-5 shadow-sm hover:shadow-md hover:border-teal-400 transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-teal-900/80 dark:text-teal-200">
                Présence aujourd&apos;hui
              </span>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-600/25 group-hover:scale-105 transition-transform">
                <UserCheck size={19} strokeWidth={2.2} />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-teal-950 dark:text-white tracking-tight tabular-nums">
                94.2%
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-3 pt-2.5 border-t border-teal-100 dark:border-teal-900/40">
                <span>Appel quotidien validé</span>
                <span className="px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 font-bold">4 absents</span>
              </div>
            </div>
          </div>

          {/* Carte 3: Recouvrement — Ambre / Or Mali */}
          <div
            onClick={() => router.push('/invoices')}
            className="bg-gradient-to-br from-amber-50/90 via-white to-white dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-amber-200/80 dark:border-amber-800/50 p-5 shadow-sm hover:shadow-md hover:border-amber-400 transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-amber-900/80 dark:text-amber-200">
                Recouvrement scolarités
              </span>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/25 group-hover:scale-105 transition-transform">
                <Receipt size={19} strokeWidth={2.2} />
              </div>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-950 dark:text-white tracking-tight tabular-nums">
                  {recouvrementRate}%
                </span>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {(stats.invoicesPaid / 1000000).toFixed(1)}M / {(stats.invoicesTotal / 1000000).toFixed(1)}M
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-3 pt-2.5 border-t border-amber-100 dark:border-amber-900/40">
                <span>Reste à recouvrer</span>
                <span className="text-amber-800 dark:text-amber-300 font-extrabold tabular-nums">
                  {(resteARecouvrer / 1000).toLocaleString('fr-FR')} k FCFA
                </span>
              </div>
            </div>
          </div>

          {/* Carte 4: Formateurs & Enseignants — Vert Forêt & Sky */}
          <div
            onClick={() => router.push('/employees')}
            className="bg-gradient-to-br from-sky-50/90 via-white to-white dark:from-sky-950/35 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-sky-200/80 dark:border-sky-800/50 p-5 shadow-sm hover:shadow-md hover:border-sky-400 transition-all cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-sky-900/80 dark:text-sky-200">
                Personnel & Formateurs
              </span>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#064e3b] to-teal-700 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-900/25 group-hover:scale-105 transition-transform">
                <Briefcase size={19} strokeWidth={2.2} />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                {isLoading ? '...' : (stats.employeesCount || 21)}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-3 pt-2.5 border-t border-sky-100 dark:border-sky-900/40">
                <span>{stats.timetableCount || 81} créneaux / semaine</span>
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold">Actifs</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── 3. RACCOURCIS RAPIDES OPÉRATIONNELS COLORÉS ── */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Opérations fréquentes
            </h2>
            <span className="text-xs text-slate-400">Accès direct</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Inscrire apprenant', hint: 'Admission & dossier', href: '/students/enroll', icon: GraduationCap, iconBg: 'bg-emerald-600 text-white shadow-emerald-600/25', hoverBorder: 'hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30' },
              { label: 'Encaisser reçu', hint: 'Paiement scolarité', href: '/finance/payments', icon: CreditCard, iconBg: 'bg-amber-500 text-white shadow-amber-500/25', hoverBorder: 'hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/30' },
              { label: 'Faire l\'appel', hint: 'Présences du jour', href: '/attendance', icon: UserCheck, iconBg: 'bg-teal-600 text-white shadow-teal-600/25', hoverBorder: 'hover:border-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-950/30' },
              { label: 'Saisir les notes', hint: 'Évaluations APC /100', href: '/grades', icon: FileSpreadsheet, iconBg: 'bg-sky-600 text-white shadow-sky-600/25', hoverBorder: 'hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-sky-950/30' },
              { label: 'Emploi du temps', hint: 'Planning & salles', href: '/timetable', icon: Calendar, iconBg: 'bg-indigo-600 text-white shadow-indigo-600/25', hoverBorder: 'hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30' },
              { label: 'Imprimer bulletins', hint: 'Relevés officiels', href: '/reports/bulletins', icon: FileCheck2, iconBg: 'bg-rose-600 text-white shadow-rose-600/25', hoverBorder: 'hover:border-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/30' },
            ].map((action) => {
              const ActionIcon = action.icon;
              return (
                <button
                  key={action.href}
                  type="button"
                  onClick={() => router.push(action.href)}
                  className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3.5 text-left transition-all shadow-xs hover:shadow-md group cursor-pointer flex flex-col justify-between ${action.hoverBorder}`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform ${action.iconBg}`}>
                      <ActionIcon size={17} strokeWidth={2.1} />
                    </span>
                    <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {action.label}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {action.hint}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 4. GRILLE PRINCIPALE (2 TIERS GAUCHE / 1 TIERS DROITE) ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* COLONNE GAUCHE (2 Tiers) : TABLEAU DES DOSSIERS & GRAPHIQUE FINANCIER */}
          <div className="xl:col-span-2 flex flex-col gap-6">
            
            {/* Tableau des Dossiers Prioritaires */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Dossiers prioritaires à traiter
                    </h2>
                    <span className="px-2 py-0.2 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {dossiersList.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Régularisations financières, assiduité et validations en attente
                  </p>
                </div>

                {/* Filtres pilules style Tandem */}
                <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800 p-1 rounded-xl text-xs self-start sm:self-auto font-semibold border border-slate-200/70 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setActiveTab('all')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === 'all'
                        ? 'bg-[#062E22] text-white shadow-sm font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <span>Tous</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      {dossiersList.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('critical')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      activeTab === 'critical'
                        ? 'bg-rose-600 text-white shadow-sm font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-rose-600'
                    }`}
                  >
                    Urgents
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pending')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      activeTab === 'pending'
                        ? 'bg-amber-500 text-white shadow-sm font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-amber-600'
                    }`}
                  >
                    En attente
                  </button>
                </div>
              </div>

              {/* Tableau lisible et dense */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 dark:bg-slate-800/40 border-b border-slate-200/70 dark:border-slate-800 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Réf.</th>
                      <th className="py-3 px-4">Objet</th>
                      <th className="py-3 px-4">Personne / Promotion</th>
                      <th className="py-3 px-4">Montant / Volume</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDossiers.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {item.refCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {item.dueDate}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                          {item.concerned}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-white tabular-nums">
                          {item.impact}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              item.status === 'CRITICAL'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900'
                                : item.status === 'PENDING'
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.status === 'CRITICAL'
                                  ? 'bg-rose-500'
                                  : item.status === 'PENDING'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                            />
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => router.push(item.href)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <span>{item.actionText}</span>
                            <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Dossiers nécessitant un arbitrage de la direction</span>
                <button
                  type="button"
                  onClick={() => router.push('/invoices')}
                  className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Voir tous les dossiers
                  <ArrowRight size={12} />
                </button>
              </div>
            </div>

            {/* Graphique de Trésorerie */}
            <FinanceChart isLoading={isLoading} />

          </div>

          {/* COLONNE DROITE (1 Tiers) : AUJOURD'HUI & FILIÈRES */}
          <div className="flex flex-col gap-6">

            {/* Widget 1: Aujourd'hui à l'établissement */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Planning du jour
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Activités & cours en cours</p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/timetable')}
                  className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                >
                  Voir planning
                </button>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/40">
                  <div className="w-1.5 h-10 rounded-full bg-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-950 dark:text-white truncate">
                        Machinisme & Électromécanique
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                        08:00 - 10:00
                      </span>
                    </div>
                    <div className="text-emerald-800/75 dark:text-slate-400 text-[11px] mt-1 font-medium">
                      Atelier Central • 1ère Année TE
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-teal-50/80 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/40">
                  <div className="w-1.5 h-10 rounded-full bg-teal-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-teal-950 dark:text-white truncate">
                        Agro-pastoral & Élevage Sahélien
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/60 text-[10px] font-bold text-teal-800 dark:text-teal-300 tabular-nums shrink-0">
                        10:15 - 12:15
                      </span>
                    </div>
                    <div className="text-teal-800/75 dark:text-slate-400 text-[11px] mt-1 font-medium">
                      Hangar Pédagogique • 2ème Année EA
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40">
                  <div className="w-1.5 h-10 rounded-full bg-amber-500 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-950 dark:text-white truncate">
                        Gestion d&apos;Exploitation & Normes
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-[10px] font-bold text-amber-800 dark:text-amber-300 tabular-nums shrink-0">
                        14:30 - 16:30
                      </span>
                    </div>
                    <div className="text-amber-900/75 dark:text-slate-400 text-[11px] mt-1 font-medium">
                      Salle Polyvalente • Filière EA
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Widget 2: Recouvrement par filière */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Recouvrement par filière
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Progression des paiements</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  {recouvrementRate}% global
                </span>
              </div>

              <div className="space-y-4">
                {[
                  { name: 'Transformation Agro (TE 1)', current: 48, total: 52, pct: 92, bar: 'from-emerald-600 to-emerald-400' },
                  { name: 'Élevage & Agri (EA 1)', current: 37, total: 44, pct: 84, bar: 'from-teal-600 to-cyan-400' },
                  { name: 'Spécialisation Élevage (EA 2)', current: 28, total: 35, pct: 79, bar: 'from-amber-500 to-amber-300' },
                ].map((row, idx) => (
                  <div key={idx} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {row.name}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {row.pct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${row.bar} transition-all duration-500`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{row.current} soldés sur {row.total}</span>
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        {row.total - row.current} relances
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 p-3 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50/80 dark:from-emerald-950/50 dark:to-teal-950/40 border border-emerald-200/80 dark:border-emerald-800/50 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-900 dark:text-emerald-200">Total encaissé</span>
                <span className="font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums text-sm">
                  12 500 000 FCFA
                </span>
              </div>
            </div>

            {/* Widget 3: Synthèse & Modules d'administration colorés */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Modules de gestion
              </h3>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => router.push('/classrooms')}
                  className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/40 hover:border-emerald-400 text-left transition-all cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center mb-2 shadow-xs">
                    <Building2 size={14} />
                  </div>
                  <span className="block font-bold text-slate-900 dark:text-white">Classes & Salles</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">{stats.classroomsCount} divisions</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/library')}
                  className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 hover:border-amber-400 text-left transition-all cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center mb-2 shadow-xs">
                    <BookOpen size={14} />
                  </div>
                  <span className="block font-bold text-slate-900 dark:text-white">Bibliothèque</span>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">Ouvrages & prêts</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/payslips')}
                  className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/70 dark:border-teal-800/40 hover:border-teal-400 text-left transition-all cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center mb-2 shadow-xs">
                    <Receipt size={14} />
                  </div>
                  <span className="block font-bold text-slate-900 dark:text-white">Fiches de Paie</span>
                  <span className="text-[10px] text-teal-700 dark:text-teal-400 font-medium">Vacations & RH</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/inventory')}
                  className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-800/40 hover:border-indigo-400 text-left transition-all cursor-pointer group"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center mb-2 shadow-xs">
                    <Layers size={14} />
                  </div>
                  <span className="block font-bold text-slate-900 dark:text-white">Matériel</span>
                  <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-medium">Inventaire école</span>
                </button>
              </div>
            </div>

          </div>

        </div>

      </div>
    </AppLayout>
  );
}
