export type TourId = 'advisor-dashboard' | 'advisor-guidance' | 'student-guidance' | 'profile';

export interface TourStep {
  target?: string;
  title: string;
  content: string;
}

export interface TourDefinition {
  id: TourId;
  title: string;
  steps: TourStep[];
}
