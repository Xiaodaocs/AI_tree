import type {
  Architecture,
  CoreTech,
  Country,
  OpenSource,
  Trunk,
} from './event';

export interface FilterState {
  trunks: Trunk[];
  openSources: OpenSource[];
  countries: Country[];
  architectures: Architecture[];
  coreTechs: CoreTech[];
}

export type FilterDimension = keyof FilterState;

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  color?: string;
  emoji?: string;
}

export interface FilterOptions {
  trunk: FilterOption<Trunk>[];
  open_source: FilterOption<OpenSource>[];
  country: FilterOption<Country>[];
  architecture: FilterOption<Architecture>[];
  core_techs: FilterOption<CoreTech>[];
}

export const EMPTY_FILTERS: FilterState = {
  trunks: [],
  openSources: [],
  countries: [],
  architectures: [],
  coreTechs: [],
};
