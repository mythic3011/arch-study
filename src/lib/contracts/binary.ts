export interface BitRangeContract {
  readonly start: number;
  readonly end: number;
  readonly className: string;
}

export interface BitLegendContract {
  readonly className: string;
  readonly label: string;
}

export interface BitFieldContract {
  readonly bits: string;
  readonly ranges: readonly BitRangeContract[];
  readonly legends: readonly BitLegendContract[];
}
