import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ADMIN_MODULES = [
    'users',
    'memberships',
    'plans',
    'courses',
    'podcasts',
    'blogs',
    'events',
    'counseling',
    'bookings',
    'products',
    'orders',
    'coupons',
    'community',
    'mentor_groups',
    'notifications',
    'support',
    'analytics',
    'revenue',
    'referrals',
    'ai_recommendations',
    'certificates',
    'live_sessions',
    'offers',
    'settings',
];

export const ADMIN_OPERATIONS = ['view', 'create', 'edit', 'delete'];

const LEGACY_PERMISSION_MAP = {
    manage_users: ['users', 'memberships', 'plans'],
    manage_courses: ['courses', 'live_sessions'],
    manage_events: ['events'],
    manage_community: ['community'],
    manage_mentor_groups: ['mentor_groups'],
    manage_shop: ['products', 'coupons', 'offers'],
    manage_orders: ['orders'],
    manage_content: ['podcasts', 'blogs', 'bookings', 'counseling', 'support', 'notifications', 'certificates'],
    manage_admins: ['settings'],
    view_analytics: ['analytics', 'revenue'],
};

const permissionScopeSchema = new mongoose.Schema({
    mode: {
        type: String,
        enum: ['all', 'selected'],
        default: 'all'
    },
    ids: [{
        type: mongoose.Schema.Types.ObjectId
    }]
}, { _id: false });

const adminSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: false
    },
    role: {
        type: String,
        enum: ['super_admin', 'admin'],
        default: 'admin'
    },
    roleLabel: {
        type: String,
        trim: true,
        default: ''
    },
    // Specific permissions for 'admin' role (legacy coarse permissions)
    // 'super_admin' has all permissions implicitly
    permissions: [{
        type: String,
        enum: [
            'manage_users',
            'manage_courses',
            'manage_events',
            'manage_community',
            'manage_mentor_groups',
            'manage_shop',
            'manage_orders',
            'manage_content', // videos, pdfs
            'manage_admins',  // only for super_admin usually, but can be delegated
            'view_analytics'
        ]
    }],
    // Granular per-module, per-operation permissions:
    // { [moduleKey]: { view: Boolean, create: Boolean, edit: Boolean, delete: Boolean } }
    operationPermissions: {
        type: mongoose.Schema.Types.Mixed,
        default: () => ({})
    },
    // Optional resource-level scope for permissions that support it.
    // Missing or mode 'all' means unrestricted. Existing admins stay unrestricted.
    permissionScopes: {
        manage_courses: { type: permissionScopeSchema, default: undefined },
        manage_events: { type: permissionScopeSchema, default: undefined },
        manage_community: { type: permissionScopeSchema, default: undefined },
        manage_mentor_groups: { type: permissionScopeSchema, default: undefined }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastLogin: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

// Hash password only when set (Google-only admins have no password)
adminSchema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) return next();

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Compare password (for legacy email/password; Google-only admins have no password)
adminSchema.methods.comparePassword = async function (enteredPassword) {
    if (!this.password) return false;
    return await bcrypt.compare(enteredPassword, this.password);
};

// Check permission
adminSchema.methods.hasPermission = function (permission) {
    if (this.role === 'super_admin') return true;
    return Array.isArray(this.permissions) && this.permissions.includes(permission);
};

// Check granular module + operation permission (falls back to legacy coarse permissions if operationPermissions isn't configured for that module)
adminSchema.methods.hasOperationPermission = function (moduleKey, operation = 'view') {
    if (this.role === 'super_admin') return true;
    const opPerms = this.operationPermissions && typeof this.operationPermissions === 'object'
        ? this.operationPermissions
        : {};
    const moduleConfig = opPerms[moduleKey];
    if (moduleConfig && typeof moduleConfig === 'object') {
        if (moduleConfig[operation] === true) return true;
        // If explicit module config exists with booleans, respect explicit denial
        if (ADMIN_OPERATIONS.some((op) => typeof moduleConfig[op] === 'boolean')) {
            return false;
        }
    }
    // Fallback for legacy admins created before granular permissions
    const legacyPerms = Array.isArray(this.permissions) ? this.permissions : [];
    for (const legacyPerm of legacyPerms) {
        const mappedModules = LEGACY_PERMISSION_MAP[legacyPerm] || [];
        if (mappedModules.includes(moduleKey)) {
            if (moduleKey === 'analytics' || moduleKey === 'revenue') {
                return operation === 'view';
            }
            return true;
        }
    }
    return false;
};

const Admin = mongoose.model('Admin', adminSchema);

export default Admin;
