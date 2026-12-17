import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import { readStore, publicUser } from '../store';

const router = Router();

function requireClientKey(req: Request, res: Response): boolean {
  const expected = process.env.BOOTSTRAP_API_KEY;
  if (!expected || req.header('x-api-key') !== expected) {
    res.status(401).json({ success: false, message: 'A valid x-api-key header is required.' });
    return false;
  }
  return true;
}

router.get('/health', (_req, res) =>
  res.json({ success: true, service: 'gibigubae-sso-api', status: 'ok' })
);

router.get('/bootstrap', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;

  try {
    const store = await readStore();
    res.json({
      success: true,
      data: {
        schema_version: store.schema_version,
        generated_at: store.generated_at,
        groups: store.groups,
        users: store.users
      },
      meta: {
        group_count: store.groups.length,
        sub_group_count: store.groups.reduce((total, group) => total + group.sub_groups.length, 0),
        user_count: store.users.length
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/groups', async (_req, res, next) => {
  try {
    const store = await readStore();
    res.json({ success: true, data: store.groups, meta: { count: store.groups.length } });
  } catch (error) {
    next(error);
  }
});

router.get('/groups/:groupId', async (req, res, next) => {
  try {
    const store = await readStore();
    const group = store.groups.find((item) => item.group_id === req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
    res.json({ success: true, data: group });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;

  try {
    const store = await readStore();
    const { role, admin, student_id: studentId, group_id: groupId } = req.query;
    let users = store.users;
    if (typeof role === 'string') users = users.filter((user) => user.role === role);
    if (typeof admin === 'string') users = users.filter((user) => user.admin === admin);
    if (typeof studentId === 'string') {
      users = users.filter((user) => user.student_id.toLowerCase() === studentId.toLowerCase());
    }
    if (typeof groupId === 'string') {
      users = users.filter((user) => user.groups.some((group) => group.group_id === groupId));
    }
    res.json({ success: true, data: users.map(publicUser), meta: { count: users.length } });
  } catch (error) {
    next(error);
  }
});

router.get('/users/:userId', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;

  try {
    const store = await readStore();
    const user = store.users.find((item) => item.id === req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/sign-in', async (req, res, next) => {
  try {
    const { student_id: studentId, password } = req.body ?? {};
    if (typeof studentId !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'student_id and password are required.' });
    }

    const store = await readStore();
    const user = store.users.find((item) => item.student_id.toLowerCase() === studentId.toLowerCase());
    if (!user || user.password !== password) {
      return res.status(401).json({ success: false, message: 'Invalid student ID or password.' });
    }

    const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
    const accessToken = jwt.sign({}, process.env.JWT_SECRET || 'local-development-secret', {
      subject: user.id,
      expiresIn: expiresIn as jwt.SignOptions['expiresIn']
    });

    res.json({
      success: true,
      message: 'Sign-in successful.',
      data: {
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: expiresIn,
        user: publicUser(user)
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
