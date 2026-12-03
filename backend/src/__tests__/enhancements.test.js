import request from 'supertest';
import createTestApp from './app.js';
import { setupDB } from './db.js';
import {
  createTestUser,
  createTestAdmin,
  createTestSuperAdmin,
  createTestCourse,
  generateUserToken,
  generateAdminToken,
  getAuthHeader,
  getAdminAuthHeader,
} from './helpers.js';
import { MembershipPlan } from '../models/membershipPlan.models.js';
import { UserMembership } from '../models/userMembership.models.js';
import Blog from '../models/blog.models.js';
import CounselingService from '../models/counselingService.model.js';
import { Event } from '../models/event.models.js';
import Podcast from '../models/podcast.model.js';
import Coupon from '../models/coupon.models.js';

const app = createTestApp();
setupDB();

describe('Platform Enhancements Verification Suite', () => {
  describe('Course Intro Video, Individual Purchase & Content Redaction', () => {
    it('redacts locked video URLs while preserving free introVideoUrl and isFree video URLs', async () => {
      const user = await createTestUser();
      const token = generateUserToken(user._id);

      const course = await createTestCourse({
        slug: 'paid-course-intro-test',
        includedInPlans: ['silver'],
        introVideoUrl: 'https://example.com/free-intro.mp4',
        allowIndividualPurchase: true,
        price: 499,
        videos: [
          {
            title: 'Lesson 1 Preview',
            duration: '05:00',
            videoUrl: 'https://example.com/free-lesson.mp4',
            order: 0,
            isFree: true,
          },
          {
            title: 'Lesson 2 Locked',
            duration: '15:00',
            videoUrl: 'https://example.com/secret-lesson.mp4',
            order: 1,
            isFree: false,
          },
        ],
      });

      const res = await request(app)
        .get(`/api/courses/${course._id}`)
        .set(getAuthHeader(token));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.course.hasAccess).toBe(false);
      expect(res.body.course.introVideoUrl).toBe('https://example.com/free-intro.mp4');
      expect(res.body.course.allowIndividualPurchase).toBe(true);
      expect(res.body.course.price).toBe(499);
      expect(res.body.course.videos[0].videoUrl).toBe('https://example.com/free-lesson.mp4');
      expect(res.body.course.videos[1].videoUrl).toBeNull();
    });

    it('rejects course payment link when individual purchase is disabled', async () => {
      const user = await createTestUser();
      const token = generateUserToken(user._id);
      const course = await createTestCourse({
        slug: 'non-purchasable-course',
        allowIndividualPurchase: false,
        price: 500,
      });

      const res = await request(app)
        .post('/api/payments/course-link')
        .set(getAuthHeader(token))
        .send({ courseId: course._id.toString() });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Free User General Community Access', () => {
    it('creates/returns General Community group for free users in /api/community/my-groups', async () => {
      const freeUser = await createTestUser({ subscriptionPlan: 'free', subscriptionStatus: 'inactive' });
      const token = generateUserToken(freeUser._id);

      const res = await request(app)
        .get('/api/community/my-groups')
        .set(getAuthHeader(token));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.groups)).toBe(true);
      expect(res.body.groups.length).toBeGreaterThanOrEqual(1);
      expect(res.body.groups[0]._id).toBeTruthy();
    });
  });

  describe('Granular Admin Operation Permissions', () => {
    it('blocks admin without create/delete permission on coupons and allows permitted view', async () => {
      const viewerAdmin = await createTestAdmin({
        email: 'viewer@example.com',
        permissions: [],
        roleLabel: 'Catalog Viewer',
        operationPermissions: {
          coupons: { view: true, create: false, edit: false, delete: false },
        },
      });
      const adminToken = generateAdminToken(viewerAdmin._id);

      const viewRes = await request(app)
        .get('/api/admin/coupons')
        .set(getAdminAuthHeader(adminToken));
      expect(viewRes.status).toBe(200);

      const createRes = await request(app)
        .post('/api/admin/coupons')
        .set(getAdminAuthHeader(adminToken))
        .send({
          code: 'NOAUTH10',
          discountType: 'percentage',
          discountValue: 10,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 86400000).toISOString(),
        });
      expect(createRes.status).toBe(403);
    });

    it('returns roleLabel and operationPermissions in admin creation by super admin', async () => {
      const superAdmin = await createTestSuperAdmin({ email: 'sa2@example.com' });
      const saToken = generateAdminToken(superAdmin._id);

      const res = await request(app)
        .post('/api/admin/users')
        .set(getAdminAuthHeader(saToken))
        .send({
          name: 'Moderator',
          email: 'mod@example.com',
          password: 'password123',
          role: 'admin',
          roleLabel: 'Content Editor',
          operationPermissions: {
            blogs: { view: true, create: true, edit: true, delete: false },
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.admin.roleLabel).toBe('Content Editor');
      expect(res.body.admin.operationPermissions.blogs.create).toBe(true);
      expect(res.body.admin.operationPermissions.blogs.delete).toBe(false);
    });
  });

  describe('Selected Membership Access for Blog, Counseling, Event, and YouTube Podcast', () => {
    it('gates membership-only Blog, Counseling, Event, and allows matching active UserMembership', async () => {
      const silverPlan = await MembershipPlan.create({
        title: 'Silver',
        slug: 'silver',
        description: 'Silver tier',
        pricing: {
          oneTime: { amount: 1999, currency: 'INR' },
        },
        validityDays: 365,
        status: 'published',
      });

      const freeUser = await createTestUser();
      const freeToken = generateUserToken(freeUser._id);

      const silverUser = await createTestUser({
        email: 'silvermember@example.com',
        phone: '+919876500001',
        subscriptionPlan: 'silver',
        subscriptionStatus: 'active',
      });
      await UserMembership.create({
        userId: silverUser._id,
        planId: silverPlan._id,
        planSlug: 'silver',
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 86400000 * 365),
        planSnapshot: {
          title: 'Silver',
          slug: 'silver',
          pricing: { amount: 1999, currency: 'INR' },
        },
      });
      const silverToken = generateUserToken(silverUser._id);

      const blog = await Blog.create({
        title: 'Silver Wisdom',
        content: 'A'.repeat(260),
        author: 'Acharya',
        accessType: 'membership',
        requiredMemberships: [silverPlan._id],
      });

      const counseling = await CounselingService.create({
        title: 'VIP Guidance',
        description: 'Members only guidance',
        duration: '45 mins',
        isFree: false,
        price: 0,
        counselorName: 'Guru Ji',
        accessType: 'membership',
        requiredMemberships: [silverPlan._id],
      });

      const event = await Event.create({
        title: 'Silver Retreat',
        description: 'Exclusive retreat',
        category: 'Satsang',
        eventDate: new Date(Date.now() + 86400000 * 5),
        eventTime: '10:00 AM',
        startTime: new Date(Date.now() + 86400000 * 5),
        location: 'Online',
        locationType: 'online',
        onlineMeetingLink: 'https://meet.example.com/silver',
        accessType: 'membership',
        requiredMemberships: [silverPlan._id],
        isPaid: false,
        price: 0,
      });

      const ytPodcast = await Podcast.create({
        title: 'YouTube Member Discourse',
        description: 'Exclusive YT talk',
        host: 'Gurudev',
        source: 'youtube',
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        thumbnailUrl: 'https://example.com/thumb.jpg',
        duration: '20:00',
        category: 'Discourse',
        accessType: 'membership',
        requiredMemberships: [silverPlan._id],
      });
      expect(ytPodcast.accessType).toBe('membership');

      // Free user sees locked content & redacted link & cannot book/register
      const freeBlogRes = await request(app).get(`/api/blogs/${blog._id}`).set(getAuthHeader(freeToken));
      expect(freeBlogRes.status).toBe(200);
      expect(freeBlogRes.body.data.blog.isLocked).toBe(true);

      const freeEventRes = await request(app).get(`/api/events/${event._id}`).set(getAuthHeader(freeToken));
      expect(freeEventRes.status).toBe(200);
      expect(freeEventRes.body.event.isLocked).toBe(true);
      expect(freeEventRes.body.event.onlineMeetingLink).toBeNull();

      const freeEventReg = await request(app).post(`/api/events/${event._id}/register`).set(getAuthHeader(freeToken)).send({});
      expect(freeEventReg.status).toBe(403);

      const freeCounselRes = await request(app).post('/api/counseling/book').set(getAuthHeader(freeToken)).send({
        counselorType: counseling._id,
        bookingDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        bookingTime: '10:00 AM',
      });
      expect(freeCounselRes.status).toBe(403);

      // Silver member gets unlocked Blog & Event + Meeting link
      const silverBlogRes = await request(app).get(`/api/blogs/${blog._id}`).set(getAuthHeader(silverToken));
      expect(silverBlogRes.status).toBe(200);
      expect(silverBlogRes.body.data.blog.isLocked).toBe(false);

      const silverEventRes = await request(app).get(`/api/events/${event._id}`).set(getAuthHeader(silverToken));
      expect(silverEventRes.status).toBe(200);
      expect(silverEventRes.body.event.isLocked).toBe(false);
      expect(silverEventRes.body.event.onlineMeetingLink).toBe('https://meet.example.com/silver');
    });
  });

  describe('User Available Coupons API', () => {
    it('returns active coupons from GET /api/coupons/available', async () => {
      const user = await createTestUser();
      const token = generateUserToken(user._id);

      await Coupon.create({
        code: 'WELCOME20',
        description: '20% off welcome offer',
        discountType: 'percentage',
        discountValue: 20,
        startDate: new Date(Date.now() - 86400000),
        endDate: new Date(Date.now() + 86400000 * 10),
        isActive: true,
        applicableOn: 'all',
      });

      const res = await request(app)
        .get('/api/coupons/available')
        .set(getAuthHeader(token));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.coupons.some((c) => c.code === 'WELCOME20')).toBe(true);
    });
  });

  describe('Public Delete Account Flow (Play Store Web Deletion)', () => {
    it('sends OTP for existing phone user, rejects missing DELETE confirmation, and permanently deletes on confirm', async () => {
      const targetUser = await createTestUser({
        phone: '+919811122233',
        email: 'deleteweb@example.com',
      });

      const missingUserRes = await request(app)
        .post('/api/auth/delete-account/send-otp')
        .send({ phone: '9899999999' });
      expect(missingUserRes.status).toBe(404);

      const otpRes = await request(app)
        .post('/api/auth/delete-account/send-otp')
        .send({ phone: '9811122233' });
      expect(otpRes.status).toBe(200);
      expect(otpRes.body.success).toBe(true);

      const badConfirmRes = await request(app)
        .post('/api/auth/delete-account/confirm')
        .send({ phone: '9811122233', otp: '123456', confirmDelete: 'NOPE' });
      expect(badConfirmRes.status).toBe(400);

      const confirmRes = await request(app)
        .post('/api/auth/delete-account/confirm')
        .send({ phone: '9811122233', otp: '123456', confirmDelete: 'DELETE' });
      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.success).toBe(true);

      const { User } = await import('../models/user.models.js');
      const deleted = await User.findById(targetUser._id);
      expect(deleted).toBeNull();
    });
  });
});
