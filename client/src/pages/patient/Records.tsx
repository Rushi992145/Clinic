import { ClipboardList } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetPatientConsultationsQuery } from '@/api/consultationApi';
import { useAuth } from '@/hooks/useAuth';
import { useGetMyPatientProfileQuery } from '@/api/patientApi';
import { formatDate } from '@/utils';

export default function PatientRecords() {
  const { data: profile } = useGetMyPatientProfileQuery();
  const { data: consultations, isLoading } = useGetPatientConsultationsQuery(profile?.id ?? '', {
    skip: !profile?.id,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Medical Records" description="Your consultation history and diagnoses" />

      {isLoading ? (
        <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      ) : !consultations?.length ? (
        <EmptyState icon={ClipboardList} title="No records found" description="Your medical consultation records will appear here after appointments." />
      ) : (
        <div className="space-y-4">
          {consultations.map((c) => (
            <Card key={c.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">
                      Dr. {c.appointment?.doctor?.user?.name}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">{c.appointment?.doctor?.specialization?.name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(c.startedAt)}</p>
                  </div>
                  <span className="text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded-full font-medium">Completed</span>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {c.symptoms && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Symptoms</p>
                    <p className="text-sm">{c.symptoms}</p>
                  </div>
                )}
                {c.diagnosis && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Diagnosis</p>
                    <p className="text-sm font-medium">{c.diagnosis}</p>
                  </div>
                )}
                {c.treatmentPlan && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Treatment Plan</p>
                    <p className="text-sm">{c.treatmentPlan}</p>
                  </div>
                )}
                {c.followUpDate && (
                  <p className="text-xs text-primary">Follow-up: {formatDate(c.followUpDate)}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
