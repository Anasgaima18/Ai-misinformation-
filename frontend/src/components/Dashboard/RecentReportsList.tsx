import { formatDateTime, getStatusColor } from '../../utils/helpers';

interface Report {
  _id: string;
  targetAccount: {
    twitterHandle: string;
  };
  reportDetails: {
    category: string;
    description: string;
  };
  status: string;
  createdAt: string;
}

interface RecentReportsListProps {
  reports: Report[];
  onViewReport?: (reportId: string) => void;
}

export default function RecentReportsList({ reports, onViewReport }: RecentReportsListProps) {
  if (!reports || reports.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
        <p className="text-gray-500 text-center py-8">No reports yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
      <div className="space-y-4">
        {reports.map((report) => (
          <div
            key={report._id}
            className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors cursor-pointer"
            onClick={() => onViewReport?.(report._id)}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <p className="font-medium text-gray-900">
                  {report.targetAccount.twitterHandle}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  {report.reportDetails.description.slice(0, 100)}
                  {report.reportDetails.description.length > 100 && '...'}
                </p>
              </div>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                  report.status
                )}`}
              >
                {report.status.replace('_', ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span className="capitalize">{report.reportDetails.category}</span>
              <span>{formatDateTime(report.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
