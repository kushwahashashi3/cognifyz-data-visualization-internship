import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ChartKind, CustomChartConfig, DatasetBundle } from '../types/internship';
import { ChartRenderer } from './Charts';

interface CustomExplorerProps {
  dataset: DatasetBundle;
  customCharts: CustomChartConfig[];
  onAddCustomChart: (config: CustomChartConfig) => void;
  onRemoveCustomChart: (id: string) => void;
}

export const CustomExplorer: React.FC<CustomExplorerProps> = ({
  dataset,
  customCharts,
  onAddCustomChart,
  onRemoveCustomChart,
}) => {
  const categoricalCols = dataset.columns.filter((c) => c.type === 'categorical');
  const numericCols = dataset.columns.filter((c) => c.type === 'numeric');

  const [chartKind, setChartKind] = useState<ChartKind>('bar');
  const [xField, setXField] = useState<string>(categoricalCols[0]?.name ?? dataset.columns[0]?.name ?? '');
  const [yField, setYField] = useState<string>(numericCols[0]?.name ?? '');
  const [groupField, setGroupField] = useState<string>(categoricalCols[1]?.name ?? categoricalCols[0]?.name ?? '');
  const [aggregation, setAggregation] = useState<'count' | 'avg' | 'sum'>('count');
  const [title, setTitle] = useState<string>('Custom Metric Exploration');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    const firstCat = categoricalCols[0]?.name ?? dataset.columns[0]?.name ?? '';
    const firstNum = numericCols[0]?.name ?? '';
    const secondCat = categoricalCols[1]?.name ?? firstCat;
    setXField(firstCat);
    setYField(firstNum);
    setGroupField(secondCat);
  }, [dataset.id]);

  const handleAddToPack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!xField) return;
    onAddCustomChart({
      id: `${Date.now()}`,
      title: title.trim() || `${xField} Visualization`,
      chartKind,
      xField,
      yField,
      groupField,
      aggregation,
      notes: notes.trim() || `Generated from ${dataset.name} (${dataset.rows.length} rows).`,
    });
    setNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Panel */}
        <form
          onSubmit={handleAddToPack}
          className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">Chart Builder</h2>
            <p className="mt-1 text-xs text-slate-500">
              Configure dimensions on {dataset.name} and append extra views to your ZIP submission.
            </p>
          </div>

          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Chart Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                placeholder="e.g., Monitoring Frequency by Expected Return"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Chart Type</span>
              <select
                value={chartKind}
                onChange={(e) => {
                  const next = e.target.value as ChartKind;
                  setChartKind(next);
                  if (next === 'histogram' || next === 'scatter') {
                    setXField(numericCols[0]?.name ?? dataset.columns[0]?.name ?? '');
                  }
                }}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="bar">Vertical Bar Chart</option>
                <option value="horizontal-bar">Horizontal Ranked Bar</option>
                <option value="donut">Proportional Donut</option>
                <option value="histogram">Numeric Histogram</option>
                <option value="scatter">2D Scatter Correlation</option>
                <option value="matrix">Cross-Tab Heat Matrix</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                {chartKind === 'scatter' || chartKind === 'histogram' ? 'Primary Numeric Field (X)' : 'Category / Dimension (X)'}
              </span>
              <select
                value={xField}
                onChange={(e) => setXField(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {dataset.columns.map((col) => (
                  <option key={col.name} value={col.name}>
                    {col.name} ({col.type})
                  </option>
                ))}
              </select>
            </label>

            {(chartKind === 'bar' || chartKind === 'horizontal-bar') && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Aggregation</span>
                  <select
                    value={aggregation}
                    onChange={(e) => setAggregation(e.target.value as 'count' | 'avg' | 'sum')}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="count">Row Count</option>
                    <option value="avg">Average</option>
                    <option value="sum">Sum</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Metric (Y)</span>
                  <select
                    value={yField}
                    disabled={aggregation === 'count'}
                    onChange={(e) => setYField(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-600 focus:outline-none"
                  >
                    {numericCols.map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {chartKind === 'scatter' && (
              <>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Numeric Field (Y)</span>
                  <select
                    value={yField}
                    onChange={(e) => setYField(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {numericCols.map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Color Segment</span>
                  <select
                    value={groupField}
                    onChange={(e) => setGroupField(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {categoricalCols.map((col) => (
                      <option key={col.name} value={col.name}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {chartKind === 'matrix' && (
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Column Dimension</span>
                <select
                  value={groupField}
                  onChange={(e) => setGroupField(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {categoricalCols.map((col) => (
                    <option key={col.name} value={col.name}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Observation Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                placeholder="Summarize what this custom chart reveals..."
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Save Chart to Submission Pack
          </button>
        </form>

        {/* Live Preview */}
        <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
            <div>
              <div className="text-xs text-slate-500">Live Preview · {dataset.name}</div>
              <h3 className="mt-0.5 text-lg font-semibold text-slate-900">
                {title || `${xField} Visualization`}
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              n = {dataset.rows.length}
            </span>
          </div>

          <ChartRenderer
            svgId="viz-svg-explorer-preview"
            rows={dataset.rows}
            chartKind={chartKind}
            xField={xField}
            yField={yField}
            groupField={groupField}
            aggregation={aggregation}
            height={340}
          />
        </div>
      </div>

      {/* Saved Custom Charts */}
      {customCharts.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            Saved Custom Charts Included in ZIP ({customCharts.length})
          </h3>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {customCharts.map((cfg) => (
              <div key={cfg.id} className="rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                  <div>
                    <div className="text-xs text-slate-500 capitalize">
                      {cfg.chartKind.replace('-', ' ')} · {cfg.xField}
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{cfg.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomChart(cfg.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
                <div className="p-4">
                  <ChartRenderer
                    svgId={`viz-svg-custom-${cfg.id}`}
                    rows={dataset.rows}
                    chartKind={cfg.chartKind}
                    xField={cfg.xField}
                    yField={cfg.yField}
                    groupField={cfg.groupField}
                    aggregation={cfg.aggregation}
                  />
                </div>
                <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600 rounded-b-lg">
                  {cfg.notes}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
