import { describe, it, expect } from 'vitest';
import {
  cleanModuleDisplayName,
  isNonAcademicSubjectLabel,
  resolveSubjectLabel,
} from './subjectLabels';

describe('Nettoyage des noms de modules pour bulletins et relevés APC (CFP-PAS)', () => {
  const officialSubjects = [
    { name: 'Module 20 : Pratique de l’apiculture', code: 'MOD-20' },
    { name: 'Éducation physique et sportive', code: 'GEN-EPS' },
    { name: 'Entomologie spéciale', code: 'ENTO' },
  ];

  const employees = [
    { firstName: 'Zoubeirou', lastName: 'Hachimi' },
    { firstName: 'Ousmane', lastName: 'Maïga' },
  ];

  it('supprime le lieu (Lieu: Château, Lieu: âteau, etc.) sans altérer le nom du module', () => {
    expect(cleanModuleDisplayName('EPS  Lieu: âteau')).toBe('EPS');
    expect(cleanModuleDisplayName('EPS  Lieu: Château')).toBe('EPS');
    expect(cleanModuleDisplayName('Apiculture - Château')).toBe('Apiculture');
    expect(cleanModuleDisplayName('Zootechnie (Ferme)')).toBe('Zootechnie');
  });

  it('supprime le nom du professeur rattaché au module sur les bulletins', () => {
    expect(cleanModuleDisplayName('Entomologie spéciale Zoubeirou Hachimi', employees)).toBe(
      'Entomologie spéciale'
    );
    expect(cleanModuleDisplayName('Apiculture Prof. Ousmane Maïga', employees)).toBe(
      'Apiculture'
    );
  });

  it('résout les codes importés SUB- et SUBJ- vers le module officiel propre', () => {
    const res1 = resolveSubjectLabel(
      { name: 'Module 20 : Pratique de l’apiculture  Lieu: Ferme', code: 'SUBJ-2038-3' },
      officialSubjects,
      employees
    );
    expect(res1.name).toBe('Pratique de l’apiculture');
    expect(res1.code).toBe('MOD-20');

    const res2 = resolveSubjectLabel(
      { name: 'EPS  Lieu: âteau', code: 'SUBJ-2250-3' },
      officialSubjects,
      employees
    );
    expect(res2.name).toBe('EPS');
  });

  it('détecte et exclut les jours de semaine et fragments corrompus d’emploi du temps', () => {
    expect(isNonAcademicSubjectLabel('LUNDI')).toBe(true);
    expect(isNonAcademicSubjectLabel('MARDI')).toBe(true);
    expect(isNonAcademicSubjectLabel('SAMEDI')).toBe(true);
    expect(isNonAcademicSubjectLabel('et   é')).toBe(true);
    expect(isNonAcademicSubjectLabel('Module 10 : Fertilisation des sols')).toBe(false);
    expect(isNonAcademicSubjectLabel('EPS')).toBe(false);
  });

  it('supprime le préfixe "Module N :" et "N :" pour n’afficher que le nom de la matière sur les bulletins', () => {
    expect(cleanModuleDisplayName('Module 10 : Extérieur et éthologie des animaux domestiques')).toBe(
      'Extérieur et éthologie des animaux domestiques'
    );
    expect(cleanModuleDisplayName('Module 13: Legislation et Réglémentation en milieu rural  Zoubeirou Hachimi', employees)).toBe(
      'Legislation et Réglémentation en milieu rural'
    );
    expect(cleanModuleDisplayName('18 : ELEVAGE DES BOVINS, OVINS CAPRINS ET CAMELINS')).toBe(
      'ELEVAGE DES BOVINS, OVINS CAPRINS ET CAMELINS'
    );
  });
});
