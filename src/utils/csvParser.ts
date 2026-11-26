import { ColumnProfile, ColumnType, DataRow } from '../types/internship';

export function parseCsvString(csvText: string): { headers: string[]; rows: DataRow[] } {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return { headers: [], rows: [] };
  }

  const parsedLines: string[][] = [];
  let currentField = '';
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          parsedLines.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          parsedLines.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      parsedLines.push(currentRow);
    }
  }

  if (parsedLines.length < 2) {
    return { headers: parsedLines[0] ?? [], rows: [] };
  }

  const rawHeaders = parsedLines[0];
  const headers = rawHeaders.map((h, idx) => (h ? h : `Column_${idx + 1}`));

  const rows: DataRow[] = [];
  for (let r = 1; r < parsedLines.length; r++) {
    const line = parsedLines[r];
    const rowObj: DataRow = {};
    headers.forEach((header, idx) => {
      const val = line[idx] ?? '';
      if (val === '') {
        rowObj[header] = '';
      } else {
        const numericCandidate = Number(val);
        if (!Number.isNaN(numericCandidate) && val !== '' && /^-?\d+(\.\d+)?$/.test(val)) {
          rowObj[header] = numericCandidate;
        } else {
          rowObj[header] = val;
        }
      }
    });
    rows.push(rowObj);
  }

  return { headers, rows };
}

export function profileColumns(headers: string[], rows: DataRow[]): ColumnProfile[] {
  return headers.map((name) => {
    const values = rows.map((r) => r[name]);
    const nonNull = values.filter((v) => v !== '' && v !== null && v !== undefined);
    const missingCount = rows.length - nonNull.length;

    const numericValues = nonNull
      .map((v) => (typeof v === 'number' ? v : Number(v)))
      .filter((n) => !Number.isNaN(n));

    const isNumeric = nonNull.length > 0 && numericValues.length / nonNull.length >= 0.85;
    const type: ColumnType = isNumeric ? 'numeric' : 'categorical';

    const freq = new Map<string, number>();
    nonNull.forEach((v) => {
      const key = String(v);
      freq.set(key, (freq.get(key) ?? 0) + 1);
    });

    let topValue = '';
    let topCount = 0;
    freq.forEach((count, key) => {
      if (count > topCount) {
        topCount = count;
        topValue = key;
      }
    });

    const profile: ColumnProfile = {
      name,
      type,
      nonNullCount: nonNull.length,
      missingCount,
      uniqueCount: freq.size,
      sampleValues: nonNull.slice(0, 4) as Array<string | number>,
      topValue,
      topCount,
    };

    if (isNumeric && numericValues.length > 0) {
      const sorted = [...numericValues].sort((a, b) => a - b);
      const sum = sorted.reduce((acc, n) => acc + n, 0);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
      profile.min = sorted[0];
      profile.max = sorted[sorted.length - 1];
      profile.mean = Number((sum / sorted.length).toFixed(2));
      profile.median = Number(median.toFixed(2));
    }

    return profile;
  });
}

export function rowsToCsv(headers: string[], rows: DataRow[]): string {
  const escapeCell = (val: string | number | undefined): string => {
    if (val === undefined || val === null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(escapeCell).join(',');
  const dataLines = rows.map((row) => headers.map((h) => escapeCell(row[h])).join(','));
  return [headerLine, ...dataLines].join('\n');
}
