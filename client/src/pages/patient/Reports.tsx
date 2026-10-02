import { useState } from 'react';
import { Upload, FileText, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetReportsQuery, useUploadReportMutation, useDeleteReportMutation } from '@/api/reportsApi';
import { formatDate, formatFileSize } from '@/utils';
import type { MedicalReport } from '@/types';

export default function PatientReports() {
  const [deleteTarget, setDeleteTarget] = useState<MedicalReport | null>(null);
  const { data: reports, isLoading } = useGetReportsQuery({});
  const [uploadReport, { isLoading: isUploading }] = useUploadReportMutation();
  const [deleteReport, { isLoading: isDeleting }] = useDeleteReportMutation();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) { toast.error('File too large. Max 10MB allowed.'); return; }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type)) { toast.error('Only PDF, JPG, PNG files allowed.'); return; }
    try {
      await uploadReport({ file, title: file.name.replace(/\.[^.]+$/, '') }).unwrap();
      toast.success('Report uploaded');
    } catch {
      toast.error('Upload failed');
    }
    e.target.value = '';
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteReport(deleteTarget.id).unwrap();
      toast.success('Report deleted');
      setDeleteTarget(null);
    } catch {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Medical Reports" description="Upload and view your medical reports">
        <label className="cursor-pointer">
          <Button size="sm" loading={isUploading} asChild>
            <span><Upload className="h-4 w-4 mr-1" /> Upload Report</span>
          </Button>
          <Input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={handleUpload} disabled={isUploading} />
        </label>
      </PageHeader>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : !reports?.length ? (
        <EmptyState icon={FileText} title="No reports" description="Upload your medical reports, X-rays, or lab results to keep them organized." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {reports.map((r) => (
            <Card key={r.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(r.uploadedAt)} · {formatFileSize(r.fileSize)}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" asChild>
                    <a href={r.fileUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>
                  </Button>
                  <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(r)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Report?"
        description={`Delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        loading={isDeleting}
      />
    </div>
  );
}
