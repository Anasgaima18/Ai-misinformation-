import { useState, Suspense, useRef } from 'react';
import { format, subDays } from 'date-fns';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';
import TrendChart from '../../components/Dashboard/TrendChart';
import RiskDistributionChart from '../../components/Dashboard/RiskDistributionChart';
import CategoryBarChart from '../../components/Analytics/CategoryBarChart';

// 3D Background Components
function DataSphere({ position, color, scale = 1 }: { position: [number, number, number]; color: string; scale?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.2;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });
  
  return (
    <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position} scale={scale}>
        <icosahedronGeometry args={[1, 1]} />
        <MeshDistortMaterial color={color} distort={0.3} speed={2} transparent opacity={0.4} wireframe />
      </mesh>
    </Float>
  );
}

function DataRing({ position, color, rotationSpeed = 0.5 }: { position: [number, number, number]; color: string; rotationSpeed?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.PI / 2;
      meshRef.current.rotation.z = state.clock.elapsedTime * rotationSpeed;
    }
  });
  
  return (
    <mesh ref={meshRef} position={position}>
      <torusGeometry args={[2, 0.02, 16, 100]} />
      <meshStandardMaterial color={color} transparent opacity={0.6} />
    </mesh>
  );
}

function AnalyticsScene() {
  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[10, 10, 10]} intensity={0.4} color="#0A84FF" />
      <pointLight position={[-10, -5, 5]} intensity={0.3} color="#BF5AF2" />
      
      <DataSphere position={[-6, 3, -10]} color="#0A84FF" scale={1.2} />
      <DataSphere position={[6, -2, -12]} color="#BF5AF2" scale={0.8} />
      <DataSphere position={[0, 4, -15]} color="#30D158" scale={1} />
      
      <DataRing position={[0, 0, -10]} color="#0A84FF" rotationSpeed={0.3} />
      <DataRing position={[0, 0, -10]} color="#BF5AF2" rotationSpeed={-0.2} />
      
      <Stars radius={50} depth={50} count={1000} factor={3} saturation={0} fade speed={0.3} />
    </>
  );
}

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd'),
  });
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  const trendData = [
    { date: '2024-01-01', reports: 12, classifications: 10, highRisk: 3 },
    { date: '2024-01-02', reports: 15, classifications: 13, highRisk: 5 },
    { date: '2024-01-03', reports: 8, classifications: 7, highRisk: 2 },
    { date: '2024-01-04', reports: 20, classifications: 18, highRisk: 7 },
    { date: '2024-01-05', reports: 18, classifications: 16, highRisk: 6 },
    { date: '2024-01-06', reports: 14, classifications: 12, highRisk: 4 },
    { date: '2024-01-07', reports: 16, classifications: 14, highRisk: 5 },
  ];

  const riskData = [
    { name: 'Critical', value: 12, color: '#FF453A' },
    { name: 'High', value: 24, color: '#FF9F0A' },
    { name: 'Medium', value: 45, color: '#FFD60A' },
    { name: 'Low', value: 22, color: '#30D158' },
  ];

  const categoryData = [
    { category: 'misinformation', count: 45, percentage: 35 },
    { category: 'hate_speech', count: 32, percentage: 25 },
    { category: 'fake_news', count: 28, percentage: 22 },
    { category: 'manipulation', count: 18, percentage: 14 },
    { category: 'spam', count: 5, percentage: 4 },
  ];

  const handleApplyFilters = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1000);
  };

  return (
    <div className="relative min-h-screen">
      {/* 3D Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 1.5]}>
          <Suspense fallback={null}>
            <AnalyticsScene />
          </Suspense>
        </Canvas>
      </div>

      {/* Gradient Overlays */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 z-5 pointer-events-none" />
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 p-6 lg:p-8 space-y-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-4xl lg:text-5xl font-bold text-white tracking-tight">Analytics Dashboard</h1>
          <p className="text-gray-400 mt-2">
            Comprehensive insights and visualizations for misinformation detection
          </p>
        </motion.div>

        {/* Filters Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
              >
                <option value="all" className="bg-gray-900">All Categories</option>
                <option value="misinformation" className="bg-gray-900">Misinformation</option>
                <option value="hate_speech" className="bg-gray-900">Hate Speech</option>
                <option value="fake_news" className="bg-gray-900">Fake News</option>
                <option value="manipulation" className="bg-gray-900">Manipulation</option>
              </select>
            </div>
            <div className="flex items-end">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleApplyFilters}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold shadow-lg shadow-cyan-500/25 disabled:opacity-50"
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Total Reports', value: '103', change: '+12%', color: 'text-green-400', icon: '📊', gradient: 'from-cyan-500 to-blue-600' },
            { label: 'Classifications', value: '90', change: '+8%', color: 'text-green-400', icon: '🏷️', gradient: 'from-green-500 to-emerald-600' },
            { label: 'High Risk', value: '32', change: '+15%', color: 'text-red-400', icon: '⚠️', gradient: 'from-red-500 to-orange-600' },
            { label: 'Avg Accuracy', value: '87.5%', change: '+2.3%', color: 'text-green-400', icon: '🎯', gradient: 'from-purple-500 to-pink-600' },
          ].map((metric, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-cyan-500/30 transition-all"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">{metric.label}</p>
                  <p className="text-3xl font-bold text-white mt-2">{metric.value}</p>
                  <p className={`text-sm mt-1 ${metric.color}`}>{metric.change} from last month</p>
                </div>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${metric.gradient} flex items-center justify-center shadow-lg`}>
                  <span className="text-2xl">{metric.icon}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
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
            transition={{ delay: 0.5 }}
            className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
          >
            <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" />
              Category Breakdown
            </h3>
            <CategoryBarChart data={categoryData} loading={loading} />
          </motion.div>
        </div>

        {/* Trend Chart - Full Width */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
        >
          <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-gradient-to-r from-green-500 to-cyan-500" />
            Report Trends
          </h3>
          <TrendChart data={trendData} loading={loading} />
        </motion.div>
      </div>
    </div>
  );
}
