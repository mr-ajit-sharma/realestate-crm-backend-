const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'AGENT']).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

const createContactSchema = z.object({
  type: z.enum(['BUYER', 'SELLER', 'TENANT', 'OTHER']),
  name: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional(),
  budget: z.number().positive().optional(),
  tags: z.array(z.string()).optional()
});

const createPropertySchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().optional(),
  location: z.string().min(3),
  price: z.number().positive("Price must be positive"),
  type: z.enum(['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'SHOP', 'OTHER']),
  bedrooms: z.number().int().nonnegative().optional(),
  bathrooms: z.number().int().nonnegative().optional(),
  area: z.number().positive().optional(),
  imageUrls: z.array(z.string().url()).optional(),
  features: z.array(z.string()).optional()
});

const updatePropertySchema = createPropertySchema.partial();

const createLeadSchema = z.object({
  contact: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Contact ID"),
  property: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Property ID").optional(),
  source: z.enum(['WEBSITE', 'REFERRAL', 'FACEBOOK', 'INSTAGRAM', 'NEWSPAPER', 'WALK_IN', 'OTHER']).optional().default('OTHER'),
  
  // ✅ Fixed: expectedCloseDate
  stage: z.enum(['NEW', 'संपर्क', 'SITE_VISIT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST']).optional(),
  expectedCloseDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z?)?$/, "Invalid date format")
    .transform((val) => {
      if (val && val.length === 10) {           // YYYY-MM-DD
        return `${val}T00:00:00Z`;
      }
      return val;
    })
    .pipe(z.string().datetime({ message: "Invalid ISO datetime" }))
    .optional(),

  notes: z.string().optional(),
});

const updateLeadStageSchema = z.object({
  stage: z.enum(['NEW', 'संपर्क', 'SITE_VISIT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST']),
  notes: z.string().optional()
});

const createDealSchema = z.object({
  lead: z.string().min(1, "Lead ID is required"),
  contact: z.string().min(1),
  property: z.string().min(1),
  amount: z.number().positive("Deal amount must be positive"),
  commissionRate: z.number().min(0).max(10).optional(),
  notes: z.string().optional()
});

const updateDealStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'CLOSED_WON', 'CLOSED_LOST']),
  notes: z.string().optional()
});

const createTaskSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().optional(),
  
  // ✅ Fixed: Both date-only and full datetime allowed
  dueDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z?)?$/, "Invalid due date format")
    .transform((val) => {
      if (val.length === 10) { // YYYY-MM-DD
        return `${val}T00:00:00Z`;
      }
      return val;
    })
    .pipe(z.string().datetime({ message: "Invalid due date" })),

  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
  taskType: z.enum(['CALL', 'MEETING', 'SITE_VISIT', 'FOLLOW_UP', 'DOCUMENTATION', 'NEGOTIATION', 'OTHER'])
    .optional()
    .default('FOLLOW_UP'),
  
  contact: z.string().optional(),
  lead: z.string().optional(),
  deal: z.string().optional(),
  notes: z.string().optional()
});

const updateTaskSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  completed: z.boolean().optional(),
  notes: z.string().optional()
});
module.exports = {
  registerSchema,
  loginSchema,
  createContactSchema,
  createPropertySchema,
  updatePropertySchema,
  createLeadSchema,
  updateLeadStageSchema,
  createDealSchema,
  updateDealStatusSchema,
  createTaskSchema,
  updateTaskSchema
};