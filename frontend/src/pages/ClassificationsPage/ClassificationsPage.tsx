import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import classificationsService, { Classification } from '../../services/classificationsService';
import { RootState } from '../../redux/store';
import { CheckCircle2, ShieldAlert, UserCheck } from 'lucide-react';

export default function ClassificationsPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [classifications, setClassifications] = useState<Classification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'my-assignments'>('pending');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Review Modal State
  const [selectedClassification, setSelectedClassification] = useState<Classification | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    reviewDecision: 'confirm_automated',
    category: 'misinformation',
    riskLevel: 'medium',
    reasoning: '',
    reviewNotes: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      
      let response;
      if (activeTab === 'pending') {
        response = await classificationsService.getPendingReviews({ page, limit: 10 });
      } else {
        response = await classificationsService.getMyAssignedReviews({ page, limit: 10 });
      }

      const payload = response.data || response;
      setClassifications(Array.isArray(payload) ? payload : payload.classifications || []);
      setTotalPages(response.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to load classifications:', error);
      setLoadError(true);
      toast.error('Unable to load classification queue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, page]);

  const handleAssign = async (classificationId: string) => {
    try {
      await classificationsService.assignReviewer(classificationId, user?._id);
      toast.success('Assigned successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to assign reviewer');
    }
  };

  const handleOpenReview = (classification: Classification) => {
    setSelectedClassification(classification);
    setReviewForm({
      reviewDecision: 'confirm_automated',
      category: classification.automatedClassification.primaryCategory,
      riskLevel: classification.automatedClassification.riskLevel,
      reasoning: '',
      reviewNotes: '',
    });
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassification) return;

    if (reviewForm.reviewDecision === 'override_classification' && !reviewForm.reasoning.trim()) {
      toast.error('Please enter a reasoning for the override');
      return;
    }

    setSubmittingReview(true);
    try {
      const payload = {
        // Satisfies backend model validator checking for body('humanReview.xxx')
        humanReview: {
          reviewDecision: reviewForm.reviewDecision,
          reviewNotes: reviewForm.reviewNotes,
        },
        // Satisfies backend service expecting fields directly on payload root
        reviewDecision: reviewForm.reviewDecision,
        reviewNotes: reviewForm.reviewNotes,
        finalClassification: {
          category: reviewForm.reviewDecision === 'override_classification' ? reviewForm.category : selectedClassification.automatedClassification.primaryCategory,
          riskLevel: reviewForm.reviewDecision === 'override_classification' ? reviewForm.riskLevel : selectedClassification.automatedClassification.riskLevel,
          reasoning: reviewForm.reasoning,
        },
      };

      await classificationsService.submitReview(selectedClassification._id, payload);
      toast.success('Review verdict submitted');
      setSelectedClassification(null);
      loadData();
    } catch (error) {
      toast.error('Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="page-shell">
      <PageHero
        kicker="Editorial review"
        title="Classifications Desk"
        description="Verify AI-flagged narratives, assign high-risk alerts, and submit human determinations to resolve misinformation reports."
      />

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('pending');
            setPage(1);
          }}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
            activeTab === 'pending'
              ? 'liquid-glass-nav-button text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Pending review queue
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('my-assignments');
            setPage(1);
          }}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
            activeTab === 'my-assignments'
              ? 'liquid-glass-nav-button text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          My assigned reviews
        </button>
      </div>

      {loading ? (
        <PageState variant="loading" message="Loading classifications" />
      ) : loadError ? (
        <PageState
          variant="error"
          message="Queue unavailable"
          description="We could not load the latest classifications."
          action={
            <button type="button" className="btn-primary" onClick={loadData}>
              Retry
            </button>
          }
        />
      ) : classifications.length === 0 ? (
        <SpotlightCard className="p-10 text-center" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-3xl text-foreground">All clear</h2>
          <p className="mt-3 text-muted-foreground">No reports require classification review at the moment.</p>
        </SpotlightCard>
      ) : (
        <div className="grid gap-6">
          {classifications.map((item) => (
            <SpotlightCard
              key={item._id}
              className="p-6"
              spotlightColor="rgba(255, 255, 255, 0.12)"
            >
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider">
                      {item.classificationId}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                      <ShieldAlert className="size-3.5" />
                      Risk: {item.automatedClassification?.riskLevel.toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Confidence: {Math.round((item.automatedClassification?.automatedConfidence || 0) * 100)}%
                    </span>
                  </div>

                  <h3 className="font-display text-2xl text-foreground">
                    {item.relatedReport?.targetAccount?.twitterHandle || 'Account'}
                  </h3>

                  <div className="rounded-xl bg-black/5 p-4 border border-border">
                    <p className="text-sm italic text-foreground/80 leading-relaxed font-sans">
                      "{item.contentAnalyzed?.content || item.relatedReport?.reportDetails?.description || 'No content details provided'}"
                    </p>
                  </div>

                  <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    Automated Category: <span className="font-bold text-foreground">{item.automatedClassification?.primaryCategory.replace('_', ' ')}</span>
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-2 md:items-end">
                  {item.humanReview?.reviewDecision ? (
                    <span className="flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      <CheckCircle2 className="size-3.5" />
                      Reviewed: {item.humanReview.reviewDecision.replace('_', ' ')}
                    </span>
                  ) : item.relatedReport?.processingStage?.humanReview?.assignedReviewer === user?._id || item.humanReview?.reviewedBy === user?._id ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => handleOpenReview(item)}
                    >
                      Review Verdict
                    </button>
                  ) : item.relatedReport?.processingStage?.humanReview?.assignedReviewer ? (
                    <span className="flex items-center gap-1.5 rounded-full border border-border bg-white/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                      <UserCheck className="size-3.5" />
                      Assigned to Reviewer
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => handleAssign(item._id)}
                    >
                      Assign to Me
                    </button>
                  )}
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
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
      ) : null}

      {/* Review Modal */}
      {selectedClassification ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <SpotlightCard className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-8" spotlightColor="rgba(255, 115, 0, 0.12)">
            <div className="mb-6 flex items-center justify-between">
              <h2 id="modal-title" className="font-display text-2xl text-foreground">Review Verdict</h2>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedClassification(null)}
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-5">
              <div>
                <label className="field-label" htmlFor="reviewDecision">Decision</label>
                <select
                  id="reviewDecision"
                  className="field-input"
                  value={reviewForm.reviewDecision}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewDecision: e.target.value })}
                >
                  <option value="confirm_automated">Confirm AI classification</option>
                  <option value="override_classification">Override classification</option>
                  <option value="needs_escalation">Escalate further</option>
                  <option value="insufficient_evidence">Insufficient evidence</option>
                </select>
              </div>

              {reviewForm.reviewDecision === 'override_classification' ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="field-label" htmlFor="override-category">Category</label>
                      <select
                        id="override-category"
                        className="field-input"
                        value={reviewForm.category}
                        onChange={(e) => setReviewForm({ ...reviewForm, category: e.target.value })}
                      >
                        <option value="misinformation">Misinformation</option>
                        <option value="hate_speech">Hate Speech</option>
                        <option value="spam">Spam</option>
                        <option value="legitimate">Legitimate</option>
                        <option value="inconclusive">Inconclusive</option>
                      </select>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="override-risk">Risk Level</label>
                      <select
                        id="override-risk"
                        className="field-input"
                        value={reviewForm.riskLevel}
                        onChange={(e) => setReviewForm({ ...reviewForm, riskLevel: e.target.value })}
                      >
                        <option value="very_low">Very Low</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="field-label" htmlFor="override-reason">Reasoning</label>
                    <textarea
                      id="override-reason"
                      rows={3}
                      className="field-input"
                      value={reviewForm.reasoning}
                      onChange={(e) => setReviewForm({ ...reviewForm, reasoning: e.target.value })}
                      placeholder="Explain why the AI classification should be overridden..."
                      required
                    />
                  </div>
                </>
              ) : null}

              <div>
                <label className="field-label" htmlFor="reviewNotes">Review Notes (Optional)</label>
                <textarea
                  id="reviewNotes"
                  rows={3}
                  className="field-input"
                  value={reviewForm.reviewNotes}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewNotes: e.target.value })}
                  placeholder="Additional notes for audit trail..."
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="btn-primary w-full"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review Verdict'}
              </button>
            </form>
          </SpotlightCard>
        </div>
      ) : null}
    </div>
  );
}
