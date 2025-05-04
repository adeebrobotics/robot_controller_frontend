import { Vector3, Quaternion, MathUtils, Matrix4 } from 'three';
import type { Orientation } from '../interfaces/orientation';
import type { ARC1000Params } from './ARC1000_config';
import type { ARC1000PartOrientations } from './ARC1000_types';

/**
 * Encapsulates the kinematics calculations for the ARC1000 Delta robot.
 * This class preserves the core mathematical logic from the original ARC1000.ts implementation
 * while making it more modular and easier to test.
 */
export class ARC1000Kinematics {
    private readonly params: ARC1000Params;
    private baseJointPositions: Vector3[];
    private armJointPositions: Vector3[];
    private platformJointPositions: Vector3[];
    private jointAngles: number[];

    constructor(params: ARC1000Params) {
        this.params = params;
        this.jointAngles = [0, 0, 0];
        
        this.baseJointPositions = this.calcBaseJointPositions();
        this.armJointPositions = this.calcJointPosFromAngles(this.jointAngles);
        this.platformJointPositions = this.calcPlatformJointPositions(this.defaultEndEffectorPosition());
    }

    /** Apply the given rotations to the point, and return a clone. */
    private rotate_point(point: Vector3, rotations: Quaternion[]): Vector3 {
        return rotations.reduce((p, r) => p.applyQuaternion(r), point.clone());
    }

    /** Returns the base joint positions calculated using the base joint angles and dimensions */
    private calcBaseJointPositions(): Vector3[] {
        return this.params.motorAngles.map(angle => {
            const x = this.params.baseRadius * Math.cos(angle);
            const y = this.params.baseRadius * Math.sin(angle);
            const z = this.params.baseHeight;
            return new Vector3(x, y, z);
        });
    }

    /** Calculate arm joint positions from joint angles */
    private calcJointPosFromAngles(jointAngles: number[]): Vector3[] {
        const xpt = new Vector3(this.params.upperArmLength, 0, 0);
        
        return this.baseJointPositions.map((baseJoint, i) => {
            // Rotations around y axis (positive upwards) and z axis
            const Ry = new Quaternion().setFromAxisAngle(
                new Vector3(0, 1, 0), 
                -jointAngles[i]
            );
            const Rz = new Quaternion().setFromAxisAngle(
                new Vector3(0, 0, 1), 
                this.params.motorAngles[i]
            );

            const armEndFromBase = this.rotate_point(xpt, [Ry, Rz]);
            return baseJoint.clone().add(armEndFromBase);
        });
    }

    /** Calculate upper arm orientations */
    private calcUpperArmOrientations(jointAngles: number[]): Orientation[] {
        console.debug("[KINEMATICS NEW] calcUpperArmOrientations - Input:", {
            jointAngles: jointAngles,
            baseJointPositions: this.baseJointPositions.map(v => v.toArray()),
            motorAngles: this.params.motorAngles
        });

        // Initial rotation to orient z-axis downwards
        const Rx = new Quaternion().setFromAxisAngle(
            new Vector3(1, 0, 0),
            -Math.PI / 2
        );

        const orientations = this.baseJointPositions.map((baseJoint, i) => {
            // Vertical rotation based on joint angle
            const Ry = new Quaternion().setFromAxisAngle(
                new Vector3(0, 1, 0),
                -jointAngles[i]
            );
            
            // Horizontal rotation based on motor angle
            const Rz = new Quaternion().setFromAxisAngle(
                new Vector3(0, 0, 1),
                this.params.motorAngles[i]
            );

            return {
                o: baseJoint,
                R: Rz.multiply(Ry).multiply(Rx)
            };
        });

        console.debug("[KINEMATICS NEW] calcUpperArmOrientations - Output:", {
            orientations: orientations.map(o => ({
                o: o.o.toArray(),
                R: [o.R.x, o.R.y, o.R.z, o.R.w]
            }))
        });

        return orientations;
    }

    /** Calculate platform joint positions */
    private calcPlatformJointPositions(eep: Vector3): Vector3[] {
        return this.params.motorAngles.map(angle => {
            return new Vector3(
                eep.x + this.params.platformRadius * Math.cos(angle),
                eep.y + this.params.platformRadius * Math.sin(angle),
                eep.z - this.params.platformOffset
            );
        });
    }

