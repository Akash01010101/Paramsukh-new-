import express from 'express';
import { protectedRoutes } from '../../middleware/protectedRoutes.js';
import { optionalAuth } from '../../middleware/optionalAuth.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { bookingLimiter } from '../../middleware/rateLimiter.js';
import { validateMongoIdParams } from '../../middleware/validators.js';
import { sanitizePostContent } from '../../middleware/sanitizeInput.js';
import {
  getAvailability,
  bookCounseling,
  getMyBookings,
  getBookingDetails,
  cancelBooking,
  rescheduleBooking,
  updatePaymentStatus,
  submitFeedback,
  getAllServices,
  getAllServicesAdmin,
  createService,
  updateService,
  deleteService,
  requestReschedule,
  respondToReschedule
} from '../../controller/counseling/counseling.controller.js';
import {
  getAllBookings,
  getBookingDetailsAdmin,
  updateBookingStatusAdmin,
  updateBookingMeetingAdmin,
  deleteBookingAdmin,
  triggerCleanupExpired,
  triggerAutoComplete,
  requestRescheduleAdmin,
  respondRescheduleAdmin,
  refundBookingAdmin,
  wipeCounselingData,
  getPendingRescheduleRequests
} from '../../controller/counseling/admin.counseling.controller.js';
import {
  getAvailabilityExceptions,
  createAvailabilityException,
  updateAvailabilityException,
  deleteAvailabilityException
} from '../../controller/counseling/availabilityException.controller.js';

const router = express.Router();

// ========================================
// Public Routes
// ========================================
router.get('/services', optionalAuth, getAllServices);
router.get('/availability', protectedRoutes, getAvailability);

// ========================================
// Admin Routes (Admin Auth)
// ========================================

// Service Management (MUST be before /admin/:id wildcard)
router.get('/admin/services', adminAuth, requireAdminOperation('counseling', 'view'), getAllServicesAdmin);
router.post('/admin/services', adminAuth, requireAdminOperation('counseling', 'create'), createService);
router.put('/admin/services/:id', adminAuth, requireAdminOperation('counseling', 'edit'), validateMongoIdParams('id'), updateService);
router.delete('/admin/services/:id', adminAuth, requireAdminOperation('counseling', 'delete'), validateMongoIdParams('id'), deleteService);

// Cleanup & Automation (MUST be before /admin/:id wildcard)
router.post('/admin/cleanup-expired', adminAuth, requireAdminOperation('bookings', 'edit'), triggerCleanupExpired);
router.post('/admin/auto-complete', adminAuth, requireAdminOperation('bookings', 'edit'), triggerAutoComplete);
router.delete('/admin/wipe', adminAuth, requireAdminOperation('bookings', 'delete'), wipeCounselingData);
router.get('/admin/reschedule-requests', adminAuth, requireAdminOperation('bookings', 'view'), getPendingRescheduleRequests);

// Availability Exceptions (MUST be before /admin/:id wildcard)
router.get('/admin/availability-exceptions', adminAuth, requireAdminOperation('counseling', 'view'), getAvailabilityExceptions);
router.post('/admin/availability-exceptions', adminAuth, requireAdminOperation('counseling', 'create'), createAvailabilityException);
router.put('/admin/availability-exceptions/:id', adminAuth, requireAdminOperation('counseling', 'edit'), validateMongoIdParams('id'), updateAvailabilityException);
router.delete('/admin/availability-exceptions/:id', adminAuth, requireAdminOperation('counseling', 'delete'), validateMongoIdParams('id'), deleteAvailabilityException);

// Booking Management (wildcard :id routes - must be LAST)
router.get('/all', adminAuth, requireAdminOperation('bookings', 'view'), getAllBookings);
router.get('/admin/:id', adminAuth, requireAdminOperation('bookings', 'view'), validateMongoIdParams('id'), getBookingDetailsAdmin);
router.patch('/admin/:id/status', adminAuth, requireAdminOperation('bookings', 'edit'), validateMongoIdParams('id'), updateBookingStatusAdmin);
router.patch('/admin/:id/meeting', adminAuth, requireAdminOperation('bookings', 'edit'), validateMongoIdParams('id'), updateBookingMeetingAdmin);
router.post('/admin/:id/refund', adminAuth, requireAdminOperation('bookings', 'edit'), validateMongoIdParams('id'), refundBookingAdmin);
router.post('/admin/:id/reschedule-request', adminAuth, requireAdminOperation('bookings', 'edit'), validateMongoIdParams('id'), requestRescheduleAdmin);
router.post('/admin/:id/reschedule-respond', adminAuth, requireAdminOperation('bookings', 'edit'), validateMongoIdParams('id'), respondRescheduleAdmin);
router.delete('/admin/:id', adminAuth, requireAdminOperation('bookings', 'delete'), validateMongoIdParams('id'), deleteBookingAdmin);

// ========================================
// Protected Routes (User Auth)
// ========================================
router.use(protectedRoutes);

// Book a counseling session
router.post('/book', bookingLimiter, bookCounseling);

// Get user's bookings
router.get('/my-bookings', getMyBookings);

// Get booking details
router.get('/:bookingId', validateMongoIdParams('bookingId'), getBookingDetails);

// Cancel a booking
router.patch('/:bookingId/cancel', validateMongoIdParams('bookingId'), cancelBooking);

// Reschedule a booking
router.patch('/:bookingId/reschedule', validateMongoIdParams('bookingId'), rescheduleBooking);

// User requests reschedule → admin approval
router.post('/:bookingId/reschedule-request', validateMongoIdParams('bookingId'), requestReschedule);

// User responds to admin-initiated reschedule request
router.post('/:bookingId/reschedule-respond', validateMongoIdParams('bookingId'), respondToReschedule);

// Update payment status
router.post('/:bookingId/payment', validateMongoIdParams('bookingId'), updatePaymentStatus);

// Submit feedback for completed session
router.post('/:bookingId/feedback', validateMongoIdParams('bookingId'), submitFeedback);

export default router;
