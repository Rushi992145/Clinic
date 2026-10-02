import { Heart, Award, Users, Building2, Target, Eye } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-20">
      <div className="text-center max-w-3xl mx-auto">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Heart className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-4xl font-bold mb-4">About MediCare</h1>
        <p className="text-lg text-muted-foreground">
          MediCare is a modern, all-in-one health clinic management platform built to bridge the gap between patients and healthcare providers across India.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
          { icon: Users, value: '50,000+', label: 'Patients Served' },
          { icon: Building2, value: '200+', label: 'Partner Clinics' },
          { icon: Heart, value: '500+', label: 'Specialist Doctors' },
          { icon: Award, value: '4.8★', label: 'Patient Rating' },
        ].map(({ icon: Icon, value, label }) => (
          <Card key={label} className="text-center">
            <CardContent className="p-6">
              <Icon className="h-8 w-8 text-primary mx-auto mb-3" />
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-sm text-muted-foreground">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
          <p className="text-muted-foreground mb-4">
            We believe that quality healthcare should be accessible, transparent, and patient-centered. Our platform empowers patients to take control of their health while enabling doctors to deliver better, more efficient care.
          </p>
          <p className="text-muted-foreground">
            By digitizing the clinic workflow — from appointment booking to prescription management — we eliminate friction and let healthcare professionals focus on what matters most: their patients.
          </p>
        </div>
        <div className="space-y-4">
          {[
            { icon: Target, title: 'Patient-First', desc: 'Every feature is designed with the patient experience at its core.' },
            { icon: Eye, title: 'Transparency', desc: 'Clear communication between patients, doctors, and clinic staff.' },
            { icon: Award, title: 'Quality Care', desc: 'Connecting patients with verified, experienced specialists.' },
          ].map(({ icon: Icon, title, desc }) => (
            <Card key={title}>
              <CardContent className="flex items-start gap-4 p-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
