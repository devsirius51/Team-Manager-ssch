import { User, UserRole, UserStatus } from "@/types";

export const MOCK_PASSWORD = "password123";

export const MOCK_USERS: User[] = [
  {
    id: "u-bidder-1",
    email: "bidder@agency.com",
    firstName: "Alex",
    lastName: "Rivera",
    role: UserRole.BIDDER,
    status: UserStatus.ACTIVE,
    teamId: "team-1",
    teamName: "Alpha Team",
  },
  {
    id: "u-bidder-2",
    email: "bidder2@agency.com",
    firstName: "Jamie",
    lastName: "Fox",
    role: UserRole.BIDDER,
    status: UserStatus.ACTIVE,
    teamId: "team-1",
    teamName: "Alpha Team",
  },
  {
    id: "u-caller-1",
    email: "caller@agency.com",
    firstName: "Jordan",
    lastName: "Lee",
    role: UserRole.CALLER,
    status: UserStatus.ACTIVE,
    teamId: "team-1",
    teamName: "Alpha Team",
  },
  {
    id: "u-caller-2",
    email: "caller2@agency.com",
    firstName: "Chris",
    lastName: "Park",
    role: UserRole.CALLER,
    status: UserStatus.ACTIVE,
    teamId: "team-1",
    teamName: "Alpha Team",
  },
  {
    id: "u-provider-1",
    email: "provider@agency.com",
    firstName: "Sam",
    lastName: "Chen",
    role: UserRole.PROFILE_PROVIDER,
    status: UserStatus.ACTIVE,
    teamId: null,
  },
  {
    id: "u-manager-1",
    email: "manager@agency.com",
    firstName: "Morgan",
    lastName: "Patel",
    role: UserRole.MANAGER,
    status: UserStatus.ACTIVE,
    teamId: "team-1",
    teamName: "Alpha Team",
  },
  {
    id: "u-admin-1",
    email: "admin@agency.com",
    firstName: "Taylor",
    lastName: "Brooks",
    role: UserRole.ADMIN,
    status: UserStatus.ACTIVE,
    teamId: null,
  },
  {
    id: "u-super-1",
    email: "super@agency.com",
    firstName: "Casey",
    lastName: "Nguyen",
    role: UserRole.SUPER_ADMIN,
    status: UserStatus.ACTIVE,
    teamId: null,
  },
];

export function findUserByCredentials(
  email: string,
  password: string,
): User | null {
  if (password !== MOCK_PASSWORD) return null;
  return MOCK_USERS.find((u) => u.email === email) ?? null;
}
