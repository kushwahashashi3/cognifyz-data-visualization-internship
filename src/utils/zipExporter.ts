import JSZip from 'jszip';
import { INTERNSHIP_PROFILE } from '../data/cognifyzDatasets';
import { CustomChartConfig, DatasetBundle, TaskDefinition } from '../types/internship';

interface ExportPackParams {
  dataset: DatasetBundle;
  tasks: TaskDefinition[];
  insights: Record<string, string>;
  completedMap: Record<string, boolean>;
  customCharts: CustomChartConfig[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function collectSvgMarkup(elementId: string): string | null {
  const el = document.getElementById(elementId);
  if (!el) return null;
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', '0 0 640 320');
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`;
}

export async function exportSubmissionZip({
  dataset,
  tasks,
  insights,
  completedMap,
  customCharts,
}: ExportPackParams): Promise<{ filename: string; fileCount: number }> {
  const zip = new JSZip();
  const rootFolderName = 'Shashi_Kushwaha_CTI_A1_C434245_Data_Visualization';
  const root = zip.folder(rootFolderName)!;
  const chartsFolder = root.folder('charts')!;
  const dataFolder = root.folder('data')!;
  const docsFolder = root.folder('communication')!;

  // 1. Add active CSV dataset
  dataFolder.file(`${dataset.id}_dataset.csv`, dataset.rawCsv);

  // 2. Collect rendered SVGs and build README + HTML report sections
  const taskSummaries: string[] = [];
  const htmlSections: string[] = [];
  let fileCount = 1; // dataset.csv

  tasks.forEach((task) => {
    const svgId = `viz-svg-${task.id}`;
    const svgContent = collectSvgMarkup(svgId);
    const insightText = (insights[task.id] ?? task.defaultInsight).trim();
    const isDone = Boolean(completedMap[task.id]);
    const safeFilename = `${task.level.replace(/\s+/g, '_')}_${task.taskNumber.replace(/\s+/g, '_')}_${task.id}.svg`;

    if (svgContent) {
      chartsFolder.file(safeFilename, svgContent);
      fileCount++;
    }

    taskSummaries.push(
      `### ${task.level} — ${task.taskNumber}: ${task.title}\n` +
        `- Status: ${isDone ? 'Completed' : 'Draft'}\n` +
        `- Objective: ${task.objective}\n` +
        `- Visualization Type: ${task.chartKind}\n` +
        `- Key Insight: ${insightText}\n`
    );

    htmlSections.push(`
      <section class="card">
        <div class="meta">${escapeHtml(task.level)} · ${escapeHtml(task.taskNumber)} · ${isDone ? 'Completed' : 'In Progress'}</div>
        <h2>${escapeHtml(task.title)}</h2>
        <p class="objective">${escapeHtml(task.objective)}</p>
        ${svgContent ? `<div class="chart-wrap">${svgContent.replace(/^<\?xml[^>]*\?>\s*/, '')}</div>` : ''}
        <div class="insight"><strong>Analyst Insight:</strong> ${escapeHtml(insightText)}</div>
      </section>
    `);
  });

  customCharts.forEach((custom, idx) => {
    const svgContent = collectSvgMarkup(`viz-svg-custom-${custom.id}`);
    if (svgContent) {
      chartsFolder.file(`Custom_Exploration_${idx + 1}.svg`, svgContent);
      fileCount++;
    }
    taskSummaries.push(
      `### Custom Exploration ${idx + 1}: ${custom.title}\n` +
        `- Chart Type: ${custom.chartKind} (${custom.xField}${custom.yField ? ` vs ${custom.yField}` : ''})\n` +
        `- Notes: ${custom.notes || 'Custom exploratory visualization.'}\n`
    );
    htmlSections.push(`
      <section class="card">
        <div class="meta">Custom Exploration · ${escapeHtml(custom.chartKind)}</div>
        <h2>${escapeHtml(custom.title)}</h2>
        ${svgContent ? `<div class="chart-wrap">${svgContent.replace(/^<\?xml[^>]*\?>\s*/, '')}</div>` : ''}
        <div class="insight"><strong>Notes:</strong> ${escapeHtml(custom.notes || 'Custom exploratory visualization.')}</div>
      </section>
    `);
  });

  const readmeContent = `# Cognifyz IT Solutions — Data Visualization Internship Submission

- **Intern Name:** ${INTERNSHIP_PROFILE.internName}
- **Reference ID:** ${INTERNSHIP_PROFILE.referenceId}
- **Position:** ${INTERNSHIP_PROFILE.position}
- **Duration:** ${INTERNSHIP_PROFILE.durationDisplay}
- **Active Dataset:** ${dataset.name} (${dataset.rows.length} rows, ${dataset.columns.length} columns)
- **Submission Portal:** ${INTERNSHIP_PROFILE.submissionFormUrl}

## Dataset Profile
${dataset.columns
  .map(
    (c) =>
      `- **${c.name}** (${c.type}): ${c.uniqueCount} unique, ${c.missingCount} missing${
        c.type === 'numeric' ? `, mean=${c.mean}, range=[${c.min}..${c.max}]` : `, top="${c.topValue}"`
      }`
  )
  .join('\n')}

## Completed Tasks & Analytical Findings
${taskSummaries.join('\n')}
`;

  root.file('README.md', readmeContent);
  fileCount++;

  const htmlReport = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Cognifyz Internship Report — ${escapeHtml(INTERNSHIP_PROFILE.internName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 40px 24px; line-height: 1.55; }
    .container { max-width: 960px; margin: 0 auto; }
    header { border-bottom: 1px solid #cbd5e1; padding-bottom: 20px; margin-bottom: 32px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    .sub { color: #475569; font-size: 14px; }
    .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px; margin-bottom: 24px; page-break-inside: avoid; }
    .meta { font-size: 12px; color: #2563eb; font-weight: 600; margin-bottom: 6px; }
    h2 { margin: 0 0 8px; font-size: 18px; }
    .objective { color: #475569; font-size: 14px; margin: 0 0 16px; }
    .chart-wrap { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 14px; }
    .chart-wrap svg { width: 100%; height: auto; display: block; }
    .insight { font-size: 14px; color: #1e293b; background: #f1f5f9; padding: 12px 14px; border-radius: 6px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Data Visualization Internship Portfolio</h1>
      <div class="sub">${escapeHtml(INTERNSHIP_PROFILE.internName)} · Ref: ${escapeHtml(INTERNSHIP_PROFILE.referenceId)} · ${escapeHtml(INTERNSHIP_PROFILE.company)} · ${escapeHtml(INTERNSHIP_PROFILE.durationDisplay)}</div>
      <div class="sub">Dataset: ${escapeHtml(dataset.name)} (${dataset.rows.length} rows, ${dataset.columns.length} columns)</div>
    </header>
    ${htmlSections.join('\n')}
  </div>
</body>
</html>`;

  root.file('Cognifyz_Data_Visualization_Report.html', htmlReport);
  fileCount++;

  const linkedinPost = `I am glad to share the completion of my Data Visualization Internship tasks at Cognifyz IT Solutions Pvt. Ltd. (Ref: ${INTERNSHIP_PROFILE.referenceId}).

Over the internship period (${INTERNSHIP_PROFILE.durationDisplay}), I analyzed "${dataset.name}" (${dataset.rows.length} records across ${dataset.columns.length} dimensions) and built structured visual reports across Level 1, Level 2, and Level 3 tasks:
${tasks.map((t) => `- ${t.level} (${t.taskNumber}): ${t.title}`).join('\n')}

Thank you to the Cognifyz IT Solutions team for the structured practical exposure in transforming raw datasets into clear visual insights.

#Cognifyz #CognifyzTechnologies #DataVisualization #DataAnalytics #Internship`;

  const emailDraft = `Subject: Final Task Submission - Data Visualization Intern - ${INTERNSHIP_PROFILE.internName} - Ref: ${INTERNSHIP_PROFILE.referenceId}

Dear Cognifyz Hiring & Evaluation Team,

I hope this email finds you well.

I am writing to inform you that I have completed my Data Visualization Internship tasks (Duration: ${INTERNSHIP_PROFILE.durationDisplay}) and submitted the packaged ZIP archive via the official Cognifyz submission form.

Submission Summary:
- Intern Name: ${INTERNSHIP_PROFILE.internName}
- Reference ID: ${INTERNSHIP_PROFILE.referenceId}
- Position: ${INTERNSHIP_PROFILE.position}
- Dataset Analyzed: ${dataset.name} (${dataset.rows.length} rows)
- Deliverables Included: Level 1–3 SVG Charts, Executive HTML Report, Cleaned Dataset CSV, and Written Analytical Insights.

Thank you for the opportunity and guidance throughout this internship.

Best regards,
${INTERNSHIP_PROFILE.internName}
${INTERNSHIP_PROFILE.internEmail}`;

  docsFolder.file('LinkedIn_Showcase_Post.txt', linkedinPost);
  docsFolder.file('Submission_Email_Draft.txt', emailDraft);
  fileCount += 2;

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${rootFolderName}.zip`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return { filename, fileCount };
}
