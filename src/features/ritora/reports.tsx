import type { FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { CalendarRange, ChartNoAxesColumn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDistance, monthLabel } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
import { useDistanceUnit } from './distance-unit';
import type { MileageReport } from '@/lib/ritora/types';

export interface ReportState {
  year: number;
  month: number;
}

export function ReportsPage({
  monthly,
  yearly,
  months,
  state,
}: {
  monthly: MileageReport | null;
  yearly: MileageReport | null;
  months: MileageReport[];
  state: ReportState;
}) {
  const navigate = useNavigate();
  const unit = useDistanceUnit();

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const year = Number(String(fields.get('year') ?? state.year));
    const month = Number(String(fields.get('month') ?? state.month));
    void navigate({ to: '/reports', search: { year, month: Math.min(12, Math.max(1, month)) } });
  }

  return (
    <>
      <PageHeading title="Reports" subtitle="Monthly and yearly totals, straight from the MilesToBooks API." />

      <form onSubmit={apply} className="filter-bar panel" style={{ padding: '18px 20px' }}>
        <label className="form-field">
          Year
          <input name="year" type="number" min="2000" max="2100" defaultValue={state.year} />
        </label>
        <label className="form-field">
          Month
          <select name="month" defaultValue={String(state.month)}>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
              <option key={month} value={month}>
                {monthLabel(state.year, month)}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="h-10">
          <CalendarRange className="mr-2 size-4" />
          Show
        </Button>
      </form>

      <div className="metrics activity-panel">
        <div className="metric">
          <div className="metric-top">
            <span>{monthLabel(state.year, state.month)}</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatDistance(monthly?.total_kilometers, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">{monthly ? `${monthly.trip_count} trips` : 'no data from the API'}</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Business</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatDistance(monthly?.business_kilometers, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">this month</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Private</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatDistance(monthly?.private_kilometers, unit)} <small>{unit}</small>
          </div>
          <div className="metric-foot">this month</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Still to classify</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {monthly?.pending_count ?? 0} <small>trips</small>
          </div>
          <div className="metric-foot">this month</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Missing data</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {monthly?.missing_data_count ?? 0} <small>trips</small>
          </div>
          <div className="metric-foot">this month</div>
        </div>
      </div>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <ChartNoAxesColumn />
            Year overview {yearly?.period ?? state.year}
          </div>
          <span className="tag">
            {yearly ? `${formatDistance(yearly.total_kilometers, unit)} ${unit} · ${yearly.trip_count} trips` : 'no data from the API'}
          </span>
        </div>
        {months.length === 0 ? (
          <div className="empty-state">
            <ChartNoAxesColumn />
            <strong>No yearly data yet</strong>
            The API does not return totals for this year yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Trips</th>
                  <th>Total</th>
                  <th>Business</th>
                  <th>Private</th>
                  <th>Still to classify</th>
                  <th>Missing data</th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.period}>
                    <td>{month.period}</td>
                    <td>{month.trip_count}</td>
                    <td>{formatDistance(month.total_kilometers, unit)} {unit}</td>
                    <td>{formatDistance(month.business_kilometers, unit)} {unit}</td>
                    <td>{formatDistance(month.private_kilometers, unit)} {unit}</td>
                    <td>{month.pending_count}</td>
                    <td>{month.missing_data_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
