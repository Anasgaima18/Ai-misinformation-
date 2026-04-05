import { useEffect, useState, Suspense, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../../redux/store';
import { getDashboardStats } from '../../services/analyticsService';
import { useNavigate } from 'react-router-dom';
import { logoutUser } from '../../redux/slices/authSlice';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';
import RecentActivity from '../../components/Dashboard/RecentActivity';
import RiskDistributionChart from '../../components/Dashboard/RiskDistributionChart';
import TrendChart from '../../components/Dashboard/TrendChart';

// 3D Background Components
function FloatingCube({ position, color, speed = 1 }: { position: [number, number, number]; color: string; speed?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * speed * 0.5) * 0.3;
      meshRef.current.rotation.y = state.clock.elapsedTime * speed * 0.2;
    }
  });
  
  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
      <mesh ref={meshRef} position={position}>
        <boxGeometry args={[1, 1, 1]} />
        <MeshDistortMaterial color={color} distort={0.3} speed={2} transparent opacity={0.6} />
      </mesh>
    </Float>
  );
}

function DataOrb({ position, scale = 1, color }: { position: [number, number, number]; scale?: number; color: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(scale + Math.sin(state.clock.elapsedTime * 2) * 0.1);
    }
  });
  
  return (
    <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position}>
        <icosahedronGeometry args={[0.6, 2]} />
        <MeshDistortMaterial color={color} distort={0.4} speed={3} transparent opacity={0.5} wireframe />
      </mesh>
    </Float>
  );
}

function DashboardScene() {
  return (
    <>
      <ambientLight intensity={0.15} />
      <pointLight position={[10, 10, 10]} intensity={0.5} color="#0A84FF" />
      <pointLight position={[-10, -10, -10]} intensity={0.3} color="#BF5AF2" />
      
      <FloatingCube position={[-6, 3, -8]} color="#0A84FF" speed={0.5} />
      <FloatingCube position={[6, -2, -10]} color="#BF5AF2" speed={0.7} />
      <FloatingCube position={[4, 4, -12]} color="#30D158" speed={0.3} />
      
      <DataOrb position={[-4, -3, -6]} color="#FF9F0A" />
      <DataOrb position={[5, 2, -7]} color="#FF453A" />
      
      <Stars radius={50} depth={50} count={1000} factor={3} saturation={0} fade speed={0.5} />
    </>
  );
}

