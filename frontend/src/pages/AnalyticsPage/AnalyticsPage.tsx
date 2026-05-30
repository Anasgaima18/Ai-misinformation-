import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format, subDays } from 'date-fns';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import CategoryBarChart from '../../components/Analytics/CategoryBarChart';
import RiskDistributionChart from '../../components/Dashboard/RiskDistributionChart';
import TrendChart from '../../components/Dashboard/TrendChart';
import analyticsService, { getDashboardStats } from '../../services/analyticsService';
import { RootState } from '../../redux/store';

export default function AnalyticsPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [metrics, setMetrics] = useState({
    totalReports: 0,
    totalClassifications: 0,
    highRisk: 0,
    accuracy: 0,
  });
  const [trendData, setTrendData] = useState<any[]>([]);
  const [riskData, setRiskData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setLoadError(false);
      const [dashboardResponse, trendsResponse, metricsResponse] = await Promise.all([
        getDashboardStats({ dateFrom: dateRange.start, dateTo: dateRange.end }),
        analyticsService.getReportTrends({ period: '30days', dateFrom: dateRange.start, dateTo: dateRange.end }),
        analyticsService.getClassificationMetrics({ dateFrom: dateRange.start, dateTo: dateRange.end }),
      ]);

      const dashboard = dashboardResponse.data;
      const overview = (dashboard.overview ?? dashboard) as {
        totalReports?: number;
        totalClassifications?: number;
      };
      const riskDistribution = dashboard.classificationsByRisk || {};
      const categoryBreakdown = dashboard.reportsByCategory || {};
      const totalReports = overview.totalReports || 0;
      const totalCategories = Object.values(categoryBreakdown).reduce(
        (sum: number, count) => sum + Number(count),
        0
      );

      setMetrics({
        totalReports,
        totalClassifications: overview.totalClassifications || 0,
        highRisk: Number(riskDistribution.high || 0) + Number(riskDistribution.critical || 0),
        accuracy: Math.round((metricsResponse.data?.accuracy || 0) * 100) / 100,
      });

      setRiskData(
        Object.entries(riskDistribution).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value: value as number,
          color:
            name === 'critical'
              ? '#f87171'
              : name === 'high'
                ? '#fbbf24'
                : name === 'medium'
                  ? '#93c5fd'
                  : '#cbd5e1',
        }))
      );

      setCategoryData(
        Object.entries(categoryBreakdown).map(([category, count]) => ({
          category,
          count: count as number,
          percentage: totalCategories ? Math.round(((count as number) / totalCategories) * 100) : 0,
        }))
      );

      setTrendData(
        (trendsResponse.data || []).map((point: any) => ({
          date: point.date,
          reports: point.count,
          classifications: point.count,
          highRisk: point.categories?.misinformation || 0,
        }))
      );
    } catch (error) {
      console.error('Failed to load analytics:', error);
      setLoadError(true);
      toast.error('Unable to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (!user?.permissions?.includes('access_analytics')) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="page-shell">
      <PageHero
        kicker="Analytics"
        title="Review intelligence"
        description="Filter by date range and category to inspect report volume, classifier accuracy, and risk concentration."
        actions={
          <button type="button" className="btn-primary" onClick={loadAnalytics} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh data'}
          </button>
        }
      />

      {loadError ? (
        <PageState
          variant="error"
          message="Analytics unavailable"
          description="We could not load analytics for the selected range."
          action={
            <button type="button" className="btn-primary" onClick={loadAnalytics}>
              Retry
            </button>
          }
        />
      ) : null}

      <SpotlightCard className="p-6" spotlightColor="rgba(0, 132, 255, 0.12)">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="field-label" htmlFor="analytics-start">Start date</label>
            <input
              id="analytics-start"
              type="date"
              value={dateRange.start}
              onChange={(event) => setDateRange({ ...dateRange, start: event.target.value })}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="analytics-end">End date</label>
            <input
              id="analytics-end"
              type="date"
              value={dateRange.end}
              onChange={(event) => setDateRange({ ...dateRange, end: event.target.value })}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="analytics-category">Category</label>
            <select
              id="analytics-category"
              value={selectedFilter}
              onChange={(event) => setSelectedFilter(event.target.value)}
              className="field-input"
            >
              <option value="all">All categories</option>
              <option value="misinformation">Misinformation</option>
              <option value="hate_speech">Hate speech</option>
              <option value="fake_news">Fake news</option>
              <option value="manipulation">Manipulation</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" className="btn-secondary w-full" onClick={loadAnalytics} disabled={loading}>
              {loading ? 'Loading...' : 'Apply filters'}
            </button>
          </div>
        </div>
      </SpotlightCard>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total reports', value: String(metrics.totalReports) },
          { label: 'Classifications', value: String(metrics.totalClassifications) },
          { label: 'High risk', value: String(metrics.highRisk) },
          { label: 'Avg accuracy', value: `${metrics.accuracy}%` },
        ].map((metric) => (
          <SpotlightCard key={metric.label} className="p-5" spotlightColor="rgba(255, 255, 255, 0.12)">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{metric.label}</p>
            <p className="mt-3 font-display text-4xl text-foreground">{metric.value}</p>
          </SpotlightCard>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <SpotlightCard className="p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-2xl text-foreground">Risk distribution</h2>
          <div className="mt-6">
            <RiskDistributionChart data={riskData} loading={loading} />
          </div>
        </SpotlightCard>
        <SpotlightCard className="p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-2xl text-foreground">Category breakdown</h2>
          <div className="mt-6">
            <CategoryBarChart data={categoryData} loading={loading} />
          </div>
        </SpotlightCard>
      </div>

      <SpotlightCard className="mt-6 p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
        <h2 className="font-display text-2xl text-foreground">Thirty-day report trend</h2>
        <div className="mt-6">
          <TrendChart data={trendData} loading={loading} title="" />
        </div>
      </SpotlightCard>
    </div>
  );
}
