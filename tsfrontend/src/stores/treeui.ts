import type { ConfigType, Controller } from './controller';

export const ROOT_KEY = 'arc0';

export enum NodeType {
    ETHERCAT = 'ecat',
    AXIS = 'ax',
    GROUP = 'grp',
    CAMERA = 'cam',
    CONVEYOR = 'conv',
    PART = 'part',
    LIST = 'list',
    CONTROLLER = 'arc',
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
        createTreeNode(ROOT_KEY, 'Adeeb Robotics Controller', NodeType.CONTROLLER, [
            // TODO: what does ethercat section look like?
            // 1. Does ethernet goes inside?
            // 2. Do we have stuff that also has chuldern in this section?
            // Implement properly!
            createTreeNode(`${ROOT_KEY}.ecat`, 'Ethercat', NodeType.ETHERCAT, []), 
            createTreeNode(`${ROOT_KEY}.axs`, 'Axes', NodeType.LIST, controller.axes.map((axis, index) => 
                createTreeNode(`${ROOT_KEY}.axs.${index}`, `Axis ${index}`, NodeType.AXIS)
            )),
            createTreeNode(`${ROOT_KEY}.grps`, 'Groups', NodeType.LIST, controller.groups.map((group, index) => 
                createTreeNode(`${ROOT_KEY}.grps.${index}`, `Group ${index}`, NodeType.GROUP)
            )),
            createTreeNode(`${ROOT_KEY}.cams`, 'Cameras', NodeType.LIST, controller.cameras.map((camera, index) => 
                createTreeNode(`${ROOT_KEY}.cams.${index}`, `Camera ${index}`, NodeType.CAMERA)
            )),
            createTreeNode(`${ROOT_KEY}.convs`, 'Conveyors', NodeType.LIST, controller.conveyors.map((conveyor, index) => 
                createTreeNode(`${ROOT_KEY}.convs.${index}`, `Conveyor ${index}`, NodeType.CONVEYOR)
            )),
            createTreeNode(`${ROOT_KEY}.parts`, 'Parts', NodeType.LIST, controller.parts.map((part, index) => 
                createTreeNode(`${ROOT_KEY}.parts.${index}`, `Part ${index}`, NodeType.PART)
            )),
        ])
    ];
    return tree;
};

export const nodeTypeToConfigSection = (nodeType: string): string => {
    // TODO: WARN Hacky.... :/
    if(nodeType == 'axs') return 'axes';
    if(nodeType == 'grps') return 'groups';
    if(nodeType == 'cams') return 'cameras';
    if(nodeType == 'convs') return 'conveyors';
    if(nodeType == 'parts') return 'parts';
    if(nodeType == 'ecat') return 'ethercat';
    if(nodeType == 'eth') return 'ethernet';
    else return nodeType;
}


export const findConfigFromKey = (key: string, controller: Controller): ConfigType | null => {
function _find_next_child(secs_list: string[], parent: any | Controller): ConfigType | null {
        // Check if parent is null or undefined
        if (!parent) { return null; }

        const this_sec = secs_list[0];
        let next_parent: any = null;

        // Check if parent is of type LIST
        if (Array.isArray(parent)) {
            const idx = parseInt(this_sec);
            if (!isNaN(idx) && idx < parent.length) {
                next_parent = parent[idx];
            }
            else { console.log('The object is an array, index expected at this part of the key'); return null; }
        } else {
            // Check if this_sec exists in parent
            const cfgsec = nodeTypeToConfigSection(this_sec)
            if ( cfgsec in parent) {
                next_parent = parent[cfgsec];
            }
        }

        const next_secs = secs_list.slice(1);

        // Recursively find the next child
        if (next_secs.length > 0) {
            return _find_next_child(next_secs, next_parent);
        } else {
            return next_parent;
        }
    }

    // Check if the key is the ROOT_KEY
    if (key === ROOT_KEY) return controller;

    // Split the key and remove the first element (ROOT_KEY)
    console.log('key', key, 'type:', typeof key);
    const secs = key.split('.');
    return _find_next_child(secs.slice(1), controller);
}
