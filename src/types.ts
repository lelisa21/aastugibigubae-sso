export type Position = 'member' | 'leader' | 'vice_leader' | 'secretary' | null;

export interface SubGroup {
  sub_group_id: string;
  sub_group_name: string;
}

export interface Group {
  group_id: string;
  group_name: string;
  sub_groups: SubGroup[];
}

export interface UserGroup {
  group_id: string;
  group_name: string;
  position: Exclude<Position, 'member'>;
  sub_groups: Array<{
    sub_group_id: string;
    sub_group_name: string;
    position: Position;
  }>;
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
  role: 'student' | 'member';
  permissions: string[];
  registration_permission: { can_register: boolean; granted_by: string | null; granted_at: string | null; expires_at: string | null };
  admin: 'sub_admin' | 'admin' | 'super_admin' | null;
  registration_status: 'approved' | 'pending' | 'rejected';
  membership_status: 'approved' | 'not_applied' | 'pending' | 'rejected';
  is_account_activated: boolean;
  must_change_password: boolean;
  groups: UserGroup[];
  created_at: string;
  updated_at: string;
  password_hash: string;
  initial_password: string | null;
}

export interface Store {
  schema_version: string;
  generated_at: string;
  groups: Group[];
  users: MockUser[];
}
