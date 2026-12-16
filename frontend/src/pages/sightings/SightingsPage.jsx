import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../../components/AppShell.jsx';
import ClickableRow, { RowActions } from '../../components/ClickableRow.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorRetry from '../../components/ErrorRetry.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { EMPLOYEE_NAV, STUDENT_NAV } from '../../nav.js';
import { reportsBasePath } from '../../reportsPaths.js';
import { useListFilters } from '../../hooks/useListFilters.js';
import { getErrorMessage } from '../../services/api.js';
import { formatReportDate, getCommunityReports, typeLabel } from '../../services/reportService.js';
import { getMySightings, getSightings } from '../../services/sightingService.js';

export default function SightingsPage() {
  const { user } = useAuth();
  const basePath = reportsBasePath(user && user.role);
  const nav = user && user.role === 'employee' ? EMPLOYEE_NAV : STUDENT_NAV;
  const [rows, setRows] = useState([]);
  const [reports, setReports] = useState([]);
  const filters = useListFilters();
  const mine = filters.get('mine') === '1';
  const itemId = filters.get('itemId');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const request = mine ? getMySightings() : getSightings(itemId ? { itemId } : undefined);
    Promise.all([request, getCommunityReports()])
      .then(([sightingsRes, reportsRes]) => {
        if (!active) return;
        setRows(sightingsRes.data.sightings || []);
        setReports(reportsRes.data.reports || []);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load sightings.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mine, itemId, reloadKey]);

  return (
    <AppShell items={nav} active="Sightings" title="Sightings">
      <p className="lede">
        Record where you saw an active lost or found item from your community. Sightings already reported are listed below.
      </p>
      <ErrorRetry message={error} onRetry={() => setReloadKey((value) => value + 1)} />
      {loading ? (
        <div className="skeleton-stack" aria-hidden="true">
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      ) : null}
      {!loading && !error ? (
      <section className="section-block" style={{ marginBottom: '1rem' }}>
        <header className="section-head">
          <h2>Report a sighting</h2>
        </header>
        {reports.length === 0 ? (
          <EmptyState
            title="No active reports"
            body="When someone in your community reports a lost or found item, you can record a sighting here."
            action={
              <Link to={`${basePath}/lost-found`} className="btn btn-secondary btn-small">
                Lost &amp; Found
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Location</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <ClickableRow
                    key={report.id}
                    to={`${basePath}/sightings/new?itemId=${report.id}`}
                    label={`Report a sighting for ${report.itemName || 'item'}`}
                  >
                    <td>{report.itemName || '—'}</td>
                    <td>{typeLabel(report.reportType)}</td>
                    <td>{report.location || '—'}</td>
                    <RowActions>
                      <Link to={`${basePath}/sightings/new?itemId=${report.id}`} className="btn btn-primary btn-small">
                        Report a sighting
                      </Link>
                    </RowActions>
                  </ClickableRow>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      ) : null}
      <div className="toolbar-row">
        <button type="button" className={mine ? 'btn btn-secondary btn-small' : 'btn btn-primary btn-small'} onClick={() => filters.set('mine', '')}>
          Community sightings
        </button>
        <button type="button" className={mine ? 'btn btn-primary btn-small' : 'btn btn-secondary btn-small'} onClick={() => filters.set('mine', '1')}>
          My sightings
        </button>
      </div>
      {!loading && !error && rows.length === 0 ? (
        <EmptyState
          title="No sightings reported"
          body="Choose an active report above when you see that item."
        />
      ) : null}
      {!loading && !error && rows.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Location</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <ClickableRow
                  key={row.id}
                  to={`${basePath}/sightings/${row.id}`}
                  label={`Open sighting for ${row.item && row.item.itemName ? row.item.itemName : 'item'}`}
                >
                  <td>{row.item && row.item.itemName ? row.item.itemName : '—'}</td>
                  <td>{row.location}</td>
                  <td>{formatReportDate(row.approximateDate)}</td>
                  <RowActions>
                    <Link to={`${basePath}/sightings/${row.id}`} className="btn btn-secondary btn-small">
                      Open
                    </Link>
                  </RowActions>
                </ClickableRow>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </AppShell>
  );
}
