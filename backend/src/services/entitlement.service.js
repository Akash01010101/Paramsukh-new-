import { User } from '../models/user.models.js';
import { UserMembership } from '../models/userMembership.models.js';
import { Enrollment } from '../models/enrollment.models.js';
import { resolveMembershipPlanInheritanceFromPlan, resolveMembershipPlanInheritanceBySlug, normalizePlanSlug } from './membershipPlan.service.js';

const normalize = (value) => String(value || '').trim().toLowerCase();

export const getUserEntitlementContext = async (userId) => {
  const user = await User.findById(userId)
    .select('subscriptionPlan subscriptionStatus subscriptionStartDate subscriptionEndDate')
    .lean();

  if (!user) {
    return null;
  }

  const activeMemberships = await UserMembership.find({
    userId,
    status: 'active',
    $or: [
      { endDate: { $gte: new Date() } },
      { endDate: null },
      { endDate: { $exists: false } },
    ],
  })
    .populate('planId')
    .sort({ endDate: -1 })
    .lean();

  if (activeMemberships.length > 0) {
    const allPlanSlugs = [];
    let communityAccess = false;
    let isPaid = false;
    let courseSelectionEnabled = false;
    const allMembershipIds = [];

    for (const mem of activeMemberships) {
      if (!mem.planId) continue;
      const plan = mem.planId;
      allPlanSlugs.push(normalize(plan.slug));
      allMembershipIds.push(String(mem._id));
      if (plan.access?.communityAccess) communityAccess = true;
      if (normalize(plan.slug) !== 'free') isPaid = true;
      if (plan.access?.courseSelection?.enabled) courseSelectionEnabled = true;
    }

    const primary = activeMemberships[0];
    const primaryPlan = primary.planId;

    return {
      source: 'dynamic',
      user,
      planId: String(primaryPlan._id),
      planSlug: normalize(primaryPlan.slug),
      planSlugs: [...new Set(allPlanSlugs)],
      accessMode: primaryPlan.access?.accessMode || 'entitlement_only',
      communityAccess,
      isPaid,
      membershipId: String(primary._id),
      courseSelectionEnabled,
      membership: primary,
      allMemberships: activeMemberships,
    };
  }

  // Fallback: some legacy users may have `subscriptionPlan` on the User
  // document but no `UserMembership` entry. Use that as a best-effort
  // entitlement source so active plan holders are recognized.
  if (activeMemberships.length === 0 && user?.subscriptionPlan && user?.subscriptionStatus === 'active') {
    const userPlanSlug = normalizePlanSlug(user.subscriptionPlan || '');
    // Ensure the subscription hasn't expired
    const isExpired = user.subscriptionEndDate && new Date(user.subscriptionEndDate) < new Date();
    if (userPlanSlug && userPlanSlug !== 'free' && !isExpired) {
      try {
        const inheritance = await resolveMembershipPlanInheritanceBySlug(userPlanSlug);
        const resolvedPlans = inheritance.plans.length > 0 ? inheritance.plans : [];
        const planSlugs = inheritance.planSlugs.length > 0 ? inheritance.planSlugs : [userPlanSlug];
        let communityAccess = false;

        resolvedPlans.forEach((resolved) => {
          if (resolved.access?.communityAccess) communityAccess = true;
        });

        return {
          source: 'fallback_user_field',
          user,
          planId: null,
          planSlug: userPlanSlug,
          planSlugs,
          accessMode: 'entitlement_only',
          communityAccess,
          isPaid: true,
          courseSelectionEnabled: false,
        };
      } catch (err) {
        // ignore and continue to default fallback below
      }
    }
  }

  return {
    source: 'none',
    user,
    planSlug: 'free',
    planSlugs: ['free'],
    accessMode: 'entitlement_only',
    communityAccess: false,
    isPaid: false,
    courseSelectionEnabled: false,
  };
};

