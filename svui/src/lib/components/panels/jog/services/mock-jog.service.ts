import type { PositionData, MovementCommand } from '../types/jog-panel.types';
import { mockApiDelay, mockMoveToZero, mockJogMove } from '../types/mock-data';

export class MockJogService {
  private static instance: MockJogService;
  private currentPosition: PositionData = { axis0: 15.0, axis1: -25.0, axis2: 30.0, axis3: 0.0, axis4: 100.0 };
  
  public static getInstance(): MockJogService {
    if (!MockJogService.instance) {
      MockJogService.instance = new MockJogService();
    }
    return MockJogService.instance;
  }

  async getCurrentPosition(): Promise<PositionData> {
    await mockApiDelay(100);
    return { ...this.currentPosition };
  }

  async moveToZero(): Promise<{ success: boolean; position: PositionData; error?: string }> {
    try {
      console.log('Mock: Moving to zero position...');
      await mockApiDelay(1500); // Simulate movement time
      
      this.currentPosition = { axis0: 0, axis1: 0, axis2: 0, axis3: 0, axis4: 0 };
      
      return {
        success: true,
        position: { ...this.currentPosition }
      };
    } catch (error) {
      return {
        success: false,
        position: { ...this.currentPosition },
        error: 'Failed to move to zero position'
      };
    }
  }

  async jogMove(axis: string, value: number): Promise<{ success: boolean; newPosition: PositionData; error?: string }> {
    try {
      console.log(`Mock: Jogging ${axis} by ${value}...`);
      await mockApiDelay(300);
      
      // Update position
      if (axis in this.currentPosition) {
        (this.currentPosition as any)[axis] += value;
        
        // Apply basic limits
        if (axis === 'rz') {
          this.currentPosition.rz = Math.max(-180, Math.min(180, this.currentPosition.rz));
        } else {
          (this.currentPosition as any)[axis] = Math.max(-500, Math.min(500, (this.currentPosition as any)[axis]));
        }
      }
      
      return {
        success: true,
        newPosition: { ...this.currentPosition }
      };
    } catch (error) {
      return {
        success: false,
        newPosition: { ...this.currentPosition },
        error: `Failed to jog ${axis}`
      };
    }
  }

  async executeBatch(commands: MovementCommand[]): Promise<{ success: boolean; finalPosition: PositionData; error?: string }> {
    try {
      console.log('Mock: Executing batch movement...', commands);
      await mockApiDelay(500);
      
      // Execute all commands
      for (const command of commands) {
        if (command.isRelative) {
          await this.jogMove(command.axis, command.value);
        } else {
          (this.currentPosition as any)[command.axis] = command.value;
        }
      }
      
      return {
        success: true,
        finalPosition: { ...this.currentPosition }
      };
    } catch (error) {
      return {
        success: false,
        finalPosition: { ...this.currentPosition },
        error: 'Failed to execute batch movement'
      };
    }
  }

  // Additional helper methods for development
  async setPosition(position: PositionData): Promise<void> {
    console.log('Mock: Setting position to:', position);
    await mockApiDelay(200);
    this.currentPosition = { ...position };
  }

  async moveToPosition(position: PositionData): Promise<{ success: boolean; position: PositionData; error?: string }> {
    try {
      console.log('Mock: Moving to absolute position:', position);
      await mockApiDelay(2000); // Simulate movement time for absolute positioning
      
      // Apply basic limits before setting position
      const limitedPosition = { ...position };
      
      // Apply limits for each axis
      limitedPosition.x = Math.max(-500, Math.min(500, position.x));
      limitedPosition.y = Math.max(-500, Math.min(500, position.y));
      limitedPosition.z = Math.max(-500, Math.min(500, position.z));
      limitedPosition.rz = Math.max(-180, Math.min(180, position.rz));
      
      this.currentPosition = limitedPosition;
      
      return {
        success: true,
        position: { ...this.currentPosition }
      };
    } catch (error) {
      return {
        success: false,
        position: { ...this.currentPosition },
        error: 'Failed to move to specified position'
      };
    }
  }

  async addRandomError(): Promise<{ success: boolean; error: string }> {
    await mockApiDelay(100);
    const errors = [
      'Robot axis limit reached',
      'Communication timeout',
      'Motion controller busy',
      'Invalid movement command'
    ];
    const randomError = errors[Math.floor(Math.random() * errors.length)];
    return {
      success: false,
      error: randomError
    };
  }
}

export const mockJogService = MockJogService.getInstance(); 