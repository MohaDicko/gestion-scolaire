'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail, Lock, Eye, EyeOff, Loader2,
  ArrowUpRight, ShieldCheck, CheckCircle2, AlertCircle,
  Landmark, Phone, Sun, Moon, BookOpen, BarChart3, Users
} from 'lucide-react';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setMounted(true);
    const dark = document.documentElement.classList.contains('dark');
    setIsDark(dark);

    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    if (token) {
      router.replace('/dashboard');
    }
  }, [router]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Identifiant ou mot de passe incorrect.');
      }

      localStorage.setItem('auth_token', data.accessToken);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
      if (data.user?.gradingPolicy) {
        localStorage.setItem('school_grading_policy', JSON.stringify(data.user.gradingPolicy));
      }
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue lors de la connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (accEmail: string, accPwd: string) => {
    setEmail(accEmail);
    setPassword(accPwd);
    setError('');
  };

  if (!mounted) return null;

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden bg-[#02120c] text-white font-sans selection:bg-emerald-600 selection:text-white">

      {/* ── ARRIÈRE-PLAN UNIFIÉ : PHOTO ÉDITORIALE SAHEL & DÉGRADÉ CINÉMATIQUE ── */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/cfppas-login-bg.jpg"
          alt="Agriculture et Campus Agro-Pastoral du CFP-PAS de Gao au Sahel"
          className="w-full h-full object-cover object-center scale-105 filter contrast-105 brightness-90 transition-transform duration-1000 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#02120c]/88 via-[#031f15]/74 to-[#052e1e]/80" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.18),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(245,158,11,0.16),transparent_60%)]" />
      </div>

      {/* ── LISERÉ SUPÉRIEUR INSTITUTIONNEL SIGNATURE TANDEM (4 COULEURS SAHEL) ── */}
      <div className="relative z-20 h-1.5 w-full bg-gradient-to-r from-[#064e3b] via-[#059669] via-[#10b981] to-[#d97706]" />

      {/* ── BARRE SUPÉRIEURE GLASSMORPHIC ── */}
      <header className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-slate-100 shadow-sm">
            <Landmark className="w-4 h-4 text-emerald-400" />
            <span>République du Mali • CFP-PAS de Gao</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallPrompt variant="pill" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Basculer le mode Clair / Sombre"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white backdrop-blur-md transition-colors cursor-pointer shadow-sm"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Clair</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                <span>Sombre</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── CORPS PRINCIPAL UNIFIÉ : COMPOSITION FLUIDE 12 COLONNES ── */}
      <main className="relative z-20 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

        {/* Côté Gauche (7 colonnes) : Message Fondateur & Piliers CFP-PAS */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-600/25 border border-emerald-400/40 text-emerald-200 text-xs font-semibold tracking-wide backdrop-blur-md shadow-xs">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>Portail Officiel • Régime APC /100</span>
          </div>

          <div className="w-12 h-1 bg-amber-400 rounded-full mx-auto lg:mx-0" />

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.12]">
            Former les bâtisseurs <br />
            <span className="text-amber-300">
              de l&apos;agriculture au Sahel.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-200 font-normal leading-relaxed max-w-xl mx-auto lg:mx-0">
            L&apos;espace numérique unifié du <strong className="text-white">Centre de Formation Professionnelle pour la Promotion de l&apos;Agriculture au Sahel (CFP-PAS)</strong> à Gao : suivi des 163 apprenants, évaluation APC sur 100, émargement vacataires et comptabilité SYSCOHADA.
          </p>

          {/* Badges de confiance */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 text-xs text-slate-200">
            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>100% Traçabilité APC</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>Quittances WhatsApp (+223)</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              <span>Mode Hors-Ligne Gao</span>
            </div>
          </div>

          {/* 3 Cartes Piliers en Glassmorphism Doux */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="bg-[#042117]/65 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-lg flex flex-col justify-between transition-all hover:bg-[#042117]/85 hover:border-emerald-400/35 text-left">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center mb-3 shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">122 Modules APC</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Agro-pastoral, Élevage, BT & EA</div>
              </div>
            </div>

            <div className="bg-[#042117]/65 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-lg flex flex-col justify-between transition-all hover:bg-[#042117]/85 hover:border-emerald-400/35 text-left">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-400/30 flex items-center justify-center mb-3 shadow-sm">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">163 Apprenants</div>
                <div className="text-[11px] text-slate-300 mt-0.5">21 Formateurs • Grille 6j/7</div>
              </div>
            </div>

            <div className="bg-[#042117]/65 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-lg flex flex-col justify-between transition-all hover:bg-[#042117]/85 hover:border-amber-400/35 text-left">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/35 flex items-center justify-center mb-3 shadow-sm">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-sm text-white">SYSCOHADA &amp; Paie</div>
                <div className="text-[11px] text-slate-300 mt-0.5">Comptabilité &amp; Émargement</div>
              </div>
            </div>
          </div>
        </div>

        {/* Côté Droit (5 colonnes) : Carte de Connexion Flottante Tandem */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          <div className="relative overflow-hidden bg-white/95 dark:bg-[#071D15]/95 backdrop-blur-2xl rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.40)] border border-white/30 dark:border-emerald-900/60 p-6 sm:p-8 text-[#051638] dark:text-slate-100">
            {/* Ruban géométrique d'angle signature Tandem (Ambre / Émeraude) */}
            <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rotate-45 bg-gradient-to-br from-amber-400 to-amber-500 opacity-90 shadow-md" />
            <div aria-hidden="true" className="pointer-events-none absolute top-0 right-10 w-10 h-10 -rotate-45 bg-emerald-600/15" />

            {/* Logo officiel CFP-PAS centré sur la carte */}
            <div className="text-center pb-4 border-b border-slate-100 dark:border-emerald-900/50">
              <div className="w-16 h-16 rounded-full bg-white p-0.5 shadow-md ring-2 ring-emerald-500/30 mx-auto mb-3 overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/cfppas_logo.png"
                  alt="Logo officiel CFP-PAS Gao"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#051638] dark:text-white tracking-tight">
                Espace Numérique CFP-PAS
              </h2>
              <p className="text-xs text-[#5A7088] dark:text-slate-400 mt-1 max-w-xs mx-auto">
                Identifiez-vous avec votre adresse professionnelle pour accéder à votre portail.
              </p>
            </div>

            {/* Formulaire de Connexion */}
            <div className="pt-5 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#051638] dark:text-slate-200 mb-1.5">
                    Adresse e-mail professionnelle (Login)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5A7088] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@cfppas-gao.ml"
                      className="w-full text-sm pl-10 pr-3 py-2.5 bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-300 dark:border-emerald-900/60 rounded-xl text-[#051638] dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="block text-xs font-semibold text-[#051638] dark:text-slate-200">
                      Mot de passe
                    </label>
                    <a href="mailto:cfppasgao98@gmail.com" className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline font-medium">
                      Aide connexion ?
                    </a>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5A7088] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full text-sm pl-10 pr-10 py-2.5 bg-[#F8FAFC] dark:bg-slate-900/70 border border-slate-300 dark:border-emerald-900/60 rounded-xl text-[#051638] dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    id="remember-me"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded bg-slate-100 border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <label htmlFor="remember-me" className="text-xs text-[#5A7088] dark:text-slate-400 cursor-pointer">
                    Mémoriser la session sur cet appareil
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#047857] hover:to-[#064e3b] active:scale-[0.99] text-white font-semibold text-sm rounded-xl shadow-md shadow-emerald-700/20 transition-all flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Connexion en cours...</span>
                    </>
                  ) : (
                    <>
                      <span>Se connecter à mon portail</span>
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </>
                  )}
                </button>
              </form>

              {/* Profils rapides */}
              <div className="pt-4 border-t border-slate-100 dark:border-emerald-900/50">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A7088] dark:text-slate-400 mb-2">
                  Accès rapides configurés :
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('admin@cfppas-gao.ml', 'CfpPasGao2026!')}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/60 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-emerald-900/50 rounded-lg text-[#051638] dark:text-slate-200 text-left transition flex items-center justify-between group cursor-pointer"
                  >
                    <span className="font-medium">Directeur</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('compta@cfppas-gao.ml', 'Demo2026!')}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/60 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-emerald-900/50 rounded-lg text-[#051638] dark:text-slate-200 text-left transition flex items-center justify-between group cursor-pointer"
                  >
                    <span className="font-medium">Comptabilité</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('prof@cfppas-gao.ml', 'Demo2026!')}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/60 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-emerald-900/50 rounded-lg text-[#051638] dark:text-slate-200 text-left transition flex items-center justify-between group cursor-pointer"
                  >
                    <span className="font-medium">Formateur</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('superadmin@schoolerp.com', 'SuperAdminMali2026!')}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900/60 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-emerald-900/50 rounded-lg text-[#051638] dark:text-slate-200 text-left transition flex items-center justify-between group cursor-pointer"
                  >
                    <span className="font-medium">Super Admin</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">→</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Note de sécurité dans la carte */}
            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-emerald-900/50 text-center text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>CFP-PAS Gao • Cloisonnement RBAC & Chiffrement JWT</span>
            </div>
          </div>
        </div>
      </main>

      {/* ── PIED DE PAGE OFFICIEL DISCRET ── */}
      <footer className="relative z-20 py-3.5 px-6 text-center text-xs text-slate-300/80 border-t border-white/5 bg-[#02120c]/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CFP-PAS de Gao — Excellence Agro-Pastorale au Sahel © 2026</span>
          <span className="flex items-center gap-2 text-slate-300">
            <span>B.P. 226, Quartier Château</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <Phone className="w-3 h-3" /> +223 21 82 07 62
            </span>
          </span>
        </div>
      </footer>
    </div>
  );
}
