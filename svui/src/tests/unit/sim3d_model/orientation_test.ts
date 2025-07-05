/**
 * Test script for debugging ARC1000 robot model orientations
 * This script tests the orientation calculations with sample positions
 * to help identify why orientations are displaying incorrectly.
 */

import { Vector3, Quaternion, Euler } from 'three';
import { ARC1000RobotModel } from '$lib/robo_models/ARC1000/ARC1000_model';
import type { ARC1000Position } from '$lib/robo_models/interfaces/robot_position';

/**
 * Helper function to convert quaternion to readable euler angles
 */
function quaternionToEuler(q: Quaternion): { x: number; y: number; z: number } {
  const euler = new Euler().setFromQuaternion(q, 'XYZ');
  return {
    x: (euler.x * 180) / Math.PI,
    y: (euler.y * 180) / Math.PI,
    z: (euler.z * 180) / Math.PI
  };
}

/**
 * Helper function to format Vector3 for logging
 */
function formatVector3(v: Vector3): string {
  return `(${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`;
}

/**
 * Test the ARC1000 robot model with sample positions
 */
async function testARC1000Orientations() {
  console.log('🤖 Starting ARC1000 Orientation Test');
  console.log('=====================================');
  
  // Create robot model instance
  const robotModel = new ARC1000RobotModel();
  
  // Test sample positions from the model - using correct ARC1000Position format
  console.log('\n📍 Testing Sample Positions:');
  console.log('----------------------------');
  
  const samplePositions = [
    {
      name: 'Home Position',
      jointAngles: [0.0, 0.0, 0.0, 0.0],
      worldPos: [0.0, 0.0, 0.7119] as [number, number, number], // Fixed: only 3 elements
      rz: 0.0
    },
    {
      name: 'Slightly Lowered',
      jointAngles: [-1.674, -1.674, -1.674, 0.0],
      worldPos: [0.0, 0.0, 0.7000] as [number, number, number],
      rz: 0.0
    },
    {
      name: 'Moved in XY Plane',
      jointAngles: [-17.18, 12.50, 33.10, 0.0],
      worldPos: [0.2000, 0.1000, 0.7500] as [number, number, number],
      rz: 0.0
    },
    {
      name: 'Rotated Position',
      jointAngles: [38.022, 14.69, -7.34, 90.0],
      worldPos: [-0.2000, -0.1000, 0.8000] as [number, number, number],
      rz: 90.0
    }
  ];
  
  for (let i = 0; i < samplePositions.length; i++) {
    const sample = samplePositions[i];
    
    console.log(`\n${i + 1}. ${sample.name}`);
    console.log(`   Joint Angles: [${sample.jointAngles.join(', ')}]°`);
    console.log(`   World Pos: [${sample.worldPos.join(', ')}]`);
    console.log(`   RZ: ${sample.rz}°`);
    
    // Create position object
    const position: ARC1000Position = {
      jointAngles: sample.jointAngles,
      worldPos: sample.worldPos,
      rz: sample.rz,
      timestamp: Date.now()
    };
    
    // Get orientations from the model
    try {
      const orientations = robotModel.getPartOrientations(position);
      
      console.log('   📦 Part Orientations:');
      
      // Log upper plate (base)
      if (orientations.upperPlate) {
        const euler = quaternionToEuler(orientations.upperPlate.R);
        console.log(`     🔺 Upper Plate (base):`);
        console.log(`        Position: ${formatVector3(orientations.upperPlate.o)}`);
        console.log(`        Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
      }
      
      // Log lower plate (platform)
      if (orientations.lowerPlate) {
        const euler = quaternionToEuler(orientations.lowerPlate.R);
        console.log(`     🔻 Lower Plate (platform):`);
        console.log(`        Position: ${formatVector3(orientations.lowerPlate.o)}`);
        console.log(`        Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
      }
      
      // Log upper arms with detailed analysis
      console.log(`     🦾 Upper Arms (${orientations.upperArms.length}):`);
      orientations.upperArms.forEach((arm, idx) => {
        const euler = quaternionToEuler(arm.R);
        console.log(`        Upper Arm ${idx + 1} (joint angle: ${sample.jointAngles[idx]}°):`);
        console.log(`          Position: ${formatVector3(arm.o)}`);
        console.log(`          Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
        
        // Check if rotation changes with joint angle
        if (i > 0 && Math.abs(sample.jointAngles[idx]) > 0.1) {
          console.log(`          ✓ Joint angle ${sample.jointAngles[idx]}° should affect this arm's rotation`);
        }
      });
      
      // Log lower arms with indexing verification
      console.log(`     🔗 Lower Arms (${orientations.lowerArms.length} total, showing first 3):`);
      const lowerArmNames = ['lowerArm1a', 'lowerArm1b', 'lowerArm2a', 'lowerArm2b', 'lowerArm3a', 'lowerArm3b'];
      
      orientations.lowerArms.slice(0, 3).forEach((arm, idx) => {
        const euler = quaternionToEuler(arm.R);
        console.log(`        ${lowerArmNames[idx]} (index ${idx}):`);
        console.log(`          Position: ${formatVector3(arm.o)}`);
        console.log(`          Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
      });
      
      // Verify lower arm count matches expected (should be 6 for delta robot)
      if (orientations.lowerArms.length !== 6) {
        console.log(`        ⚠️  Warning: Expected 6 lower arms, got ${orientations.lowerArms.length}`);
      }
      
      // Log RZ parts if present
      if (orientations.upperRz) {
        const euler = quaternionToEuler(orientations.upperRz.R);
        console.log(`     🔄 Upper RZ:`);
        console.log(`        Position: ${formatVector3(orientations.upperRz.o)}`);
        console.log(`        Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
      }
      
      if (orientations.lowerRz) {
        const euler = quaternionToEuler(orientations.lowerRz.R);
        console.log(`     🔄 Lower RZ:`);
        console.log(`        Position: ${formatVector3(orientations.lowerRz.o)}`);
        console.log(`        Rotation: (${euler.x.toFixed(1)}°, ${euler.y.toFixed(1)}°, ${euler.z.toFixed(1)}°)`);
      }
      
      // Analyze the results
      console.log(`   🔍 Quick Analysis:`);
      
      // Check for reasonable delta robot geometry
      const platformHeight = orientations.lowerPlate.o.z;
      const baseHeight = orientations.upperPlate.o.z;
      console.log(`     Platform Height: ${platformHeight.toFixed(3)}, Base Height: ${baseHeight.toFixed(3)}`);
      
      if (platformHeight < baseHeight) {
        console.log(`     ✓ Platform is below base (normal for delta robot)`);
      } else {
        console.log(`     ⚠️  Platform is above or at same level as base (unusual)`);
      }
      
      // Check for NaN values
      const hasNaN = [orientations.upperPlate.o, orientations.lowerPlate.o, ...orientations.upperArms.map(a => a.o)]
        .some(pos => isNaN(pos.x) || isNaN(pos.y) || isNaN(pos.z));
      
      if (hasNaN) {
        console.log(`     ❌ Found NaN values in positions!`);
      } else {
        console.log(`     ✓ No NaN values detected`);
      }
      
    } catch (error) {
      console.error(`   ❌ Error calculating orientations: ${error}`);
      console.error(`   Stack trace:`, error);
    }
  }
  
  console.log('\n🧮 Direct Kinematics Test:');
  console.log('---------------------------');
  
  try {
    // Access kinematics directly to test base configuration
    const kinematics = (robotModel as any).kinematics;
    const defaultEEP = kinematics.getDefaultEndEffectorPosition();
    console.log(`Default End Effector Position: ${formatVector3(defaultEEP)}`);
    
    // Test base joint positions (should be 3 for delta robot)
    const baseJoints = kinematics.getBaseJointPositions();
    console.log(`Base Joint Positions (${baseJoints.length}):`);
    baseJoints.forEach((joint: Vector3, idx: number) => {
      console.log(`  Base Joint ${idx + 1}: ${formatVector3(joint)}`);
    });
    
    // Test if base joints form a triangle (120° apart for delta robot)
    if (baseJoints.length === 3) {
      const angles = baseJoints.map((joint: Vector3) => Math.atan2(joint.y, joint.x) * 180 / Math.PI);
      console.log(`Base Joint Angles: [${angles.map((a: number) => a.toFixed(1)).join(', ')}]°`);
      
      // Check spacing (should be ~120° apart)
      const spacing1 = Math.abs(angles[1] - angles[0]);
      const spacing2 = Math.abs(angles[2] - angles[1]);
      console.log(`Angular Spacing: ${spacing1.toFixed(1)}°, ${spacing2.toFixed(1)}°`);
      
      if (Math.abs(spacing1 - 120) < 10 && Math.abs(spacing2 - 120) < 10) {
        console.log(`✓ Base joints properly spaced for delta robot`);
      } else {
        console.log(`⚠️  Base joint spacing unexpected for delta robot`);
      }
    }
    
  } catch (error) {
    console.error(`❌ Error accessing kinematics: ${error}`);
  }
  
  console.log('\n📊 Summary & Recommendations:');
  console.log('-----------------------------');
  console.log('1. ✓ Test completed with actual ARC1000 kinematics');
  console.log('2. Check above output for:');
  console.log('   - Reasonable position values (no NaN, realistic coordinates)');
  console.log('   - Upper arm rotations change with joint angles');
  console.log('   - Lower arms connect upper arms to platform');
  console.log('   - Platform is below base as expected');
  console.log('3. If orientations look wrong in 3D:');
  console.log('   - Check coordinate system transformations');
  console.log('   - Verify part name mappings match 3D models');
  console.log('   - Ensure quaternions are applied correctly to 3D objects');
  
  console.log('\n✅ ARC1000 Orientation Test Complete!');
}

/**
 * Run the test if this script is executed directly
 */
if (typeof window === 'undefined') {
  // Running in Node.js environment
  testARC1000Orientations().catch(console.error);
} else {
  // Running in browser - expose function to global scope
  (window as any).testARC1000Orientations = testARC1000Orientations;
  console.log('🌐 Test function available as: window.testARC1000Orientations()');
}

export { testARC1000Orientations }; 