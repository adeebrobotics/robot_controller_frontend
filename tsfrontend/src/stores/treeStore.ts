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

    const findNodeByKey = (key: string): TreeNode | null => {
        function _find_iter(n: TreeNode, k: string): TreeNode | null {
            if (n.key === k) return n;
            for (const ch of n.children) {
                const result = _find_iter(ch, k);
                if (result) return result;
            }
            return null;
        }
        return _find_iter(tree.value[0], key);
    };

    const selectNode = (node: TreeNode) => {
        selectedKey.value = node.key;
    };

    const getSelectedNode = () => selectedKey.value ? findNodeByKey(selectedKey.value) : null;

    const getSelectedNodeCopy = () => selectedKey.value ? JSON.parse(JSON.stringify(getSelectedNode())) : null;

    return {
        tree,
        selectedKey,
        expandedKeys,
        init,
        getTree,
        addNode,
        findNodeByKey,
        selectNode,
        getSelectedNode,
        getSelectedNodeCopy,
    };
});

