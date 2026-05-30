import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion, useReducedMotion } from 'framer-motion';
import PageHero from '../../components/layout/PageHero';
import PageState from '../../components/ui/PageState';
import SpotlightCard from '../../components/reactbits/SpotlightCard';
import RecentActivity from '../../components/Dashboard/RecentActivity';
import RiskDistributionChart from '../../components/Dashboard/RiskDistributionChart';
import TrendChart from '../../components/Dashboard/TrendChart';
import { Scene3D, CyberEnvironment, DataVisualization3D } from '../../components/Three';
import { getDashboardStats, getReportTrends } from '../../services/analyticsService';
import { RootState } from '../../redux/store';

export default function DashboardPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [stats, setStats] = useState<any>(null);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [riskData, setRiskData] = useState<any[]>([]);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [chartView, setChartView] = useState<'2d' | '3d'>('2d');
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const loadStats = async () => {
    try {
      setLoading(true);
      setLoadError(false);
        const [dashboardResponse, trendsResponse] = await Promise.all([
          getDashboardStats(),
          getReportTrends('7days'),
        ]);

        const dashboard = dashboardResponse.data;
        setStats(dashboard?.overview || dashboard);

        const riskColors: Record<string, string> = {
          critical: '#f87171',
          high: '#fbbf24',
          medium: '#3b82f6',
          low: '#94a3b8',
        };

        setRiskData(
          Object.entries(dashboard?.classificationsByRisk || {}).map(([name, value]) => ({
            name: name.charAt(0).toUpperCase() + name.slice(1),
            value: value as number,
            color: riskColors[name.toLowerCase()] || '#9aa7b2',
          }))
        );

        setRecentActivities(
          (dashboard?.recentReports || []).map((report: any) => ({
            id: report._id,
            type: 'report_submitted' as const,
            title: 'Report submitted',
            description: `${report.targetAccount?.twitterHandle || 'Account'} • ${report.reportDetails?.category || 'report'}`,
            timestamp: report.createdAt,
            userType: report.reportedBy?.userType,
            severity: report.reportDetails?.urgencyLevel,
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
      console.error('Failed to load dashboard stats:', error);
      setLoadError(true);
      toast.error('Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const metrics = [
    { label: 'Total reports', value: stats?.totalReports || 0 },
    { label: 'Classifications', value: stats?.totalClassifications || 0 },
    { label: 'Active users', value: stats?.totalUsers || 0 },
    { label: 'Avg processing', value: `${Math.round(stats?.averageProcessingTime || 0)}ms` },
  ];

  const cardVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.08,
        duration: 0.55,
        ease: [0.22, 1, 0.36, 1],
      },
    }),
  };

  return (
    <div className="page-shell">
      <PageHero
        kicker="Operations"
        title={`Welcome back, ${user?.username || 'reviewer'}`}
        description="Monitor intake volume, risk distribution, and the latest review activity from one editorial control surface."
        actions={
          <>
            <button type="button" className="btn-primary" onClick={() => navigate('/reports?action=create')}>
              Submit report
            </button>
            {user?.permissions?.includes('access_analytics') ? (
              <button type="button" className="btn-secondary" onClick={() => navigate('/analytics')}>
                Open analytics
              </button>
            ) : null}
          </>
        }
      />

      {loadError ? (
        <PageState
          variant="error"
          message="Dashboard unavailable"
          description="We could not load the latest review metrics. Try again in a moment."
          action={
            <button type="button" className="btn-primary" onClick={loadStats}>
              Retry
            </button>
          }
        />
      ) : (
        <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, i) => (
          <motion.div
            key={metric.label}
            custom={i}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
            variants={cardVariants}
          >
            <SpotlightCard className="p-5 animate-pulse-subtle" spotlightColor="rgba(255, 255, 255, 0.12)">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{metric.label}</p>
              <p className="mt-3 font-display text-4xl text-foreground">{metric.value}</p>
            </SpotlightCard>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <SpotlightCard className="p-6 flex flex-col justify-between" spotlightColor="rgba(255, 255, 255, 0.12)">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-foreground">Risk distribution</h2>
            <div className="flex items-center rounded-xl bg-black/5 p-1 text-[11px]">
              <button
                type="button"
                className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                  chartView === '2d'
                    ? 'bg-white shadow text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setChartView('2d')}
              >
                2D Chart
              </button>
              <button
                type="button"
                className={`rounded-lg px-2.5 py-1 font-medium transition cursor-pointer ${
                  chartView === '3d'
                    ? 'bg-white shadow text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setChartView('3d')}
              >
                3D Rings
              </button>
            </div>
          </div>
          <div className="mt-6 h-[300px] flex items-center justify-center relative overflow-hidden rounded-xl">
            {chartView === '2d' ? (
              <RiskDistributionChart data={riskData} loading={loading} />
            ) : (
              <div className="w-full h-full relative bg-[#050510]/5 backdrop-blur-sm rounded-xl">
                <Scene3D className="w-full h-full" camera={{ position: [0, 1.0, 3.5], fov: 60 }}>
                  <CyberEnvironment />
                  <DataVisualization3D
                    data={riskData.map(d => ({ value: d.value, label: d.name, color: d.color }))}
                    type="rings"
                    scale={1.0}
                  />
                </Scene3D>
                {/* 3D view legend overlay */}
                <div className="absolute bottom-2 left-2 right-2 flex flex-wrap justify-center gap-4 text-[10px] uppercase tracking-wider font-mono bg-white/40 p-2 rounded-lg backdrop-blur">
                  {riskData.map((d) => (
                    <span key={d.name} className="flex items-center gap-1.5 font-bold" style={{ color: d.color }}>
                      <span className="size-2 rounded-full" style={{ backgroundColor: d.color }} />
                      {d.name}: {d.value}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
          <h2 className="font-display text-2xl text-foreground">Recent activity</h2>
          <div className="mt-6">
            <RecentActivity activities={recentActivities} loading={loading} />
          </div>
        </SpotlightCard>
      </div>

      <SpotlightCard className="mt-6 p-6" spotlightColor="rgba(255, 255, 255, 0.12)">
        <h2 className="font-display text-2xl text-foreground">Seven-day report trend</h2>
        <div className="mt-6">
          <TrendChart data={trendData} loading={loading} title="" />
        </div>
      </SpotlightCard>
        </>
      )}
    </div>
  );
}

