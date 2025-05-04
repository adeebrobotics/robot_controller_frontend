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
    private jP: Vector3[]; // pkatform joint positions
    // private jp: Vector3[]; // joint positions
    // // TODO: Base orientation doesn't change unless the origin and rotation is applied
    // //          do we need that here? we can just add the orientations globally?
    private baseOrientation: Orientation = {
        o: new Vector3(),
        R: new Quaternion()
    };

    // private upperArmOrientations: Orientation[] = [];
    // private lowerArmOrientations: Orientation[] = [];
    // private lowerPlateOrientation: Orientation;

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
     *  upper joint angles.
     * 
     * @param jth Array of upper arm joint angles (radians)
     * @returns Array of upper arm orientations
     */
    private calcUpperArmOrientations(jth: number[] | null = null): Orientation[] {
        let RU: Quaternion[] = [];
        if (jth === null){ jth = this.jth; }
        
        console.debug("[ARC1000 OLD] calcUpperArmOrientations - Input:", {
            jth: jth,
            thB: this.thB,
            jB: this.jB.map(v => v.toArray())
        });
        
        // Calculate the rotations needed for the upper arm,
        //      for this, first do a rotation/s to orient the z-axis
        //      downwards (Rx), and then rotate it vertically (Ry)
        //      to the angle given by the joint position,
        //      and then rotate horizontally (Rz) towards the correct
        //      motor angle.
        // Luckily, since the order we need is Rx, Ry, Rz

        const Rx = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2); // Rx: -90° around X

        const Ry = jth.map(thi => {
            return new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -thi); // Ry: around Y
        });
        const Rz = this.thB.map(thBi => {
            return new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), thBi); // Rz: around Z
        });
        
        const orientations = this.jB.map((_, i) => {
            return {
                o: this.jB[i],
                R: Rz[i].multiply(Ry[i]).multiply(Rx)
            };
        });
        
        console.debug("[ARC1000 OLD] calcUpperArmOrientations - Output:", {
            orientations: orientations.map(o => ({
                o: o.o.toArray(),
                R: [o.R.x, o.R.y, o.R.z, o.R.w]
            }))
        });
        
        return orientations;
    }

    private calcUpperArmOrientations3vec(jointPositions3vec: Vector3[]): Orientation[] {
        let RU: Quaternion[] = [];

        const eU  = this.jB.map((_jB, i) => {
            const dU = jointPositions3vec[i].clone().sub(_jB);
            return dU.normalize();
        });

        const Rx0 = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

        RU = eU.map((e) => {
            const RUx = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), e);
            return RUx.multiply(Rx0);
        });

        return this.jB.map((_, i) => {
            return { o: this.jB[i], R: RU[i] };
        })
    }
    
    private calcLowerPlatformOrientation(eep: Vector3): Orientation {
        // TODO: not implemented yet, 
        // Do we need to calculate this? probably not if the platform doesn't rotate
        console.log('calcLowerPlatformOrientation', eep)
        return { o: eep, R: new Quaternion() }
    }

    /** Return the platform joint positions
     * 
     * Joint positions are the center of platform joints. Calculated using
     *  the end-effector position and platform radius. The platform does not rotate.
     */
    public calcPlatformJointPositions(eep: Vector3): Vector3[] {
        const jpP: Vector3[] = [];
        this.thB.forEach((_thB) => {
            const pt = [
                eep.x + this.rP * Math.cos(_thB),
                eep.y + this.rP * Math.sin(_thB),
                eep.z - this.hP
            ]
            jpP.push(new Vector3(...pt));
        })
        return jpP;
    }

    /** Return the lower arm orientations
     * 
     * 
     */
    private calcLowerArmOrientations(jA: Vector3[] | null = null,
                                     eep: Vector3 | null = null): Orientation[] {
        // NOTE: with both should be null or both supplied
        if ((jA === null) !== (eep === null)) {
            throw new Error("jA and eep must be both null or both supplied");
        }

        console.debug("[ARC1000 OLD] calcLowerArmOrientations - Input:", {
            jA: jA ? jA.map(v => v.toArray()) : "null (using this.jA)",
            eep: eep ? eep.toArray() : "null (using this.jP)",
            jth: this.jth,
            thB: this.thB
        });

        let jP: Vector3[];
        if (jA === null && eep === null) {
            jA = this.jA.map(v => v.clone());
            jP = this.jP.map(v => v.clone());
        }
        else {
            // At this point, TypeScript doesn't know that eep cannot be null
            // We've already checked with the XOR condition that if jA is not null, eep is also not null
            jP = this.calcPlatformJointPositions(eep!);
        }
        
        let orientations: Orientation[] = [];

        // rotate upwards
        const Rx0a = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0)//-Math.PI / 2);
        const Rx0b = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0)//Math.PI / 2);

        
        jP.forEach((jPi, i) => {
            // Calculate the platform joint positions for each arm.
            // The platform joint is the center of the platform joint.
            const pta = new Vector3(
                jPi.x  + this.dP * Math.sin(this.thB[i]),
                jPi.y  - this.dP * Math.cos(this.thB[i]),
                jPi.z
            )
            const ptb = new Vector3(
                jPi.x  - this.dP * Math.sin(this.thB[i]),
                jPi.y  + this.dP * Math.cos(this.thB[i]),
                jPi.z
            )

            // unit vector in the direction of lower arm (jA - jP)
            // The direction is towards the upper joint since the origin is on the platform joint
            const e_LRx = jA![i].clone().sub(jPi).normalize();

            // calculate the lower arm rotation in horizontal plane
            const jAth_horizontal = Math.atan2(e_LRx.y, e_LRx.x);
            // const Rz = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), jAth_horizontal);

            // calculate the angle the lower arm makes with the horizontal plane
            // const jAth_vertical = Math.atan2(e_LRx.z, Math.sqrt(e_LRx.x * e_LRx.x + e_LRx.y * e_LRx.y));
            const jAth_vertical = e_LRx.angleTo(new Vector3(e_LRx.x, e_LRx.y, 0));

            // NOTE: The vertical angle seem to be correct. tested with eRLx angle to the horizontal plane
            // const Rx = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), e_LRx);
            // const Rz = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1),
            //             e_LRx.clone().cross(this.jB[i].clone().sub(jPi).normalize()));

            const e_LRz = e_LRx.clone().cross(this.jB[i].clone().sub(jPi)).normalize();
            const e_LRy = e_LRz.clone().cross(e_LRx).normalize();
            
            // Replace console.log with console.debug for consistency
            console.debug("[ARC1000 OLD] calcLowerArmOrientations - Vector lengths:", {
                e_LRx: e_LRx.length(),
                e_LRy: e_LRy.length(),
                e_LRz: e_LRz.length(),
                jAth_vertical: jAth_vertical
            });

            const rotMata = new THREE.Matrix4().makeBasis(e_LRx, e_LRy, e_LRz);
            const rotMatb = new THREE.Matrix4().makeBasis(e_LRx, e_LRy.clone().negate(), e_LRz.clone().negate());

            // Unit vector in the direction of two ball joints
            const e_armJoints = ptb.clone().sub(pta).normalize();
            
            // The rotation in the vertical plane happens around the direction of the two ball joints
            const Rl = new Quaternion().setFromAxisAngle(e_armJoints, -jAth_vertical);

            orientations.push({
                o: pta,
                R: new THREE.Quaternion().setFromRotationMatrix(rotMata)
            })
            orientations.push({
                o: ptb,
                R: new THREE.Quaternion().setFromRotationMatrix(rotMatb)
            })
        })
        
        console.debug("[ARC1000 OLD] calcLowerArmOrientations - Output:", {
            orientations: orientations.map(o => ({
                o: o.o.toArray(),
                R: [o.R.x, o.R.y, o.R.z, o.R.w]
            }))
        });

        return orientations
    }

    /** Return the orientations of the Rz Rods
     */
    private calcRzRodOrientations(eep: Vector3): {'upper': Orientation, 'lower': Orientation} {
        const o_lrodRz = new Vector3(eep.x, eep.y, eep.z - this.hP); // lower Rz rod origin is on the platform

        const vec_urodRz = o_lrodRz.clone().sub(new Vector3(0, 0, 0)).normalize(); // vector in the direction of the upper Rz rod
        const uRz = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), vec_urodRz);
        const lRz = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), vec_urodRz.negate());
        return {
            upper: {
                o: new Vector3(), // same as the base origin
                R: uRz
            },
            lower: {
                o: o_lrodRz,
                R: lRz
            }
        }
    }

    public setPosition(jpAngles: number[], eep: Vector3): void {
        this.jth = jpAngles;
        this.jA = this.calcJoinPosFromAngles(jpAngles);
        this.jP = this.calcPlatformJointPositions(eep);
    }

    /** Return the joint positions in the default orientation when the upper arms are
     *      horizontal. Angles are in degrees.
     */
    public defaultJointAngles(): number[] {
        return DEFAULT_JOINT_ANGLES;
    }
    /** Return the joint positions in the default orientation when the upper arms are
     *      horizontal.
     */
    public defaultJointPositions(): Vector3[] {
        const defaultJointPositions: Vector3[] = [];
        const l = this.rB + this.lB
        this.thB.forEach((thB, i) => {
            const x = l * Math.cos(thB);
            const y = l * Math.sin(thB);
            const z = this.hB;
            defaultJointPositions.push(new Vector3(x, y, z));
        });
        return defaultJointPositions;
    }

    /** Return the end effector position in the default orientation when the upper arms are
     *      horizontal.
     */
    public defaultEndEffectorPosition(): Vector3 {
        // assert(DEFAULT_JOINT_ANGLES[0] === 0 && DEFAULT_JOINT_ANGLES[1] === 0 && DEFAULT_JOINT_ANGLES[2] === 0);
        // Calculate the verticle displacement due to the lower arm, 
        //  assuming the upper arm is horizontal.
        let hq = Math.sqrt(this.lP**2 - (this.rB - this.rP + this.lB)**2);

        // The verticlly down axis is +y
        let z = (this.hB + this.hP + hq);
        return new Vector3(0, 0, z);
    }

    public getOrientations(jpAngles: number[], eep: Vector3, set_value=true): PartOrientationsARC1000 {
        console.log("getOrientations (jpAngles, eep, set_value): ", jpAngles, eep, set_value);

        const jth = jpAngles.map(thD => THREE.MathUtils.degToRad(thD));
        if (set_value) { this.setPosition(jth, eep); }

        // work with a clone, always?
        const jA = (set_value) ? this.jA.map(v => v.clone()) : this.calcJoinPosFromAngles(jth);
        const lowAorientations = this.calcLowerArmOrientations(jA, eep);
        const rzOrientations = this.calcRzRodOrientations(eep);
        const orientations: PartOrientationsARC1000 = {
            upperPlate: {
                o: new Vector3(),
                R: new Quaternion()
            },
            upperArms: this.calcUpperArmOrientations(jth),
            lowerArms: lowAorientations,
            lowerPlate: this.calcLowerPlatformOrientation(eep),
            upperRz: rzOrientations.upper,
            lowerRz: rzOrientations.lower
        };

        return orientations;
    } 

    public getArmJointPositions(): Vector3[] {
        return this.jA;
    }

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

    public getParts(): Part[] {
        return Object.values(this.parts);
    }

    public setDefaultOrientations(): void {
        let defJPAngles = this.kinModel.defaultJointAngles();
        let defEEP = this.kinModel.defaultEndEffectorPosition();
        // let eeJP = this.kinModel.calcPlatformJointPositions(defEEP);
        let orientations = this.kinModel.getOrientations(defJPAngles, defEEP);

        this.setOrientations(orientations);
    }

    public setOrientations(orientations: PartOrientationsARC1000): void {
        this.parts.upperPlate.orientation = orientations.upperPlate;
        // console.log(orientations.upperArms[0]);
        this.parts.upperArm0.orientation = orientations.upperArms[0];
        this.parts.upperArm1.orientation = orientations.upperArms[1];
        this.parts.upperArm2.orientation = orientations.upperArms[2];
        this.parts.lowerArm0a.orientation = orientations.lowerArms[0];
        this.parts.lowerArm0b.orientation = orientations.lowerArms[1];
        this.parts.lowerArm1a.orientation = orientations.lowerArms[2];
        this.parts.lowerArm1b.orientation = orientations.lowerArms[3];
        this.parts.lowerArm2a.orientation = orientations.lowerArms[4];
        this.parts.lowerArm2b.orientation = orientations.lowerArms[5];
        this.parts.lowerPlate.orientation = orientations.lowerPlate;
        if (this.parts.upperRz && orientations.upperRz) {
            this.parts.upperRz.orientation = orientations.upperRz;
        }
        if (this.parts.lowerRz && orientations.lowerRz) {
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
        if(this.oldWP.equals(wp)) return;
        this.oldWP.copy(wp);
        this.oldJP = [...jpA]
        
        const orientations = this.kinModel.getOrientations(jpA, wp, true);
        this.setOrientations(orientations);
        // this.parts.upperRz.orientation = { o: new Vector3(), R: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rzAngle) };
    }

    public getSamplePosition(idx: number = 0): {jpAngles: number[], wp: Vector3, rzAngle: number} {
        const samples = [
            [[0.0,    0.0,       0.0,  0.0], [ 0.0  ,    0.0, 711.9,  0.0]],
            [[-1.674, -1.674, -1.674,  0.0], [ 0.0  ,    0.0, 700.0,  0.0]],
            [[-17.18,  12.50,  33.10,  0.0], [ 200.0,  100.0, 750.0,  0.0]],
            [[38.022, 14.69,   -7.34, 90.0], [-200.0, -100.0, 800.0, 90.0]]
        ]   

        if( idx < 0 || idx >= samples.length ) {
            throw new Error("Invalid sample index");
        }

        const wp = new Vector3(...samples[idx][1].slice(0, 4));
        return {
            jpAngles: samples[idx][0].slice(0,4),
            wp: wp.multiplyScalar(1./1000), // TODO: convert mm to m
            rzAngle: samples[idx][1][4]
        };
    }

    public getNextSamplePosition(): {jpAngles: number[], wp: Vector3, rzAngle: number} {
        this._sampleIdx = (this._sampleIdx + 1) % 4;
        return this.getSamplePosition(this._sampleIdx);
    }

    public getArmJointPositions(): Vector3[] {
        return this.kinModel.getArmJointPositions();
    }

    public getPlatformJointPositions(): Vector3[] {
        return this.kinModel.getPlatformJointPositions();
    }

}

