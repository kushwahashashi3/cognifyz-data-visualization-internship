import React, { useMemo, useRef, useState } from 'react';
import { Check, Download, RotateCcw, Upload } from 'lucide-react';
import { DatasetBundle, DatasetId, TaskDefinition, TaskLevel } from '../types/internship';
import { ChartRenderer } from './Charts';

interface TaskWorkbenchProps {
  dataset: DatasetBundle;
  activeDatasetId: DatasetId;
  hasCustomDataset: boolean;
  onSelectDataset: (id: DatasetId) => void;
  onUploadCsv: (file: File) => void;
  tasks: TaskDefinition[];
  insights: Record<string, string>;
  onUpdateInsight: (taskId: string, text: string) => void;
  completedMap: Record<string, boolean>;
  onToggleComplete: (taskId: string) => void;
}

export const TaskWorkbench: React.FC<TaskWorkbenchProps> = ({
  dataset,
  activeDatasetId,
  hasCustomDataset,
  onSelectDataset,
  onUploadCsv,
  tasks,
  insights,
  onUpdateInsight,
  completedMap,
  onToggleComplete,
}) => {
  const [levelFilter, setLevelFilter] = useState<'All' | TaskLevel>('All');
  const [segmentValue, setSegmentValue] = useState<string>('All');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const primarySegmentColumn = useMemo(() => {
    const preferred =
      dataset.id === 'investment'
        ? 'gender'
        : dataset.id === 'restaurant'
        ? 'City'
        : dataset.columns.find((c) => c.type === 'categorical' && c.uniqueCount <= 10)?.name;
    return preferred || '';
  }, [dataset]);

  const segmentOptions = useMemo(() => {
    if (!primarySegmentColumn) return [];
    const values = new Set<string>();
    dataset.rows.forEach((r) => {
      const v = r[primarySegmentColumn];
      if (v !== undefined && v !== '') values.add(String(v));
    });
    return Array.from(values).slice(0, 10);
  }, [dataset, primarySegmentColumn]);

  const filteredRows = useMemo(() => {
    if (!primarySegmentColumn || segmentValue === 'All') return dataset.rows;
    return dataset.rows.filter((r) => String(r[primarySegmentColumn]) === segmentValue);
  }, [dataset.rows, primarySegmentColumn, segmentValue]);

  const visibleTasks = useMemo(() => {
    if (levelFilter === 'All') return tasks;
    return tasks.filter((t) => t.level === levelFilter);
  }, [tasks, levelFilter]);

  const completedCount = tasks.filter((t) => completedMap[t.id]).length;
  const missingTotal = dataset.columns.reduce((acc, c) => acc + c.missingCount, 0);

  const handleDownloadSvg = (task: TaskDefinition) => {
    const svgEl = document.getElementById(`viz-svg-${task.id}`);
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${task.level.replace(/\s+/g, '_')}_${task.taskNumber.replace(/\s+/g, '_')}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Active Records</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {filteredRows.length}
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              / {dataset.rows.length} rows
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Dataset Schema</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {dataset.columns.length}
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              cols · {missingTotal} missing
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Tasks Completed</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {completedCount}
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              / {tasks.length} deliverables
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-medium text-amber-700">Submission Deadline</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            01/12/2026
            <span className="ml-1.5 text-xs font-normal text-amber-700">5 days left</span>
          </div>
        </div>
      </div>

      {/* Workspace Toolbar */}
      <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setSegmentValue('All');
                onSelectDataset('investment');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeDatasetId === 'investment'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Investment Survey
            </button>
            <button
              type="button"
              onClick={() => {
                setSegmentValue('All');
                onSelectDataset('restaurant');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeDatasetId === 'restaurant'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Restaurant Analytics
            </button>
            {hasCustomDataset && (
              <button
                type="button"
                onClick={() => {
                  setSegmentValue('All');
                  onSelectDataset('custom');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeDatasetId === 'custom'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Uploaded CSV
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setSegmentValue('All');
                onUploadCsv(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Task CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {primarySegmentColumn && segmentOptions.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span className="whitespace-nowrap">Slice by {primarySegmentColumn}:</span>
              <select
                value={segmentValue}
                onChange={(e) => setSegmentValue(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value="All">All ({dataset.rows.length})</option>
                {segmentOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['All', 'Level 1', 'Level 2', 'Level 3'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  levelFilter === lvl
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'All' ? 'All Levels' : lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task Charts Grid */}
      {visibleTasks.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No tasks match the selected level filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {visibleTasks.map((task) => {
            const isCompleted = Boolean(completedMap[task.id]);
            const currentInsight = insights[task.id] ?? task.defaultInsight;

            return (
              <article
                key={task.id}
                className="flex flex-col rounded-lg border border-slate-200 bg-white"
              >
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <span>{task.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.taskNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{task.chartKind.replace('-', ' ')}</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 text-balance">
                      {task.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadSvg(task)}
                      title="Download chart SVG"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                      SVG
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleComplete(task.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isCompleted ? 'Completed' : 'Mark Done'}
                    </button>
                  </div>
                </div>

                <div className="px-6 pt-4 pb-2">
                  <p className="text-sm text-slate-600">{task.objective}</p>
                </div>

                <div className="px-4 py-2">
                  <ChartRenderer
                    svgId={`viz-svg-${task.id}`}
                    rows={filteredRows}
                    chartKind={task.chartKind}
                    xField={task.xField}
                    yField={task.yField}
                    groupField={task.groupField}
                    aggregation={task.aggregation}
                  />
                </div>

                <div className="mt-auto border-t border-slate-200 bg-slate-50/70 px-6 py-4 rounded-b-lg">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={`insight-${task.id}`}
                      className="text-xs font-semibold text-slate-700"
                    >
                      Written Analysis & Original Commentary
                    </label>
                    {insights[task.id] !== undefined && insights[task.id] !== task.defaultInsight && (
                      <button
                        type="button"
                        onClick={() => onUpdateInsight(task.id, task.defaultInsight)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset suggestion
                      </button>
                    )}
                  </div>
                  <textarea
                    id={`insight-${task.id}`}
                    rows={2}
                    value={currentInsight}
                    onChange={(e) => onUpdateInsight(task.id, e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
                    placeholder="Write your original findings for this visualization..."
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