// Stat Card with 3D-like effect
function StatCard({ label, value, color, icon, delay }: { 
  label: string; 
  value: string | number; 
  color: string;
  icon: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, y: -5 }}
      className="relative group"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-cyan-500/30 transition-all duration-300">
        <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${color} opacity-10 rounded-bl-[40px] -mr-2 -mt-2 transition-opacity group-hover:opacity-20`} />
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
            <span className="text-2xl">{icon}</span>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-400">{label}</h3>
            <p className="text-3xl font-bold text-white tracking-tight mt-1">{value}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Quick Action Card
function ActionCard({ title, description, onClick, gradient, delay }: {
  title: string;
  description: string;
  onClick: () => void;
  gradient: string;
  delay: number;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02, x: 5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`p-6 rounded-2xl bg-gradient-to-br ${gradient} text-left group relative overflow-hidden`}
    >
      <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors duration-300" />
      <div className="relative z-10">
        <h3 className="font-bold text-white text-lg mb-2 flex items-center gap-2">
          {title}
          <span className="transform group-hover:translate-x-2 transition-transform">→</span>
        </h3>
        <p className="text-sm text-white/70">{description}</p>
      </div>
    </motion.button>
  );
}

export default function DashboardPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const recentActivities = [
    {
      id: '1',
      type: 'report_submitted' as const,
      title: 'New Report Submitted',
      description: 'Suspicious Twitter account reported by @journalist_user',
      timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      severity: 'high' as const,
      userType: 'journalist',
    },
    {
      id: '2',
      type: 'classification_completed' as const,
      title: 'Classification Completed',
      description: 'Report #RPT-123 classified as misinformation',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      severity: 'medium' as const,
    },
    {
      id: '3',
      type: 'review_submitted' as const,
      title: 'Human Review Submitted',
      description: 'Reviewer confirmed automated classification for Report #RPT-122',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      userType: 'reviewer',
    },
  ];

  const riskData = [
    { name: 'Critical', value: 5, color: '#FF453A' },
    { name: 'High', value: 12, color: '#FF9F0A' },
    { name: 'Medium', value: 8, color: '#FFD60A' },
    { name: 'Low', value: 6, color: '#30D158' },
  ];

  const trendData = [
    { date: 'Mon', reports: 3, classifications: 2, highRisk: 1 },
    { date: 'Tue', reports: 5, classifications: 4, highRisk: 2 },
    { date: 'Wed', reports: 2, classifications: 2, highRisk: 0 },
    { date: 'Thu', reports: 7, classifications: 6, highRisk: 3 },
    { date: 'Fri', reports: 6, classifications: 5, highRisk: 2 },
    { date: 'Sat', reports: 4, classifications: 3, highRisk: 1 },
    { date: 'Today', reports: 4, classifications: 3, highRisk: 1 },
  ];

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const response = await getDashboardStats();
      setStats(response.data?.overview || response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    dispatch(logoutUser(false));
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div className="relative min-h-screen">
      {/* 3D Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 1.5]}>
          <Suspense fallback={null}>
            <DashboardScene />
          </Suspense>
        </Canvas>
      </div>

      {/* Gradient Overlays */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 z-5 pointer-events-none" />
      <div className="fixed top-0 left-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 p-6 lg:p-8 space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white tracking-tight">
              Dashboard
            </h1>
            <p className="text-gray-400 mt-2">
              Real-time overview of misinformation detection system
            </p>
          </div>

          <div className="flex items-center gap-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 text-sm text-gray-300"
            >
              Welcome, <span className="text-white font-bold">{user?.username}</span>
            </motion.div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="px-5 py-3 rounded-2xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all font-medium"
            >
              Logout
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard label="Total Reports" value={stats?.totalReports || 0} color="from-cyan-500 to-blue-600" icon="📊" delay={0.1} />
          <StatCard label="Classifications" value={stats?.totalClassifications || 0} color="from-purple-500 to-pink-600" icon="🏷️" delay={0.2} />
          <StatCard label="Active Users" value={stats?.totalUsers || 0} color="from-pink-500 to-rose-600" icon="👥" delay={0.3} />
          <StatCard label="Avg Processing" value={`${Math.round(stats?.averageProcessingTime || 0)}ms`} color="from-green-500 to-emerald-600" icon="⚡" delay={0.4} />
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
        >
          <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
            <span className="w-2 h-8 bg-gradient-to-b from-cyan-500 to-purple-500 rounded-full" />
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ActionCard
              title="Submit Report"
              description="Report suspicious accounts or content"
              onClick={() => navigate('/reports?action=create')}
              gradient="from-cyan-500/20 to-blue-500/20 border border-cyan-500/20"
              delay={0.4}
            />
            <ActionCard
              title="View Reports"
              description="Check status of your submissions"
              onClick={() => navigate('/reports')}
              gradient="from-purple-500/20 to-pink-500/20 border border-purple-500/20"
              delay={0.5}
            />
            {user?.permissions.includes('access_analytics') && (
              <ActionCard
                title="Analytics"
                description="Explore system-wide statistics"
                onClick={() => navigate('/analytics')}
                gradient="from-green-500/20 to-emerald-500/20 border border-green-500/20"
                delay={0.6}
              />
            )}
          </div>
        </motion.div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
          >
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-gradient-to-r from-red-500 to-orange-500" />
              Risk Distribution
            </h3>
            <RiskDistributionChart data={riskData} loading={loading} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
          >
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500" />
              Recent Activity
            </h3>
            <RecentActivity activities={recentActivities} loading={loading} />
          </motion.div>
        </div>

        {/* Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
        >
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-gradient-to-r from-green-500 to-cyan-500" />
            Reports Trend (Last 7 Days)
          </h3>
          <TrendChart data={trendData} loading={loading} title="" />
        </motion.div>
      </div>
    </div>
  );
}
