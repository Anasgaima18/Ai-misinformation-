import React, { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';

interface Activity {
  id: string;
  type: 'report_submitted' | 'classification_completed' | 'review_submitted' | 'status_change';
  title: string;
  description: string;
  timestamp: string;
  userType?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

interface RecentActivityProps {
  activities?: Activity[];
  loading?: boolean;
}

const iconClasses: Record<Activity['type'], string> = {
  report_submitted: 'border-border bg-white/70 text-foreground',
  classification_completed: 'border-border bg-white/70 text-foreground',
  review_submitted: 'border-border bg-white/70 text-foreground',
  status_change: 'border-border bg-white/70 text-foreground',
};

const severityClasses = {
  low: 'bg-black/5 text-foreground',
  medium: 'bg-[#0084FF]/10 text-foreground',
  high: 'bg-amber-100 text-amber-900',
  critical: 'bg-red-100 text-red-900',
};

function ActivityTimestamp({ value }: { value: string }) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    const update = () => setLabel(formatDistanceToNow(new Date(value), { addSuffix: true }));
    update();
    const intervalId = window.setInterval(update, 60_000);
    return () => window.clearInterval(intervalId);
  }, [value]);

  return <span>{label || '—'}</span>;
}

const RecentActivity: React.FC<RecentActivityProps> = ({ activities = [], loading = false }) => {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="flex animate-pulse items-start gap-4">
            <div className="h-10 w-10 rounded-full bg-black/5" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 rounded bg-black/5" />
              <div className="h-3 w-1/2 rounded bg-black/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No recent activity</p>;
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <div key={activity.id} className="flex items-start gap-4 border-b border-border pb-4 last:border-0">
          <div className={`flex h-10 w-10 items-center justify-center rounded-full border ${iconClasses[activity.type]}`}>
            <span className="text-xs font-mono uppercase">{activity.type.slice(0, 2)}</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-foreground">{activity.title}</p>
              {activity.severity ? (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${severityClasses[activity.severity]}`}>
                  {activity.severity.toUpperCase()}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{activity.description}</p>
            <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
              <ActivityTimestamp value={activity.timestamp} />
              {activity.userType ? <span className="capitalize">{activity.userType.replace('_', ' ')}</span> : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default RecentActivity;
