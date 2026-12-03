import express from 'express';
import { protectedRoutes } from '../../middleware/protectedRoutes.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  createTestNotification,
  registerDeviceToken
} from '../../controller/notifications/notifications.controller.js';
import {
  getAllNotifications,
  sendBroadcastNotification,
  sendSectionNotification,
  deleteNotificationAdmin,
  markNotificationReadAdmin
} from '../../controller/notifications/admin.notifications.controller.js';
import {
  triggerDailyMotivationQuotes,
  getNotificationAutomationStatus
} from '../../controller/notifications/automation.notifications.controller.js';

const router = express.Router();

// ========================================
// Admin Routes
// ========================================
router.get('/all', adminAuth, requireAdminOperation('notifications', 'view'), getAllNotifications);
router.post('/broadcast', adminAuth, requireAdminOperation('notifications', 'create'), sendBroadcastNotification);
// Targeted / section-specific send
// POST /api/notifications/send
// Body: { title, message, section, userIds?, filters?, type, icon, priority, actionUrl }
router.post('/send', adminAuth, requireAdminOperation('notifications', 'create'), sendSectionNotification);
router.delete('/:id/admin', adminAuth, requireAdminOperation('notifications', 'delete'), deleteNotificationAdmin);
router.patch('/:id/read/admin', adminAuth, requireAdminOperation('notifications', 'edit'), markNotificationReadAdmin);

// Notification automation
router.get('/automation/status', adminAuth, requireAdminOperation('notifications', 'view'), getNotificationAutomationStatus);
router.post('/automation/daily-quote', adminAuth, requireAdminOperation('notifications', 'create'), triggerDailyMotivationQuotes);

// ========================================
// Protected User Routes
// ========================================
router.use(protectedRoutes); // Apply auth middleware

// Device Token Registration
router.post('/device-token', registerDeviceToken);

// Notification Routes
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/read-all', markAllAsRead);
router.delete('/all', deleteAllNotifications);
router.post('/test', createTestNotification);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

export default router;
