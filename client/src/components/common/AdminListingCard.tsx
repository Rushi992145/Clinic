import type { ComponentProps } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/utils';

export function AdminListingCard({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        'rounded-md border-border bg-card shadow-sm transition-colors duration-150 hover:border-primary/40 hover:shadow-md',
        className,
      )}
      {...props}
    />
  );
}