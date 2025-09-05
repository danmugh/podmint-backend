import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/AuthController';
import { GenerationController } from '../controllers/GenerationController';
import { ProjectController } from '../controllers/ProjectController';
import { VoiceController } from '../controllers/VoiceController';
import { UserController } from '../controllers/UserController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Initialize controllers
const authController = new AuthController();
const generationController = new GenerationController();
const projectController = new ProjectController();
const voiceController = new VoiceController();
const userController = new UserController();

// Rate limiting configurations
const generalLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per windowMs
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 auth attempts per windowMs
  message: { error: 'Too many auth attempts, please try again later' },
});

const generationLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 generations per minute
  message: { error: 'Generation rate limit exceeded, please wait' },
});

/*
* PUBLIC ROUTES (No authentication required)
*/

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// Authentication routes
router.post('/auth/register', authLimit, authController.register.bind(authController));
router.post('/auth/login', authLimit, authController.login.bind(authController));

// Public voice catalog (cached)
router.get('/voices', generalLimit, voiceController.getVoices.bind(voiceController));

/*
* PROTECTED ROUTES ( Authentication required )
*/

// Apply authentication middleware to all routes below
router.use(authenticateToken);

// Generation endpoints
router.post('/generate-speech', 
  generationLimit, 
  generationController.generateSpeech.bind(generationController)
);

router.post('/voice-preview', 
  generalLimit, 
  generationController.generateVoicePreview.bind(generationController)
);

// Project management
router.get('/projects', 
  generalLimit, 
  projectController.getUserProjects.bind(projectController)
);

router.get('/projects/:projectId', 
  generalLimit, 
  projectController.getProject.bind(projectController)
);

router.delete('/projects/:projectId', 
  generalLimit, 
  projectController.deleteProject.bind(projectController)
);

// User management
router.get('/user/profile', 
  generalLimit, 
  userController.getProfile.bind(userController)
);

router.get('/user/usage', 
  generalLimit, 
  userController.getUsage.bind(userController)
);

export default router;