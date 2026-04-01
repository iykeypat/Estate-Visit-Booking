import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { format } from 'date-fns';
import { CalendarIcon, CheckCircle, Loader2, Car, UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BookingFormData, PaymentData } from '@/types';

interface BookingFormProps {
  onSubmit: (data: BookingFormData & { services: string[] }) => Promise<{ data?: { booking: any; payment?: PaymentData } | null; error?: string | null }>;
  onPaymentRequired?: (paymentData: PaymentData) => void;
}

const purposes = [
  'Property Viewing',
  'Meeting with Management',
  'Maintenance Request',
  'Event Attendance',
  'Delivery/Parcel Pickup',
  'Other'
];

const timeSlots = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00'
];

const paidServices = [
  {
    id: 'private_car_pickup',
    name: 'Private Car Pickup',
    description: 'We\'ll pick you up from your location',
    price: 5,
    icon: Car
  },
  {
    id: 'escort_service',
    name: 'Escort Service',
    description: 'Personal escort during your visit',
    price: 3,
    icon: UserCheck
  }
];

export function BookingForm({ onSubmit, onPaymentRequired }: BookingFormProps) {
  const [formData, setFormData] = useState<BookingFormData>({
    fullName: '',
    email: '',
    phone: '',
    visitDate: '',
    visitTime: '',
    purpose: '',
    notes: '',
    numberOfVisitors: 1
  });

  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [date, setDate] = useState<Date | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const calculateTotal = () => {
    return selectedServices.reduce((total, serviceId) => {
      const service = paidServices.find(s => s.id === serviceId);
      return total + (service?.price || 0);
    }, 0);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/[\d\s\-\+\(\)]{10,}/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    if (!formData.visitDate) {
      newErrors.visitDate = 'Please select a visit date';
    }

    if (!formData.visitTime) {
      newErrors.visitTime = 'Please select a time slot';
    }

    if (!formData.purpose) {
      newErrors.purpose = 'Please select a purpose';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    const { data, error } = await onSubmit({
      ...formData,
      services: selectedServices
    });
    setIsSubmitting(false);

    if (error) {
      // Show error
      return;
    }

    if (data?.payment && onPaymentRequired) {
      onPaymentRequired(data.payment);
    } else {
      setIsSuccess(true);
      setFormData({
        fullName: '',
        email: '',
        phone: '',
        visitDate: '',
        visitTime: '',
        purpose: '',
        notes: '',
        numberOfVisitors: 1
      });
      setSelectedServices([]);
      setDate(undefined);
    }
  };

  const handleDateSelect = (selectedDate: Date | undefined) => {
    setDate(selectedDate);
    if (selectedDate) {
      setFormData(prev => ({
        ...prev,
        visitDate: format(selectedDate, 'yyyy-MM-dd')
      }));
      setErrors(prev => ({ ...prev, visitDate: '' }));
    }
  };

  const toggleService = (serviceId: string) => {
    setSelectedServices(prev =>
      prev.includes(serviceId)
        ? prev.filter(id => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  if (isSuccess) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardContent className="pt-6 pb-6 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                Booking Submitted!
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Thank you for your booking request. We will review it and send you a confirmation email shortly.
              </p>
            </div>
            <Button
              onClick={() => setIsSuccess(false)}
              className="mt-4"
              variant="outline"
            >
              Make Another Booking
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-t-lg">
        <CardTitle className="text-2xl">Book Your Visit</CardTitle>
        <CardDescription className="text-emerald-100">
          Fill in the details below to schedule your visit to our estate.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name *</Label>
            <Input
              id="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={e => {
                setFormData(prev => ({ ...prev, fullName: e.target.value }));
                setErrors(prev => ({ ...prev, fullName: '' }));
              }}
              className={cn(errors.fullName && 'border-red-500')}
            />
            {errors.fullName && (
              <p className="text-sm text-red-500">{errors.fullName}</p>
            )}
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={e => {
                  setFormData(prev => ({ ...prev, email: e.target.value }));
                  setErrors(prev => ({ ...prev, email: '' }));
                }}
                className={cn(errors.email && 'border-red-500')}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={e => {
                  setFormData(prev => ({ ...prev, phone: e.target.value }));
                  setErrors(prev => ({ ...prev, phone: '' }));
                }}
                className={cn(errors.phone && 'border-red-500')}
              />
              {errors.phone && (
                <p className="text-sm text-red-500">{errors.phone}</p>
              )}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Visit Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !date && 'text-muted-foreground',
                      errors.visitDate && 'border-red-500'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP') : 'Select a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={handleDateSelect}
                    disabled={date => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.visitDate && (
                <p className="text-sm text-red-500">{errors.visitDate}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Visit Time *</Label>
              <Select
                value={formData.visitTime}
                onValueChange={value => {
                  setFormData(prev => ({ ...prev, visitTime: value }));
                  setErrors(prev => ({ ...prev, visitTime: '' }));
                }}
              >
                <SelectTrigger className={cn(errors.visitTime && 'border-red-500')}>
                  <SelectValue placeholder="Select time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map(time => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.visitTime && (
                <p className="text-sm text-red-500">{errors.visitTime}</p>
              )}
            </div>
          </div>

          {/* Purpose & Visitors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Purpose of Visit *</Label>
              <Select
                value={formData.purpose}
                onValueChange={value => {
                  setFormData(prev => ({ ...prev, purpose: value }));
                  setErrors(prev => ({ ...prev, purpose: '' }));
                }}
              >
                <SelectTrigger className={cn(errors.purpose && 'border-red-500')}>
                  <SelectValue placeholder="Select purpose" />
                </SelectTrigger>
                <SelectContent>
                  {purposes.map(purpose => (
                    <SelectItem key={purpose} value={purpose}>
                      {purpose}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.purpose && (
                <p className="text-sm text-red-500">{errors.purpose}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="visitors">Number of Visitors</Label>
              <Input
                id="visitors"
                type="number"
                min={1}
                max={10}
                value={formData.numberOfVisitors}
                onChange={e =>
                  setFormData(prev => ({
                    ...prev,
                    numberOfVisitors: parseInt(e.target.value) || 1
                  }))
                }
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any special requests or information..."
              value={formData.notes}
              onChange={e =>
                setFormData(prev => ({ ...prev, notes: e.target.value }))
              }
              rows={3}
            />
          </div>

          {/* Paid Services */}
          <div className="space-y-3">
            <Label>Add-on Services (Optional)</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paidServices.map(service => {
                const Icon = service.icon;
                const isSelected = selectedServices.includes(service.id);
                return (
                  <div
                    key={service.id}
                    onClick={() => toggleService(service.id)}
                    className={cn(
                      'p-4 border-2 rounded-lg cursor-pointer transition-all',
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-gray-200 hover:border-emerald-200'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleService(service.id)}
                        className="mt-1 pointer-events-none"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-emerald-600" />
                          <span className="font-medium">{service.name}</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {service.description}
                        </p>
                        <p className="text-emerald-600 font-semibold mt-2">
                          ${service.price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedServices.length > 0 && (
              <div className="flex justify-between items-center p-4 bg-emerald-50 rounded-lg">
                <span className="text-gray-600">Total for add-on services:</span>
                <span className="text-xl font-bold text-emerald-600">
                  ${calculateTotal().toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              selectedServices.length > 0
                ? `Proceed to Payment ($${calculateTotal().toFixed(2)})`
                : 'Submit Booking Request'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
