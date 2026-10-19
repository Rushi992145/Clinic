import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2, Stethoscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/common/FormField';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useGetTodayAppointmentsQuery } from '@/api/appointmentApi';
import {
  useStartConsultationMutation,
  useUpdateConsultationMutation,
  useCompleteConsultationMutation,
  useCreatePrescriptionMutation,
} from '@/api/consultationApi';
import { consultationSchema, prescriptionSchema, type ConsultationFormData, type PrescriptionFormData } from '@/schemas';
import { getInitials, formatTime, MEDICINE_TIMINGS, MEDICINE_FREQUENCIES } from '@/utils';
import type { Appointment } from '@/types';

export default function DoctorConsultations() {
  const [activeApt, setActiveApt] = useState<Appointment | null>(null);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [tab, setTab] = useState<'consultation' | 'prescription'>('consultation');

  const { data: todayApts, isLoading } = useGetTodayAppointmentsQuery();
  const [startConsultation, { isLoading: isStarting }] = useStartConsultationMutation();
  const [updateConsultation, { isLoading: isUpdating }] = useUpdateConsultationMutation();
  const [completeConsultation, { isLoading: isCompleting }] = useCompleteConsultationMutation();
  const [createPrescription, { isLoading: isCreatingRx }] = useCreatePrescriptionMutation();

  const consultationForm = useForm<ConsultationFormData, unknown, ConsultationFormData>({ resolver: zodResolver(consultationSchema) as never });
  const rxForm = useForm<PrescriptionFormData>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: { medicines: [{ name: '', dosage: '', frequency: '', duration: '', timing: 'AFTER_MEAL' }] },
  });
  const { fields, append, remove } = useFieldArray({ control: rxForm.control, name: 'medicines' });

  const checkedInApts = todayApts?.filter(a => ['WAITING', 'CHECKED_IN', 'IN_CONSULTATION'].includes(a.status)) ?? [];

  const handleStart = async (apt: Appointment) => {
    try {
      const res = await startConsultation({ appointmentId: apt.id }).unwrap();
      setActiveApt(apt);
      setConsultationId(res.id);
      toast.success('Consultation started');
    } catch {
      toast.error('Failed to start consultation');
    }
  };

  const handleSaveConsultation = async (data: ConsultationFormData) => {
    if (!consultationId) return;
    try {
      await updateConsultation({ id: consultationId, ...data }).unwrap();
      toast.success('Consultation saved');
    } catch {
      toast.error('Failed to save');
    }
  };

  const handleComplete = async () => {
    if (!consultationId) return;
    try {
      const cData = consultationForm.getValues();
      await updateConsultation({ id: consultationId, ...cData }).unwrap();
      await completeConsultation({ id: consultationId }).unwrap();
      toast.success('Consultation completed');
      setActiveApt(null);
      setConsultationId(null);
    } catch {
      toast.error('Failed to complete');
    }
  };

  const handleCreateRx = async (data: PrescriptionFormData) => {
    if (!consultationId) return;
    try {
      await createPrescription({ consultationId, ...data }).unwrap();
      toast.success('Prescription created');
    } catch {
      toast.error('Failed to create prescription');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Consultations" description="Manage active consultations" />

      {!activeApt ? (
        <>
          {isLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
          ) : !checkedInApts.length ? (
            <EmptyState icon={Stethoscope} title="No patients waiting" description="Checked-in patients will appear here." />
          ) : (
            <div className="space-y-3">
              {checkedInApts.map((apt) => (
                <Card key={apt.id} className="hover:shadow-sm">
                  <CardContent className="flex items-center gap-3 p-4">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">{getInitials(apt.patient?.user?.name ?? '')}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{apt.patient?.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{formatTime(apt.slot?.startTime)} · {apt.reason}</p>
                    </div>
                    <Button size="sm" onClick={() => handleStart(apt)} loading={isStarting}>
                      {apt.status === 'IN_CONSULTATION' ? 'Resume' : 'Start'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Patient: {activeApt.patient?.user?.name}</h3>
              <p className="text-sm text-muted-foreground">{activeApt.reason}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveApt(null)}>← Back</Button>
          </div>

          <div className="flex gap-2 border-b border-border pb-3">
            <button onClick={() => setTab('consultation')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'consultation' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
              Consultation
            </button>
            <button onClick={() => setTab('prescription')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === 'prescription' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
              Prescription
            </button>
          </div>

          {tab === 'consultation' && (
            <form onSubmit={consultationForm.handleSubmit(handleSaveConsultation)} className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-base">Vitals</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <FormField label="Blood Pressure">
                    <Input {...consultationForm.register('vitals.bloodPressure')} placeholder="120/80" />
                  </FormField>
                  <FormField label="Heart Rate (bpm)">
                    <Input {...consultationForm.register('vitals.heartRate')} type="number" placeholder="72" />
                  </FormField>
                  <FormField label="Temperature (°C)">
                    <Input {...consultationForm.register('vitals.temperature')} type="number" step="0.1" placeholder="37.0" />
                  </FormField>
                  <FormField label="Weight (kg)">
                    <Input {...consultationForm.register('vitals.weight')} type="number" placeholder="70" />
                  </FormField>
                  <FormField label="Height (cm)">
                    <Input {...consultationForm.register('vitals.height')} type="number" placeholder="170" />
                  </FormField>
                  <FormField label="SpO2 (%)">
                    <Input {...consultationForm.register('vitals.oxygenSaturation')} type="number" placeholder="98" />
                  </FormField>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 space-y-4">
                  <FormField label="Symptoms" error={consultationForm.formState.errors.symptoms?.message} required>
                    <Textarea {...consultationForm.register('symptoms')} placeholder="Patient complaints and symptoms..." rows={3} />
                  </FormField>
                  <FormField label="Diagnosis" error={consultationForm.formState.errors.diagnosis?.message} required>
                    <Textarea {...consultationForm.register('diagnosis')} placeholder="Clinical findings and diagnosis..." rows={3} />
                  </FormField>
                  <FormField label="Treatment Plan">
                    <Textarea {...consultationForm.register('treatmentPlan')} placeholder="Recommended treatment..." rows={2} />
                  </FormField>
                  <FormField label="Notes">
                    <Textarea {...consultationForm.register('notes')} placeholder="Additional notes..." rows={2} />
                  </FormField>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <FormField label="Follow-up Date">
                      <Input {...consultationForm.register('followUpDate')} type="date" />
                    </FormField>
                    <FormField label="Follow-up Notes">
                      <Input {...consultationForm.register('followUpNotes')} placeholder="Follow-up instructions..." />
                    </FormField>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button type="submit" variant="outline" loading={isUpdating}>Save Draft</Button>
                <Button type="button" onClick={handleComplete} loading={isCompleting}>Complete Consultation</Button>
              </div>
            </form>
          )}

          {tab === 'prescription' && (
            <form onSubmit={rxForm.handleSubmit(handleCreateRx)} className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base">Medicines</CardTitle>
                  <Button type="button" size="sm" variant="outline" onClick={() => append({ name: '', dosage: '', frequency: '', duration: '', timing: 'AFTER_MEAL' })}>
                    <Plus className="h-4 w-4 mr-1" /> Add Medicine
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {fields.map((field, i) => (
                    <div key={field.id} className="p-4 border border-border rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Medicine {i + 1}</span>
                        {fields.length > 1 && (
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => remove(i)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <FormField label="Medicine Name" error={rxForm.formState.errors.medicines?.[i]?.name?.message} required>
                          <Input {...rxForm.register(`medicines.${i}.name`)} placeholder="Paracetamol 500mg" />
                        </FormField>
                        <FormField label="Dosage" error={rxForm.formState.errors.medicines?.[i]?.dosage?.message} required>
                          <Input {...rxForm.register(`medicines.${i}.dosage`)} placeholder="1 tablet" />
                        </FormField>
                        <FormField label="Frequency" required>
                          <Select onValueChange={(v) => rxForm.setValue(`medicines.${i}.frequency`, v)}>
                            <SelectTrigger><SelectValue placeholder="Select frequency" /></SelectTrigger>
                            <SelectContent>
                              {MEDICINE_FREQUENCIES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </FormField>
                        <FormField label="Duration" error={rxForm.formState.errors.medicines?.[i]?.duration?.message} required>
                          <Input {...rxForm.register(`medicines.${i}.duration`)} placeholder="5 days" />
                        </FormField>
                        <FormField label="Timing" required>
                          <Select defaultValue="AFTER_MEAL" onValueChange={(v) => rxForm.setValue(`medicines.${i}.timing`, v as 'BEFORE_MEAL' | 'AFTER_MEAL' | 'WITH_MEAL' | 'ANY_TIME')}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {MEDICINE_TIMINGS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </FormField>
                        <FormField label="Instructions">
                          <Input {...rxForm.register(`medicines.${i}.instructions`)} placeholder="Special instructions..." />
                        </FormField>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <FormField label="Prescription Notes">
                <Textarea {...rxForm.register('notes')} placeholder="Overall prescription notes..." rows={2} />
              </FormField>

              <Button type="submit" loading={isCreatingRx}>Create Prescription</Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