///-----

//     /**
//      * 
//      * @param joint_pos 
//      * @param endeff_pos 
//      * 
//      * @returns translations, --positions and rotations for the six arms (upper and lower)
//      */
//     public arm_translations(joint_pos: number[], endeff_pos: number[]): 
//          { translations: number[][], positions: number[][], rotations: number[][] } {

//         const translations = [[], [], [], [], [], []];
//         const positions = [[], [], [], [], [], []];
//         const rotations = [[], [], [], [], [], []];

//         return { translations, positions, rotations };
//     }

//     public get_arm_translation(){
//         // we need: point a, b, c,
//         // return: the arm rotations?
//     }

//     public get_default_endeff_pos() {
//         const hb = this.DEFAULT_BASE_HEIGHT;
//         const hp = this.DEFAULT_PLTF_OFFSET;
//         const rb = this.DEFAULT_BASE_RADIUS;
//         const rp = this.DEFAULT_PLTF_RADIUS;
//         const lb = this.DEFAULT_UPPARM_LEN;
//         const lp = this.DEFAULT_LOWARM_LEN;
        
//         // Calculate the verticle displacement due to the lower arm, 
//         //  assuming the upper arm is horizontal.
//         let hq = Math.sqrt(lp**2 - (rb - rp + lb)**2);

