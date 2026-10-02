import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { Users, Stethoscope, Calendar, TrendingUp, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { useGetDashboardStatsQuery, useGetAppointmentTrendsQuery, useGetDoctorActivityQuery } from '@/api/adminApi';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, ChartTooltip, Legend, ArcElement);

const CHART_COLORS = {
  primary: 'rgba(71, 113, 180, 0.8)',
  primaryBorder: 'rgba(71, 113, 180, 1)',
  success: 'rgba(80, 150, 100, 0.8)',
  successBorder: 'rgba(80, 150, 100, 1)',
  destructive: 'rgba(180, 80, 80, 0.8)',
  destructiveBorder: 'rgba(180, 80, 80, 1)',
  warning: 'rgba(200, 160, 60, 0.8)',
};

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStatsQuery();
  const { data: trends, isLoading: trendsLoading } = useGetAppointmentTrendsQuery({ days: 14 });
  const { data: doctorActivity, isLoading: activityLoading } = useGetDoctorActivityQuery();

  const STAT_CARDS = [
    { icon: Users, label: 'Total Patients', value: stats?.totalPatients, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/20' },
    { icon: Stethoscope, label: 'Total Doctors', value: stats?.totalDoctors, color: 'text-green-600', bg: 'bg-green-50 dark:bg-green-900/20' },
    { icon: Users, label: 'Total Users', value: stats?.totalUsers, color: 'text-purple-600', bg: 'bg-purple-50 dark:bg-purple-900/20' },
    { icon: Calendar, label: "Today's Appointments", value: stats?.todayAppointments, color: 'text-primary', bg: 'bg-primary/10' },
  ];

  const appointmentStatusData = {
    labels: ['Pending', 'Completed', 'Cancelled'],
    datasets: [{
      data: [
        stats?.pendingAppointments ?? 0,
        stats?.completedAppointments ?? 0,
        stats?.cancelledAppointments ?? 0,
      ],
      backgroundColor: [CHART_COLORS.warning, CHART_COLORS.success, CHART_COLORS.destructive],
      borderWidth: 0,
    }],
  };

  const trendLabels = trends?.map(t => {
    const d = new Date(t.date);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }) ?? [];

  const appointmentTrendData = {
    labels: trendLabels,
    datasets: [
      {
        label: 'Total',
        data: trends?.map(t => t.count) ?? [],
        borderColor: CHART_COLORS.primaryBorder,
        backgroundColor: CHART_COLORS.primary,
        tension: 0.4,
        fill: false,
      },
      {
        label: 'Completed',
        data: trends?.map(t => t.completed) ?? [],
        borderColor: CHART_COLORS.successBorder,
        backgroundColor: CHART_COLORS.success,
        tension: 0.4,
        fill: false,
      },
      {
        label: 'Cancelled',
        data: trends?.map(t => t.cancelled) ?? [],
        borderColor: CHART_COLORS.destructiveBorder,
        backgroundColor: CHART_COLORS.destructive,
        tension: 0.4,
        fill: false,
      },
    ],
  };

  const doctorBarData = {
    labels: doctorActivity?.slice(0, 8).map(d => `Dr. ${d.doctor?.user?.name?.split(' ')[0]}`) ?? [],
    datasets: [
      {
        label: 'Appointments Today',
        data: doctorActivity?.slice(0, 8).map(d => d.appointmentsToday) ?? [],
        backgroundColor: CHART_COLORS.primary,
        borderRadius: 4,
      },
      {
        label: 'Completed',
        data: doctorActivity?.slice(0, 8).map(d => d.completedToday) ?? [],
        backgroundColor: CHART_COLORS.success,
        borderRadius: 4,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' as const, labels: { font: { size: 11 } } } },
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Clinic overview and analytics" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ icon: Icon, label, value, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-5">
              {statsLoading ? (
                <Skeleton className="h-16" />
              ) : (
                <>
                  <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center mb-3`}>
                    <Icon className={`h-5 w-5 ${color}`} />
                  </div>
                  <div className="text-2xl font-bold">{value ?? '—'}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Appointment Trends (14 days)</CardTitle></CardHeader>
          <CardContent>
            {trendsLoading ? <Skeleton className="h-64" /> : (
              <div style={{ height: 260 }}>
                <Line data={appointmentTrendData} options={chartOptions} />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Status Distribution</CardTitle></CardHeader>
          <CardContent>
            {statsLoading ? <Skeleton className="h-64" /> : (
              <div style={{ height: 260 }}>
                <Doughnut data={appointmentStatusData} options={{ ...chartOptions, cutout: '60%' }} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Activity className="h-4 w-4" /> Doctor Activity Today</CardTitle></CardHeader>
        <CardContent>
          {activityLoading ? <Skeleton className="h-64" /> : (
            <div style={{ height: 260 }}>
              <Bar data={doctorBarData} options={chartOptions} />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
