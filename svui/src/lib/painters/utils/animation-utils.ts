/**
 * Animation utilities for smooth movement
 */
export const AnimationUtils = {
    /**
     * Ease out cubic function for smooth deceleration
     * @param t - Time progress from 0 to 1
     * @returns Eased value from 0 to 1
     */
    easeOutCubic: (t: number): number => {
        return 1 - Math.pow(1 - t, 3);
    },
    
    /**
     * Calculate the current position during animation
     * @param startPos - Starting position
     * @param endPos - Ending position (usually origin)
     * @param progress - Animation progress from 0 to 1
     * @returns Current position
     */
    calculateAnimationPosition: (startPos: number, endPos: number, progress: number): number => {
        // Use ease out cubic for smooth deceleration toward the end
        const easedProgress = AnimationUtils.easeOutCubic(progress);
        return startPos + (endPos - startPos) * easedProgress;
    }
};
