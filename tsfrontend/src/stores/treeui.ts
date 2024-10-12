import type { Controller } from './controller';

export enum NodeType {
    AXIS = 'ax',
    GROUP = 'grp',
    CAMERA = 'cam',
    CONVEYOR = 'conv',
    PART = 'part',
    CONTROLLER = 'controller',
    LIST = 'list',
}

export interface TreeNode {
    key: string;
    label: string;
    type: NodeType;
    children: TreeNode[];
}

const createTreeNode = (key: string, label: string, type: NodeType, children: any[] = []) => ({
    key,
    label,
    type,
    children,
});

// Function to build the tree structure from the Controller object
export const buildTreeFromController = (controller: Controller): TreeNode[] => {
    const tree = [
        createTreeNode('arc0', 'Adeeb Robotics Controller', NodeType.CONTROLLER, [
            createTreeNode('arc0.axs', 'Axes', NodeType.LIST, controller.axes.map((axis, index) => 
                createTreeNode(`arc0.axs.${index}`, `Axis ${index}`, NodeType.AXIS)
            )),
            createTreeNode('arc0.grps', 'Groups', NodeType.LIST, controller.groups.map((group, index) => 
                createTreeNode(`arc0.grps.${index}`, `Group ${index}`, NodeType.GROUP)
            )),
            createTreeNode('arc0.cams', 'Cameras', NodeType.LIST, controller.cameras.map((camera, index) => 
                createTreeNode(`arc0.cams.${index}`, `Camera ${index}`, NodeType.CAMERA)
            )),
            createTreeNode('arc0.conv', 'Conveyors', NodeType.LIST, controller.conveyors.map((conveyor, index) => 
                createTreeNode(`arc0.conv.${index}`, `Conveyor ${index}`, NodeType.CONVEYOR)
            )),
            createTreeNode('arc0.parts', 'Parts', NodeType.LIST, controller.parts.map((part, index) => 
                createTreeNode(`arc0.parts.${index}`, `Part ${index}`, NodeType.PART)
            )),
        ])
    ];
    return tree;
};
