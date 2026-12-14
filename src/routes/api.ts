import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { randomBytes, scryptSync } from 'node:crypto';
import { readStore, writeStore, publicUser } from '../store';
import { verifyPassword } from '../security';
import { requireAuth, type AuthRequest } from '../middleware/auth';

const router = Router();
function requireClientKey(req: import('express').Request, res: import('express').Response): boolean {
  const expected = process.env.BOOTSTRAP_API_KEY;
  if (!expected || req.header('x-api-key') !== expected) {
    res.status(401).json({ success: false, message: 'A valid x-api-key header is required.' });
    return false;
  }
  return true;
}

router.get('/health', (_req, res) => res.json({ success: true, service: 'orthodox-directory-api', status: 'ok' }));

router.get('/bootstrap', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;
  try {
    const store = await readStore();
    const wantsCredentials = req.query.include_credentials === 'true';
    const key = req.header('x-bootstrap-api-key');
    if (wantsCredentials && key !== process.env.BOOTSTRAP_API_KEY) {
      return res.status(403).json({ success: false, message: 'A valid bootstrap API key is required to export initial passwords.' });
    }
    res.json({
      success: true,
      data: {
        schema_version: store.schema_version,
        generated_at: store.generated_at,
        groups: store.groups,
        users: store.users.map((user) => publicUser(user, wantsCredentials))
      },
      meta: { group_count: store.groups.length, sub_group_count: store.groups.reduce((n, group) => n + group.sub_groups.length, 0), user_count: store.users.length }
    });
  } catch (error) { next(error); }
});

router.get('/groups', async (_req, res, next) => {
  try {
    const store = await readStore();
    res.json({ success: true, data: store.groups, meta: { count: store.groups.length } });
  } catch (error) { next(error); }
});

router.get('/groups/:groupId', async (req, res, next) => {
  try {
    const store = await readStore();
    const group = store.groups.find((item) => item.group_id === req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
    res.json({ success: true, data: group });
  } catch (error) { next(error); }
});

router.get('/users', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;
  try {
    const store = await readStore();
    const { role, admin, student_id: studentId, group_id: groupId } = req.query;
    let users = store.users;
    if (typeof role === 'string') users = users.filter((u) => u.role === role);
    if (typeof admin === 'string') users = users.filter((u) => u.admin === admin);
    if (typeof studentId === 'string') users = users.filter((u) => u.student_id.toLowerCase() === studentId.toLowerCase());
    if (typeof groupId === 'string') users = users.filter((u) => u.groups.some((g) => g.group_id === groupId));
    res.json({ success: true, data: users.map((user) => publicUser(user)), meta: { count: users.length } });
  } catch (error) { next(error); }
});

router.get('/users/:userId', async (req, res, next) => {
  if (!requireClientKey(req, res)) return;
  try {
    const store = await readStore();
    const user = store.users.find((item) => item.id === req.params.userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/auth/sign-in', async (req, res, next) => {
  try {
    const { student_id: studentId, password } = req.body ?? {};
    if (typeof studentId !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ success: false, message: 'student_id and password are required.' });
    }
    const store = await readStore();
    const user = store.users.find((item) => item.student_id.toLowerCase() === studentId.toLowerCase());
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid student ID or password.' });
    }
    const token = jwt.sign({}, process.env.JWT_SECRET || 'local-development-secret', {
      subject: user.id,
      expiresIn: (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn']
    });
    res.json({
      success: true,
      message: 'Sign-in successful.',
      data: {
        access_token: token,
        token_type: 'Bearer',
        expires_in: process.env.JWT_EXPIRES_IN || '1h',
        must_change_password: user.must_change_password,
        user: publicUser(user)
      }
    });
  } catch (error) { next(error); }
});

router.post('/auth/change-password', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const { current_password: currentPassword, new_password: newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ success: false, message: 'current_password and new_password are required.' });
    }
    if (newPassword.length < 8) return res.status(400).json({ success: false, message: 'New password must contain at least 8 characters.' });
    const store = await readStore();
    const user = store.users.find((item) => item.id === req.authUserId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (!verifyPassword(currentPassword, user.password_hash)) return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(newPassword, salt, 64).toString('hex');
    user.password_hash = `scrypt$${salt}$${hash}`;
    user.initial_password = null;
    user.must_change_password = false;
    user.updated_at = new Date().toISOString();
    await writeStore(store);
    res.json({ success: true, message: 'Password changed successfully.', data: { must_change_password: false } });
  } catch (error) { next(error); }
});

export default router;
