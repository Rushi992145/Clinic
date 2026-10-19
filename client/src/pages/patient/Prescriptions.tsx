import { FileText, Pill } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetPrescriptionsQuery } from '@/api/consultationApi';
import { formatDate } from '@/utils';

const TIMING_LABELS: Record<string, string> = {
  BEFORE_MEAL: 'Before Meal',
  AFTER_MEAL: 'After Meal',
  WITH_MEAL: 'With Meal',
  ANY_TIME: 'Any Time',
};

export default function PatientPrescriptions() {
  const { data: prescriptions, isLoading } = useGetPrescriptionsQuery({ limit: 100 });

  return (
    <div className="space-y-6">
      <PageHeader title="Prescriptions" description="Your prescription history" />

      {isLoading ? (
        <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}</div>
      ) : !prescriptions?.length ? (
        <EmptyState icon={FileText} title="No prescriptions" description="Your prescriptions from consultations will appear here." />
      ) : (
        <div className="space-y-4">
          {prescriptions.map((rx) => (
            <Card key={rx.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">Dr. {rx.doctor?.user?.name}</CardTitle>
                    <p className="text-sm text-muted-foreground">{rx.doctor?.specialization?.name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(rx.issuedAt)}</p>
                  </div>
                  <Badge variant="success">{rx.medicines?.length} medicine(s)</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {rx.medicines?.map((med, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                      <Pill className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{med.name}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <Badge variant="outline" className="text-xs">{med.dosage}</Badge>
                          <Badge variant="outline" className="text-xs">{med.frequency}</Badge>
                          <Badge variant="outline" className="text-xs">{med.duration}</Badge>
                          <Badge variant="secondary" className="text-xs">{TIMING_LABELS[med.timing] ?? med.timing}</Badge>
                        </div>
                        {med.instructions && <p className="text-xs text-muted-foreground mt-1">{med.instructions}</p>}
                      </div>
                    </div>
                  ))}
                </div>
                {rx.notes && <p className="text-sm text-muted-foreground mt-3 p-3 bg-muted/30 rounded-lg"><strong>Notes:</strong> {rx.notes}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
