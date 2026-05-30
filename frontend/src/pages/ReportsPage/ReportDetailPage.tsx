import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import { reportsService } from '../../services/reportsService';
import { useClientDate } from '../../utils/formatClientDate';
import { RootState } from '../../redux/store';
import { MessageSquare, Send, RefreshCw, Sliders } from 'lucide-react';

function CommentDate({ value }: { value: string }) {
  const formatted = useClientDate(value, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return <>{formatted || '—'}</>;
}

export default function ReportDetailPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Comments State
  const [comments, setComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newCommentText, setNewCommentText] = useState('');

  // Processing indicators
  const [nlpProcessing, setNlpProcessing] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const submittedAt = useClientDate(report?.createdAt ?? '', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const loadComments = async () => {
    if (!reportId) return;
    try {
      const response = await reportsService.getComments(reportId);
      setComments(response.data || []);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    const loadReport = async () => {
      if (!reportId) {
        return;
      }

      try {
        const response = await reportsService.getReportById(reportId);
        const payload = response.data as { report?: unknown } | Record<string, unknown>;
        setReport(('report' in payload ? payload.report : payload) as any);
      } catch {
        toast.error('Failed to load report');
        navigate('/reports');
      } finally {
        setLoading(false);
      }
    };

    loadReport();
    if (user && ['reviewer', 'government'].includes(user.userType)) {
      loadComments();
    } else {
      setCommentsLoading(false);
    }
  }, [navigate, reportId, user]);

  const handleStatusChange = async (newStatus: string) => {
    if (!reportId) return;
    setStatusUpdating(true);
    try {
      await reportsService.updateReportStatus(reportId, newStatus);
      setReport((prev: any) => ({ ...prev, status: newStatus }));
      toast.success('Report status updated');
    } catch {
      toast.error('Failed to update status');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleNlpRerun = async () => {
    if (!reportId) return;
    setNlpProcessing(true);
    try {
      await reportsService.processReportNLP(reportId);
      toast.success('NLP reprocessing initiated');
    } catch {
      toast.error('Failed to initiate NLP processing');
    } finally {
      setNlpProcessing(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportId || !newCommentText.trim()) return;

    try {
      const response = await reportsService.addComment(reportId, newCommentText.trim());
      if (response.success) {
        setComments((prev) => [...prev, response.data]);
        setNewCommentText('');
        toast.success('Comment added');
      }
    } catch {
      toast.error('Failed to add comment');
    }
  };

  if (loading) {
    return (
      <div className="page-shell">
        <PageState variant="loading" message="Loading report" />
      </div>
    );
  }

  if (!report) {
    return null;
  }

  const isReviewerOrGov = user && ['reviewer', 'government'].includes(user.userType);

  return (
    <div className="page-shell">
      <PageHero
        kicker="Report detail"
        title={report.targetAccount?.twitterHandle || 'Report'}
        description={report.reportId || report._id}
        actions={
          <button type="button" className="btn-secondary" onClick={() => navigate('/reports')}>
            Back to reports
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SpotlightCard className="p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-2xl text-foreground">Summary</h2>
          <p className="mt-4 text-muted-foreground">{report.reportDetails?.description}</p>
          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Status</p>
              <p className="mt-1 text-foreground capitalize">{report.status?.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Category</p>
              <p className="mt-1 text-foreground capitalize">{report.reportDetails?.category}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Urgency</p>
              <p className="mt-1 text-foreground capitalize">{report.reportDetails?.urgencyLevel || 'medium'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Submitted</p>
              <p className="mt-1 text-foreground">{submittedAt || '—'}</p>
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-2xl text-foreground">Evidence</h2>
          {(report.reportDetails?.evidence || []).length > 0 ? (
            <ul className="mt-4 space-y-3">
              {report.reportDetails.evidence.map((item: any, index: number) => (
                <li key={`${item.url || item.type}-${index}`}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-foreground/80 hover:text-foreground underline decoration-primary/30 hover:decoration-primary"
                  >
                    {item.url || item.description || item.type}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-muted-foreground">No evidence links were attached.</p>
          )}
        </SpotlightCard>
      </div>

      {isReviewerOrGov && (
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {/* Reviewer Desk Control Panel */}
          <div className="lg:col-span-1">
            <SpotlightCard className="p-6 h-full" spotlightColor="rgba(0, 132, 255, 0.12)">
              <div className="flex items-center gap-2 mb-6">
                <Sliders className="size-5 text-primary" />
                <h2 className="font-display text-xl text-foreground font-semibold">Reviewer Panel</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="field-label" htmlFor="status-select">Update Status</label>
                  <select
                    id="status-select"
                    className="field-input text-sm"
                    value={report.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={statusUpdating}
                  >
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="classified">Classified</option>
                    <option value="verified">Verified</option>
                    <option value="dismissed">Dismissed</option>
                    <option value="escalated">Escalated</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-border">
                  <p className="field-label">NLP Processing</p>
                  <p className="text-xs text-muted-foreground mb-3">
                    Manually trigger hybrid NLP classifier to analyze related tweets and re-evaluate risk scores.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary w-full text-xs flex items-center justify-center gap-2 py-2.5"
                    onClick={handleNlpRerun}
                    disabled={nlpProcessing}
                  >
                    <RefreshCw className={`size-3.5 ${nlpProcessing ? 'animate-spin' : ''}`} />
                    {nlpProcessing ? 'Analyzing...' : 'Rerun NLP Pipeline'}
                  </button>
                </div>
              </div>
            </SpotlightCard>
          </div>

          {/* Collaborator Comments Feed */}
          <div className="lg:col-span-2">
            <SpotlightCard className="p-6 flex flex-col h-full" spotlightColor="rgba(255, 255, 255, 0.12)">
              <div className="flex items-center gap-2 mb-6">
                <MessageSquare className="size-5 text-primary" />
                <h2 className="font-display text-xl text-foreground font-semibold">Fact-Check Collaboration Log</h2>
              </div>

              {/* Feed */}
              <div className="flex-1 overflow-y-auto max-h-[300px] mb-6 space-y-4 pr-1">
                {commentsLoading ? (
                  <p className="text-sm text-muted-foreground italic">Loading notes...</p>
                ) : comments.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic">No collaboration notes posted yet.</p>
                ) : (
                  <div className="space-y-4">
                    {comments.map((comment, index) => (
                      <div key={comment._id || index} className="rounded-xl border border-border bg-white/40 p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-foreground">
                              {comment.user?.username || 'System'}
                            </span>
                            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {comment.user?.userType || 'admin'}
                            </span>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            <CommentDate value={comment.createdAt} />
                          </span>
                        </div>
                        <p className="text-sm text-foreground/90 whitespace-pre-line">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form */}
              <form onSubmit={handleAddComment} className="mt-auto border-t border-border pt-4">
                <div className="flex gap-2">
                  <label htmlFor="new-comment" className="sr-only">Add collaborative note</label>
                  <input
                    id="new-comment"
                    className="field-input flex-1 py-2 px-4 text-sm"
                    placeholder="Add fact-check evidence or notes..."
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn-primary p-2.5 shrink-0 rounded-2xl">
                    <Send className="size-4" />
                    <span className="sr-only">Send note</span>
                  </button>
                </div>
              </form>
            </SpotlightCard>
          </div>
        </div>
      )}
    </div>
  );
}
