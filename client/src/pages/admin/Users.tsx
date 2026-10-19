import { useState } from 'react';
import { Search, Users, ToggleLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { CardContent } from '@/components/ui/card';
import { AdminListingCard } from '@/components/common/AdminListingCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetUsersQuery, useToggleUserActiveMutation } from '@/api/adminApi';
import { getInitials } from '@/utils';

export default function AdminUsers() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetUsersQuery({
    search: search || undefined,
    role: role !== 'all' ? role : undefined,
    page,
    limit: 20,
  });

  const [toggleActive] = useToggleUserActiveMutation();

  const handleToggle = async (id: string, name: string, isActive: boolean) => {
    try {
      await toggleActive({ id, isActive: !isActive }).unwrap();
      toast.success(`${name} ${isActive ? 'deactivated' : 'activated'}`);
    } catch {
      toast.error('Failed to update user');
    }
  };

  const ROLE_COLORS: Record<string, string> = {
    ADMIN: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    DOCTOR: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    RECEPTIONIST: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    PATIENT: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description={`${data?.total ?? 0} total users`} />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search users..." className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <Select value={role} onValueChange={(v) => { setRole(v); setPage(1); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="PATIENT">Patients</SelectItem>
            <SelectItem value="DOCTOR">Doctors</SelectItem>
            <SelectItem value="RECEPTIONIST">Receptionists</SelectItem>
            <SelectItem value="ADMIN">Admins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <div className="space-y-2">
          {data.data.map((u) => (
            <AdminListingCard key={u.id} className={!u.isActive ? 'opacity-60' : ''}>
              <CardContent className="flex items-center gap-3 p-4">
                <Avatar className="h-9 w-9 flex-shrink-0">
                  <AvatarFallback className="text-xs bg-muted">{getInitials(u.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{u.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[u.role] ?? ''}`}>{u.role}</span>
                    {!u.isActive && <Badge variant="destructive" className="text-xs">Inactive</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{u.mobile}{u.email ? ` · ${u.email}` : ''}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-shrink-0 text-xs"
                  onClick={() => handleToggle(u.id, u.name, u.isActive)}
                >
                  <ToggleLeft className="h-4 w-4 mr-1" />
                  {u.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </CardContent>
            </AdminListingCard>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="px-3 py-1.5 text-sm text-muted-foreground">{page} / {data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
