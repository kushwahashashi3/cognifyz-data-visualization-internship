export type DatasetId = 'investment' | 'restaurant' | 'custom';

export type DataRow = Record<string, string | number>;

export type ColumnType = 'numeric' | 'categorical';

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  nonNullCount: number;
  missingCount: number;
  uniqueCount: number;
  sampleValues: Array<string | number>;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  topValue?: string;
  topCount?: number;
}

export interface DatasetBundle {
  id: DatasetId;
  name: string;
  sourceLabel: string;
  description: string;
  rows: DataRow[];
  columns: ColumnProfile[];
  rawCsv: string;
}

export type TaskLevel = 'Level 1' | 'Level 2' | 'Level 3';

export type ChartKind = 'bar' | 'horizontal-bar' | 'donut' | 'histogram' | 'scatter' | 'matrix';

export interface TaskDefinition {
  id: string;
  level: TaskLevel;
  taskNumber: string;
  title: string;
  objective: string;
  deliverables: string[];
  chartKind: ChartKind;
  xField: string;
  yField?: string;
  groupField?: string;
  aggregation?: 'count' | 'avg' | 'sum';
  defaultInsight: string;
}

export interface CustomChartConfig {
  id: string;
  title: string;
  chartKind: ChartKind;
  xField: string;
  yField: string;
  groupField: string;
  aggregation: 'count' | 'avg' | 'sum';
  notes: string;
}
