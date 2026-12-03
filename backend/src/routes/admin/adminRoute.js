import express from 'express';
import {
    loginAdmin,
    verifyGoogleAndIssueToken,
    createAdmin,
    getAllAdmins,
    updateAdmin,
    deleteAdmin,
    logoutAdmin,
    getAdminMe,
    refreshTokenAdmin
} from '../../controller/auth/authAdmin.controller.js';
import { getBasicAnalytics } from '../../controller/admin/analytics.controller.js';
import {
    getRevenueDashboard, getTransactions, exportTransactions, getTransactionById
} from '../../controller/admin/revenue.controller.js';
import {
    getReferralConfig, updateReferralConfig,
    getEarningRules, createEarningRule, updateEarningRule, deleteEarningRule,
    getReferralStats
} from '../../controller/admin/referral.controller.js';
import {
    getAllSupportMessages,
    getSupportMessageById,
    replyToMessage,
    updateMessageStatus,
    deleteSupportMessage,
    getSupportStats
} from '../../controller/admin/support.controller.js';
import { protectAdmin, restrictTo, restrictOperation } from '../../middleware/authAdmin.js';
import { authLimiter } from '../../middleware/rateLimiter.js';
import {
    getUserConversations,
    getConversationMessages,
    getUserMemory
} from '../../controller/admin/adminChat.controller.js';

const router = express.Router();

// Public routes (rate-limited to prevent brute force)
router.post('/login', authLimiter, loginAdmin);
router.post('/auth/google', authLimiter, verifyGoogleAndIssueToken);
router.post('/logout', logoutAdmin);
router.post('/refresh-token', authLimiter, refreshTokenAdmin);

// Protected routes (Admin access)
router.use(protectAdmin);

router.get('/me', getAdminMe);
router.get('/analytics/basic', getBasicAnalytics);

router.get('/revenue/dashboard', restrictOperation('revenue', 'view'), getRevenueDashboard);
router.get('/revenue/transactions', restrictOperation('revenue', 'view'), getTransactions);
router.get('/revenue/transactions/export', restrictOperation('revenue', 'view'), exportTransactions);
router.get('/revenue/transactions/:id', restrictOperation('revenue', 'view'), getTransactionById);

router.get('/referral/config', restrictOperation('referrals', 'view'), getReferralConfig);
router.put('/referral/config', restrictOperation('referrals', 'edit'), updateReferralConfig);
router.get('/referral/rules', restrictOperation('referrals', 'view'), getEarningRules);
router.post('/referral/rules', restrictOperation('referrals', 'create'), createEarningRule);
router.put('/referral/rules/:id', restrictOperation('referrals', 'edit'), updateEarningRule);
router.delete('/referral/rules/:id', restrictOperation('referrals', 'delete'), deleteEarningRule);
router.get('/referral/stats', restrictOperation('referrals', 'view'), getReferralStats);

// User AI Chat History & Memory logs (all admin roles can view)
router.get('/chat/users/:userId/conversations', restrictOperation('users', 'view'), getUserConversations);
router.get('/chat/conversations/:conversationId/messages', restrictOperation('users', 'view'), getConversationMessages);
router.get('/chat/users/:userId/memory', restrictOperation('users', 'view'), getUserMemory);

// Support tickets
router.get('/support/stats', restrictOperation('support', 'view'), getSupportStats);
router.get('/support/messages', restrictOperation('support', 'view'), getAllSupportMessages);
router.get('/support/messages/:id', restrictOperation('support', 'view'), getSupportMessageById);
router.post('/support/messages/:id/reply', restrictOperation('support', 'edit'), replyToMessage);
router.put('/support/messages/:id/status', restrictOperation('support', 'edit'), updateMessageStatus);
router.delete('/support/messages/:id', restrictOperation('support', 'delete'), deleteSupportMessage);

// Super Admin routes (Manage other admins)
router.use(restrictTo('super_admin')); // All below routes require super_admin role

router.route('/users')
    .get(getAllAdmins)
    .post(createAdmin);

router.route('/users/:id')
    .put(updateAdmin)
    .delete(deleteAdmin);

export default router;
