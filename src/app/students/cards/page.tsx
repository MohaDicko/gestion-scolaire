'use client';

import Image from 'next/image';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Users, AlertCircle, Loader2, ShieldCheck, Printer, QrCode, CheckSquare, Square, DownloadCloud, Download, Camera } from 'lucide-react';
import QRCode from 'qrcode';
import AppLayout from '@/components/AppLayout';

interface Student {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  photoUrl?: string;
  classroom?: { name: string };
  enrollments?: Array<{ classroom?: { name: string }; academicYear?: { name: string } }>;
  campus?: { name: string };
  parentName?: string;
}

import { generateSVGCard } from '@/lib/cardGenerator';

// ─── Composant carte visuelle (preview PVC CR80 CFP-PAS Gao) ─────────────────
function StudentCardPreview({ student, qrDataUrl, isSelected, onToggle, onPhotoUpdated, cardRef }: {
  student: Student;
  qrDataUrl: string;
  isSelected: boolean;
  onToggle: () => void;
  onPhotoUpdated: (studentId: string, photoUrl: string) => void;
  cardRef?: (el: HTMLDivElement | null) => void;
}) {
  const innerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const classroomName = student.classroom?.name || student.enrollments?.[0]?.classroom?.name || 'Non affecté';
  const academicYearName = student.enrollments?.[0]?.academicYear?.name || '2025-2026';
  const dobFormatted = student.dateOfBirth && !isNaN(new Date(student.dateOfBirth).getTime())
    ? new Date(student.dateOfBirth).toLocaleDateString('fr-FR')
    : '—';

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || '');
        const res = await fetch(`/api/students/${student.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ photoUrl: dataUrl }),
        });
        if (res.ok) {
          onPhotoUpdated(student.id, dataUrl);
        }
        setIsUploadingPhoto(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploadingPhoto(false);
    }
  };

  const downloadAsPDF = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!innerRef.current) return;
    setIsExportingPdf(true);
    try {
      const { toPng } = await import('html-to-image');
      const { default: jsPDF } = await import('jspdf');

      const dataUrl = await toPng(innerRef.current, { cacheBust: true, pixelRatio: 3 });
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [54, 85.6] });
      doc.addImage(dataUrl, 'PNG', 0, 0, 54, 85.6);

      const sanitize = (s: string) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Carte_${student.studentNumber || '00'}_${sanitize(student.lastName)}_${sanitize(student.firstName)}.pdf`;

      const pdfBlob = doc.output('blob');
      const safeBlob = new Blob([pdfBlob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(safeBlob);

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.type = 'application/pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 15000);
    } catch (err) {
      console.error('Erreur export PDF carte:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const downloadAsSVG = (e: React.MouseEvent) => {
    e.stopPropagation();
    const svgContent = generateSVGCard(student, qrDataUrl);
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Carte_Scolaire_${student.firstName}_${student.lastName}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative group">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoChange}
      />

      {/* Boutons d'actions (Photo, PDF, SVG) accessibles sur tactile et bureau */}
      <div className="absolute -top-3 -right-2 z-20 flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-300">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          disabled={isUploadingPhoto}
          className="p-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full shadow-lg hover:scale-105 flex items-center justify-center cursor-pointer transition-all"
          title="Ajouter / Changer la photo d'identité"
        >
          {isUploadingPhoto ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />}
        </button>
        <button 
          type="button"
          onClick={downloadAsPDF}
          disabled={isExportingPdf}
          className="p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full shadow-lg hover:scale-105 flex items-center justify-center cursor-pointer transition-all"
          title="Télécharger la carte en format PDF"
        >
          {isExportingPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
        </button>
        <button 
          type="button"
          onClick={downloadAsSVG}
          className="p-2.5 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full shadow-lg hover:scale-105 flex items-center justify-center cursor-pointer transition-all"
          title="Télécharger en format SVG"
        >
          <DownloadCloud size={15} />
        </button>
      </div>

      <div 
        ref={(el) => {
          innerRef.current = el;
          if (cardRef) cardRef(el);
        }}
        onClick={onToggle} 
        className={`cursor-pointer select-none group/card relative transition-all duration-300 w-full max-w-[290px] mx-auto aspect-[54/85.6] rounded-[1.35rem] p-[3px] flex flex-col ${
          isSelected 
            ? 'shadow-[0_20px_50px_rgba(4,120,87,0.28)] scale-[1.02] bg-gradient-to-br from-emerald-600 to-amber-500' 
            : 'shadow-lg hover:shadow-xl bg-slate-200 dark:bg-slate-700'
        }`}
      >
        {/* Intérieur de la carte PVC institutionnelle CFP-PAS Gao */}
        <div className="w-full h-full bg-white rounded-[1.2rem] overflow-hidden flex flex-col relative border border-slate-100">
          
          {/* Bandeau tricolore Mali */}
          <div className="flex h-1.5 shrink-0 w-full">
            <div className="flex-1 bg-[#009a44]" />
            <div className="flex-1 bg-[#fcd116]" />
            <div className="flex-1 bg-[#ce1126]" />
          </div>

          {/* En-tête institutionnel Vert Agro-Pastoral */}
          <div className="bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#065f46] px-3.5 pt-2.5 pb-3 text-white relative">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white/95 p-0.5 shrink-0 flex items-center justify-center shadow-xs overflow-hidden">
                <img src="/logos/cfppas_logo.png" alt="Logo CFP-PAS" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-black tracking-[0.06em] leading-tight uppercase truncate">
                  CFP-PAS DE GAO
                </div>
                <div className="text-[7.5px] text-amber-300 font-bold tracking-[0.09em] uppercase mt-0.5">
                  Carte d&apos;Apprenant • {academicYearName}
                </div>
              </div>
            </div>
          </div>

          {/* Zone centrale : Photo d'identité 3:4 + Identité */}
          <div className="px-4 pt-3 flex flex-col items-center text-center relative z-10">
            {/* Cadre Photo d'Identité 3:4 */}
            <div
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              title="Cliquer pour importer une photo d'identité"
              className="w-[88px] h-[106px] rounded-xl border-2 border-emerald-700/25 bg-slate-50 overflow-hidden flex flex-col items-center justify-center relative shadow-sm hover:border-emerald-600 transition-colors"
            >
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={`${student.firstName} ${student.lastName}`} className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 px-2 text-slate-400">
                  <Camera size={22} className="text-emerald-700/50" />
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                    Photo d&apos;identité
                  </span>
                </div>
              )}
            </div>

            {/* Nom & Prénom */}
            <div className="mt-2.5 w-full">
              <div className="font-extrabold text-[15px] leading-tight text-slate-900 uppercase break-words">
                {student.firstName} <span className="text-emerald-800">{student.lastName}</span>
              </div>
              <div className="mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[10px] font-bold inline-block max-w-full truncate">
                {classroomName}
              </div>
            </div>
          </div>

          {/* Pied de carte : Matricule, Date de naissance & QR Code */}
          <div className="mt-auto px-3.5 pb-3 pt-2 w-full">
            <div className="w-full h-[1px] bg-slate-200 mb-2.5" />
            <div className="flex justify-between items-end gap-2">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div>
                  <div className="text-[7.5px] text-slate-400 font-bold tracking-widest uppercase">Matricule</div>
                  <div className="font-mono text-[11.5px] font-bold text-slate-900 whitespace-nowrap">{student.studentNumber}</div>
                </div>
                <div>
                  <div className="text-[7.5px] text-slate-400 font-bold tracking-widest uppercase">Né(e) le</div>
                  <div className="text-[11px] font-bold text-slate-800 tabular-nums">{dobFormatted}</div>
                </div>
              </div>

              {/* QR Code Officiel */}
              <div className="flex flex-col items-center shrink-0">
                <div className="w-14 h-14 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs flex items-center justify-center">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="QR" className="w-full h-full object-contain" />
                  ) : (
                    <QrCode size={28} className="text-slate-300" />
                  )}
                </div>
                <span className="text-[6.5px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                  Vérifié CFP-PAS
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Checkbox status en dessous de la carte */}
      <div className="mt-3 flex items-center justify-center gap-2 text-xs font-bold transition-colors">
        {isSelected ? (
          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <CheckSquare size={15} /> Sélectionné
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-slate-400">
            <Square size={15} /> Cliquer pour sélectionner
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────
export default function StudentCardsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [qrCache, setQrCache] = useState<Record<string, string>>({});

  const handlePhotoUpdated = useCallback((studentId: string, photoUrl: string) => {
    setStudents((prev) => prev.map((s) => (s.id === studentId ? { ...s, photoUrl } : s)));
  }, []);

  const generateQRCodes = useCallback(async (studs: Student[]) => {
    const cache: Record<string, string> = {};
    await Promise.all(studs.map(async (s) => {
      const classroomName = s.classroom?.name || s.enrollments?.[0]?.classroom?.name || '';
      const payload = JSON.stringify({
        id: s.id,
        num: s.studentNumber,
        nom: `${s.firstName} ${s.lastName}`,
        classe: classroomName,
        ecole: 'CFP-PAS GAO',
      });
      cache[s.id] = await QRCode.toDataURL(payload, {
        width: 200, margin: 1,
        color: { dark: '#064e3b', light: '#ffffff' }
      });
    }));
    setQrCache(cache);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(true);
      fetch(`/api/students?search=${encodeURIComponent(searchTerm)}&pageSize=50`)
        .then(res => res.json())
        .then(data => {
          const items: Student[] = data.items || [];
          setStudents(items);
          setIsLoading(false);
          generateQRCodes(items);
        })
        .catch(() => setIsLoading(false));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm, generateQRCodes]);

  const toggleStudent = (id: string) => {
    const next = new Set(selectedStudents);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedStudents(next);
  };

  const toggleAll = () => {
    if (selectedStudents.size === students.length) setSelectedStudents(new Set());
    else setSelectedStudents(new Set(students.map(s => s.id)));
  };

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [isBatchPdf, setIsBatchPdf] = useState(false);

  const downloadSelectedPDFs = async () => {
    const toDownload = students.filter(s => selectedStudents.size === 0 || selectedStudents.has(s.id));
    if (toDownload.length === 0) return;
    setIsBatchPdf(true);
    try {
      const { toPng } = await import('html-to-image');
      const { default: jsPDF } = await import('jspdf');

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const cardW = 85;
      const cardH = 134;
      const marginX = 13;
      const marginY = 12;
      const gapX = 14;
      const gapY = 5;
      const perPage = 4;

      for (let i = 0; i < toDownload.length; i++) {
        const student = toDownload[i];
        const cardEl = cardRefs.current[student.id];
        if (!cardEl) continue;

        if (i > 0 && i % perPage === 0) {
          doc.addPage();
        }

        const pageIdx = i % perPage;
        const col = pageIdx % 2;
        const row = Math.floor(pageIdx / 2);

        const x = marginX + col * (cardW + gapX);
        const y = marginY + row * (cardH + gapY);

        const dataUrl = await toPng(cardEl, { cacheBust: true, pixelRatio: 2 });
        doc.addImage(dataUrl, 'PNG', x, y, cardW, cardH);
      }

      const pdfBlob = doc.output('blob');
      const safeBlob = new Blob([pdfBlob], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(safeBlob);

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `Cartes_Scolaires_${toDownload.length}_eleves.pdf`;
      a.type = 'application/pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 20000);
    } catch (err) {
      console.error('Erreur export lot PDF:', err);
    } finally {
      setIsBatchPdf(false);
    }
  };

  const downloadSelectedSVGs = () => {
    const toDownload = students.filter(s => selectedStudents.size === 0 || selectedStudents.has(s.id));
    toDownload.forEach((student, index) => {
      setTimeout(() => {
        const svgContent = generateSVGCard(student, qrCache[student.id]);
        const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Carte_Scolaire_${student.firstName}_${student.lastName}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, index * 200);
    });
  };

  const allSelected = students.length > 0 && selectedStudents.size === students.length;

  return (
    <AppLayout
      title="Cartes Scolaires Premium"
      subtitle="Génération et impression des badges d'identité officiels en format PDF"
      breadcrumbs={[{ label: 'Élèves', href: '/students' }, { label: 'Cartes Scolaires' }]}
    >
      <div className="max-w-7xl mx-auto py-8">
        
        {/* ── Toolbar ── */}
        <div className="bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row gap-4 items-center justify-between shadow-sm">
          {/* Search */}
          <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 flex-1 max-w-md focus-within:ring-2 focus-within:ring-indigo-500/50 transition-all shadow-inner">
            <Search size={18} className="text-zinc-400" />
            <input
              type="text"
              placeholder="Rechercher un élève..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="bg-transparent border-none outline-none text-sm w-full text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400"
            />
          </div>

          {/* Actions & Stats */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl px-4 py-2.5 border border-emerald-200 dark:border-emerald-500/20">
              <Users size={16} className="text-emerald-700 dark:text-emerald-400" />
              <span className="text-sm font-bold text-emerald-900 dark:text-emerald-300">
                {students.length} {students.length > 1 ? 'élèves' : 'élève'} <span className="opacity-40 mx-1">•</span> {selectedStudents.size} sél.
              </span>
            </div>

            <button
              onClick={toggleAll}
              className="flex items-center gap-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-sm cursor-pointer"
            >
              {allSelected ? <CheckSquare size={16} className="text-emerald-700" /> : <Square size={16} className="text-zinc-400" />}
              {allSelected ? 'Désélectionner' : 'Tout sélectionner'}
            </button>

            <button
              onClick={downloadSelectedPDFs}
              disabled={students.length === 0 || isBatchPdf}
              className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-zinc-300 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-lg shadow-emerald-700/25 cursor-pointer"
            >
              {isBatchPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
              Télécharger PDF {selectedStudents.size > 0 ? `(${selectedStudents.size})` : '(Tout)'}
            </button>

            <button
              onClick={downloadSelectedSVGs}
              disabled={students.length === 0}
              className="flex items-center gap-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-sm cursor-pointer"
            >
              <DownloadCloud size={16} /> SVG
            </button>
          </div>
        </div>

        {/* ── Info Banner ── */}
        <div className="bg-gradient-to-r from-emerald-50 to-amber-50/60 dark:from-emerald-950/30 dark:to-amber-950/20 border border-emerald-200/70 dark:border-emerald-700/30 rounded-2xl p-5 mb-8 flex items-start sm:items-center gap-4 shadow-sm">
          <div className="bg-emerald-100 dark:bg-emerald-500/20 p-2.5 rounded-xl shrink-0 shadow-inner">
            <Camera size={24} className="text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="text-sm text-emerald-950/80 dark:text-emerald-100/80 leading-relaxed font-medium">
            <strong className="text-emerald-950 dark:text-emerald-100 font-extrabold mr-1">Badge Officiel PVC CR80 (CFP-PAS Gao) :</strong> 
            Cliquez directement sur le cadre <em>Photo d&apos;identité</em> d&apos;une carte pour importer la photo de l&apos;apprenant, puis exportez en PDF ou SVG haute définition.
          </p>
        </div>

        {/* ── Grille ── */}
        <div className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200/60 dark:border-zinc-800 shadow-sm overflow-hidden">
          <div className="p-6 md:p-8 bg-zinc-50/50 dark:bg-zinc-900/20 min-h-[400px]">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
                <Loader2 size={40} className="animate-spin mb-4 text-indigo-500" />
                <p className="text-sm font-bold">Chargement des élèves...</p>
              </div>
            ) : students.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-12">
                {students.map(student => (
                  <StudentCardPreview
                    key={student.id}
                    student={student}
                    qrDataUrl={qrCache[student.id] || ''}
                    isSelected={selectedStudents.has(student.id)}
                    onToggle={() => toggleStudent(student.id)}
                    onPhotoUpdated={handlePhotoUpdated}
                    cardRef={(el) => (cardRefs.current[student.id] = el)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-400 text-center">
                <AlertCircle size={48} className="mb-4 text-zinc-300 dark:text-zinc-700" />
                <h3 className="text-lg font-bold text-zinc-700 dark:text-zinc-300 mb-1">Aucun résultat</h3>
                <p className="text-sm font-medium">Vérifiez vos filtres de recherche.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
