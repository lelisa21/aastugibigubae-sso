import { createId } from '@paralleldrive/cuid2';
import { randomInt, scryptSync, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Group, MockUser, Store, UserGroup } from '../src/types';

const source: Record<string, string[]> = {
  'የመዝሙርና ሥነ ጥበባትክፍል': [
    'የመዝሙር ንዑስ ክፍል', 'ሥነ ጥበባት ንዑስ ክፍል', 'ሥነ ሥዕል ንዑስ ክፍል', 'የበገና ንዑስ ክፍል'
  ],
  'የልማት እና ገቢ አሰባሰብ ክፍል': [
    'የፕሮጀክት ቀረጻና ትግበራ ንዑስ ክፍል', 'የገቢ ማሰባሰቢያ ንዑስ ክፍል'
  ],
  'የትምህርትና ሐዋርያዊ አገልግሎት ክፍል አባላት መረጃ መመዝገቢያ': [
    'የሐዋርያዊ አገልግሎት ማስተባበሪያ ንዑስ ክፍል', 'ሥርዓተ ትምህርት ንዑስ ክፍል', 'ቤተ አብርሃም ንዑስ ክፍል', 'የመምህራን ምደባ ንዑስ ክፍል', 'የአብነት ትምህርት ማስተባበሪያ ንዑስ ክፍል', 'ትምህርታዊ ሥነ-ጽሑፍ ንዑስ ክፍል'
  ],
  'የባችና መርሐግብራት ማስተባበሪያ ክፍል': [
    'የመርሃ ግብራት ጥራት ቁጥጥርና ቦታ ዝግጅት ንዑስ ክፍል', 'የጉዞ፣ የበዓላትና ፅዋ መርሃ ግብራት ማስተባበሪያ ንዑስ ክፍል', 'የማስታወቂያና ቅስቀሳ ንዑስ ክፍል', 'ባችና ዲፓርትመንት'
  ],
  'የአባላት እንክብካቤ፣ ምክክርና አቅም ማጎልበቻ ክፍል': [
    'የምክክር አገልግሎት ማስተባበሪያ ንዑስ ክፍል', 'የንስሐ አገልግሎት ማስተባበሪያ ንዑስ ክፍል', 'ቤተሰብ መዋቅር ማስተባበሪያ ንዑስ ክፍል', 'የአቅም ማጎልበቻ ሥልጠና ንዑስ ክፍል', 'ቤተ ጳውሎስ ንዑስ ክፍል'
  ],
  'ሒሳብና ንብረት ክፍል አባላት መረጃ መመዝገቢያ': [
    'የሒሳብ ንዑስ ክፍል', 'የንብረት ንዑስ ክፍል'
  ],
  'የሞያና በጎ አድራጎት ማስተባበሪያ ክፍል': [
    'የሞያ አገልግሎት ንዑስ ክፍል', 'የበጎ አድራጎት ንዑስ ክፍል', 'የቤተ መጻሕፍትና መዛግብት ንዑስ ክፍል'
  ],
  'የቋንቋዎችና ልዩ ፍላጎቶች አገልግሎት ማስተባበሪያ ክፍል': [
    'የቋንቋዎች ማስተባበሪያ ንዑስ ክፍል', 'የልዩ ፍላጎት መርሓግብራት ማስተባበሪያ ንዑስ ክፍል'
  ],
  'ዕቅድ ክትትል፣ ሪፖርትና መረጃ ማደራጃ ክፍል': [
    'ዕቅድ ክትትልና ሪፖርት ንዑስ ክፍል', 'መረጃ ማደራጃ ንዑስ ክፍል', 'ኢንፎርሜሽን ቴክኖሎጂ / አይቲ ንዑስ ክፍል'
  ],
  'የኦዲት እና ኢንስፔክሽን አገልግሎት ክፍል': [
    'የኦዲት ንዑስ ክፍል', 'የኢንስፔክሽን ንዑስ ክፍል'
  ],
  'የጊቢጉባኤ ጽሕፈት ቤት': []
};

const now = new Date().toISOString();
const groups: Group[] = Object.entries(source).map(([groupName, names]) => ({
  group_id: createId(),
  group_name: groupName,
  sub_groups: names.map((name) => ({ sub_group_id: createId(), sub_group_name: name }))
}));

const firstNames = ['ሚካኤል', 'ማርያም', 'ዮሐንስ', 'ሕይወት', 'ዳዊት', 'ሳራ', 'አቤል', 'ሩት', 'ተስፋዬ', 'ሰላማዊት', 'ናትናኤል', 'ሄለን'];
const fatherNames = ['ገብረ', 'ተስፋዬ', 'ኃይሉ', 'ደረጀ', 'አለሙ', 'ታደሰ', 'በቀለ', 'ሙሉጌታ'];
const grandfatherNames = ['ወልደ', 'ኃይለማርያም', 'ግርማ', 'ተክለ', 'አስፋው', 'መኮንን'];
const departments = ['Software Engineering', 'Electrical and Computer Engineering', 'Civil Engineering', 'Mechanical Engineering', 'Architecture', 'Biotechnology', 'Applied Science', 'Food Science'];
const services = ['ክህነት', 'ሰንበት ትምህርት ቤት', 'ቅድመ ጊቢ ጉባኤ'];
const users: MockUser[] = [];
let counter = 0;

