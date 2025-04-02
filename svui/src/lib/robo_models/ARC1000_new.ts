/** This file implements orientation calculations for a the ARC1000 Delta robot.
 * 
 * This delta model consists of the base plate, 3 upper arms, 6 lower arms,
 *  a lower platform, and the central rod.
 *  The part details and parameters are detailed below.
 * 
 * + Base plate (b): 
 *      + origin (oB): At 0,0,0.
 *      + radius (rB): Radius of the plate or the distance to the upper joints
 *      + joint angles (thB): the angles for the upper joints. 120deg by default.
 * 
 *      + Calculated values
 *          - Upper joint positions (jB0, jB1, jB2)
 * 
 * + Upper (Base) arms, x3 (b0, b1, b2):
 *      + length (lB): Length of the upper arm
 *      + upper arm offset height (hB): The offset of the upper arm from the base,
 * 
 *      + Calculated values
 *          - Origins (jB0-2): Static, calculated from the base.
 *          - Upper arm rotations (RB0-2): The euler angles, calculated using the
 *               joint positions and the origins. The x-axis of the arm points along
 *               the arm, and the z-axis of the upper arms is always perpendicular to
 *               z-axis of the base.
 * 
 * + Lower (platform) rods, x2 x3 (p0a, p1a, p2a, p0b, p1b, p2b):
 *      + length (lP): Length of the lower arm
 *      + joint offset (dP): The offset of the platform joints from the base joints,
 *               in the x-y plane of the base.
 *      + lower arm offset height (hP): The offset of the lower arm from the platform,
 * 
 *      + Calculated values
 *          - origins (j0a-2a, j0b-2b): The origins of the lower arms are at the joint positions,
 *          with an offset of +/- dP
 *          - Lower arm rotations (RP0-2): The euler angles, calculated using the
 *               joint positions and the platform joints. The x-axis of the rod points along
 *               the rod, and the z-axis of the rod is always perpendicular to
 *               z-axis of the platform.
 *
 * + Lower plate (p): 
 *      + radius (rP): Radius of the plate or the distance to the lower joints
 *      + origin (oP): End-effector position for this model is the same as the origin
 *                      of the platform, which is given as input.
 * 
 */

import { Vector3, Quaternion } from 'three';
import * as THREE from 'three';

const DEFAULT_BASE_RADIUS = 0.255;
const DEFAULT_BASE_HEIGHT = 0.09;
const DEFAULT_PLTF_RADIUS = 0.076;
const DEFAULT_PLTF_OFFSET = 0.074186;

const DEFAULT_MOTOR_ANGLES = [0, 120, 240];
const DEFAULT_UPPARM_ANGLES_X = [90, 90, 90];
const DEFAULT_UPPARM_LEN = 0.415;
const DEFAULT_LOWARM_LEN = 0.808;
const DEFAULT_LOWARM_OFFSET = 0.0615;

const DEFAULT_JOINT_ANGLES = [0, 0, 0];

export class ModelConfigARC1000 {
    public rB: number; // base radius
    public rP: number; // lower plate radius
    public thB: number[]; // base joint angles (radians)
    public hB: number; // upper arm offset height
    public lB: number; // upper arm length
    public lP: number; // lower arm length
    public hP: number; // lower arm offset height
    public dP: number; // lower arm joint offset in x-y plane.

    constructor() {
        // TODO: read from constructor params instead...
        this.rB = DEFAULT_BASE_RADIUS;
        this.rP = DEFAULT_PLTF_RADIUS;
        this.thB = DEFAULT_MOTOR_ANGLES.map((a) => THREE.MathUtils.degToRad(a));
        this.hB = DEFAULT_BASE_HEIGHT;
        this.hP = DEFAULT_PLTF_OFFSET;
        this.lB = DEFAULT_UPPARM_LEN;
        this.lP = DEFAULT_LOWARM_LEN;
        this.dP = DEFAULT_LOWARM_OFFSET;
    }
}

export interface Orientation {
    o: Vector3; // origin
    R: Quaternion; // euler angles
}

export interface PartOrientationsARC1000 {
    upperPlate: Orientation;
    upperArms: Orientation[]; // 3x upper arms
    lowerArms: Orientation[]; // 6x lower arms
    lowerPlate: Orientation;
    upperRz?: Orientation;
    lowerRz?: Orientation;
}

