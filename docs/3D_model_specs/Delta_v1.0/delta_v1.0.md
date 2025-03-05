# Delta Robot 3D model Documentation

Version: 1.2.0 <br />
Last Updated: 2025-02-24

## Overview

![Sample full robot](./images/arc_full.png)

## Model Parts

1. [Upper Plate](#upper-plate)
2. [Upper Arm](#upper-arm)
3. [Lower Arm](#lower-arm)
4. [Lower Plate](#lower-plate) 
5. [Upper Rz](#Upper-Rz)
6. [Lower Rz](#Lower-Rz)

### 1. Upper Plate

The upper plate assembly consists of the upper plate, three main motor mounts, four gearboxes, four motors, the telescope motor mount, and the upper yoke of the upper U-joint. The coordinate frame's center is located at the middle of the upper plate, with the positive z-axis perpendicular to the plate and oriented downwards.

![Upper plate assembly](./images/upper_plate.png)

### 2. Upper Arm

The upper arm assembly consists of the upper arm component and two male ball joints. Its positive z-axis aligns with the joint’s axis of rotation, while the x-axis extends outward along the upper arm, away from the upper plate.

![Upper arm assembly - view 1](./images/upper_arm_1.png)

The upper arm x-axis runs along the center of the arm as shown below:


![Upper arm assembly - view 2](./images/upper_arm_2.png)

Each delta robot contains 3 of the upper arm assemblies

### 3. Lower Rod

The lower rod assembly consists of three components: two female ball joints and a single carbon fiber rod. The z-axis is perpendicular to the flat surface of the female ball joint, while the x-axis aligns with the rod’s direction. The origin is located at the center of the female ball joint.

![Lower rod assembly - view 1](./images/lower_rod_1.png)
![Lower rod assembly - view 2](./images/lower_rod_2.png)

Each delta robot contains six lower rod assemblies, arranged in three pairs. Each upper arm is connected to a pair of lower rod assemblies, whose x-axes remain parallel at all times and maintain a fixed distance of 123.08 mm between their coordinate frame centers.

### 4. Lower Plate

The lower plate assembly consists of the lower plate, six male ball joints, the lower yoke of the lower U-joint, the triangular flange, and the end effector subassembly, which houses the vacuum suction apparatus. Its coordinate frame is located at the center of the vacuum suction cup, with the z-axis perpendicular to the lower plate and pointing downward, consistent with the orientation of the upper plate.

![Lower plate assembly](./images/lower_plate.png)

### 5. Upper Rz

The Rz assembly consists of two subassemblies: upper_rz and lower_rz.

The upper_rz subassembly consists of the telescope guide bottom, two outer rods, telescope fixture top, bottom yoke of the top U-joint, large and small pins of the U-joint, and the cube where the origin is located. The z-axis runs along the rods and is oriented downward, while the x-axis aligns with the length of the telescope fixture top.

![Upper Rz assembly - view 1](./images/upper_rz_1.png)
![Upper Rz assembly - view 2](./images/upper_rz_2.png)

### 6. Lower Rz

The lower_rz subassembly includes the telescope guide top, inner rod, top yoke of the bottom U-joint, large and small pins of the U-joint, and the cube where the coordinate frame center is located. The z-axis runs along the inner rod and is oriented downward, while the x-axis aligns with the length of the telescope guide top.

![Lower Rz assembly - view 1](./images/Lower_rz_1.png)
![Lower Rz assembly - view 2](./images/Lower_rz_2.png)

---

## Kinematic Parameters

![Skeleton origins](./images/skeleton_origins.png)

The following parameters are defined in the config file:

| Parameter | Value | Unit | Description |
|-----------|-------|------|-------------|
| base_radius | 255.0 | mm | Upper plate radius from center to motors |
| base_offset | 60.0 | mm | Offset from upper plate to motors along z |
| upper_arm_length | 415.0 | mm | Length of the upper arm |
| lower_arm_length | 808.0 | mm | Length of the lower arm |
| platform_offset | 69.5 | mm | Offset from lower plate to end effector along z |
| platform_radius | 76.0 | mm | Lower plate radius |
| motor_angles | [0, 120, 240] | deg | Angular positions of the motors |


## Model Construction

| Part Name | Part Type | Default Position/Rotation | Dimensions |
|-----------|-----------|---------------------------|------------|
| upper plate | upper_plate | 0, 0, 0 |  |
| upper arm 1 |  upper_arm | 0, 0, 0 |  |
| upper arm 2 |  upper_arm | 0, 0, 0 |  |
| upper arm 3 |  upper_arm | 0, 0, 0 |  |
| lower arm 1 |  lower_arm | 0, 0, 0 |  |
| lower arm 2 |  lower_arm | 0, 0, 0 |  |
| lower arm 3 |  lower_arm | 0, 0, 0 |  |
| lower_plate | lower_plate | 0, 0, 0 |  |






