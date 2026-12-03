import express from 'express';
import {
    createPodcast,
    getAllPodcasts,
    getPodcastDetails,
    updatePodcast,
    deletePodcast,
    getUserAccessiblePodcasts,
    getPodcastForStream,
    getUserPodcastPurchases,
    checkPodcastPurchaseStatus,
    getAdminAllPodcasts,
    getAdminPodcastPurchases,
    toggleFavorite,
    getUserFavorites,
    checkFavoriteStatus,
} from '../../controller/podcast/podcast.controller.js';
import {
    createPodcastOrder,
    verifyPodcastPayment,
    createPodcastPaymentLink,
    confirmPodcastPayment,
    handlePodcastPaymentWebhook,
} from '../../controller/podcast/podcastPayment.controller.js';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { protectedRoutes } from '../../middleware/protectedRoutes.js';

const router = express.Router();

const optionalUserAuth = (req, res, next) => {
    if (!req.headers.authorization && !req.cookies?.token) {
        return next();
    }
    return protectedRoutes(req, res, next);
};

// Public routes (free podcasts only)
router.get('/', getAllPodcasts);
router.get('/:id/details', optionalUserAuth, getPodcastDetails);

// Protected routes (authenticated users get free + membership + purchased)
router.get('/user/accessible', protectedRoutes, getUserAccessiblePodcasts);
router.get('/:id/stream', protectedRoutes, getPodcastForStream);
router.get('/user/purchases', protectedRoutes, getUserPodcastPurchases);
router.get('/:podcastId/purchase-status', protectedRoutes, checkPodcastPurchaseStatus);

// Payment routes (protected)
router.post('/:id/create-order', protectedRoutes, createPodcastOrder);
router.post('/:id/verify-payment', protectedRoutes, verifyPodcastPayment);
router.post('/:id/create-payment', protectedRoutes, createPodcastPaymentLink);
router.post('/:id/confirm-payment', protectedRoutes, confirmPodcastPayment);
router.post('/webhook/razorpay', handlePodcastPaymentWebhook);

// Favorites routes (protected)
router.get('/favorites', protectedRoutes, getUserFavorites);
router.post('/:id/favorite', protectedRoutes, toggleFavorite);
router.get('/:id/favorite-status', protectedRoutes, checkFavoriteStatus);

// Admin routes
router.get('/admin/all', adminAuth, requireAdminOperation('podcasts', 'view'), getAdminAllPodcasts);
router.get('/admin/purchases', adminAuth, requireAdminOperation('podcasts', 'view'), getAdminPodcastPurchases);
router.post('/admin/create', adminAuth, requireAdminOperation('podcasts', 'create'), createPodcast);
router.put('/admin/:id', adminAuth, requireAdminOperation('podcasts', 'edit'), updatePodcast);
router.delete('/admin/:id', adminAuth, requireAdminOperation('podcasts', 'delete'), deletePodcast);

export default router;