/** This class implements the ARC1000 delta robot model.
 * 
 * The constructor takes a configuration object with the following properties:
 * rb: base radius
 * rP: lower plate radius
 * thB: base joint angles
 * hB: upper arm offset height
 * lB: upper arm length (assumed equal)
 * lP: lower arm length (assumed equal)
 * hP: lower arm offset height
 * dP: lower arm joint offset in x-y plane.
 * 
 * 
 */
export class ModelARC1000 {
    private readonly rB: number; // base radius
    private readonly rP: number; // lower plate radius
    private readonly thB: number[]; // base joint angles (radians)
    private readonly hB: number; // upper arm offset height
    private readonly lB: number; // upper arm length (assumed equal)
    private readonly lP: number; // lower arm length (assumed equal)
    private readonly hP: number; // lower arm offset height
    private readonly dP: number; // lower arm joint offset in x-y plane.

    private readonly jB: Vector3[]; // base joint positions
    private jth: number[]; // joint angles (radians)
    private jA: Vector3[]; // arm joint positions
    private jP: Vector3[]; // platform joint positions

    private baseOrientation: Orientation = {
        o: new Vector3(),
        R: new Quaternion()
    };

    constructor(config: ModelConfigARC1000) {
        this.rB = config.rB;
        this.rP = config.rP;
        this.thB = config.thB;
        this.hB = config.hB;
        this.lB = config.lB;
        this.lP = config.lP;
        this.hP = config.hP;
        this.dP = config.dP;

        this.jth = DEFAULT_MOTOR_ANGLES.map((a) => THREE.MathUtils.degToRad(a));
        this.jB = this.calcBaseJointPositions();
        this.jA = this.calcJoinPosFromAngles(this.jth);
        
        const defJP = this.defaultEndEffectorPosition();
        this.jP = this.calcPlatformJointPositions(defJP);
    }

    /** Apply the given rotations to the point, and return a clone. */
    private rotate_point(point: Vector3, rotations: Quaternion[]): Vector3 {
        const pt = rotations.reduce((p, r) => p.applyQuaternion(r), point.clone());
        return pt;
    }

    /** Returns the base joint positions.
     * 
     * calculated using the base joint angles, base radius, and base offset height
     */
    private calcBaseJointPositions(): Vector3[] {
        const baseJointPositions: Vector3[] = [];
        this.thB.forEach((thB, i) => {
            const x = this.rB * Math.cos(thB);
            const y = this.rB * Math.sin(thB);
            const z = this.hB;
            baseJointPositions.push(new Vector3(x, y, z));
        });
        return baseJointPositions;
    }

    public getBaseJointPositions(): Vector3[] {
        return this.jB;
    }

