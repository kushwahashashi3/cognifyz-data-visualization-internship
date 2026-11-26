import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  Database,
  Download,
  Menu,
  PackageCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BUILTIN_DATASETS,
  DATASET_TASKS,
  INTERNSHIP_PROFILE,
  generateDynamicTasksForCustomCsv,
} from './data/cognifyzDatasets';
import { CustomChartConfig, DatasetBundle, DatasetId } from './types/internship';
import { parseCsvString, profileColumns } from './utils/csvParser';
import { exportSubmissionZip } from './utils/zipExporter';
import { TaskWorkbench } from './components/TaskWorkbench';
import { CustomExplorer } from './components/CustomExplorer';
import { DatasetInspector } from './components/DatasetInspector';
import { SubmissionPack } from './components/SubmissionPack';
import { ChartRenderer } from './components/Charts';

type ActiveTab = 'tasks' | 'explorer' | 'dataset' | 'submission';

const STORAGE_INSIGHTS_KEY = 'cognifyz_viz_insights_v1';
const STORAGE_COMPLETED_KEY = 'cognifyz_viz_completed_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tasks');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDatasetId, setActiveDatasetId] = useState<DatasetId>('investment');
  const [customDataset, setCustomDataset] = useState<DatasetBundle | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [insights, setInsights] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_INSIGHTS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_COMPLETED_KEY);
      return saved ? JSON.parse(saved) : { 'inv-l1-t1': true, 'inv-l1-t2': true };
    } catch {
      return {};
    }
  });

  const [customCharts, setCustomCharts] = useState<CustomChartConfig[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSIGHTS_KEY, JSON.stringify(insights));
    } catch {
      // Ignore storage quota errors
    }
  }, [insights]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(completedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedMap]);

  const activeDataset: DatasetBundle = useMemo(() => {
    if (activeDatasetId === 'custom' && customDataset) {
      return customDataset;
    }
    if (activeDatasetId === 'restaurant') {
      return BUILTIN_DATASETS.restaurant;
    }
    return BUILTIN_DATASETS.investment;
  }, [activeDatasetId, customDataset]);

  const activeTasks = useMemo(() => {
    if (activeDataset.id === 'custom') {
      return generateDynamicTasksForCustomCsv(activeDataset.columns);
    }
    return DATASET_TASKS[activeDataset.id];
  }, [activeDataset]);

  const handleUploadCsv = async (file: File) => {
    setUploadError(null);
    try {
      const text = await file.text();
      const { headers, rows } = parseCsvString(text);
      if (headers.length === 0 || rows.length === 0) {
        setUploadError('The uploaded CSV appears empty or lacks header + data rows.');
        return;
      }
      const columns = profileColumns(headers, rows);
      const bundle: DatasetBundle = {
        id: 'custom',
        name: file.name.replace(/\.csv$/i, ''),
        sourceLabel: 'Uploaded Internship CSV',
        description: `${rows.length} rows and ${columns.length} columns parsed from ${file.name}.`,
        rows,
        columns,
        rawCsv: text,
      };
      setCustomDataset(bundle);
      setActiveDatasetId('custom');
    } catch {
      setUploadError('Could not parse this CSV file. Please verify standard UTF-8 comma-separated formatting.');
    }
  };

  const handleUpdateInsight = (taskId: string, text: string) => {
    setInsights((prev) => ({ ...prev, [taskId]: text }));
  };

  const handleToggleComplete = (taskId: string) => {
    setCompletedMap((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleExportZip = async () => {
    setIsExporting(true);
    setExportNotice(null);
    try {
      const { filename, fileCount } = await exportSubmissionZip({
        dataset: activeDataset,
        tasks: activeTasks,
        insights,
        completedMap,
        customCharts,
      });
      setExportNotice(`Generated ${filename} (${fileCount} files packaged for Cognifyz submission).`);
    } finally {
      setIsExporting(false);
    }
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'tasks', label: 'Task Solutions', icon: CheckSquare },
    { id: 'explorer', label: 'Chart Explorer', icon: SlidersHorizontal },
    { id: 'dataset', label: 'Dataset & Schema', icon: Database },
    { id: 'submission', label: 'Submission Pack', icon: PackageCheck },
  ];

  const activeTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Task Solutions';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-6 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-blue-600 shrink-0" />
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Cognifyz VizBench
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-6 py-4 text-xs text-slate-500 space-y-1">
          <div className="font-semibold text-slate-800">{INTERNSHIP_PROFILE.internName}</div>
          <div className="font-mono">{INTERNSHIP_PROFILE.referenceId}</div>
          <div>{INTERNSHIP_PROFILE.position}</div>
          <div>Due 01/12/2026</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline text-slate-500">Cognifyz Internship</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="hidden md:inline text-slate-500">{activeDataset.name}</span>
              <span className="hidden md:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeTabLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportZip}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Packaging...' : 'Download Submission ZIP'}
          </button>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-white px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {exportNotice && activeTab !== 'submission' && (
          <div className="mx-4 sm:mx-8 mt-4 flex items-center justify-between gap-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            <span>{exportNotice}</span>
            <button
              type="button"
              onClick={() => setExportNotice(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'tasks' && (
            <TaskWorkbench
              dataset={activeDataset}
              activeDatasetId={activeDatasetId}
              hasCustomDataset={Boolean(customDataset)}
              onSelectDataset={setActiveDatasetId}
              onUploadCsv={handleUploadCsv}
              tasks={activeTasks}
              insights={insights}
              onUpdateInsight={handleUpdateInsight}
              completedMap={completedMap}
              onToggleComplete={handleToggleComplete}
            />
          )}

          {activeTab === 'explorer' && (
            <CustomExplorer
              dataset={activeDataset}
              customCharts={customCharts}
              onAddCustomChart={(cfg) => setCustomCharts((prev) => [...prev, cfg])}
              onRemoveCustomChart={(id) =>
                setCustomCharts((prev) => prev.filter((c) => c.id !== id))
              }
            />
          )}

          {activeTab === 'dataset' && (
            <DatasetInspector
              dataset={activeDataset}
              onUploadCsv={handleUploadCsv}
              uploadError={uploadError}
            />
          )}

          {activeTab === 'submission' && (
            <SubmissionPack
              dataset={activeDataset}
              tasks={activeTasks}
              completedMap={completedMap}
              insights={insights}
              customCharts={customCharts}
              onExportZip={handleExportZip}
              isExporting={isExporting}
              lastExportMessage={exportNotice}
            />
          )}
        </main>

        {/* Hidden export mirror so ZIP download works seamlessly from any tab */}
        {activeTab !== 'tasks' && (
          <div className="hidden" aria-hidden="true">
            {activeTasks.map((task) => (
              <ChartRenderer
                key={`mirror-${task.id}`}
                svgId={`viz-svg-${task.id}`}
                rows={activeDataset.rows}
                chartKind={task.chartKind}
                xField={task.xField}
                yField={task.yField}
                groupField={task.groupField}
                aggregation={task.aggregation}
              />
            ))}
          </div>
        )}
        {activeTab !== 'explorer' && customCharts.length > 0 && (
          <div className="hidden" aria-hidden="true">
            {customCharts.map((cfg) => (
              <ChartRenderer
                key={`mirror-custom-${cfg.id}`}
                svgId={`viz-svg-custom-${cfg.id}`}
                rows={activeDataset.rows}
                chartKind={cfg.chartKind}
                xField={cfg.xField}
                yField={cfg.yField}
                groupField={cfg.groupField}
                aggregation={cfg.aggregation}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
