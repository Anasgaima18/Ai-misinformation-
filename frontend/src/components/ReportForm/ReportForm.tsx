import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../services/api';

interface ReportFormData {
  twitterHandle: string;
  category: string;
  description: string;
  urgencyLevel: string;
  evidenceUrl?: string;
}

export default function ReportForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<ReportFormData>({
    twitterHandle: '',
    category: 'misinformation',
    description: '',
    urgencyLevel: 'medium',
    evidenceUrl: '',
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const reportData = {
        targetAccount: {
          twitterHandle: formData.twitterHandle,
        },
        reportDetails: {
          category: formData.category,
          description: formData.description,
          urgencyLevel: formData.urgencyLevel,
          evidence: formData.evidenceUrl
            ? [
                {
                  type: 'url',
                  url: formData.evidenceUrl,
                  description: 'User provided evidence',
                },
              ]
            : [],
        },
      };

      await apiClient.post('/reports', reportData);
      toast.success('Report submitted successfully!');
      navigate('/reports');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Submit New Report</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Twitter Handle */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Twitter Handle *
          </label>
          <input
            type="text"
            name="twitterHandle"
            value={formData.twitterHandle}
            onChange={handleChange}
            placeholder="@username"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Category *
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="misinformation">Misinformation</option>
            <option value="hate_speech">Hate Speech</option>
            <option value="spam">Spam</option>
            <option value="manipulation">Manipulation</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={4}
            placeholder="Provide detailed description of the issue..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        {/* Urgency Level */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Urgency Level *
          </label>
          <select
            name="urgencyLevel"
            value={formData.urgencyLevel}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        {/* Evidence URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Evidence URL (Optional)
          </label>
          <input
            type="url"
            name="evidenceUrl"
            value={formData.evidenceUrl}
            onChange={handleChange}
            placeholder="https://twitter.com/..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
