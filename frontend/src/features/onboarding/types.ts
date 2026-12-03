export type TourId = 'advisor-dashboard' | 'advisor-guidance' | 'student-guidance' | 'profile';

export interface TourStep {
  /** Valor do atributo `data-tour` do elemento destacado. Sem target, o passo aparece centralizado. */
  target?: string;
  title: string;
  content: string;
}

export interface TourDefinition {
  id: TourId;
  title: string;
  steps: TourStep[];
}
