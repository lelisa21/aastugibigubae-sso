export type Role = 'student' | 'member';
export type GroupPosition = 'leader' | 'vice_leader' | 'secretary' | null;
export type SubGroupPosition = 'member' | 'leader' | 'vice_leader' | 'secretary';
export type AdminRole = 'sub_admin' | 'admin' | 'super_admin' | null;

export interface SubGroup {
  sub_group_id: string;
  sub_group_name: string;
}

export interface Group {
  group_id: string;
  group_name: string;
  sub_groups: SubGroup[];
}

export interface UserSubGroup extends SubGroup {
  position: SubGroupPosition;
  sub_group_membership_id: string;
  start_date: string;
  end_date: string | null;
}

export interface UserGroup {
  group_membership_id: string;
  group_id: string;
  group_name: string;
  position: GroupPosition;
  start_date: string;
  end_date: string | null;
  sub_groups: UserSubGroup[];
}

export interface MockUser {
  id: string;
  first_name: string;
  father_name: string;
  grandfather_name: string;
  phone_number: string;
  second_phone_number: string | null;
  student_id: string;
  year: number;
  department: string;
  gender: 'M' | 'F';
  language: { list: string[]; other: string | null };
  section: string;
  dorm: number;
  block: number;
  christian_name: string | null;
  confession_father: boolean;
  confession_father_name: string | null;
  confession_father_phone_number: string | null;
  previous_service: { list: string[]; other: string | null };
  role: Role;
  permissions: string[];
  registration_permission: {
    can_register: boolean;
    granted_by: string | null;
    granted_at: string | null;
    expires_at: string | null;
  };
  admin: AdminRole;
  registration_status: string;
  groups: UserGroup[];
  created_at: string;
  updated_at: string;
  password: string;
}

export type PublicUser = Omit<MockUser, 'password'>;

export interface Store {
  schema_version: string;
  generated_at: string;
  groups: Group[];
  users: MockUser[];
}
