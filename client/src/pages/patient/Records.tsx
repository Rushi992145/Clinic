import { ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetMyMedicalRecordsQuery } from '@/api/patientApi';
import { formatDate } from '@/utils';

export default function PatientRecords() {
  const { data, isLoading } = useGetMyMedicalRecordsQuery({ limit: 50 });
  const records = data?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Medical Records" description="Your consultation history and diagnoses" />

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-32 rounded-xl" />)}</div>
      ) : !records.length ? (
        <EmptyState icon={ClipboardList} title="No records found" description="Your medical consultation records will appear here after appointments." />
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <Card key={record.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">Dr. {record.doctor?.name || 'Care team'}</CardTitle>
                    <p className="text-xs text-muted-foreground">{record.visitDate ? formatDate(record.visitDate) : ''}</p>
                  </div>
                  <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded-full font-medium">Completed</span>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {!!record.consultation?.symptoms?.length && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Symptoms</p>
                    <p className="text-sm">{record.consultation.symptoms.join(', ')}</p>
                  </div>
                )}
                {(record.diagnosis || record.consultation?.diagnosis) && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Diagnosis</p>
                    <p className="text-sm font-medium">{record.diagnosis ?? record.consultation?.diagnosis}</p>
                  </div>
                )}
                {record.consultation?.treatmentPlan && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Treatment Plan</p>
                    <p className="text-sm">{record.consultation.treatmentPlan}</p>
                  </div>
                )}
                {record.consultation?.followUpDate && (
                  <p className="text-xs text-primary">Follow-up: {formatDate(record.consultation.followUpDate)}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
