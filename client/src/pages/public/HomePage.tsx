import { Link } from 'react-router-dom';
import { ArrowRight, Star, Shield, Clock, HeartPulse, Stethoscope, Microscope, Brain, Bone, Eye, Activity, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useGetDoctorsQuery } from '@/api/doctorApi';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/utils';

const SERVICES = [
  { icon: HeartPulse, title: 'Cardiology', desc: 'Expert heart care and cardiovascular treatment.' },
  { icon: Brain, title: 'Neurology', desc: 'Advanced diagnosis and treatment of neurological disorders.' },
  { icon: Bone, title: 'Orthopedics', desc: 'Comprehensive bone, joint, and muscle care.' },
  { icon: Eye, title: 'Ophthalmology', desc: 'Complete eye care and vision correction.' },
  { icon: Stethoscope, title: 'General Medicine', desc: 'Primary healthcare for all ages.' },
  { icon: Microscope, title: 'Diagnostics', desc: 'Full-service lab and imaging diagnostics.' },
];

const BENEFITS = [
  { icon: Clock, title: 'Easy Scheduling', desc: 'Book appointments 24/7 from your phone or computer.' },
  { icon: Shield, title: 'Secure Records', desc: 'Your medical data is encrypted and protected.' },
  { icon: Activity, title: 'Real-time Updates', desc: 'Get instant notifications about your appointments.' },
  { icon: Users, title: 'Expert Doctors', desc: 'Access 100+ verified and experienced specialists.' },
];

export default function HomePage() {
  const { data: doctorsData } = useGetDoctorsQuery({ limit: 4 });
  const doctors = Array.isArray(doctorsData?.data) ? doctorsData.data : FALLBACK_DOCTORS;

  return (
    <div className="space-y-0">
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-accent/5 py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-6">
              <HeartPulse className="h-4 w-4" />
              India's Most Trusted Health Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight text-foreground mb-6">
              Healthcare that puts <span className="text-primary">you first</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl">
              Book appointments, consult top specialists, manage prescriptions, and track your health journey — all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="xl" asChild>
                <Link to="/register">
                  Get Started Free <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button size="xl" variant="outline" asChild>
                <Link to="/doctors">Find a Doctor</Link>
              </Button>
            </div>
            <div className="flex items-center gap-6 mt-10 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> <strong className="text-foreground">50,000+</strong> patients</div>
              <div className="flex items-center gap-1.5"><Stethoscope className="h-4 w-4 text-primary" /> <strong className="text-foreground">500+</strong> doctors</div>
              <div className="flex items-center gap-1.5"><Star className="h-4 w-4 text-primary fill-primary" /> <strong className="text-foreground">4.8</strong> rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Our Specialties</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">World-class medical care across all major specializations with experienced specialists.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.title} className="hover:shadow-md transition-shadow cursor-pointer group">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="text-center mt-8">
          <Button variant="outline" asChild>
            <Link to="/services">View All Services <ArrowRight className="h-4 w-4 ml-1" /></Link>
          </Button>
        </div>
      </section>

      {/* Doctors */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Meet Our Doctors</h2>
              <p className="text-muted-foreground">Highly qualified specialists ready to care for you.</p>
            </div>
            <Button variant="outline" asChild className="hidden sm:flex">
              <Link to="/doctors">All Doctors <ArrowRight className="h-4 w-4 ml-1" /></Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {doctors.map((doc, i) => {
              const name = 'user' in doc ? (doc as { user: { name: string } }).user?.name : (doc as { name: string }).name;
              const spec = 'specialization' in doc ? (doc as { specialization: { name: string } }).specialization?.name : (FALLBACK_DOCTORS[i] as { spec: string })?.spec;
              const exp = 'experience' in doc ? (doc as { experience: number }).experience : (FALLBACK_DOCTORS[i] as { exp: number })?.exp;
              return (
                <Card key={i} className="text-center hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <Avatar className="h-20 w-20 mx-auto mb-4">
                      <AvatarFallback className="text-lg bg-primary/10 text-primary">{getInitials(name ?? '')}</AvatarFallback>
                    </Avatar>
                    <h3 className="font-semibold">Dr. {name}</h3>
                    <p className="text-sm text-muted-foreground mb-1">{spec}</p>
                    <p className="text-xs text-muted-foreground">{exp} yrs experience</p>
                    <div className="flex items-center justify-center gap-1 mt-2">
                      {[1,2,3,4,5].map(s => <Star key={s} className="h-3 w-3 fill-warning text-warning" />)}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Why Choose MediCare?</h2>
          <p className="text-muted-foreground">Everything you need for a seamless healthcare experience.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-semibold">{b.title}</h3>
                <p className="text-sm text-muted-foreground">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary py-16">
        <div className="max-w-4xl mx-auto px-4 text-center text-primary-foreground">
          <h2 className="text-3xl font-bold mb-4">Ready to take control of your health?</h2>
          <p className="text-primary-foreground/80 mb-8">Join thousands of patients who trust MediCare for their healthcare needs.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="xl" variant="secondary" asChild>
              <Link to="/register">Create Free Account</Link>
            </Button>
            <Button size="xl" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" asChild>
              <Link to="/contact">Talk to Us</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

const FALLBACK_DOCTORS = [
  { name: 'Rajesh Kumar', spec: 'Cardiologist', exp: 15 },
  { name: 'Priya Sharma', spec: 'Neurologist', exp: 12 },
  { name: 'Anil Verma', spec: 'Orthopedic Surgeon', exp: 18 },
  { name: 'Meena Patel', spec: 'General Physician', exp: 10 },
];
