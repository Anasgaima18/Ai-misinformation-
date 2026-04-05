import { useEffect, useState, Suspense, useRef } from 'react';
import { getMyReports, createReport } from '../../services/reportsService';
import { analyzeText } from '../../services/nlpService';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, Sphere, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';
import toast from 'react-hot-toast';

// 3D Components
function FloatingDocument({ position, rotation }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
    }
  });
  
  return (
    <Float speed={1} rotationIntensity={0.2} floatIntensity={0.3}>
      <mesh ref={meshRef} position={position} rotation={rotation || [0, 0, 0]}>
        <boxGeometry args={[1.2, 1.6, 0.05]} />
        <meshStandardMaterial color="#0A84FF" transparent opacity={0.3} />
      </mesh>
      <mesh position={[position[0], position[1], position[2] + 0.03]}>
        <planeGeometry args={[1, 0.1]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.5} />
      </mesh>
    </Float>
  );
}

function DataFlow() {
  const points = useRef<THREE.Points>(null);
  const particleCount = 500;
  
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 15 - 10;
  }
  
  useFrame(() => {
    if (points.current) {
      const positionArray = points.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        positionArray[i * 3 + 1] -= 0.02;
        if (positionArray[i * 3 + 1] < -10) {
          positionArray[i * 3 + 1] = 10;
        }
      }
      points.current.geometry.attributes.position.needsUpdate = true;
    }
  });
  
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={particleCount} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#0A84FF" transparent opacity={0.6} sizeAttenuation />
    </points>
  );
}

function ReportsScene() {
  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[10, 10, 10]} intensity={0.4} color="#0A84FF" />
      <pointLight position={[-10, -5, 5]} intensity={0.3} color="#BF5AF2" />
      
      <FloatingDocument position={[-6, 2, -8]} rotation={[0.1, 0.2, 0]} />
      <FloatingDocument position={[5, -1, -10]} rotation={[-0.1, -0.3, 0]} />
      <FloatingDocument position={[-3, -3, -6]} rotation={[0, 0.1, 0.1]} />
      
      <Float speed={2} rotationIntensity={0.5}>
        <Sphere args={[1, 32, 32]} position={[6, 3, -12]}>
          <MeshDistortMaterial color="#30D158" distort={0.4} speed={2} transparent opacity={0.4} />
        </Sphere>
      </Float>
      
      <DataFlow />
      <Stars radius={50} depth={50} count={800} factor={3} saturation={0} fade speed={0.3} />
    </>
  );
}

