import type { FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { CalendarRange, ChartNoAxesColumn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatKm, monthLabel } from '@/lib/ritora/contract';
import { PageHeading } from './shell';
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

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const year = Number(String(fields.get('year') ?? state.year));
    const month = Number(String(fields.get('month') ?? state.month));
    void navigate({ to: '/rapporten', search: { year, month: Math.min(12, Math.max(1, month)) } });
  }

  return (
    <>
      <PageHeading title="Rapporten" subtitle="Maand- en jaartotalen, rechtstreeks uit de RITORA-API." />

      <form onSubmit={apply} className="filter-bar panel" style={{ padding: '18px 20px' }}>
        <label className="form-field">
          Jaar
          <input name="year" type="number" min="2000" max="2100" defaultValue={state.year} />
        </label>
        <label className="form-field">
          Maand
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
          Toon
        </Button>
      </form>

      <div className="metrics activity-panel">
        <div className="metric">
          <div className="metric-top">
            <span>{monthLabel(state.year, state.month)}</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatKm(monthly?.total_kilometers)} <small>km</small>
          </div>
          <div className="metric-foot">{monthly ? `${monthly.trip_count} ritten` : 'geen gegevens uit de API'}</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Zakelijk</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatKm(monthly?.business_kilometers)} <small>km</small>
          </div>
          <div className="metric-foot">deze maand</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Privé</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {formatKm(monthly?.private_kilometers)} <small>km</small>
          </div>
          <div className="metric-foot">deze maand</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Nog te classificeren</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {monthly?.pending_count ?? 0} <small>ritten</small>
          </div>
          <div className="metric-foot">deze maand</div>
        </div>
        <div className="metric">
          <div className="metric-top">
            <span>Gegevens ontbreken</span>
            <ChartNoAxesColumn />
          </div>
          <div className="metric-value">
            {monthly?.missing_data_count ?? 0} <small>ritten</small>
          </div>
          <div className="metric-foot">deze maand</div>
        </div>
      </div>

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <ChartNoAxesColumn />
            Jaaroverzicht {yearly?.period ?? state.year}
          </div>
          <span className="tag">
            {yearly ? `${formatKm(yearly.total_kilometers)} km · ${yearly.trip_count} ritten` : 'geen gegevens uit de API'}
          </span>
        </div>
        {months.length === 0 ? (
          <div className="empty-state">
            <ChartNoAxesColumn />
            <strong>Nog geen jaargegevens</strong>
            De API geeft voor dit jaar nog geen totalen terug.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Maand</th>
                  <th>Ritten</th>
                  <th>Totaal</th>
                  <th>Zakelijk</th>
                  <th>Privé</th>
                  <th>Nog te classificeren</th>
                  <th>Gegevens ontbreken</th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.period}>
                    <td>{month.period}</td>
                    <td>{month.trip_count}</td>
                    <td>{formatKm(month.total_kilometers)} km</td>
                    <td>{formatKm(month.business_kilometers)} km</td>
                    <td>{formatKm(month.private_kilometers)} km</td>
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
