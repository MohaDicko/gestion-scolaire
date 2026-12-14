export interface SubjectLabelSource {
  name: string;
  code: string;
}

export interface EmployeeLabel {
  firstName: string;
  lastName: string;
}

const NON_ACADEMIC_EXACT = new Set([
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
  'pause',
  'recreation',
  'repos',
  'dejeuner',
  'et e',
]);

function normalizeLabel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Construit une regex insensible aux accents (ex: "Maïga" matche aussi "Maiga").
 */
function buildAccentInsensitivePattern(text: string): string {
  const accentGroups: Record<string, string> = {
    a: '[aàâä]',
    e: '[eéèêë]',
    i: '[iîï]',
    o: '[oôö]',
    u: '[uùûü]',
    c: '[cç]',
  };
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split('')
    .map((ch) => accentGroups[ch] || escapeRegExp(ch))
    .join('');
}

export function getModuleDedupeKey(name: string): string {
  return normalizeLabel(name);
}

/**
 * Détecte les libellés non pédagogiques issus d'imports d'emploi du temps
 * (jours de la semaine, pauses, fragments corrompus) à exclure des bulletins.
 */
export function isNonAcademicSubjectLabel(name: string): boolean {
  const norm = normalizeLabel(name);
  if (!norm) return true;
  if (NON_ACADEMIC_EXACT.has(norm)) return true;
  // Exclure les fragments très courts sans vraie signification (ex: "et é")
  const alphaOnly = norm.replace(/[^a-z0-9]/g, '');
  if (alphaOnly.length <= 2 && norm !== 'tp' && norm !== 'ea') return true;
  return false;
}

/**
 * Nettoie un libellé de module pour l'affichage sur bulletin / relevé :
 * supprime tout lieu ("Lieu: Château", "âteau", "Ferme", "Salle...")
 * et tout nom de formateur/professeur rattaché.
 */
export function cleanModuleDisplayName(
  rawName: string,
  employees: EmployeeLabel[] = [],
): string {
  let cleaned = rawName
    // Supprimer les préfixes de numérotation "Module 10 :", "Module 2:", "18 :" sur les bulletins/relevés
    .replace(/^\s*(?:module|mod\.?)\s*\d+\s*[:.\-–]+\s*/i, '')
    .replace(/^\s*\d{1,2}\s*[:\-–]+\s*/, '')
    // Supprimer "Lieu: ..." / "Lieu : ..." jusqu'à la fin
    .replace(/\s+lieu\s*:.*$/i, '')
    // Supprimer mentions explicites de lieux connus du CFP-PAS (Château / âteau tronqué, Salle, Atelier, Ferme)
    .replace(/\s*[-–(]\s*(?:ch[aâ]teau|[aâ]teau|salle\s+\w+|atelier\s*\w*|ferme\s*\w*|amphi\s*\w*)\s*\)?\s*$/i, '')
    .replace(/\s+\b(?:ch[aâ]teau|[aâ]teau)\b\s*$/i, '')
    .trim();

  for (const employee of employees) {
    const fullName = `${employee.firstName} ${employee.lastName}`.trim();
    const reversedName = `${employee.lastName} ${employee.firstName}`.trim();
    const lastName = employee.lastName.trim();
    const prefix = '(?:[-–/]|\\bprof\\.?|\\bm\\.?|\\bmme\\.?|\\bdr\\.?)?\\s*';

    if (fullName.length >= 5) {
      cleaned = cleaned
        .replace(new RegExp(`\\s*${prefix}${buildAccentInsensitivePattern(fullName)}\\s*$`, 'i'), '')
        .trim();
    }
    if (reversedName.length >= 5) {
      cleaned = cleaned
        .replace(new RegExp(`\\s*${prefix}${buildAccentInsensitivePattern(reversedName)}\\s*$`, 'i'), '')
        .trim();
    }
    if (lastName.length >= 4) {
      cleaned = cleaned
        .replace(new RegExp(`\\s+${prefix}${buildAccentInsensitivePattern(lastName)}\\s*$`, 'i'), '')
        .trim();
    }
  }

  return cleaned
    .replace(/\s+\.$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function resolveSubjectLabel(
  subject: SubjectLabelSource,
  officialSubjects: SubjectLabelSource[],
  employees: EmployeeLabel[] = [],
): SubjectLabelSource {
  const code = subject.code || '';
  const isImportedCode =
    code.startsWith('SUB-') || code.startsWith('SUBJ-');

  const cleanedName = cleanModuleDisplayName(subject.name, employees);
  const subjectLabel = normalizeLabel(cleanedName);

  if (isImportedCode) {
    const officialMatch = officialSubjects
      .filter((candidate) => {
        const candNorm = normalizeLabel(cleanModuleDisplayName(candidate.name, employees));
        return candNorm.length > 0 && subjectLabel.startsWith(candNorm);
      })
      .sort(
        (a, b) =>
          normalizeLabel(cleanModuleDisplayName(b.name, employees)).length -
          normalizeLabel(cleanModuleDisplayName(a.name, employees)).length
      )[0];

    if (officialMatch) {
      return {
        ...officialMatch,
        name: cleanModuleDisplayName(officialMatch.name, employees),
      };
    }
  }

  return { ...subject, name: cleanedName };
}
