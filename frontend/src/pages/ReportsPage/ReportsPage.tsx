import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import { analyzeText } from '../../services/nlpService';
import reportsService, { createReport, getMyReports, getReports } from '../../services/reportsService';
import { useClientDate } from '../../utils/formatClientDate';
import { RootState } from '../../redux/store';

type ReportRecord = {
  _id: string;
  targetAccount?: { twitterHandle?: string };
  reportDetails?: { description?: string; category?: string; urgencyLevel?: string };
  status: string;
  createdAt: string;
};

function ReportDate({ value }: { value: string }) {
  const formatted = useClientDate(value, { month: 'short', day: 'numeric', year: 'numeric' });
  return <>{formatted || '—'}</>;
}

export default function ReportsPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [nlpAnalysis, setNlpAnalysis] = useState<any>(null);

  // Filters State
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [urgencyFilter, setUrgencyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [formData, setFormData] = useState({
    twitterHandle: '',
    twitterId: '',
    category: 'misinformation',
    description: '',
    evidenceUrls: '',
    severity: 'medium',
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const loadReports = async () => {
    try {
      setLoading(true);
      setLoadError(false);

      const isReviewerOrGov = user && ['reviewer', 'government'].includes(user.userType);

      const filters: any = { page };
      if (categoryFilter !== 'all') filters.category = categoryFilter;
      if (urgencyFilter !== 'all') filters.urgencyLevel = urgencyFilter;
      if (statusFilter !== 'all') filters.status = statusFilter;
      if (stateFilter !== 'all') filters.state = stateFilter;

      const response = isReviewerOrGov
        ? await getReports(filters)
        : await getMyReports(filters);

      const reportsData: any = response.data || response;
      setReports(Array.isArray(reportsData) ? reportsData : reportsData.reports || []);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to load reports:', error);
      setLoadError(true);
      toast.error('Unable to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
    if (searchParams.get('action') === 'create') {
      setShowModal(true);
    }
  }, [searchParams, categoryFilter, urgencyFilter, statusFilter, stateFilter, page]);

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      toast.loading(`Preparing ${format.toUpperCase()} export...`, { id: 'export' });
      const filters: any = {};
      if (categoryFilter !== 'all') filters.category = categoryFilter;
      if (urgencyFilter !== 'all') filters.urgencyLevel = urgencyFilter;
      if (statusFilter !== 'all') filters.status = statusFilter;
      if (stateFilter !== 'all') filters.state = stateFilter;

      const blob = await reportsService.exportReports(filters, format);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `reports-ledger-${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Ledger exported successfully', { id: 'export' });
    } catch {
      toast.error('Failed to export ledger', { id: 'export' });
    }
  };

  useEffect(() => {
    if (!showModal) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowModal(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  const handleAnalyze = async () => {
    if (!formData.description.trim()) {
      toast.error('Enter a description before analysis');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await analyzeText(formData.description);
      setNlpAnalysis(response.data?.data);
      toast.success('Content analyzed');
    } catch {
      toast.error('Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCreateReport = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const handle = formData.twitterHandle.trim();
      await createReport({
        targetAccount: {
          twitterHandle: handle.startsWith('@') ? handle : `@${handle}`,
          ...(formData.twitterId.trim() ? { twitterUserId: formData.twitterId.trim() } : {}),
        },
        reportDetails: {
          category: formData.category,
          description: formData.description,
          urgencyLevel: formData.severity as 'low' | 'medium' | 'high' | 'critical',
          evidence: formData.evidenceUrls
            .split('\n')
            .map((url) => url.trim())
            .filter(Boolean)
            .map((url) => ({ type: 'link' as const, url })),
        },
      });
      toast.success('Report submitted');
      setShowModal(false);
      setNlpAnalysis(null);
      loadReports();
    } catch {
      toast.error('Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <PageHero
        kicker="Intake"
        title="Reports queue"
        description="Submit suspicious accounts, track review status, and open each report for evidence and classification context."
        actions={
          <button type="button" className="btn-primary" onClick={() => setShowModal(true)}>
            New report
          </button>
        }
      />

      {/* Filtering & Export Panel */}
      {user && ['reviewer', 'government'].includes(user.userType) && (
        <SpotlightCard className="mb-6 p-6" spotlightColor="rgba(0, 132, 255, 0.12)">
          <div className="grid gap-4 md:grid-cols-5">
            <div>
              <label className="field-label" htmlFor="category-filter">Category</label>
              <select
                id="category-filter"
                className="field-input"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All categories</option>
                <option value="misinformation">Misinformation</option>
                <option value="fake_news">Fake news</option>
                <option value="hate_speech">Hate speech</option>
                <option value="manipulation">Manipulation</option>
                <option value="spam">Spam</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="urgency-filter">Urgency</label>
              <select
                id="urgency-filter"
                className="field-input"
                value={urgencyFilter}
                onChange={(e) => {
                  setUrgencyFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All urgencies</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="status-filter">Status</label>
              <select
                id="status-filter"
                className="field-input"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="classified">Classified</option>
                <option value="verified">Verified</option>
                <option value="dismissed">Dismissed</option>
                <option value="escalated">Escalated</option>
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="state-filter">State</label>
              <select
                id="state-filter"
                className="field-input"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All regions</option>
                <option value="Telangana">Telangana</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
              </select>
            </div>

            <div className="flex gap-2 items-end">
              <button
                type="button"
                className="btn-secondary w-full py-2.5 px-3 text-xs"
                onClick={() => handleExport('csv')}
              >
                CSV
              </button>
              <button
                type="button"
                className="btn-secondary w-full py-2.5 px-3 text-xs"
                onClick={() => handleExport('json')}
              >
                JSON
              </button>
            </div>
          </div>
        </SpotlightCard>
      )}

      {loading ? (
        <PageState variant="loading" message="Loading reports" />
      ) : loadError ? (
        <PageState
          variant="error"
          message="Reports unavailable"
          description="We could not load your submitted reports."
          action={
            <button type="button" className="btn-primary" onClick={loadReports}>
              Retry
            </button>
          }
        />
      ) : reports.length === 0 ? (
        <SpotlightCard className="p-10 text-center" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-3xl text-foreground">No reports yet</h2>
          <p className="mt-3 text-muted-foreground">Start with a suspicious account, supporting links, and a concise narrative.</p>
          <button type="button" className="btn-secondary mt-6" onClick={() => setShowModal(true)}>
            Submit first report
          </button>
        </SpotlightCard>
      ) : (
        <div className="grid gap-4">
          {reports.map((report) => (
            <SpotlightCard
              key={report._id}
              className="cursor-pointer p-6 transition hover:-translate-y-0.5"
              spotlightColor="rgba(255, 255, 255, 0.12)"
            >
              <button type="button" className="w-full text-left" onClick={() => navigate(`/reports/${report._id}`)}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl text-foreground">{report.targetAccount?.twitterHandle || 'Unknown account'}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{report.reportDetails?.description}</p>
                  </div>
                  <span className="status-chip">
                    {report.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {report.reportDetails?.category} • <ReportDate value={report.createdAt} />
                </p>
              </button>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button
            type="button"
            className="btn-secondary px-4 py-2"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <span className="inline-flex items-center px-4 py-2 text-sm text-muted-foreground font-mono">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary px-4 py-2"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      )}

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur" role="presentation">
          <SpotlightCard className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-8" spotlightColor="rgba(0, 132, 255, 0.12)">
            <div className="mb-6 flex items-center justify-between">
              <h2 id="submit-report-title" className="font-display text-3xl text-foreground">Submit report</h2>
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="twitterHandle">Twitter handle</label>
                  <input id="twitterHandle" className="field-input" value={formData.twitterHandle} onChange={(event) => setFormData((current) => ({ ...current, twitterHandle: event.target.value }))} required />
                </div>
                <div>
                  <label className="field-label" htmlFor="twitterId">Twitter ID</label>
                  <input id="twitterId" className="field-input" value={formData.twitterId} onChange={(event) => setFormData((current) => ({ ...current, twitterId: event.target.value }))} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="category">Category</label>
                  <select id="category" className="field-input" value={formData.category} onChange={(event) => setFormData((current) => ({ ...current, category: event.target.value }))}>
                    <option value="misinformation">Misinformation</option>
                    <option value="hate_speech">Hate speech</option>
                    <option value="fake_news">Fake news</option>
                    <option value="manipulation">Manipulation</option>
                    <option value="spam">Spam</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="severity">Urgency</label>
                  <select id="severity" className="field-input" value={formData.severity} onChange={(event) => setFormData((current) => ({ ...current, severity: event.target.value }))}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="description">Description</label>
                <textarea id="description" rows={4} className="field-input" value={formData.description} onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))} required />
                <button type="button" className="btn-secondary mt-3" onClick={handleAnalyze} disabled={analyzing}>
                  {analyzing ? 'Analyzing...' : 'Run NLP analysis'}
                </button>
              </div>

              {nlpAnalysis ? (
                <div className="rounded-2xl border border-border bg-white/70 p-4 text-sm text-muted-foreground">
                  <p>Category: {nlpAnalysis.classification?.primaryCategory || 'N/A'}</p>
                  <p>Risk: {nlpAnalysis.classification?.riskLevel || 'N/A'}</p>
                  <p>Confidence: {Math.round((nlpAnalysis.classification?.confidence || 0) * 100)}%</p>
                </div>
              ) : null}

              <div>
                <label className="field-label" htmlFor="evidenceUrls">Evidence URLs</label>
                <textarea id="evidenceUrls" rows={3} className="field-input" value={formData.evidenceUrls} onChange={(event) => setFormData((current) => ({ ...current, evidenceUrls: event.target.value }))} />
              </div>

              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit report'}
              </button>
            </form>
          </SpotlightCard>
        </div>
      ) : null}
    </div>
  );
}
