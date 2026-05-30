import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { chartAxisColor, chartGridColor, chartSeries, chartTooltipStyle } from '../../lib/chartTheme';

interface TrendDataPoint {
  date: string;
  reports: number;
  classifications: number;
  highRisk?: number;
}

interface TrendChartProps {
  data?: TrendDataPoint[];
  loading?: boolean;
  title?: string;
}

const TrendChart: React.FC<TrendChartProps> = ({
  data = [],
  loading = false,
  title = 'Activity trends (last 7 days)',
}) => {
  if (loading) {
    return (
      <div>
        {title ? <h3 className="mb-4 text-lg font-medium text-foreground">{title}</h3> : null}
        <div className="flex h-64 items-center justify-center">
          <div className="h-48 w-full animate-pulse rounded-2xl bg-black/5" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {title ? <h3 className="mb-4 text-lg font-medium text-foreground">{title}</h3> : null}
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: chartSeries.reports }} />
          <span className="text-xs text-muted-foreground">Reports</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: chartSeries.classifications }} />
          <span className="text-xs text-muted-foreground">Classifications</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: chartSeries.highRisk }} />
          <span className="text-xs text-muted-foreground">High risk</span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center text-muted-foreground">
          <p className="text-sm">No trend data available</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
            <XAxis dataKey="date" stroke={chartAxisColor} style={{ fontSize: '12px' }} />
            <YAxis stroke={chartAxisColor} style={{ fontSize: '12px' }} />
            <Tooltip contentStyle={chartTooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '12px', color: chartAxisColor }} />
            <Line
              type="monotone"
              dataKey="reports"
              stroke={chartSeries.reports}
              strokeWidth={2}
              dot={{ fill: chartSeries.reports, r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="classifications"
              stroke={chartSeries.classifications}
              strokeWidth={2}
              dot={{ fill: chartSeries.classifications, r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="highRisk"
              stroke={chartSeries.highRisk}
              strokeWidth={2}
              dot={{ fill: chartSeries.highRisk, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}

      {data.length > 0 ? (
        <div className="mt-6 grid grid-cols-3 gap-4 border-t border-border pt-4">
          <div className="text-center">
            <p className="mb-1 text-xs text-muted-foreground">Total reports</p>
            <p className="text-2xl font-display text-foreground">{data.reduce((sum, point) => sum + point.reports, 0)}</p>
          </div>
          <div className="text-center">
            <p className="mb-1 text-xs text-muted-foreground">Classifications</p>
            <p className="text-2xl font-display text-foreground">{data.reduce((sum, point) => sum + point.classifications, 0)}</p>
          </div>
          <div className="text-center">
            <p className="mb-1 text-xs text-muted-foreground">High risk</p>
            <p className="text-2xl font-display text-foreground">{data.reduce((sum, point) => sum + (point.highRisk || 0), 0)}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default TrendChart;
