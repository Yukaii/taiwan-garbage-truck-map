/**
 * Taipei's drop-off points, where residents bring their own household waste (src/utils/dropoff.ts):
 * - station: 臺北市垃圾資源回收、廚餘回收限時收受點 (data.gov.tw 132357), Big5,
 *   columns 行政區,分隊,電話,地址,備註,經度,緯度; hours and restrictions are free text in 備註
 * - foodscraps: 臺北市週三、週日廚餘專用限時收受點 (data.gov.tw 137767), UTF-8 with a BOM,
 *   columns 行政區,分隊,地址,時間,備註,經度,緯度
 *
 * The data branch keeps the upstream rows (Chinese column names) plus `kind`; the hours are read
 * at load time, so a better parser applies without a data refresh.
 */
import type { DropoffKind, DropoffRow } from '../../src/utils/dropoff';
import { fetchBig5, parseCsv } from './streetBins';

export const DROPOFF_RESOURCES: Record<DropoffKind, { url: string; encoding: string; columns: readonly string[] }> = {
  station: {
    url: 'https://data.taipei/api/dataset/1acf38f3-1509-4cb1-898a-9b1d4f31a3af/resource/0263f0ce-403a-45ed-a407-c69285b6cad2/download',
    encoding: 'big5',
    columns: ['行政區', '分隊', '電話', '地址', '備註', '經度', '緯度'],
  },
  foodscraps: {
    url: 'https://data.taipei/api/dataset/2e96506b-5a36-4afd-8d7b-1bea60486f46/resource/28a2ea94-a660-4e81-a9ac-56643a0981c7/download',
    encoding: 'utf-8',
    columns: ['行政區', '分隊', '地址', '時間', '備註', '經度', '緯度'],
  },
};

/** Parse one decoded CSV resource. Throws if the header changed (a schema change must fail loudly). */
export function parseDropoffCsv(text: string, kind: DropoffKind): DropoffRow[] {
  const { columns } = DROPOFF_RESOURCES[kind];
  const [header, ...rows] = parseCsv(text.replace(/^﻿/, ''));
  const names = header?.map(name => name.trim());
  if (!names || columns.some((column, i) => names[i] !== column)) {
    throw new Error(`Unexpected ${kind} drop-off CSV header: ${JSON.stringify(names)}`);
  }
  return rows.map(cells => {
    const row: Record<string, string> = {};
    columns.forEach((column, i) => {
      row[column] = (cells[i] ?? '').trim();
    });
    return { kind, ...row, 經度: Number(row.經度), 緯度: Number(row.緯度) } as DropoffRow;
  });
}

export async function fetchDropoffRows(): Promise<DropoffRow[]> {
  const rows: DropoffRow[] = [];
  for (const kind of Object.keys(DROPOFF_RESOURCES) as DropoffKind[]) {
    const { url, encoding } = DROPOFF_RESOURCES[kind];
    rows.push(...parseDropoffCsv(await fetchBig5(url, { encoding }), kind));
  }
  return rows;
}