    private calcJoinPosFromAngles(jth: number[]): Vector3[] {
        // We calculate the Upper Arm end joint positions as follows,
        // Take the end position for an arm along x-axis,
        // Rotate it along y-axis according to the axis angle,
        // Rotate is along the z-axis according to the motor angle.
        // Then add the z-offset from the base joint position.
        const xpt = new Vector3(this.lB, 0, 0);
        return this.jB.map((jBi, i) => {
            // The rotations around y axis is positive upwards
            const Ry = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -jth[i]);
            const Rz = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), this.thB[i]);
            const armEndFromBase = this.rotate_point(xpt, [Ry, Rz]);
            // to simplify, let's move along the chain. From origin o -> jBi -> armEndFromBase
            return jBi.clone().add(armEndFromBase);
        });
    }

    /** Calculate the origin and rotations of the upper arms using the 
     * base joint positions and the upper arm joint positions.
     * 
     * @param jB base joint positions
     * @param jA upper arm joint positions
     * @returns array of orientations for the upper arms
     */
    private calcUpperArmOrientations(jB: Vector3[], jA: Vector3[]): Orientation[] {
        return jB.map((jBi, i) => {
            // The origin of the upper arm is at the base joint position
            const o = jBi.clone();
            
            // The rotation is calculated using the base joint position and the upper arm joint position
            // We want the x-axis to point along the arm, and the z-axis to be perpendicular to the z-axis of the base
            const armVec = jA[i].clone().sub(jBi).normalize();
            const zAxis = new Vector3(0, 0, 1);
            const yAxis = zAxis.clone().cross(armVec).normalize();
            const xAxis = armVec.clone();
            
            // Create a rotation matrix from the axes
            const rotMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
            const R = new Quaternion().setFromRotationMatrix(rotMat);
            
            return { o, R };
        });
    }

    /** Calculate the origin and rotations of the lower arms using the 
     * upper arm joint positions and the platform joint positions.
     * 
     * @param jA upper arm joint positions
     * @param jP platform joint positions
     * @returns array of orientations for the lower arms
     */
    private calcLowerArmOrientations(jA: Vector3[], jP: Vector3[]): Orientation[] {
        // We have 6 lower arms, 2 for each upper arm
        // The lower arms connect the upper arm joints to the platform joints
        // The lower arms are offset from the upper arm joints by +/- dP
        const lowerArmOrientations: Orientation[] = [];
        
        // For each upper arm, we have 2 lower arms
        for (let i = 0; i < jA.length; i++) {
            const jAi = jA[i];
            const jPi = jP[i];
            const jPiNext = jP[(i + 1) % jP.length];
            
            // Calculate the offset from the upper arm joint to the lower arm joint
            const offsetA = new Vector3(this.dP, 0, 0);
            const offsetB = new Vector3(-this.dP, 0, 0);
            
            // Rotate the offset according to the base joint angle
            const Rz = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), this.thB[i]);
            const offsetARot = this.rotate_point(offsetA, [Rz]);
            const offsetBRot = this.rotate_point(offsetB, [Rz]);
            
            // Calculate the lower arm joint positions
            const jAiA = jAi.clone().add(offsetARot);
            const jAiB = jAi.clone().add(offsetBRot);
            
            // Calculate the orientations for the lower arms
            const oA = jAiA.clone();
            const oB = jAiB.clone();
            
            // Calculate the rotations for the lower arms
            // We want the x-axis to point along the arm, and the z-axis to be perpendicular to the z-axis of the platform
            const armVecA = jPi.clone().sub(jAiA).normalize();
            const armVecB = jPiNext.clone().sub(jAiB).normalize();
            
            const zAxis = new Vector3(0, 0, 1);
            const yAxisA = zAxis.clone().cross(armVecA).normalize();
            const yAxisB = zAxis.clone().cross(armVecB).normalize();
            
            const xAxisA = armVecA.clone();
            const xAxisB = armVecB.clone();
            
            // Create rotation matrices from the axes
            const rotMatA = new THREE.Matrix4().makeBasis(xAxisA, yAxisA, zAxis);
            const rotMatB = new THREE.Matrix4().makeBasis(xAxisB, yAxisB, zAxis);
            
            const RA = new Quaternion().setFromRotationMatrix(rotMatA);
            const RB = new Quaternion().setFromRotationMatrix(rotMatB);
            
            lowerArmOrientations.push({ o: oA, R: RA });
            lowerArmOrientations.push({ o: oB, R: RB });
        }
        
        return lowerArmOrientations;
    }

    /** Calculate the platform joint positions using the end effector position.
     * 
     * @param eep end effector position
     * @returns array of platform joint positions
     */
    private calcPlatformJointPositions(eep: Vector3): Vector3[] {
        const platformJointPositions: Vector3[] = [];
        this.thB.forEach((thB, i) => {
            const x = this.rP * Math.cos(thB) + eep.x;
            const y = this.rP * Math.sin(thB) + eep.y;
            const z = this.hP + eep.z;
            platformJointPositions.push(new Vector3(x, y, z));
        });
        return platformJointPositions;
    }

    /** Calculate the orientation of the platform using the end effector position.
     * 
     * @param eep end effector position
     * @returns orientation of the platform
     */
    private calcPlatformOrientation(eep: Vector3): Orientation {
        // The origin of the platform is at the end effector position
        const o = eep.clone();
        
        // The rotation of the platform is identity by default
        const R = new Quaternion();
        
        return { o, R };
    }

    /** Calculate all the orientations for the robot parts.
     * 
     * @param jpA joint angles
     * @param eep end effector position
     * @returns orientations for all the robot parts
     */
    public calcOrientations(jpA: number[], eep: Vector3, rzAngle: number = 0): PartOrientationsARC1000 {
        // Calculate the joint positions
        const jA = this.calcJoinPosFromAngles(jpA);
        const jP = this.calcPlatformJointPositions(eep);
        
        // Calculate the orientations
        const upperArmOrientations = this.calcUpperArmOrientations(this.jB, jA);
        const lowerArmOrientations = this.calcLowerArmOrientations(jA, jP);
        const platformOrientation = this.calcPlatformOrientation(eep);
        
        // Create the orientations object
        const orientations: PartOrientationsARC1000 = {
            upperPlate: this.baseOrientation,
            upperArms: upperArmOrientations,
            lowerArms: lowerArmOrientations,
            lowerPlate: platformOrientation,
        };
        
        // Add the Rz orientations if needed
        if (rzAngle !== 0) {
            // Upper Rz orientation
            const upperRzOrientation: Orientation = {
                o: new Vector3(0, 0, this.hB),
                R: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rzAngle)
            };
            
            // Lower Rz orientation
            const lowerRzOrientation: Orientation = {
                o: eep.clone(),
                R: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rzAngle)
            };
            
            orientations.upperRz = upperRzOrientation;
            orientations.lowerRz = lowerRzOrientation;
        }
        
        return orientations;
    }

    /** Default end effector position for the robot.
     * 
     * @returns default end effector position
     */
    public defaultEndEffectorPosition(): Vector3 {
        return new Vector3(0, 0, -0.5);
    }

    /** Update the joint angles and end effector position.
     * 
     * @param jpA joint angles
     * @param eep end effector position
     */
    public updatePositions(jpA: number[], eep: Vector3, rzAngle: number = 0): void {
        this.jth = jpA;
        this.jA = this.calcJoinPosFromAngles(jpA);
        this.jP = this.calcPlatformJointPositions(eep);
    }

    /** Get the arm joint positions.
     * 
     * @returns array of arm joint positions
     */
    public getArmJointPositions(): Vector3[] {
        return this.jA;
    }

    /** Get the platform joint positions.
     * 
     * @returns array of platform joint positions
     */
    public getPlatformJointPositions(): Vector3[] {
        return this.jP;
    }
}

