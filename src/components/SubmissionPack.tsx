import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { INTERNSHIP_PROFILE } from '../data/cognifyzDatasets';
import { CustomChartConfig, DatasetBundle, TaskDefinition } from '../types/internship';

interface SubmissionPackProps {
  dataset: DatasetBundle;
  tasks: TaskDefinition[];
  completedMap: Record<string, boolean>;
  insights: Record<string, string>;
  customCharts: CustomChartConfig[];
  onExportZip: () => Promise<void>;
  isExporting: boolean;
  lastExportMessage: string | null;
}

export const SubmissionPack: React.FC<SubmissionPackProps> = ({
  dataset,
  tasks,
  completedMap,
  customCharts,
  onExportZip,
  isExporting,
  lastExportMessage,
}) => {
  const [copiedKey, setCopiedKey] = useState<'linkedin' | 'email' | null>(null);
  const [formSubmitted, setFormSubmitted] = useState(false);

  const completedCount = tasks.filter((t) => completedMap[t.id]).length;

  const linkedinDraft = `I am pleased to share the completion of my Data Visualization Internship tasks at Cognifyz IT Solutions Pvt. Ltd. (Ref: ${INTERNSHIP_PROFILE.referenceId}).

During the internship (${INTERNSHIP_PROFILE.durationDisplay}), I worked on "${dataset.name}" (${dataset.rows.length} records, ${dataset.columns.length} columns) and built structured visual analyses across Level 1, Level 2, and Level 3 deliverables:
${tasks.map((t) => `- ${t.level} · ${t.taskNumber}: ${t.title}`).join('\n')}

Grateful to Cognifyz IT Solutions for the structured hands-on opportunity in translating raw datasets into clear visual decisions.

#Cognifyz #CognifyzTechnologies #DataVisualization #DataAnalytics #Internship`;

  const emailDraft = `To: ${INTERNSHIP_PROFILE.supportEmail}
Subject: Final Task Submission - Data Visualization Intern - ${INTERNSHIP_PROFILE.internName} - Ref: ${INTERNSHIP_PROFILE.referenceId}

Dear Cognifyz Hiring & Evaluation Team,

I hope this message finds you well.

I have completed my Data Visualization Internship tasks (${INTERNSHIP_PROFILE.durationDisplay}) and submitted the packaged ZIP archive through the official submission form.

Submission Details:
- Intern Name: ${INTERNSHIP_PROFILE.internName}
- Reference ID: ${INTERNSHIP_PROFILE.referenceId}
- Position: ${INTERNSHIP_PROFILE.position}
- Dataset Analyzed: ${dataset.name} (${dataset.rows.length} rows)
- Completed Deliverables: ${completedCount} of ${tasks.length} core tasks + ${customCharts.length} custom charts

Thank you for the opportunity and guidance.

Regards,
${INTERNSHIP_PROFILE.internName}
${INTERNSHIP_PROFILE.internEmail}`;

  const handleCopy = async (key: 'linkedin' | 'email', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by permissions
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Readiness Summary */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-amber-700">
              Deadline 01/12/2026 · Recommended Early Window: Nov 27–28, 2026
            </div>
            <h2 className="text-xl font-semibold text-slate-900">
              Official Cognifyz Submission Package
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Generate a compliant ZIP archive containing all SVG task visualizations, your original written insights, an executive HTML report, the cleaned CSV dataset, and communication drafts for {INTERNSHIP_PROFILE.internName} ({INTERNSHIP_PROFILE.referenceId}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExportZip}
              disabled={isExporting}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              {isExporting ? 'Packaging ZIP...' : 'Download Submission ZIP'}
            </button>
            <a
              href={INTERNSHIP_PROFILE.submissionFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Open Official Google Form
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {lastExportMessage && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            {lastExportMessage}
          </div>
        )}
      </div>

      {/* Compliance Checklist & Archive Contents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            Cognifyz Submission Guidelines Checklist
          </h3>
          <div className="divide-y divide-slate-200 text-sm">
            <div className="py-3 flex items-start justify-between gap-4">
              <div>
                <div className="font-medium text-slate-900">1. Original Work & Commentary</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Review and personalize written insights on all {tasks.length} tasks before exporting.
                </div>
              </div>
              <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                {completedCount}/{tasks.length} done
              </span>
            </div>

            <div className="py-3 flex items-start justify-between gap-4">
              <div>
                <div className="font-medium text-slate-900">2. ZIP Archive Format Required</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Cognifyz requires all tasks packaged inside a single .zip file.
                </div>
              </div>
              <span className="font-mono text-xs font-medium text-emerald-700 whitespace-nowrap">
                Ready
              </span>
            </div>

            <div className="py-3 flex items-start justify-between gap-4">
              <div>
                <div className="font-medium text-slate-900">3. Submit 3–4 Days Early</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Submit via official Google Form ahead of the 01/12/2026 deadline.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormSubmitted((v) => !v)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  formSubmitted
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {formSubmitted ? 'Submitted' : 'Mark Submitted'}
              </button>
            </div>

            <div className="py-3 flex items-start justify-between gap-4">
              <div>
                <div className="font-medium text-slate-900">4. Certificate Option (Optional)</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {INTERNSHIP_PROFILE.certificateFeeNote}
                </div>
              </div>
              <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
                ₹199 optional
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            ZIP Archive Manifest
          </h3>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <div>Shashi_Kushwaha_CTI_A1_C434245_Data_Visualization/</div>
            <div className="pl-4">├── README.md</div>
            <div className="pl-4">├── Cognifyz_Data_Visualization_Report.html</div>
            <div className="pl-4">├── data/{dataset.id}_dataset.csv</div>
            <div className="pl-4">
              ├── charts/ ({tasks.length + customCharts.length} standalone SVG charts)
            </div>
            <div className="pl-4">├── communication/LinkedIn_Showcase_Post.txt</div>
            <div className="pl-4">└── communication/Submission_Email_Draft.txt</div>
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1">
            <div>
              Official Submission Portal:{' '}
              <a
                href={INTERNSHIP_PROFILE.submissionFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline font-medium"
              >
                {INTERNSHIP_PROFILE.submissionFormUrl}
              </a>
            </div>
            <div>
              Cognifyz LinkedIn:{' '}
              <a
                href={INTERNSHIP_PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline font-medium"
              >
                linkedin.com/company/cognifyz-techonologies
              </a>
            </div>
            <div>
              Support Contact:{' '}
              <span className="font-mono text-slate-800">{INTERNSHIP_PROFILE.supportEmail}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Communication Drafts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              LinkedIn Showcase Post Draft
            </h3>
            <button
              type="button"
              onClick={() => handleCopy('linkedin', linkedinDraft)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedKey === 'linkedin' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'linkedin' ? 'Copied' : 'Copy Post'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
            {linkedinDraft}
          </pre>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Official Submission Confirmation Email
            </h3>
            <button
              type="button"
              onClick={() => handleCopy('email', emailDraft)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedKey === 'email' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'email' ? 'Copied' : 'Copy Email'}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-3.5 font-sans text-xs leading-relaxed text-slate-700">
            {emailDraft}
          </pre>
        </div>
      </div>
    </div>
  );
};
