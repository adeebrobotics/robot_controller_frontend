// stores/services.ts
import { motionService } from '$lib/services/motion.service';
import type { IMotionService } from '$lib/services/motion.interface';

// Motion service provider - always use the real motion service
export const motionServiceProvider = motionService;