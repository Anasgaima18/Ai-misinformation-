import React from 'react';
import { NLPAnalysisResult } from '../../services/nlpService';

interface NLPAnalysisCardProps {
  analysis: NLPAnalysisResult | null;
  loading?: boolean;
}

const NLPAnalysisCard: React.FC<NLPAnalysisCardProps> = ({ analysis, loading }) => {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return null;
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.7) return 'text-red-600';
    if (score >= 0.4) return 'text-yellow-600';
    return 'text-green-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          AI Analysis Results
        </h3>
        <span className="text-xs text-gray-500">
          {analysis.metadata.processingTime}ms
        </span>
      </div>

      {/* Classification */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Classification:</span>
          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getRiskColor(analysis.classification.riskLevel)}`}>
            {analysis.classification.primaryCategory.replace('_', ' ').toUpperCase()}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Risk Level:</span>
          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getRiskColor(analysis.classification.riskLevel)}`}>
            {analysis.classification.riskLevel.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Confidence:</span>
          <div className="flex items-center gap-2">
            <div className="w-32 bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full"
                style={{ width: `${analysis.classification.confidence * 100}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium text-gray-900">
              {(analysis.classification.confidence * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Risk Scores */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Risk Scores</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Misinformation</span>
              <span className={`text-xs font-semibold ${getScoreColor(analysis.scores.misinformation)}`}>
                {(analysis.scores.misinformation * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${analysis.scores.misinformation >= 0.7 ? 'bg-red-500' : analysis.scores.misinformation >= 0.4 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${analysis.scores.misinformation * 100}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Hate Speech</span>
              <span className={`text-xs font-semibold ${getScoreColor(analysis.scores.hateSpeech)}`}>
                {(analysis.scores.hateSpeech * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${analysis.scores.hateSpeech >= 0.7 ? 'bg-red-500' : analysis.scores.hateSpeech >= 0.4 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${analysis.scores.hateSpeech * 100}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Toxicity</span>
              <span className={`text-xs font-semibold ${getScoreColor(analysis.scores.toxicity)}`}>
                {(analysis.scores.toxicity * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${analysis.scores.toxicity >= 0.7 ? 'bg-red-500' : analysis.scores.toxicity >= 0.4 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${analysis.scores.toxicity * 100}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Overall Risk</span>
              <span className={`text-xs font-semibold ${getScoreColor(analysis.scores.overallRisk)}`}>
                {(analysis.scores.overallRisk * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${analysis.scores.overallRisk >= 0.7 ? 'bg-red-500' : analysis.scores.overallRisk >= 0.4 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${analysis.scores.overallRisk * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Explainability */}
      {analysis.explainability.triggers.length > 0 && (
        <div className="border-t pt-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Detection Triggers</h4>
          <ul className="space-y-1">
            {analysis.explainability.triggers.map((trigger, index) => (
              <li key={index} className="text-xs text-gray-600 flex items-start">
                <span className="text-red-500 mr-2">•</span>
                {trigger}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Human Review Required */}
      {analysis.explainability.requiresHumanReview && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-medium text-yellow-800">
              Human review recommended
            </span>
          </div>
        </div>
      )}

      {/* Models Used */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-2">Models Used</h4>
        <div className="flex flex-wrap gap-2">
          {analysis.metadata.modelsUsed.map((model, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
            >
              {model}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NLPAnalysisCard;
