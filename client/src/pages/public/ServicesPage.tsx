import { HeartPulse, Brain, Bone, Eye, Stethoscope, Microscope, Baby, Pill } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const SERVICES = [
  { icon: HeartPulse, title: 'Cardiology', desc: 'Comprehensive heart care including ECG, echocardiography, stress tests, and interventional cardiology.', price: '₹500+' },
  { icon: Brain, title: 'Neurology', desc: 'Diagnosis and treatment of epilepsy, migraines, stroke, Parkinson\'s, and neurological disorders.', price: '₹600+' },
  { icon: Bone, title: 'Orthopedics', desc: 'Joint replacement, fracture management, sports medicine, and musculoskeletal physiotherapy.', price: '₹450+' },
  { icon: Eye, title: 'Ophthalmology', desc: 'Cataract surgery, LASIK, glaucoma treatment, retinal care, and pediatric eye services.', price: '₹350+' },
  { icon: Stethoscope, title: 'General Medicine', desc: 'Routine health check-ups, fever, infections, diabetes management, and preventive care.', price: '₹300+' },
  { icon: Microscope, title: 'Diagnostics', desc: 'Complete blood work, urine analysis, X-rays, CT scans, MRI, and ultrasound services.', price: '₹200+' },
  { icon: Baby, title: 'Pediatrics', desc: 'Newborn care, vaccinations, growth monitoring, and treatment of childhood diseases.', price: '₹350+' },
  { icon: Pill, title: 'Pharmacy', desc: 'In-house pharmacy with all essential medications, supplements, and medical supplies.', price: 'MRP' },
];

export default function ServicesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-3">Our Services</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Comprehensive healthcare services across all major medical specializations.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {SERVICES.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.title} className="group hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{s.desc}</p>
                <span className="text-xs font-medium text-primary">Consultation: {s.price}</span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
