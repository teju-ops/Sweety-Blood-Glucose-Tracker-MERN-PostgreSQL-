import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Calendar } from 'lucide-react';
import { formatDate, formatDateRange, formatShortDate, getToday } from '../utils/dates';

function ReportCard({ title, range, stats }) {
  return (
    <div className="report-card">
      <div>
        <h3>{title}</h3>
        <span className="report-date">{formatDateRange(range.start, range.end)}</span>
      </div>

      {stats.count === 0 ? (
        <div className="report-empty">No readings recorded for this period yet.</div>
      ) : (
        <div className="report-stats">
          <div className="report-stat">
            <span>Highest</span>
            <strong>{stats.highest} mg/dl</strong>
          </div>
          <div className="report-stat">
            <span>Lowest</span>
            <strong>{stats.lowest} mg/dl</strong>
          </div>
          <div className="report-stat">
            <span>Average</span>
            <strong>{Number(stats.average).toFixed(1)} mg/dl</strong>
          </div>
          <div className="report-stat">
            <span>Readings</span>
            <strong>{stats.count}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="tooltip">
      <div>{formatDate(item.reading_date)}</div>
      <div className="muted small">{item.time_slot}</div>
      <strong>{item.value} mg/dl</strong>
    </div>
  );
}

export default function Reports({ reportData, selectedDate, onDateChange }) {
  const [chartType, setChartType] = useState('mtd');

  if (!reportData) {
    return (
      <section className="card">
        <div className="loading">Loading reports...</div>
      </section>
    );
  }

  const chartReadings =
    chartType === 'mtd'
      ? reportData.monthToDate.readings || []
      : reportData.monthly.readings || [];

  const chartData = chartReadings.map((item) => ({
    ...item,
    label: formatShortDate(item.reading_date),
  }));

  const chartRange =
    chartType === 'mtd' ? reportData.monthToDate.range : reportData.monthly.range;

  return (
    <>
      <section className="card page-header">
        <div>
          <h1>Glucose Reports</h1>
          <p className="muted">
            Showing reports relative to <strong>{formatDate(selectedDate)}</strong>
          </p>
        </div>
        <div className="date-row">
          <Calendar size={17} className="muted" />
          <label htmlFor="report-date" className="bold small">
            Report date
          </label>
          <input
            id="report-date"
            className="input date-input"
            type="date"
            max={getToday()}
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </div>
      </section>

      <section className="reports-grid">
        <ReportCard
          title="Daily Report"
          range={reportData.daily.range}
          stats={reportData.daily}
        />
        <ReportCard
          title="Month-to-Date"
          range={reportData.monthToDate.range}
          stats={reportData.monthToDate}
        />
        <ReportCard
          title="Monthly (Previous Month)"
          range={reportData.monthly.range}
          stats={reportData.monthly}
        />
      </section>

      <section className="card">
        <div className="card-top">
          <div>
            <h2>Readings Trend</h2>
            <span className="muted">{formatDateRange(chartRange.start, chartRange.end)}</span>
          </div>
          <div className="tab-group">
            <button
              type="button"
              className={chartType === 'mtd' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setChartType('mtd')}
            >
              Month-to-Date
            </button>
            <button
              type="button"
              className={chartType === 'monthly' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setChartType('monthly')}
            >
              Previous Month
            </button>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="empty-box">
            <div className="empty-icon">
              <Activity size={22} />
            </div>
            <h3>No chart data for this period</h3>
            <p>Add readings in this date range to see your trend chart.</p>
          </div>
        ) : (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 18, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#16a6a1"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#16a6a1', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#128c88' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-top">
          <h2>Daily Readings Breakdown</h2>
          <span className="muted">{formatDate(reportData.selectedDate)}</span>
        </div>

        {reportData.daily.readings.length === 0 ? (
          <div className="report-empty">
            No readings logged on {formatDate(reportData.selectedDate)}.
          </div>
        ) : (
          <ul className="breakdown-list">
            {reportData.daily.readings.map((item) => (
              <li key={item.id} className="breakdown-item">
                <span className="bold">{item.time_slot}</span>
                <strong className="accent">{item.value} mg/dl</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