    /** Calculate lower arm orientations */
    private calcLowerArmOrientations(armJoints: Vector3[], eep: Vector3): Orientation[] {
        console.debug("[KINEMATICS NEW] calcLowerArmOrientations - Input:", {
            armJoints: armJoints.map(v => v.toArray()),
            eep: eep.toArray(),
            motorAngles: this.params.motorAngles,
            lowerArmOffset: this.params.lowerArmOffset
        });

        const platformJoints = this.calcPlatformJointPositions(eep);
        const orientations: Orientation[] = [];

        platformJoints.forEach((platformJoint, i) => {
            // Calculate platform joint positions for each arm pair
            const jointA = new Vector3(
                platformJoint.x + this.params.lowerArmOffset * Math.sin(this.params.motorAngles[i]),
                platformJoint.y - this.params.lowerArmOffset * Math.cos(this.params.motorAngles[i]),
                platformJoint.z
            );
            const jointB = new Vector3(
                platformJoint.x - this.params.lowerArmOffset * Math.sin(this.params.motorAngles[i]),
                platformJoint.y + this.params.lowerArmOffset * Math.cos(this.params.motorAngles[i]),
                platformJoint.z
            );

            // Calculate direction vectors
            const dirX = armJoints[i].clone().sub(platformJoint).normalize();
            const dirZ = dirX.clone().cross(this.baseJointPositions[i].clone().sub(platformJoint)).normalize();
            const dirY = dirZ.clone().cross(dirX).normalize();

            console.debug("[KINEMATICS NEW] calcLowerArmOrientations - Vector calculations for arm " + i + ":", {
                platformJoint: platformJoint.toArray(),
                dirX: dirX.toArray(),
                dirY: dirY.toArray(),
                dirZ: dirZ.toArray(),
                dirX_length: dirX.length(),
                dirY_length: dirY.length(),
                dirZ_length: dirZ.length()
            });

            // Create rotation matrices for both arms
            const matrixA = new Matrix4().makeBasis(dirX, dirY, dirZ);
            const matrixB = new Matrix4().makeBasis(dirX, dirY.clone().negate(), dirZ.clone().negate());

            orientations.push(
                {
                    o: jointA,
                    R: new Quaternion().setFromRotationMatrix(matrixA)
                },
                {
                    o: jointB,
                    R: new Quaternion().setFromRotationMatrix(matrixB)
                }
            );
        });

        console.debug("[KINEMATICS NEW] calcLowerArmOrientations - Output:", {
            orientations: orientations.map(o => ({
                o: o.o.toArray(),
                R: [o.R.x, o.R.y, o.R.z, o.R.w]
            }))
        });

        return orientations;
    }

    /** Calculate Rz rod orientations */
    private calcRzRodOrientations(eep: Vector3): {upper: Orientation, lower: Orientation} {
        const lowerOrigin = new Vector3(eep.x, eep.y, eep.z - this.params.platformOffset);
        const direction = lowerOrigin.clone().sub(new Vector3(0, 0, 0)).normalize();

        return {
            upper: {
                o: new Vector3(),
                R: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), direction)
            },
            lower: {
                o: lowerOrigin,
                R: new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), direction.negate())
            }
        };
    }

    /** Calculate default end effector position */
    private defaultEndEffectorPosition(): Vector3 {
        const hq = Math.sqrt(
            this.params.lowerArmLength ** 2 - 
            (this.params.baseRadius - this.params.platformRadius + this.params.upperArmLength) ** 2
        );
        const z = this.params.baseHeight + this.params.platformOffset + hq;
        return new Vector3(0, 0, z);
    }

    public getDefaultEndEffectorPosition(): Vector3 {
        return this.defaultEndEffectorPosition();
    }

    /**
     * Update the kinematic state with new joint angles and end effector position
     */
    public updateState(jointAngles: number[], eep: Vector3): void {
        this.jointAngles = jointAngles.map(angle => MathUtils.degToRad(angle));
        this.armJointPositions = this.calcJointPosFromAngles(this.jointAngles);
        this.platformJointPositions = this.calcPlatformJointPositions(eep);
    }

    /**
     * Get the current orientations of all robot parts
     */
    public getOrientations(jointAngles: number[], eep: Vector3): ARC1000PartOrientations {
        console.log('getOrientations', jointAngles, eep)
        // Convert angles to radians
        const radAngles = jointAngles.map(angle => MathUtils.degToRad(angle));
        
        // Calculate arm positions if not updating internal state
        const armJoints = this.calcJointPosFromAngles(radAngles);
        const rzOrientations = this.calcRzRodOrientations(eep);

        // Create the ARC1000-specific part orientations
        const orientations: ARC1000PartOrientations = {
            // Generic parts map required by base interface
            parts: {},
            
            // ARC1000-specific part orientations
            upperPlate: {
                o: new Vector3(),
                R: new Quaternion()
            },
            upperArms: this.calcUpperArmOrientations(radAngles),
            lowerArms: this.calcLowerArmOrientations(armJoints, eep),
            lowerPlate: {
                o: eep,
                R: new Quaternion()
            },
            upperRz: rzOrientations.upper,
            lowerRz: rzOrientations.lower
        };
        
        // Populate the generic parts map
        orientations.parts = {
            'upperPlate': orientations.upperPlate,
            'upperArms': orientations.upperArms,
            'lowerArms': orientations.lowerArms,
            'lowerPlate': orientations.lowerPlate
        };
        
        // Add optional parts if they exist
        if (orientations.upperRz) {
            orientations.parts['upperRz'] = orientations.upperRz;
        }
        
        if (orientations.lowerRz) {
            orientations.parts['lowerRz'] = orientations.lowerRz;
        }
        
        return orientations;
    }

    /** Get current base joint positions */
    public getBaseJointPositions(): Vector3[] {
        return this.baseJointPositions.map(pos => pos.clone());
    }

    /** Get current arm joint positions */
    public getArmJointPositions(): Vector3[] {
        return this.armJointPositions.map(pos => pos.clone());
    }

    /** Get current platform joint positions */
    public getPlatformJointPositions(): Vector3[] {
        return this.platformJointPositions.map(pos => pos.clone());
    }
}