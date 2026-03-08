export type UserRole = "client" | "barber" | "admin";

export type AdminPermission =
  | "manage_users"
  | "manage_bookings"
  | "manage_barbers"
  | "view_analytics"
  | "manage_settings"
  | "manage_admins";

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
  "manage_users",
  "manage_bookings",
  "manage_barbers",
  "view_analytics",
  "manage_settings",
  "manage_admins",
];

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  isOnline?: boolean;
  city?: string;
  district?: string;
  bio?: string;
  locationLatitude?: number;
  locationLongitude?: number;
  locationAccuracy?: number;
  locationCapturedAt?: string;
  locationPermissionStatus?: "granted" | "denied" | "undetermined";
  notificationsEnabled?: boolean;
  notifyBookingUpdates?: boolean;
  notifyReminders?: boolean;
  notifyMessages?: boolean;
  notifyPromotions?: boolean;
  yearsExperience?: number;
  rating?: number;
  reviewCount?: number;
  createdAt: string;
  banStatus?: "active" | "banned";
  banReason?: string;
  banDuration?: string;
  banExpiresAt?: string;
  bannedAt?: string;
  adminPermissions?: AdminPermission[];
  isSuperAdmin?: boolean;
}

export type AppNotificationKind =
  | "booking_confirmed"
  | "booking_new"
  | "booking_canceled"
  | "booking_completed"
  | "system";

export interface AppNotification {
  id: string;
  userId: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  bookingId?: string;
}

export interface Service {
  id: string;
  barberId: string;
  name: string;
  description?: string;
  duration: number;
  price: number;
  icon?: string;
}

export interface Review {
  id: string;
  bookingId?: string;
  clientId: string;
  clientName: string;
  clientAvatar?: string;
  barberId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface BarberProfile {
  id: string;
  userId: string;
  name: string;
  avatar?: string;
  bio: string;
  location: string;
  city: string;
  rating: number;
  reviewCount: number;
  isOnline: boolean;
  distance?: number;
  latitude?: number;
  longitude?: number;
  services: Service[];
  portfolio: string[];
  specialties: string[];
  reviews: Review[];
  yearsExperience: number;
  completedCuts: number;
  coverPhoto?: string;
}

export type BookingStatus = "pending" | "confirmed" | "completed" | "canceled";
export type BookingPaymentMethod = "cash" | "card";
export type BookingPaymentStatus = "pending" | "paid" | "failed";

export interface Booking {
  id: string;
  clientId: string;
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
  status: BookingStatus;
  notes?: string;
  totalPrice: number;
  duration: number;
  createdAt: string;
  barberName: string;
  barberAvatar?: string;
  clientName: string;
  clientAvatar?: string;
  serviceName: string;
  barberLocation: string;
  paymentMethod?: BookingPaymentMethod;
  paymentStatus?: BookingPaymentStatus;
  paymentCardBrand?: string;
  paymentCardLast4?: string;
  paymentPaidAt?: string;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface WeeklyAvailability {
  [day: string]: {
    enabled: boolean;
    start: string;
    end: string;
  };
}
