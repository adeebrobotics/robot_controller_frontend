# Delta Robot 3D model Documentation

## Overview

![Sample full robot](./images/arc_full.png)

## Model Parts

1. [Upper Plate](#upper-plate)
2. [Lower Plate](#lower-plate)
3. [Upper Arm](#upper-arm)
4. [Lower Arm](#lower-arm)

Upper plate part contains the upper plate, motor mounts, gearboxes, and motors. Its coordinate frame center is located at the center of the upper plate. Its positive z direction is orthogonal to the plate and positive towards the motors

![Upper plate assembly](./images/upper_plate.png)

The upper arm is an assembly and contains the upper arm part and two male ball joints. It has its positive z axis along the joint axis of rotation, while its x axis extends outwards along the upper arm away from the upper plate.

---
![Upper arm assembly - view 1](./images/upper_arm_1.png)

The upper arm x axis runs along the center of the arm as shown below:


![Upper arm assembly - view 2](./images/upper_arm_2.png)

Each delta robot contains 3 of the upper arm assemblies

---

The lower rod is an assembly and contains three parts, 2 female ball joints and a single carbon fiber rod, its z axis is orthogonal to the female ball joint flat surface, and its x axis is along the rod direction. Its origin is at the center of the female ball joint

![Lower rod assembly - view 1](./images/lower_rod_1.png)
![Lower rod assembly - view 2](./images/lower_rod_2.png)

Each delta robot contains 6 of the lower rod assemblies, i.e. 3 pairs, each two pairs for a given upper arm have their x axis parallel all the time and have a fixed distance between their coordinate frame centers of 123 mm (todo need to double check this!)

---

The lower plate is an assembly and contains the lower plate along with 6 male ball joints and an end effector. Its coordinate frame is at the center of the lower plate, with the z axis being orthogonal to the lower plate and pointing downwards just as with the upper plate.

![Lower plate assembly](./images/lower_plate.png)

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