// Report Card Component
function ReportCard({ report, onClick }: { report: any; onClick: () => void }) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'submitted': return { bg: 'bg-yellow-500/20', text: 'text-yellow-300', border: 'border-yellow-500/30', icon: '⏳' };
      case 'under_review': return { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30', icon: '🔍' };
      case 'verified': return { bg: 'bg-green-500/20', text: 'text-green-300', border: 'border-green-500/30', icon: '✓' };
      case 'rejected': return { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30', icon: '✗' };
      default: return { bg: 'bg-gray-500/20', text: 'text-gray-300', border: 'border-gray-500/30', icon: '•' };
    }
  };

  const statusConfig = getStatusConfig(report.status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01, y: -2 }}
      onClick={onClick}
      className="p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 hover:border-cyan-500/30 transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <h3 className="font-bold text-lg text-white group-hover:text-cyan-400 transition-colors">
              {report.targetAccount?.twitterHandle || 'Unknown Account'}
            </h3>
            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} flex items-center gap-1`}>
              <span>{statusConfig.icon}</span>
              {report.status.replace('_', ' ')}
            </span>
          </div>
          
          <p className="text-gray-300 text-sm mb-4 line-clamp-2">
            {report.reportDetails?.description}
          </p>
          
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-500/50" />
              {report.reportDetails?.category || 'Uncategorized'}
            </span>
            <span className="text-gray-600">•</span>
            <span>{new Date(report.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
        
        <motion.div
          whileHover={{ x: 5 }}
          className="p-3 rounded-xl bg-white/5 text-gray-400 group-hover:text-cyan-400 group-hover:bg-cyan-500/10 transition-all"
        >
          →
        </motion.div>
      </div>
    </motion.div>
  );
}

// Create Report Modal
function CreateReportModal({ isOpen, onClose, onSubmit, loading }: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    twitterHandle: '',
    twitterId: '',
    category: 'misinformation',
    description: '',
    evidenceUrls: '',
    severity: 'medium'
  });
  const [nlpAnalysis, setNlpAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    if (!formData.description.trim()) {
      toast.error('Please enter a description to analyze');
      return;
    }
    setAnalyzing(true);
    try {
      const response = await analyzeText(formData.description);
      setNlpAnalysis(response.data.data);
      toast.success('Content analyzed successfully');
    } catch (error) {
      toast.error('Failed to analyze content');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      targetAccount: {
        twitterHandle: formData.twitterHandle,
        twitterId: formData.twitterId
      },
      reportDetails: {
        category: formData.category,
        description: formData.description,
        evidenceUrls: formData.evidenceUrls.split('\n').filter(url => url.trim()),
        severity: formData.severity
      },
      nlpAnalysis
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gray-900/95 backdrop-blur-2xl border border-white/10 p-8"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Submit New Report</h2>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Twitter Handle</label>
                  <input
                    type="text"
                    value={formData.twitterHandle}
                    onChange={(e) => setFormData({ ...formData, twitterHandle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
                    placeholder="@username"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Twitter ID (Optional)</label>
                  <input
                    type="text"
                    value={formData.twitterId}
                    onChange={(e) => setFormData({ ...formData, twitterId: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50"
                    placeholder="123456789"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="misinformation" className="bg-gray-900">Misinformation</option>
                    <option value="hate_speech" className="bg-gray-900">Hate Speech</option>
                    <option value="fake_news" className="bg-gray-900">Fake News</option>
                    <option value="manipulation" className="bg-gray-900">Manipulation</option>
                    <option value="spam" className="bg-gray-900">Spam</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
                  >
                    <option value="low" className="bg-gray-900">Low</option>
                    <option value="medium" className="bg-gray-900">Medium</option>
                    <option value="high" className="bg-gray-900">High</option>
                    <option value="critical" className="bg-gray-900">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 resize-none"
                  placeholder="Describe the suspicious content or activity..."
                  required
                />
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="mt-2 px-4 py-2 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  {analyzing ? 'Analyzing...' : '🤖 Analyze with AI'}
                </button>
              </div>

              {nlpAnalysis && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20"
                >
                  <h4 className="text-sm font-medium text-cyan-300 mb-3">AI Analysis Results</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Sentiment:</span>
                      <span className="ml-2 text-white">{nlpAnalysis.sentiment?.label || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Misinformation:</span>
                      <span className="ml-2 text-white">{nlpAnalysis.misinformation?.label || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Hate Speech:</span>
                      <span className="ml-2 text-white">{nlpAnalysis.hateSpeech?.label || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Confidence:</span>
                      <span className="ml-2 text-white">{Math.round((nlpAnalysis.confidence || 0) * 100)}%</span>
                    </div>
                  </div>
                </motion.div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Evidence URLs (one per line)</label>
                <textarea
                  value={formData.evidenceUrls}
                  onChange={(e) => setFormData({ ...formData, evidenceUrls: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 resize-none"
                  placeholder="https://twitter.com/user/status/123..."
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    loadReports();
    if (searchParams.get('action') === 'create') {
      setShowModal(true);
    }
  }, [searchParams]);

  const loadReports = async () => {
    try {
      const response = await getMyReports();
      // Handle both direct array and paginated response
      const reportsData = response.data || response;
      setReports(Array.isArray(reportsData) ? reportsData : []);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = async (data: any) => {
    setSubmitting(true);
    try {
      await createReport(data);
      toast.success('Report submitted successfully!');
      setShowModal(false);
      loadReports();
    } catch (error) {
      toast.error('Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      {/* 3D Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 1.5]}>
          <Suspense fallback={null}>
            <ReportsScene />
          </Suspense>
        </Canvas>
      </div>

      {/* Gradient Overlays */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 z-5 pointer-events-none" />
      <div className="fixed top-20 right-0 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />
      <div className="fixed bottom-0 left-20 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[150px] z-5 pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 p-6 lg:p-8 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white tracking-tight">
              My Reports
            </h1>
            <p className="text-gray-400 mt-2">
              Track and manage your submitted reports
            </p>
          </div>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowModal(true)}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-bold shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all flex items-center gap-2"
          >
            <span className="text-xl">+</span> New Report
          </motion.button>
        </motion.div>

        {/* Reports List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-4" />
            <p className="text-gray-400">Loading reports...</p>
          </div>
        ) : reports.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 px-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-5xl">📝</span>
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">No reports yet</h3>
            <p className="text-gray-400 mb-8 max-w-md mx-auto">
              You haven't submitted any reports yet. Help us combat misinformation by reporting suspicious content.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowModal(true)}
              className="px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-medium border border-white/10 transition-all"
            >
              Submit Your First Report
            </motion.button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {reports.map((report, index) => (
              <motion.div
                key={report._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <ReportCard report={report} onClick={() => navigate(`/reports/${report._id}`)} />
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Create Report Modal */}
      <CreateReportModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreateReport}
        loading={submitting}
      />
    </div>
  );
}
