import { BarberProfile } from "@/src/types";
import {
  formatLocalizedDate,
  formatLocalizedFullDate,
  formatLocalizedRelativeDate,
  formatLocalizedTime,
} from "@/src/lib/localization";

export const CATEGORIES = [
  { id: "haircut", label: "Haircut", icon: "cut" },
  { id: "beard", label: "Beard", icon: "face-man" },
  { id: "fade", label: "Fade", icon: "gradient" },
  { id: "shave", label: "Shave", icon: "razor" },
  { id: "color", label: "Color", icon: "palette" },
  { id: "kids", label: "Kids", icon: "child" },
];

export const AVATAR_COLORS = [
  "#E94560",
  "#2E3F5B",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#3B82F6",
];

export const MOCK_BARBERS: BarberProfile[] = [
  {
    id: "barber-1",
    userId: "user-barber-1",
    name: "Youssef Alami",
    avatar: undefined,
    bio: "Master barber with 12 years of experience in classic Moroccan cuts and modern fades. Trained in Paris and Casablanca.",
    location: "Gueliz, Marrakech",
    city: "Marrakech",
    rating: 4.9,
    reviewCount: 248,
    isOnline: true,
    distance: 0.8,
    specialties: ["Fade", "Beard Sculpt", "Hot Towel Shave"],
    yearsExperience: 12,
    completedCuts: 4820,
    portfolio: [],
    reviews: [
      {
        id: "r1",
        clientId: "c1",
        clientName: "Mehdi B.",
        barberId: "barber-1",
        rating: 5,
        comment: "Best fade in Marrakech. Youssef is a true artist.",
        createdAt: "2025-02-28T10:00:00Z",
      },
      {
        id: "r2",
        clientId: "c2",
        clientName: "Amine R.",
        barberId: "barber-1",
        rating: 5,
        comment: "Perfect beard sculpt every time. Highly recommend.",
        createdAt: "2025-02-20T14:30:00Z",
      },
      {
        id: "r3",
        clientId: "c3",
        clientName: "Karim T.",
        barberId: "barber-1",
        rating: 4,
        comment: "Great service, very professional. Will be back.",
        createdAt: "2025-02-15T09:00:00Z",
      },
    ],
    services: [
      {
        id: "s1-1",
        barberId: "barber-1",
        name: "Classic Haircut",
        description: "Scissor or clipper cut, includes wash & style",
        duration: 30,
        price: 80,
      },
      {
        id: "s1-2",
        barberId: "barber-1",
        name: "Skin Fade",
        description: "Precision fade from skin to desired length",
        duration: 45,
        price: 120,
      },
      {
        id: "s1-3",
        barberId: "barber-1",
        name: "Beard Sculpt",
        description: "Shape, line-up & oil treatment",
        duration: 30,
        price: 60,
      },
      {
        id: "s1-4",
        barberId: "barber-1",
        name: "Hot Towel Shave",
        description: "Traditional straight razor shave with hot towel",
        duration: 45,
        price: 100,
      },
      {
        id: "s1-5",
        barberId: "barber-1",
        name: "Haircut + Beard",
        description: "Full grooming package",
        duration: 60,
        price: 160,
      },
    ],
  },
  {
    id: "barber-2",
    userId: "user-barber-2",
    name: "Khalid Benali",
    avatar: undefined,
    bio: "Specialist in modern cuts and hair design. Instagram-worthy styles with precision and artistry.",
    location: "Hay Riad, Rabat",
    city: "Rabat",
    rating: 4.7,
    reviewCount: 186,
    isOnline: true,
    distance: 1.2,
    specialties: ["Textured Cuts", "Design Lines", "Color"],
    yearsExperience: 8,
    completedCuts: 3200,
    portfolio: [],
    reviews: [
      {
        id: "r4",
        clientId: "c4",
        clientName: "Omar N.",
        barberId: "barber-2",
        rating: 5,
        comment: "Amazing design work. Very creative barber!",
        createdAt: "2025-03-01T11:00:00Z",
      },
      {
        id: "r5",
        clientId: "c5",
        clientName: "Saad L.",
        barberId: "barber-2",
        rating: 4,
        comment: "Great fade, nice vibe in the shop.",
        createdAt: "2025-02-25T15:00:00Z",
      },
    ],
    services: [
      {
        id: "s2-1",
        barberId: "barber-2",
        name: "Modern Cut",
        description: "Trendy styles with textured finish",
        duration: 40,
        price: 100,
      },
      {
        id: "s2-2",
        barberId: "barber-2",
        name: "Design Lines",
        description: "Creative geometric designs and line work",
        duration: 60,
        price: 150,
      },
      {
        id: "s2-3",
        barberId: "barber-2",
        name: "Color Treatment",
        description: "Hair coloring with premium products",
        duration: 90,
        price: 200,
      },
      {
        id: "s2-4",
        barberId: "barber-2",
        name: "Kids Cut",
        description: "Gentle styling for children under 12",
        duration: 25,
        price: 60,
      },
    ],
  },
  {
    id: "barber-3",
    userId: "user-barber-3",
    name: "Hassan Fassi",
    avatar: undefined,
    bio: "Traditional Moroccan barber meets contemporary style. Expert in beard grooming and vintage techniques.",
    location: "Medina, Fès",
    city: "Fès",
    rating: 4.8,
    reviewCount: 312,
    isOnline: false,
    distance: 2.1,
    specialties: ["Traditional Shave", "Moroccan Cut", "Beard Art"],
    yearsExperience: 20,
    completedCuts: 8500,
    portfolio: [],
    reviews: [
      {
        id: "r6",
        clientId: "c6",
        clientName: "Tariq M.",
        barberId: "barber-3",
        rating: 5,
        comment: "Hassan is a legend. 20 years of mastery shows.",
        createdAt: "2025-02-28T09:30:00Z",
      },
    ],
    services: [
      {
        id: "s3-1",
        barberId: "barber-3",
        name: "Moroccan Haircut",
        description: "Traditional style with modern touch",
        duration: 35,
        price: 70,
      },
      {
        id: "s3-2",
        barberId: "barber-3",
        name: "Royal Shave",
        description: "Multi-step traditional shave ceremony",
        duration: 60,
        price: 130,
      },
      {
        id: "s3-3",
        barberId: "barber-3",
        name: "Beard Mastery",
        description: "Full beard shape, trim & conditioning",
        duration: 45,
        price: 90,
      },
    ],
  },
  {
    id: "barber-4",
    userId: "user-barber-4",
    name: "Rachid Ouali",
    avatar: undefined,
    bio: "Young and passionate barber bringing international trends to Morocco. Specialist in skin fades and curly hair.",
    location: "Ain Diab, Casablanca",
    city: "Casablanca",
    rating: 4.6,
    reviewCount: 124,
    isOnline: true,
    distance: 1.8,
    specialties: ["Curly Hair", "Skin Fade", "Afro Cuts"],
    yearsExperience: 5,
    completedCuts: 2100,
    portfolio: [],
    reviews: [
      {
        id: "r7",
        clientId: "c7",
        clientName: "Yassine K.",
        barberId: "barber-4",
        rating: 5,
        comment: "Finally found someone who knows how to cut curly hair!",
        createdAt: "2025-03-02T16:00:00Z",
      },
    ],
    services: [
      {
        id: "s4-1",
        barberId: "barber-4",
        name: "Curly Cut",
        description: "Specialized cut for curly and wavy hair",
        duration: 45,
        price: 110,
      },
      {
        id: "s4-2",
        barberId: "barber-4",
        name: "Afro Fade",
        description: "Precision fade on Afro hair texture",
        duration: 50,
        price: 130,
      },
      {
        id: "s4-3",
        barberId: "barber-4",
        name: "Lineup",
        description: "Edge-up and line definition only",
        duration: 20,
        price: 40,
      },
    ],
  },
  {
    id: "barber-5",
    userId: "user-barber-5",
    name: "Imad Cherkaoui",
    avatar: undefined,
    bio: "Precision barber focused on clean lines and consistent results. Your go-to for weekly maintenance.",
    location: "Maarif, Casablanca",
    city: "Casablanca",
    rating: 4.5,
    reviewCount: 98,
    isOnline: true,
    distance: 3.4,
    specialties: ["Maintenance Cuts", "Clean Lineup", "Express Service"],
    yearsExperience: 7,
    completedCuts: 5600,
    portfolio: [],
    reviews: [],
    services: [
      {
        id: "s5-1",
        barberId: "barber-5",
        name: "Express Cut",
        description: "Quick & clean in 20 minutes",
        duration: 20,
        price: 50,
      },
      {
        id: "s5-2",
        barberId: "barber-5",
        name: "Full Service",
        description: "Cut, beard, and style",
        duration: 60,
        price: 140,
      },
    ],
  },
];

export const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00", "18:30",
];

export const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const FULL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function formatDate(dateStr: string): string {
  return formatLocalizedDate(dateStr);
}

export function formatTime(timeStr: string): string {
  return formatLocalizedTime(timeStr);
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getAvatarColor(id: string): string {
  const index = id.charCodeAt(id.length - 1) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

export function getDatesForNextDays(days: number): string[] {
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
}

export function formatFullDate(dateStr: string): string {
  return formatLocalizedFullDate(dateStr);
}

export function isToday(dateStr: string): boolean {
  const today = new Date().toISOString().split("T")[0];
  return dateStr === today;
}

export function isTomorrow(dateStr: string): boolean {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return dateStr === tomorrow.toISOString().split("T")[0];
}

export function getRelativeDate(dateStr: string): string {
  return formatLocalizedRelativeDate(dateStr);
}
