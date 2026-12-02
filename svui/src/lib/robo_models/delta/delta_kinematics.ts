import { Vector3, Quaternion, MathUtils, Matrix4 } from 'three';
import type { Orientation } from '../interfaces/orientation';
import type { DeltaParams } from './delta_config';
import type { DeltaPartOrientations } from './delta_types';

/**
 * Encapsulates the kinematics calculations for the Delta robot.
 * This class preserves the core mathematical logic from the original D1000Z.ts implementation
 * while making it more modular and easier to test.
 */
export class DeltaKinematics {
    private readonly params: DeltaParams;
    private baseJointPositions: Vector3[];
    private jointAngles: number[];

    constructor(params: DeltaParams) {
        this.params = params;
        this.jointAngles = [0, 0, 0];

        this.baseJointPositions = this.calcBaseJointPositions();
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

    /**
     * Calculate the end-effector position from the three measured joint angles.
     * The Delta mechanism constrains the platform to the intersection of three
     * lower-arm spheres, so this avoids relying on inconsistent Cartesian feedback.
     */
    public getEndEffectorPosition(jointAngles: number[]): Vector3 {
        if (jointAngles.length < 3 || jointAngles.slice(0, 3).some(angle => !Number.isFinite(angle))) {
            throw new Error('Delta forward kinematics requires three finite joint angles');
        }

        if (this.params.motorAngles.length !== 3 || this.baseJointPositions.length !== 3) {
            throw new Error('Delta forward kinematics requires exactly three motor angles');
        }

        const geometry = [
            this.params.baseRadius,
            this.params.baseHeight,
            this.params.platformRadius,
            this.params.platformOffset,
            this.params.upperArmLength,
            this.params.lowerArmLength,
            this.params.lowerArmOffset,
            ...this.params.motorAngles
        ];
        if (geometry.some(value => !Number.isFinite(value)) ||
            this.params.lowerArmLength <= this.params.lowerArmOffset) {
            throw new Error('Delta forward kinematics has invalid geometry parameters');
        }

        const radAngles = jointAngles.slice(0, 3).map(angle => MathUtils.degToRad(angle));
        const armJoints = this.calcJointPosFromAngles(radAngles);
        const sphereCenters = armJoints.map((armJoint, i) => {
            const motorAngle = this.params.motorAngles[i];
            const platformJointOffset = new Vector3(
                this.params.platformRadius * Math.cos(motorAngle),
                this.params.platformRadius * Math.sin(motorAngle),
                -this.params.platformOffset
            );
            return armJoint.clone().sub(platformJointOffset);
        });

        const [centerA, centerB, centerC] = sphereCenters;
        const axisX = centerB.clone().sub(centerA);
        const distance = axisX.length();
        if (distance < 1e-9) {
            throw new Error('Delta forward kinematics has coincident arm joints');
        }
        axisX.divideScalar(distance);

        const centerAToC = centerC.clone().sub(centerA);
        const projection = axisX.dot(centerAToC);
        const axisY = centerAToC.clone().addScaledVector(axisX, -projection);
        const perpendicularDistance = axisY.length();
        if (perpendicularDistance < 1e-9) {
            throw new Error('Delta forward kinematics arm joints are collinear');
        }
        axisY.divideScalar(perpendicularDistance);
        const axisZ = new Vector3().crossVectors(axisX, axisY).normalize();

        const x = distance / 2;
        const y = (
            projection * projection +
            perpendicularDistance * perpendicularDistance -
            2 * projection * x
        ) / (2 * perpendicularDistance);
        const lowerArmRadius = Math.sqrt(this.params.lowerArmLength ** 2 - this.params.lowerArmOffset ** 2);
        const heightSquared = lowerArmRadius ** 2 - x ** 2 - y ** 2;
        if (heightSquared < -1e-9) {
            throw new Error('Delta joint angles do not produce a reachable end-effector position');
        }

        const height = Math.sqrt(Math.max(0, heightSquared));
        const firstSolution = centerA.clone()
            .addScaledVector(axisX, x)
            .addScaledVector(axisY, y)
            .addScaledVector(axisZ, height);
        const secondSolution = centerA.clone()
            .addScaledVector(axisX, x)
            .addScaledVector(axisY, y)
            .addScaledVector(axisZ, -height);

        // The configured Delta frame's positive Z points toward the workspace.
        return firstSolution.z >= secondSolution.z ? firstSolution : secondSolution;
    }

    /** Calculate upper arm orientations */
    private calcUpperArmOrientations(jointAngles: number[]): Orientation[] {
        // Initial rotation to orient z-axis downwards
        const Rx = new Quaternion().setFromAxisAngle(
            new Vector3(1, 0, 0),
            Math.PI / 2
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
        }); // End of map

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

        return orientations;
    }

    /** Calculate Rz rod orientations */
    private calcRzRodOrientations(eep: Vector3, rzAngle: number): {upper: Orientation, lower: Orientation} {
        const lowerOrigin = new Vector3(eep.x, eep.y, eep.z - this.params.platformOffset);
        const direction = lowerOrigin.clone().sub(new Vector3(0, 0, 0)).normalize();

        const Ru = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), direction);
        const Rl = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), direction.negate());

        return {
            upper: {
                o: new Vector3(),
                R: Ru.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rzAngle))
            },
            lower: {
                o: lowerOrigin,
                R: Rl.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rzAngle))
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

    /**
     * Get the current orientations of all robot parts
     */
    public getOrientations(jointAngles: number[], eep: Vector3, rzAngle: number): DeltaPartOrientations {
        // Convert angles to radians once, in a single allocation
        const radAngles: number[] = new Array(jointAngles.length);
        for (let i = 0; i < jointAngles.length; i++) {
            radAngles[i] = MathUtils.degToRad(jointAngles[i]);
        }
        const radRzAngle = MathUtils.degToRad(rzAngle);

        // Calculate arm positions if not updating internal state
        const armJoints = this.calcJointPosFromAngles(radAngles);
        const rzOrientations = this.calcRzRodOrientations(eep, radRzAngle);

        // Calculate orientation arrays
        const upperArmOrientations = this.calcUpperArmOrientations(radAngles);
        const lowerArmOrientations = this.calcLowerArmOrientations(armJoints, eep);

        // Create the Delta-specific part orientations with individual naming
        const orientations: DeltaPartOrientations = {
            // Individual upper arms
            upperArm1: upperArmOrientations[0],
            upperArm2: upperArmOrientations[1],
            upperArm3: upperArmOrientations[2],

            // Individual lower arms (3 pairs: 1a,1b,2a,2b,3a,3b)
            lowerArm1a: lowerArmOrientations[0],
            lowerArm1b: lowerArmOrientations[1],
            lowerArm2a: lowerArmOrientations[2],
            lowerArm2b: lowerArmOrientations[3],
            lowerArm3a: lowerArmOrientations[4],
            lowerArm3b: lowerArmOrientations[5],

            // Base and platform
            base: {
                o: new Vector3(),
                R: new Quaternion()
            },
            platform: {
                o: eep,
                R: new Quaternion()
            },

            // Optional Z-rotation parts
            upperRz: rzOrientations.upper,
            lowerRz: rzOrientations.lower
        };

        return orientations;
    }
}
