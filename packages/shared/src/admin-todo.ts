/** `GET /admin/todo` : ce qui attend l'équipe. */
export type AdminTodo = {
  /** Statuts en brouillon, à relire avant publication. */
  draftStatuses: number;
  /** Annonces programmées, pas encore parues. */
  plannedAnnouncements: number;
};
