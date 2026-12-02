import express from 'express';
import {
    getAllBlogs,
    getBlogDetails,
    createBlog,
    updateBlog,
    deleteBlog
} from '../../controller/blog/blog.controller.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { optionalUserAuth } from '../../middleware/protectedRoutes.js';

const router = express.Router();

// Public routes (with optional user auth for membership gating)
router.get('/', optionalUserAuth, getAllBlogs);
router.get('/:id', optionalUserAuth, getBlogDetails);

// Admin-only routes
router.post('/admin/create', adminAuth, requireAdminOperation('blogs', 'create'), createBlog);
router.put('/admin/:id', adminAuth, requireAdminOperation('blogs', 'edit'), updateBlog);
router.delete('/admin/:id', adminAuth, requireAdminOperation('blogs', 'delete'), deleteBlog);

export default router;