//         // The verticlly down axis is +y
//         let z = (hb + hp + hq);
//         return new THREE.Vector3(0, 0, z);
//     }

//     /** Return the default origins of the upper arms,
//      *  by calculating the first arm origin, and rotating that around the +y axis 
//      *  by the given motor angles.
//      */
//     public get_default_upparm_origins() {
//         const hb = this.DEFAULT_BASE_HEIGHT;
//         const x0 = this.DEFAULT_BASE_RADIUS;
//         const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));

//         const def_pos = new THREE.Vector3(x0, 0, hb);
//         const def_rot = new THREE.Vector3(0, 0, 1);

//         return rot_angles.map(angle => this.rotate_point(def_pos, def_rot, angle));
//     }

//     public get_default_pltf_joint_pos(){
//         // NOTE: Do not remove this commented section
//         const pvec = this.get_default_endeff_pos();
//         const rp = this.DEFAULT_PLTF_RADIUS;
//         const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));

//         const def_pos = new THREE.Vector3(rp + pvec.x, pvec.y, pvec.z);
//         // const def_posb = new THREE.Vector3(rp + pvec.x, pvec.y - this.DEFAULT_LOWARM_OFFSET, pvec.z);
//         const def_rot = new THREE.Vector3(0, 0, 1);

//         let pos = rot_angles.map(angle => this.rotate_point(def_pos, def_rot, angle));
//         // let posb = rot_angles.map(angle => this.rotate_point(def_posb, def_rot, angle));
//         return pos;        
//     }

