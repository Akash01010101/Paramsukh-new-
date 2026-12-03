import Blog from '../../models/blog.models.js';
import { hasAnyRequiredMembership } from '../../services/entitlement.service.js';

// Get all blogs (newest first)
export const getAllBlogs = async (req, res) => {
    try {
        const blogs = await Blog.find()
            .populate('requiredMemberships', 'title slug')
            .sort({ createdAt: -1 });

        const userId = req.user?._id;
        const enriched = await Promise.all(
            blogs.map(async (b) => {
                const obj = b.toObject();
                let isLocked = false;
                if (obj.accessType === 'membership' && (obj.requiredMemberships || []).length > 0) {
                    const check = await hasAnyRequiredMembership(userId, obj.requiredMemberships);
                    isLocked = !check.hasAccess;
                }
                if (isLocked) {
                    obj.content = obj.content ? `${obj.content.slice(0, 140)}...` : '';
                }
                return { ...obj, isLocked };
            })
        );

        res.status(200).json({
            success: true,
            count: enriched.length,
            data: { blogs: enriched },
        });
    } catch (error) {
        console.error('Get All Blogs Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve blogs',
            error: error.message,
        });
    }
};

// Get single blog details
export const getBlogDetails = async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id)
            .populate('requiredMemberships', 'title slug');

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }

        const obj = blog.toObject();
        let isLocked = false;
        if (obj.accessType === 'membership' && (obj.requiredMemberships || []).length > 0) {
            const check = await hasAnyRequiredMembership(req.user?._id, obj.requiredMemberships);
            isLocked = !check.hasAccess;
        }
        if (isLocked) {
            obj.content = obj.content ? `${obj.content.slice(0, 180)}...` : '';
        }

        res.status(200).json({
            success: true,
            data: { blog: { ...obj, isLocked } },
        });
    } catch (error) {
        console.error('Get Blog Details Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve blog details',
            error: error.message,
        });
    }
};

// Create a new blog (admin only)
export const createBlog = async (req, res) => {
    try {
        const { title, content, imageUrl, author, accessType, requiredMemberships } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Title and content are required',
            });
        }

        const resolvedAccessType = accessType === 'membership' ? 'membership' : 'free';
        const resolvedMemberships = resolvedAccessType === 'membership' && Array.isArray(requiredMemberships)
            ? requiredMemberships
            : [];

        if (resolvedAccessType === 'membership' && resolvedMemberships.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'At least one membership plan must be selected',
            });
        }

        const blog = await Blog.create({
            title,
            content,
            imageUrl,
            author: author || 'Admin',
            accessType: resolvedAccessType,
            requiredMemberships: resolvedMemberships,
        });

        res.status(201).json({
            success: true,
            data: { blog },
        });
    } catch (error) {
        console.error('Create Blog Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create blog',
            error: error.message,
        });
    }
};

// Update a blog (admin only)
export const updateBlog = async (req, res) => {
    try {
        const { title, content, imageUrl, author, accessType, requiredMemberships } = req.body;

        let blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }

        const resolvedAccessType = accessType !== undefined
            ? (accessType === 'membership' ? 'membership' : 'free')
            : blog.accessType;
        const resolvedMemberships = resolvedAccessType === 'membership'
            ? (Array.isArray(requiredMemberships) ? requiredMemberships : blog.requiredMemberships)
            : [];

        if (resolvedAccessType === 'membership' && (!resolvedMemberships || resolvedMemberships.length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'At least one membership plan must be selected',
            });
        }

        blog = await Blog.findByIdAndUpdate(
            req.params.id,
            {
                title,
                content,
                imageUrl,
                author,
                accessType: resolvedAccessType,
                requiredMemberships: resolvedMemberships,
            },
            { new: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            data: { blog },
        });
    } catch (error) {
        console.error('Update Blog Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update blog',
            error: error.message,
        });
    }
};

// Delete a blog (admin only)
export const deleteBlog = async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);

        if (!blog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }

        await Blog.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Blog deleted successfully',
        });
    } catch (error) {
        console.error('Delete Blog Error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete blog',
            error: error.message,
        });
    }
};
