import { type LoaderFunctionArgs, redirect } from '@kasperrt/smolter/preact';
import { getHttpError } from '@vibes/api';
import {
  type MeasurementGroup,
  type MeasurementSearch,
  measurementSearchSchema,
} from '@vibes/models';
import { safeParse } from 'valibot';
import { getServerApi } from '../../http.server';
import { lastReportDay, periods } from './utils/report';

export interface AnalyticsData {
  groups: MeasurementGroup[];
  filters: MeasurementSearch;
  period: string;
  lastDay: string;
}

export async function loader({
  request,
}: LoaderFunctionArgs): Promise<AnalyticsData | Response> {
  const params = new URL(request.url).searchParams;
  const period = params.get('period') ?? '7-0';
  const range = periods.find(
    (item) => `${item.days}-${item.offset}` === period,
  );
  const result = safeParse(measurementSearchSchema, {
    days: range?.days,
    offset: range?.offset,
    source: params.get('source') || undefined,
    entry: params.get('entry') || undefined,
    device: params.get('device') || undefined,
  });
  if (!result.success)
    throw new Response('Invalid analytics filters', { status: 400 });
  const lastDay = lastReportDay(new Date(), result.output.offset);
  const cookie = request.headers.get('cookie');
  const [error, groups] = await getServerApi(request).get(
    '/admin/measurements',
    { $search: result.output },
    { signal: request.signal, ...(cookie && { headers: { Cookie: cookie } }) },
  );
  if (error || !groups) {
    const status = error && getHttpError(error)?.response.status;
    if (status === 401 || status === 403) return redirect('/admin/login');
    throw new Response('Analytics temporarily unavailable', { status: 503 });
  }
  return { groups, filters: result.output, period, lastDay };
}
