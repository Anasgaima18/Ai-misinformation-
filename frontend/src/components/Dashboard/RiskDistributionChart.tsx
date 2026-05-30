import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { chartAxisColor, chartTooltipStyle } from '../../lib/chartTheme';

interface RiskData {
  name: string;
  value: number;
  color: string;
}

interface RiskDistributionChartProps {
  data?: RiskData[];
  loading?: boolean;
}

const RiskDistributionChart: React.FC<RiskDistributionChartProps> = ({
  data = [
    { name: 'Critical', value: 0, color: '#f87171' },
    { name: 'High', value: 0, color: '#fbbf24' },
    { name: 'Medium', value: 0, color: '#93c5fd' },
    { name: 'Low', value: 0, color: '#cbd5e1' },
  ],
  loading = false,
}) => {
  const totalReports = data.reduce((sum, item) => sum + item.value, 0);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-48 w-48 animate-pulse rounded-full bg-black/5" />
      </div>
    );
  }

  if (totalReports === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center text-muted-foreground">
        <p className="text-sm">No data available</p>
      </div>
    );
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => (percent > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : '')}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={chartTooltipStyle} />
          <Legend wrapperStyle={{ fontSize: '12px', color: chartAxisColor }} />
        </PieChart>
      </ResponsiveContainer>

      <div className="mt-6 grid grid-cols-2 gap-4">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between rounded-xl border border-border bg-white/70 p-3">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-sm text-muted-foreground">{item.name}</span>
            </div>
            <span className="text-lg font-display text-foreground">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RiskDistributionChart;
