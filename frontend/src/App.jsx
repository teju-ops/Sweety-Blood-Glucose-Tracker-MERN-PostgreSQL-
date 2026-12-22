import { useEffect, useState } from 'react';
import {
  BarChart3,
  Droplet,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { api } from './api';
import AuthForm from './components/AuthForm';
import ConfirmModal from './components/ConfirmModal';
import ReadingForm from './components/ReadingForm';
import ReadingsTable from './components/ReadingsTable';
import Reports from './components/Reports';
import { formatDate, getToday, TIME_SLOTS } from './utils/dates';
import './App.css';

const PAGE_LIMIT = 20;

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'readings', label: 'Readings', icon: ListChecks },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

function getSavedUser() {
  try {
    const saved = localStorage.getItem('sweety_user');
    const token = localStorage.getItem('sweety_token');
    return saved && token ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(getSavedUser);
  const [tab, setTab] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState(getToday());
  const [reportData, setReportData] = useState(null);
  const [page, setPage] = useState(1);
  const [readingsData, setReadingsData] = useState({
    readings: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingReading, setDeletingReading] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!user) return;
    loadData(selectedDate, page);
  }, [user, selectedDate, page]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function loadData(date, currentPage) {
    setLoading(true);
    setError('');
    try {
      const [reports, readings] = await Promise.all([
        api.getReports(date),
        api.getReadings({ page: currentPage, limit: PAGE_LIMIT }),
      ]);
      setReportData(reports);
      setReadingsData(readings);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        logout();
        return;
      }
      setError(err.message || 'Unable to load your data.');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('sweety_token');
    localStorage.removeItem('sweety_user');
    setUser(null);
    setReportData(null);
    setReadingsData({
      readings: [],
      pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    });
    setTab('dashboard');
    setPage(1);
    setError('');
    setModalOpen(false);
    setEditingReading(null);
    setDeletingReading(null);
    setToast('');
  }

  function openAddModal() {
    setEditingReading(null);
    setModalOpen(true);
  }

  function handleEdit(reading) {
    setEditingReading(reading);
    if (tab === 'readings') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setModalOpen(true);
    }
  }

  async function handleDelete() {
    if (!deletingReading) return;
    setDeleting(true);
    try {
      await api.deleteReading(deletingReading.id);
      setDeletingReading(null);
      setToast('Reading deleted.');

      if (readingsData.readings.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        loadData(selectedDate, page);
      }
    } catch (err) {
      setError(err.message);
      setDeletingReading(null);
    } finally {
      setDeleting(false);
    }
  }

  function handleModalSaved(payload, wasEdit) {
    setModalOpen(false);
    setEditingReading(null);
    setToast(wasEdit ? 'Reading updated.' : 'Reading added.');

    if (payload.reading_date !== selectedDate) {
      setSelectedDate(payload.reading_date);
    } else {
      loadData(selectedDate, page);
    }
  }

  if (!user) {
    return <AuthForm onAuthSuccess={(nextUser) => setUser(nextUser)} />;
  }

  const daily = reportData?.daily || {
    count: 0,
    highest: null,
    lowest: null,
    average: null,
    readings: [],
  };

  const tabTitle = TABS.find((item) => item.id === tab)?.label || 'Dashboard';
  const initial = (user.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="app">
      {menuOpen && <div className="menu-bg" onClick={() => setMenuOpen(false)} />}

      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div>
          <div className="brand side-brand">
            <div className="logo logo-small">
              <Droplet size={18} />
            </div>
            <div>
              <div className="brand-title">Sweety</div>
              <div className="muted small">Glucose Tracker</div>
            </div>
          </div>

          <nav className="nav">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={tab === id ? 'nav-btn active' : 'nav-btn'}
                onClick={() => {
                  setTab(id);
                  setMenuOpen(false);
                  if (id !== 'readings') setEditingReading(null);
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button type="button" className="nav-btn logout-btn" onClick={logout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <div className="content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={19} />
            </button>
            <div>
              <div className="topbar-title">{tabTitle}</div>
              <div className="muted small">Blood Glucose Tracker</div>
            </div>
          </div>

          <div className="user-box">
            <span className="avatar">{initial}</span>
            <span>{user.name}</span>
          </div>
        </header>

        <main className="main">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {tab === 'dashboard' && (
            <>
              <section className="card page-header">
                <div>
                  <h1>Hello, {user.name}</h1>
                  <p className="muted">
                    Showing readings for <strong>{formatDate(selectedDate)}</strong>
                  </p>
                </div>
                <div className="date-row">
                  <input
                    className="input date-input"
                    type="date"
                    aria-label="Select date"
                    value={selectedDate}
                    max={getToday()}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                  />
                  <button type="button" className="btn btn-primary" onClick={openAddModal}>
                    <Plus size={16} />
                    Add Reading
                  </button>
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Highest reading</div>
                  <div className="stat-value">
                    {daily.highest !== null ? `${daily.highest} mg/dl` : '-'}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Lowest reading</div>
                  <div className="stat-value">
                    {daily.lowest !== null ? `${daily.lowest} mg/dl` : '-'}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Average reading</div>
                  <div className="stat-value">
                    {daily.average !== null ? `${Number(daily.average).toFixed(1)} mg/dl` : '-'}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total readings</div>
                  <div className="stat-value">{daily.count} / 4</div>
                </div>
              </section>

              <section className="card">
                <div className="card-top">
                  <h2>
                    {selectedDate === getToday()
                      ? "Today's Readings"
                      : `Readings for ${formatDate(selectedDate)}`}
                  </h2>
                  <span className="muted">{formatDate(selectedDate)}</span>
                </div>

                <div className="slots-grid">
                  {TIME_SLOTS.map((slot) => {
                    const match = daily.readings.find((item) => item.time_slot === slot);
                    return (
                      <div key={slot} className={match ? 'slot-item slot-done' : 'slot-item'}>
                        <span>{slot}</span>
                        <strong>{match ? match.value : '-'}</strong>
                      </div>
                    );
                  })}
                </div>

                {loading && !reportData ? (
                  <div className="loading">Loading readings...</div>
                ) : (
                  <ReadingsTable
                    readings={daily.readings}
                    onEdit={handleEdit}
                    onDelete={setDeletingReading}
                    onAddFirst={openAddModal}
                    emptyTitle={`No readings for ${formatDate(selectedDate)}`}
                    emptyText="Add up to 4 readings per day to track your glucose levels."
                  />
                )}
              </section>
            </>
          )}

          {tab === 'readings' && (
            <>
              <ReadingForm
                defaultDate={selectedDate}
                editingReading={editingReading}
                onCancelEdit={() => setEditingReading(null)}
                onSaved={(_, wasEdit) => {
                  setEditingReading(null);
                  setToast(wasEdit ? 'Reading updated.' : 'Reading added.');
                  loadData(selectedDate, page);
                }}
              />

              <section className="card">
                <div className="card-top">
                  <h2>All Your Readings</h2>
                  <span className="muted">
                    {readingsData.pagination.total} total reading
                    {readingsData.pagination.total === 1 ? '' : 's'}
                  </span>
                </div>

                <ReadingsTable
                  readings={readingsData.readings}
                  onEdit={handleEdit}
                  onDelete={setDeletingReading}
                  emptyTitle="No readings yet"
                  emptyText="Use the form above to add your first reading."
                />

                {readingsData.pagination.total > 0 && (
                  <div className="pagination">
                    <span className="muted">
                      Page {readingsData.pagination.page} of {readingsData.pagination.totalPages}
                    </span>
                    <div className="page-buttons">
                      <button
                        type="button"
                        className="btn btn-light btn-small"
                        disabled={readingsData.pagination.page <= 1}
                        onClick={() => setPage(page - 1)}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-light btn-small"
                        disabled={readingsData.pagination.page >= readingsData.pagination.totalPages}
                        onClick={() => setPage(page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'reports' && (
            <Reports
              reportData={reportData}
              selectedDate={selectedDate}
              onDateChange={(date) => {
                if (date) setSelectedDate(date);
              }}
            />
          )}
        </main>
      </div>

      {modalOpen && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal">
            <div className="modal-top">
              <h3 id="modal-title">
                {editingReading ? 'Edit Reading' : 'Add Blood Glucose Reading'}
              </h3>
              <button
                type="button"
                className="close-btn"
                aria-label="Close"
                onClick={() => {
                  setModalOpen(false);
                  setEditingReading(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <ReadingForm
              isModal
              defaultDate={selectedDate}
              editingReading={editingReading}
              onCancelEdit={() => {
                setModalOpen(false);
                setEditingReading(null);
              }}
              onSaved={handleModalSaved}
            />
          </div>
        </div>
      )}

      <ConfirmModal
        reading={deletingReading}
        busy={deleting}
        onCancel={() => setDeletingReading(null)}
        onConfirm={handleDelete}
      />

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