//     public get_default_lowarm_pos() {
//         // joints are horizontal at the default position, 
//         const def_posa = new THREE.Vector3(
//                 this.DEFAULT_BASE_RADIUS + this.DEFAULT_UPPARM_LEN,
//                 this.DEFAULT_LOWARM_OFFSET,
//                 this.DEFAULT_BASE_HEIGHT);

//         const def_posb = new THREE.Vector3(
//                     this.DEFAULT_BASE_RADIUS + this.DEFAULT_UPPARM_LEN,
//                     -this.DEFAULT_LOWARM_OFFSET,
//                     this.DEFAULT_BASE_HEIGHT);
//         const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));
//         const def_rot = new THREE.Vector3(0, 0, 1);

//         const ptsa = rot_angles.map(angle => this.rotate_point(def_posa, def_rot, angle));
//         const ptsb = rot_angles.map(angle => this.rotate_point(def_posb, def_rot, angle));

//         return [...ptsa, ...ptsb]
//     }

//     public get_default_joint_pos() {
//         // joints are horizontal at the default position, 
//         const def_pos = new THREE.Vector3(
//                 this.DEFAULT_BASE_RADIUS + this.DEFAULT_UPPARM_LEN,
//                 0,
//                 this.DEFAULT_BASE_HEIGHT);
//         const rot_angles = this.DEFAULT_MOTOR_ANGLES.map(angle => THREE.MathUtils.degToRad(angle));
//         const def_rot = new THREE.Vector3(0, 0, 1);

