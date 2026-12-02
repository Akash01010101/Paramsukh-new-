import express from 'express';
import { createCourse, deleteCourse, updateCourse, getAllCourses, getCourseById, getCourseBySlug } from '../../controller/courses/courses.controller.js';
import { addPdfToCourse, getCoursePdfs, updatePdf, deletePdf, getPdfById } from '../../controller/courses/pdf.controller.js';
import { addVideoToCourse, getCourseVideos, updateVideo, deleteVideo, getVideoById } from '../../controller/courses/videos.controller.js';
import {
  addLiveSessionToCourse,
  getCourseLiveSessions,
  getLiveSessionById,
  updateLiveSession,
  deleteLiveSession,
  addSessionRecording
} from '../../controller/courses/session.controller.js';
import {
  addAssignment,
  getCourseAssignments,
  getVideoAssignments,
  updateAssignment,
  deleteAssignment
} from '../../controller/courses/assignment.controller.js';
import {
  markVideoComplete,
  markPdfComplete,
  getEnrollmentProgress
} from '../../controller/courses/progress.controller.js';
import { protectedRoutes, optionalUserAuth } from '../../middleware/protectedRoutes.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { progressLimiter } from '../../middleware/rateLimiter.js';

const router = express.Router();

router.post('/create', adminAuth, requireAdminOperation('courses', 'create'), createCourse);
router.delete('/delete/:id', adminAuth, requireAdminOperation('courses', 'delete'), deleteCourse);
router.put('/update/:id', adminAuth, requireAdminOperation('courses', 'edit'), updateCourse);
router.get('/all', getAllCourses);
router.get('/slug/:slug', optionalUserAuth, getCourseBySlug);
router.get('/:id', optionalUserAuth, getCourseById);


router.post('/:courseId/videos', adminAuth, requireAdminOperation('courses', 'edit'), addVideoToCourse);
router.get('/:courseId/videos', protectedRoutes, getCourseVideos);
router.get('/:courseId/videos/:videoId', protectedRoutes, getVideoById);
router.put('/:courseId/videos/:videoId', adminAuth, requireAdminOperation('courses', 'edit'), updateVideo);
router.delete('/:courseId/videos/:videoId', adminAuth, requireAdminOperation('courses', 'edit'), deleteVideo);

//pdf routes
router.post('/:courseId/pdfs', adminAuth, requireAdminOperation('courses', 'edit'), addPdfToCourse);
router.get('/:courseId/pdfs', protectedRoutes, getCoursePdfs);
router.get('/:courseId/pdfs/:pdfId', protectedRoutes, getPdfById);
router.put('/:courseId/pdfs/:pdfId', adminAuth, requireAdminOperation('courses', 'edit'), updatePdf);
router.delete('/:courseId/pdfs/:pdfId', adminAuth, requireAdminOperation('courses', 'edit'), deletePdf);

// livesession routes
router.post('/:courseId/livesessions', adminAuth, requireAdminOperation('courses', 'edit'), addLiveSessionToCourse);
router.get('/:courseId/livesessions', protectedRoutes, getCourseLiveSessions);
router.get('/:courseId/livesessions/:liveSessionId', protectedRoutes, getLiveSessionById);
router.put('/:courseId/livesessions/:liveSessionId', adminAuth, requireAdminOperation('courses', 'edit'), updateLiveSession);
router.delete('/:courseId/livesessions/:liveSessionId', adminAuth, requireAdminOperation('courses', 'edit'), deleteLiveSession);
router.patch('/:courseId/livesessions/:liveSessionId/recording', adminAuth, requireAdminOperation('courses', 'edit'), addSessionRecording);

// assignment routes
router.post('/:courseId/assignments', adminAuth, requireAdminOperation('courses', 'edit'), addAssignment);
router.get('/:courseId/assignments', protectedRoutes, getCourseAssignments);
router.get('/:courseId/videos/:videoId/assignments', protectedRoutes, getVideoAssignments);
router.put('/:courseId/assignments/:assignmentId', adminAuth, requireAdminOperation('courses', 'edit'), updateAssignment);
router.delete('/:courseId/assignments/:assignmentId', adminAuth, requireAdminOperation('courses', 'edit'), deleteAssignment);

// Progress tracking routes (require authentication + rate limiting)
router.get('/:courseId/progress', protectedRoutes, getEnrollmentProgress);
router.post('/:courseId/progress/video/:videoId', protectedRoutes, progressLimiter, markVideoComplete);
router.post('/:courseId/progress/pdf/:pdfId', protectedRoutes, progressLimiter, markPdfComplete);

export default router;
