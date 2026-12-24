export type ParticipantType = 'student' | 'companion';
export type RegistrationStatus = 'awaiting_validation' | 'pending' | 'approved' | 'rejected' | 'cancelled';
export type PaymentStatus = 'pending' | 'awaiting_confirmation' | 'paid' | 'rejected' | 'refunded';
export type PaymentMethod = 'mbway' | 'bank_transfer' | 'in_person' | 'other';
export type AdminRoleType = 'superadmin' | 'admin' | 'payments_team' | 'checkin_team';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  birth_date: string | null;
  participant_type: ParticipantType;
  gdpr_consent: boolean;
  guardian_consent: boolean;
  photo_consent: boolean;
  created_at: string;
}

export interface Student {
  id: string;
  student_number: string;
  class_name: string | null;
  is_school_verified: boolean;
}

export interface Attendee {
  id: string;
  invited_by_student_id: string;
  invitation_code: string;
  dietary_restrictions: string | null;
}

export interface Registration {
  id: string;
  profile_id: string;
  participant_type: ParticipantType;
  status: RegistrationStatus;
  applied_price: number | null;
  confirmed_by_user: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  registration_id: string;
  profile_id: string;
  participant_type: ParticipantType;
  amount: number | null;
  method: PaymentMethod;
  status: PaymentStatus;
  reference_code: string | null;
  confirmed_at: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  ticket_code: string;
  qr_token: string;
  registration_id: string;
  profile_id: string;
  participant_type: ParticipantType;
  is_valid: boolean;
  is_used: boolean;
  used_at: string | null;
  issued_at: string;
}

export interface EventSettings {
  id: number;
  event_name: string;
  school_year: string;
  school_name: string;
  venue_name: string;
  venue_address: string;
  event_date: string;
  schedule_text: string;
  dress_code: string;
  student_price: number;
  companion_price: number | null;
  max_participants: number;
  max_companions_per_student: number;
  companion_min_age: number;
  registrations_open: boolean;
  photos_published: boolean;
  payment_instructions: string;
}

export interface EventContentItem {
  id: string;
  section_key: 'experience' | 'program' | 'announcement';
  title: string;
  description: string | null;
  time_label: string | null;
  icon_name: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  is_active: boolean;
  sort_order: number;
}

export interface NotificationItem {
  id: string;
  profile_id: string | null;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  is_announcement: boolean;
  created_at: string;
}
