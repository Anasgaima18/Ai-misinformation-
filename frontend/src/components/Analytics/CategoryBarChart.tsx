import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { chartAxisColor, chartGridColor, chartSeries, chartTooltipStyle } from '../../lib/chartTheme';

interface CategoryData {
  category: string;
  count: number;
  percentage: number;
}

interface CategoryBarChartProps {
  data?: CategoryData[];
  loading?: boolean;
}

const CategoryBarChart: React.FC<CategoryBarChartProps> = ({ data = [], loading = false }) => {
  if (loading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-black/5" />;
  }

  const formattedData = data.map((item) => ({
    ...item,
    category: item.category.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
  }));

  if (data.length === 0) {
    return (
      <div className="flex h-80 flex-col items-center justify-center text-muted-foreground">
        <p className="text-sm">No category data available</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={formattedData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
        <XAxis type="number" stroke={chartAxisColor} style={{ fontSize: '12px' }} />
        <YAxis dataKey="category" type="category" width={150} stroke={chartAxisColor} style={{ fontSize: '12px' }} />
        <Tooltip
          contentStyle={chartTooltipStyle}
          formatter={(value: number, name: string) => {
            if (name === 'count') return [value, 'Reports'];
            if (name === 'percentage') return [`${value}%`, 'Percentage'];
            return [value, name];
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px', color: chartAxisColor }} />
        <Bar dataKey="count" fill={chartSeries.bars} radius={[0, 8, 8, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default CategoryBarChart;
