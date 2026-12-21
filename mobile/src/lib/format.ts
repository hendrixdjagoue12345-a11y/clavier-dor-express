// Date au format français, ou un tiret si elle est absente ou invalide
export function formaterDate(valeur: string | null | undefined): string {
  if (!valeur) {
    return '—';
  }

  const date = new Date(valeur);

  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('fr-FR');
}

export function libelleStatut(statut: 'en_cours' | 'terminee'): string {
  return statut === 'terminee' ? 'Terminée' : 'En cours';
}
