import { ref } from 'vue';
import { defineStore } from 'pinia'; // Import defineStore from Pinia
import { NodeType, type TreeNode } from './treeui'; // Import the tree data from treeui
import type { Controller } from './controller';
import { buildTreeFromController } from './treeui';

export const useTreeStore = defineStore('tree', () => {
    // State to hold the tree data
    const tree = ref<TreeNode[]>([]);
    const expandedKeys = ref<string[]>([]);
    const selectedKey = ref<string | null>(null);

    const init = (treeData: Controller) => {
        tree.value = buildTreeFromController(treeData);
        expandedKeys.value = [tree.value[0].key];
    }

    // Getter to access the tree data
    const getTree = () => tree.value;

    // Optionally, you can add actions to modify the tree if needed
    const addNode = (nodeType: NodeType, parentKey: string, newNode: any) => {
        const findNode = (nodes: any[]): any => {
            for (const node of nodes) {
                if (node.key === parentKey) {
                    node.children.push(newNode);
                    return true;
                }
                if (node.children.length > 0) {
                    const found = findNode(node.children);
                    if (found) return true;
                }
            }
            return false;
        };

        findNode(tree.value);
    };

    const selectNode = (node: TreeNode) => {
        selectedKey.value = node.key;
    };

    return {
        tree,
        selectedKey,
        expandedKeys,
        getTree,
        addNode,
        selectNode,
        init,
    };
});

