import express from 'express';
import {
    getAllBlogs,
    getBlogCategories,
    getBlogDetails,
    createBlog,
    updateBlog,
    deleteBlog
} from '../../controller/blog/blog.controller.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { optionalAuth } from '../../middleware/optionalAuth.js';

const router = express.Router();

// Public routes (with optional user auth for membership gating)
router.get('/categories', getBlogCategories);
router.get('/', optionalAuth, getAllBlogs);
router.get('/:id', optionalAuth, getBlogDetails);

// Admin-only routes
router.post('/admin/create', adminAuth, requireAdminOperation('blogs', 'create'), createBlog);
router.put('/admin/:id', adminAuth, requireAdminOperation('blogs', 'edit'), updateBlog);
router.delete('/admin/:id', adminAuth, requireAdminOperation('blogs', 'delete'), deleteBlog);

export default router;