export interface ARC1000PartsPaths {
    upperPlate: string;
    upperArm: string;
    lowerArm: string;
    lowerPlate: string;
    upperRz?: string;
    lowerRz?: string;
}

export interface Part {
    name: string;
    path: string;
    orientation: Orientation;
}

/** Implement the 3D Model for the robot. Use the kinematic model, and implement
 *      the parts in the glb files.
 * 
 * @param config The kinematic model configuration object.
 * @param part_paths <ARC1000PartsPaths> The paths to the glb files for the parts.
 */
export class ARC1000 {
    private config: ModelConfigARC1000;
    private kinModel: ModelARC1000;
    private parts: Record<string, Part> = {};
    private oldWP = new Vector3();
    private oldJP = [0, 0, 0];
    private _sampleIdx = 0;

    constructor(config: ModelConfigARC1000, partPaths: ARC1000PartsPaths) {
        this.config = config;
        this.kinModel = new ModelARC1000(config);
        this.parts = {
            upperPlate: { name: 'upperPlate', path: partPaths.upperPlate, orientation: { o: new Vector3(), R: new Quaternion() } },
            upperArm0: { name: 'upperArm0', path: partPaths.upperArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            upperArm1: { name: 'upperArm1', path: partPaths.upperArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            upperArm2: { name: 'upperArm2', path: partPaths.upperArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm0a: { name: 'lowerArm0a', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm0b: { name: 'lowerArm0b', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm1a: { name: 'lowerArm1a', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm1b: { name: 'lowerArm1b', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm2a: { name: 'lowerArm2a', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerArm2b: { name: 'lowerArm2b', path: partPaths.lowerArm, orientation: { o: new Vector3(), R: new Quaternion() } },
            lowerPlate: { name: 'lowerPlate', path: partPaths.lowerPlate, orientation: { o: new Vector3(), R: new Quaternion() } },
        };

        if (partPaths.upperRz) {
            this.parts['upperRz'] = { name: 'upperRz', path: partPaths.upperRz, orientation: { o: new Vector3(), R: new Quaternion() } };
        }
        if (partPaths.lowerRz) {
            this.parts['lowerRz'] = { name: 'lowerRz', path: partPaths.lowerRz, orientation: { o: new Vector3(), R: new Quaternion() } };
        }
    }

    /** Get the parts of the robot.
     * 
     * @returns array of parts
     */
    public getParts(): Part[] {
        return Object.values(this.parts);
    }

    /** Set the default orientations for the robot parts.
     */
    public setDefaultOrientations(): void {
        const defJP = this.kinModel.defaultEndEffectorPosition();
        const orientations = this.kinModel.calcOrientations([0, 0, 0], defJP);
        this.setOrientations(orientations);
    }

    /** Set the orientations for the robot parts.
     * 
     * @param orientations orientations for the robot parts
     */
    public setOrientations(orientations: PartOrientationsARC1000): void {
        // Set the upper plate orientation
        this.parts.upperPlate.orientation = orientations.upperPlate;
        
        // Set the upper arm orientations
        this.parts.upperArm0.orientation = orientations.upperArms[0];
        this.parts.upperArm1.orientation = orientations.upperArms[1];
        this.parts.upperArm2.orientation = orientations.upperArms[2];
        
        // Set the lower arm orientations
        this.parts.lowerArm0a.orientation = orientations.lowerArms[0];
        this.parts.lowerArm0b.orientation = orientations.lowerArms[1];
        this.parts.lowerArm1a.orientation = orientations.lowerArms[2];
        this.parts.lowerArm1b.orientation = orientations.lowerArms[3];
        this.parts.lowerArm2a.orientation = orientations.lowerArms[4];
        this.parts.lowerArm2b.orientation = orientations.lowerArms[5];
        
        // Set the lower plate orientation
        this.parts.lowerPlate.orientation = orientations.lowerPlate;
        
        // Set the Rz orientations if needed
        if (orientations.upperRz && this.parts.upperRz) {
            this.parts.upperRz.orientation = orientations.upperRz;
        }
        if (orientations.lowerRz && this.parts.lowerRz) {
            this.parts.lowerRz.orientation = orientations.lowerRz;
        }
    }

    /** Update the positions of the parts based on the joint angles and
     *  end effector position
     * 
     * @param jpA The joint angles
     * @param eep The end effector position
     */
    public updatePositions(jpA: number[], wp: Vector3, rzAngle: number = 0): void {
        this.oldJP = jpA;
        this.oldWP = wp.clone();
        
        // Update the kinematic model
        this.kinModel.updatePositions(jpA, wp, rzAngle);
        
        // Calculate the orientations
        const orientations = this.kinModel.calcOrientations(jpA, wp, rzAngle);
        
        // Set the orientations
        this.setOrientations(orientations);
    }

    /** Get a sample position for the robot.
     * 
     * @param idx index of the sample position
     * @returns sample position
     */
    public getSamplePosition(idx: number = 0): {jpAngles: number[], wp: Vector3, rzAngle: number} {
        // Define some sample positions
        const samples = [
            { jpAngles: [0, 0, 0], wp: new Vector3(0, 0, -0.5), rzAngle: 0 },
            { jpAngles: [0.2, 0.1, 0.3], wp: new Vector3(0.1, 0.1, -0.4), rzAngle: 0.2 },
            { jpAngles: [-0.1, 0.2, -0.1], wp: new Vector3(-0.1, 0.2, -0.6), rzAngle: -0.1 },
            { jpAngles: [0.3, -0.2, 0.1], wp: new Vector3(0.2, -0.1, -0.5), rzAngle: 0.3 },
        ];
        
        // Return the sample position at the given index
        return samples[idx % samples.length];
    }

    /** Get the next sample position for the robot.
     * 
     * @returns next sample position
     */
    public getNextSamplePosition(): {jpAngles: number[], wp: Vector3, rzAngle: number} {
        const pos = this.getSamplePosition(this._sampleIdx);
        this._sampleIdx = (this._sampleIdx + 1) % 4; // Cycle through 4 sample positions
        return pos;
    }

    /** Get the arm joint positions.
     * 
     * @returns array of arm joint positions
     */
    public getArmJointPositions(): Vector3[] {
        return this.kinModel.getArmJointPositions();
    }

    /** Get the platform joint positions.
     * 
     * @returns array of platform joint positions
     */
    public getPlatformJointPositions(): Vector3[] {
        return this.kinModel.getPlatformJointPositions();
    }
}