function makePassword(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function addUser(groupIndex: number | null, subIndex: number | null, special?: { role?: 'student' | 'member'; admin?: 'sub_admin' | 'admin' | 'super_admin' | null }) {
  counter += 1;
  const password = makePassword();
  const group = groupIndex === null ? null : groups[groupIndex];
  const sub = group && subIndex !== null ? group.sub_groups[subIndex] : null;
  const groupAssignment: UserGroup[] = group ? [{
    group_id: group.group_id,
    group_name: group.group_name,
    position: subIndex === 0 ? 'leader' : null,
    sub_groups: sub ? [{
      sub_group_id: sub.sub_group_id,
      sub_group_name: sub.sub_group_name,
      position: counter % 7 === 0 ? 'secretary' : counter % 5 === 0 ? 'vice_leader' : counter % 3 === 0 ? 'leader' : 'member'
    }] : []
  }] : [];
  const user: MockUser = {
    id: createId(),
    first_name: firstNames[(counter - 1) % firstNames.length],
    father_name: fatherNames[(counter - 1) % fatherNames.length],
    grandfather_name: grandfatherNames[(counter - 1) % grandfatherNames.length],
    phone_number: `09${String(11000000 + counter).slice(-8)}`,
    second_phone_number: counter % 3 === 0 ? `09${String(12000000 + counter).slice(-8)}` : null,
    student_id: `ETS${String(1000 + counter).padStart(4, '0')}/${16 + (counter % 3)}`,
    year: (counter % 7) + 1,
    department: departments[(counter - 1) % departments.length],
    gender: counter % 2 === 0 ? 'F' : 'M',
    language: { list: counter % 2 === 0 ? ['አማርኛ', 'አፋን ኦሮሞ'] : ['አማርኛ'], other: null },
    section: `Section ${String.fromCharCode(65 + (counter % 4))}`,
    dorm: (counter % 12) + 1,
    block: (counter % 6) + 1,
    christian_name: counter % 4 === 0 ? 'ሚካኤል' : null,
    confession_father: counter % 3 !== 0,
    confession_father_name: counter % 3 !== 0 ? 'አባ ገብረ መድኅን' : null,
    confession_father_phone_number: counter % 3 !== 0 ? '0912345678' : null,
    previous_service: { list: [services[(counter - 1) % services.length]], other: null },
    role: special?.role ?? (group ? 'member' : 'student'),
    permissions: special?.admin === 'super_admin' ? ['*'] : special?.admin === 'admin' ? ['users:read', 'users:create', 'users:update', 'users:delete', 'membership:approve', 'groups:assign'] : special?.admin === 'sub_admin' ? ['users:register', 'registration_permissions:grant', 'users:read_unapproved', 'users:update_unapproved', 'users:delete_unapproved'] : [],
    registration_permission: { can_register: Boolean(group) && counter % 4 === 0, granted_by: null, granted_at: Boolean(group) && counter % 4 === 0 ? now : null, expires_at: null },
    admin: special?.admin ?? null,
    registration_status: 'approved',
    membership_status: group ? 'approved' : 'not_applied',
    is_account_activated: true,
    must_change_password: true,
    groups: groupAssignment,
    created_at: now,
    updated_at: now,
    password_hash: hashPassword(password),
    initial_password: password
  };
  users.push(user);
}

// Create one mock account for every sub-group, plus one account for the group with no sub-groups.
groups.forEach((group, groupIndex) => {
  if (group.sub_groups.length === 0) addUser(groupIndex, null);
  else group.sub_groups.forEach((_, subIndex) => addUser(groupIndex, subIndex));
});
// Add standalone examples so consumers can test users with no group and the separate admin field.
addUser(null, null, { role: 'student' });
addUser(null, null, { role: 'student', admin: 'sub_admin' });
addUser(null, null, { role: 'student', admin: 'admin' });
addUser(null, null, { role: 'student', admin: 'super_admin' });
const subAdmin = users.find((user) => user.admin === 'sub_admin');
users.forEach((user) => { if (user.registration_permission.can_register && subAdmin) user.registration_permission.granted_by = subAdmin.id; });

async function main() {
  const store: Store = { schema_version: '1.0.0', generated_at: now, groups, users };
  const destination = path.resolve(process.cwd(), 'src/data/mock-data.json');
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, JSON.stringify(store, null, 2) + '\n', 'utf8');
  console.log(`Seeded ${groups.length} groups, ${groups.reduce((n, g) => n + g.sub_groups.length, 0)} sub-groups, and ${users.length} users.`);
  console.log('Initial demo passwords are included only in the protected bootstrap export. See README.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
