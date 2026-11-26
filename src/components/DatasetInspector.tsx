import React, { useMemo, useRef, useState } from 'react';
import { Download, Search, Upload } from 'lucide-react';
import { DatasetBundle } from '../types/internship';

interface DatasetInspectorProps {
  dataset: DatasetBundle;
  onUploadCsv: (file: File) => void;
  uploadError: string | null;
}

export const DatasetInspector: React.FC<DatasetInspectorProps> = ({
  dataset,
  onUploadCsv,
  uploadError,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pageSize = 12;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataset.rows;
    return dataset.rows.filter((row) =>
      Object.values(row).some((val) => String(val).toLowerCase().includes(q))
    );
  }, [dataset.rows, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleDownloadCsv = () => {
    const blob = new Blob([dataset.rawCsv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${dataset.id}_dataset.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* CSV Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onUploadCsv(file);
        }}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-dashed p-5 transition-colors ${
          dragOver ? 'border-blue-600 bg-blue-50/40' : 'border-slate-300 bg-white'
        }`}
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Active Dataset: {dataset.name}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {dataset.description} Drop any official Cognifyz task CSV here to re-profile columns and regenerate Level 1–3 charts automatically.
          </p>
          {uploadError && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">{uploadError}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadCsv(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
        </div>
      </div>

      {/* Column Profile Table */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Task 1 Schema & Data Quality Profile ({dataset.columns.length} columns)
          </h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {dataset.rows.length} total rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="px-4 py-2.5">Column</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5 text-right">Non-Null</th>
                <th className="px-4 py-2.5 text-right">Missing</th>
                <th className="px-4 py-2.5 text-right">Unique</th>
                <th className="px-4 py-2.5">Summary Statistics / Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {dataset.columns.map((col) => (
                <tr key={col.name} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                    {col.name}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                    {col.type}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                    {col.nonNullCount}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                    {col.missingCount}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                    {col.uniqueCount}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums">
                    {col.type === 'numeric'
                      ? `mean ${col.mean} · median ${col.median} · range [${col.min}, ${col.max}]`
                      : `top "${col.topValue}" (${col.topCount} rows)`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Grid Preview */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Row Explorer ({filteredRows.length} matching records)
          </h3>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Filter rows..."
              className="w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="px-4 py-2.5 font-mono">#</th>
                {dataset.columns.map((col) => (
                  <th
                    key={col.name}
                    className={`px-4 py-2.5 whitespace-nowrap ${
                      col.type === 'numeric' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={dataset.columns.length + 1}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No rows match &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={safePage * pageSize + idx} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2 font-mono text-slate-400 tabular-nums">
                      {safePage * pageSize + idx + 1}
                    </td>
                    {dataset.columns.map((col) => (
                      <td
                        key={col.name}
                        className={`px-4 py-2 whitespace-nowrap ${
                          col.type === 'numeric'
                            ? 'text-right font-mono text-slate-800 tabular-nums'
                            : 'text-slate-700'
                        }`}
                      >
                        {String(row[col.name] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            Page {safePage + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