export const evaluateCourseEnrollmentAccess = async ({
  userId,
  course,
  currentEnrollments: _currentEnrollments,
  distinctEnrolledCategoryCount: _distinctEnrolledCategoryCount = 0,
  isAlreadyUsingCourseCategory: _isAlreadyUsingCourseCategory = false,
  enrollmentsInSameCategory: _enrollmentsInSameCategory = 0,
}) => {
  const entitlement = await getUserEntitlementContext(userId);

  if (!entitlement) {
    return {
      allowed: false,
      reason: 'user_not_found',
      message: 'User not found',
      statusCode: 404,
    };
  }

  const isCourseFree = !course.includedInPlans || course.includedInPlans.length === 0;

  // Allow access if user already owns an enrollment (e.g., standalone purchase or admin grant)
  const existingEnrollment = await Enrollment.findOne({ userId, courseId: course._id }).select('_id accessSource').lean();
  if (existingEnrollment) {
    return {
      allowed: true,
      reason: existingEnrollment.accessSource === 'purchase' ? 'purchased' : 'already_enrolled',
      entitlement,
    };
  }

  if (!isCourseFree && !entitlement.isPaid) {
    return {
      allowed: false,
      reason: 'plan_required',
      message: course.allowIndividualPurchase && course.price > 0
        ? 'Purchase this course or activate an eligible membership plan.'
        : 'This course requires an active membership plan.',
      statusCode: 403,
      upgradeRequired: true,
      canPurchaseIndividually: !!(course.allowIndividualPurchase && course.price > 0),
    };
  }

  // course.includedInPlans may contain slugs (new) or ObjectIds (legacy from old admin UI)
  const isObjectId = (v) => /^[a-f\d]{24}$/i.test(String(v));
  const matchesPlanTag = isCourseFree || (course.includedInPlans || []).some((tag) => {
    const t = normalize(tag);
    if (isObjectId(t)) {
      return entitlement.planId && t === entitlement.planId.toLowerCase();
    }
    return (entitlement.planSlugs || [entitlement.planSlug]).map(normalize).includes(t);
  });

  if (entitlement.courseSelectionEnabled && !isCourseFree) {
    const selectedCourseIds = (entitlement.membership?.selectedCourseIds || []).map(String);
    if (!selectedCourseIds.includes(String(course._id))) {
      return {
        allowed: false,
        reason: 'requires_selection',
        message: 'Use your membership credits to select this course.',
        statusCode: 403,
        needsCourseSelection: true,
        membershipId: entitlement.membershipId,
        remainingCredits: entitlement.membership?.selectedCourseCredits || 0,
      };
    }
    return {
      allowed: true,
      reason: 'selected_via_credits',
      entitlement,
    };
  }

  if (!matchesPlanTag) {
    return {
      allowed: false,
      reason: 'course_not_included',
      message: `Your ${entitlement.planSlug} plan does not include this course.`,
      statusCode: 403,
      upgradeRequired: true,
    };
  }

  return {
    allowed: true,
    reason: 'allowed',
    entitlement,
  };
};

export const evaluateCommunityAccess = async (userId) => {
  const entitlement = await getUserEntitlementContext(userId);

  if (!entitlement) {
    return { hasAccess: false, reason: 'user_not_found' };
  }

  if (entitlement.source === 'dynamic' || entitlement.source === 'fallback_user_field') {
    if (entitlement.communityAccess === true) {
      return {
        hasAccess: true,
        reason: 'allowed',
        plan: entitlement.planSlug,
        status: entitlement.user.subscriptionStatus,
        isFreeUser: false,
      };
    }
    return {
      hasAccess: true,
      reason: 'general_fallback',
      plan: entitlement.planSlug,
      status: entitlement.user.subscriptionStatus,
      isFreeUser: true,
    };
  }

  // Free users / no plan — grant access to General Community
  return {
    hasAccess: true,
    reason: 'free_plan',
    plan: 'free',
    status: entitlement.user.subscriptionStatus,
    isFreeUser: true,
  };
};

export const hasAnyRequiredMembership = async (userId, requiredMembershipIds = []) => {
  const required = (Array.isArray(requiredMembershipIds) ? requiredMembershipIds : [])
    .map((id) => String(id?._id || id || '').trim())
    .filter(Boolean);

  if (required.length === 0) {
    return { hasAccess: true, reason: 'no_membership_required' };
  }

  if (!userId) {
    return { hasAccess: false, reason: 'authentication_required' };
  }

  const requiredSet = new Set(required);

  const activeMemberships = await UserMembership.find({
    userId,
    status: 'active',
    $or: [
      { endDate: { $gte: new Date() } },
      { endDate: null },
      { endDate: { $exists: false } },
    ],
  })
    .populate('planId')
    .lean();

  for (const mem of activeMemberships) {
    if (!mem.planId) continue;
    const planIdStr = String(mem.planId._id);
    if (requiredSet.has(planIdStr)) {
      return { hasAccess: true, reason: 'membership_matched', planId: planIdStr };
    }
    const inherited = (mem.planId.access?.inheritedPlanIds || []).map((id) => String(id));
    if (inherited.some((id) => requiredSet.has(id))) {
      return { hasAccess: true, reason: 'membership_inherited', planId: planIdStr };
    }
  }

  // Legacy fallback via User.subscriptionPlan
  const user = await User.findById(userId)
    .select('subscriptionPlan subscriptionStatus subscriptionEndDate')
    .lean();
  if (user?.subscriptionPlan && user?.subscriptionStatus === 'active') {
    const isExpired = user.subscriptionEndDate && new Date(user.subscriptionEndDate) < new Date();
    const slug = normalizePlanSlug(user.subscriptionPlan);
    if (slug && slug !== 'free' && !isExpired) {
      const inheritance = await resolveMembershipPlanInheritanceBySlug(slug);
      const userPlanIds = (inheritance.planIds || []).map(String);
      if (userPlanIds.some((id) => requiredSet.has(id))) {
        return { hasAccess: true, reason: 'legacy_plan_matched' };
      }
    }
  }

  return { hasAccess: false, reason: 'membership_required' };
};