//         return rot_angles.map(angle => this.rotate_point(def_pos, def_rot, angle));
//     }

//     public get_default_motor_rotations_z() {
//         // TODO: make this work for arbitrary base rotations. probably need to think more about 
//         //  making it work for all other parts too
//         // let rots = this.DEFAULT_BASE_ROT;
//         return this.DEFAULT_MOTOR_ANGLES.map(angle => {
//             return THREE.MathUtils.degToRad(angle)
//         });
//     }

//     public get_default_upparm_rotations() {
//         // TODO: make this work for arbitrary base rotations. probably need to think more about 
//         //  making it work for all other parts too
//         // let rots = this.DEFAULT_BASE_ROT;
//         let rx = this.DEFAULT_UPPARM_ANGLES_X.map(angle => {
//             return THREE.MathUtils.degToRad(angle)
//         });
//         let ry = [0, 0, 0];
//         let rz = this.get_default_motor_rotations_z();

//         return rx.map((_, i) => {
//             // Create individual rotation matrices for each axis
//             const matrixX = new THREE.Matrix4().makeRotationX(rx[i]);
//             const matrixY = new THREE.Matrix4().makeRotationY(ry[i]);
//             const matrixZ = new THREE.Matrix4().makeRotationZ(rz[i]);

//             // Multiply in reverse order for extrinsic rotations (RZ * RY * RX)
//             const finalMatrix = new THREE.Matrix4()
//                 .multiply(matrixZ)
//                 .multiply(matrixY)
//                 .multiply(matrixX);

//             // Extract Euler angles from the final matrix
//             const euler = new THREE.Euler().setFromRotationMatrix(finalMatrix, 'XYZ');
//             return [euler.x, euler.y, euler.z];
//         });
//     }   

//     /** return the Euler rotations that are needed to get the given vector
//      *      by rotating a vector in +x direction.
//       */
//     private get_vec_rotations_x(vectors: THREE.Vector3[], default_xrot=0) {
//         return vectors.map(vec => {
//             // Normalize the vector
//             vec.normalize();
            
//             // Calculate the rotation angles
//             // For XYZ Euler angles to rotate from +x to our vector:
//             // Y rotation (around Y axis) = atan2(z, x)
//             // Z rotation (around Z axis) = -asin(y)
//             const y_rot = Math.atan2(-vec.z, vec.x);
//             const z_rot = Math.asin(vec.y);
//             const x_rot = THREE.MathUtils.degToRad(default_xrot)
            
//             // Return the Euler angles [x, y, z]
//             // X rotation is 0 as we don't need to rotate around X to align with the vector
//             if(default_xrot == 90)
//                 return [x_rot, z_rot, -y_rot];
//             if(default_xrot == -90)
//                 return [x_rot, -z_rot, y_rot];
//             else
//                 return [0, y_rot, z_rot];
//         });
//     }

//     public get_default_lowarm_rotations() {
//         // let oe = this.get_default_lowarm_pos();
//         let oj = this.get_default_pltf_joint_pos()
//         let oe = this.get_default_joint_pos();
//         // Subtract corresponding points (oj[i] - oe[i]) to get the vectors
//         let vec = oj.map((p, i) => p.clone().sub(oe[i])); //.normalize());
//         const rota = this.get_vec_rotations_x(vec, 0);
//         const rotb = this.get_vec_rotations_x(vec, 0);
//         return [rota, rotb]
//     }

//     /**
//      * Rotates a point around an axis by a given angle.
//      * @param point The point to rotate.
//      * @param axis The axis to rotate around.
//      * @param angle The angle to rotate by.
//      * @returns The rotated point.
//      */

///-------