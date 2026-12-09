import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { KPIMetric } from '@/components/ui/kpi-metric';

export const DashboardPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader><CardTitle>Total Assets</CardHeader>
          <CardContent>
            <KPIMetric value="0" subtitle="domains" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Verified</CardHeader>
          <CardContent>
            <KPIMetric value="0" subtitle="domains" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Security Score</CardHeader>
          <CardContent>
            <KPIMetric value="0" subtitle="out of 100" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Active Assessments</CardHeader>
          <CardContent>
            <KPIMetric value="0" subtitle="running" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
