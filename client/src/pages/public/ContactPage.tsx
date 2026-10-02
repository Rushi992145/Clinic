import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { toast } from 'sonner';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/common/FormField';
import { Card, CardContent } from '@/components/ui/card';

const contactSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  subject: z.string().min(3),
  message: z.string().min(10),
});

type ContactForm = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactForm) => {
    await new Promise(r => setTimeout(r, 1000));
    console.info('Contact form submitted', { name: data.name, subject: data.subject });
    toast.success('Message sent! We\'ll get back to you within 24 hours.');
    reset();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-3">Contact Us</h1>
        <p className="text-muted-foreground">We're here to help. Get in touch with our support team.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Get in Touch</h2>
            <div className="space-y-4">
              {[
                { icon: Phone, label: 'Phone', value: '+91 98765 43210' },
                { icon: Mail, label: 'Email', value: 'support@medicare.in' },
                { icon: MapPin, label: 'Address', value: 'MediCare House, Bandra West, Mumbai - 400050' },
                { icon: Clock, label: 'Hours', value: 'Mon–Sat: 8AM–8PM, Sun: 9AM–5PM' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-6">Send a Message</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormField label="Your Name" error={errors.name?.message} required>
                <Input {...register('name')} placeholder="Priya Sharma" />
              </FormField>
              <FormField label="Email" error={errors.email?.message} required>
                <Input {...register('email')} type="email" placeholder="priya@example.com" />
              </FormField>
              <FormField label="Subject" error={errors.subject?.message} required>
                <Input {...register('subject')} placeholder="Appointment inquiry..." />
              </FormField>
              <FormField label="Message" error={errors.message?.message} required>
                <Textarea {...register('message')} placeholder="How can we help you?" rows={4} />
              </FormField>
              <Button type="submit" className="w-full" loading={isSubmitting}>
                Send Message
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
