
// ===============================
// AUTOSHELL VIRTUAL FILESYSTEM
// ===============================

const createInitialFileSystem = () => ({
    type: "dir",
    children: {
        home: {
            type: "dir",
            children: {
                user: {
                    type: "dir",
                    children: {
                        "welcome.txt": {
                            type: "file",
                            content: "Welcome to AutoShell!\nYour virtual filesystem is ready."
                        },
                        projects: {
                            type: "dir",
                            children: {
                                "autoshell.cpp": {
                                    type: "file",
                                    content: "// AutoShell C++ project\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Hello AutoShell\";\n    return 0;\n}"
                                },
                                "README.txt": {
                                    type: "file",
                                    content: "AutoShell is a terminal simulator built with HTML, CSS and JavaScript."
                                }
                            }
                        },
                        documents: {
                            type: "dir",
                            children: {}
                        },
                        downloads: {
                            type: "dir",
                            children: {}
                        }
                    }
                }
            }
        },
        etc: {
            type: "dir",
            children: {
                "config.txt": {
                    type: "file",
                    content: "AutoShell configuration file."
                }
            }
        },
        tmp: {
            type: "dir",
            children: {}
        }
    }
});

let root = createInitialFileSystem();

export let currentDirectory = "/home/user";

// Reset filesystem
export function resetFileSystem() {
    root = createInitialFileSystem();
    currentDirectory = "/home/user";
}

// Get absolute path
export function resolvePath(path) {
    if (!path || path === "~") {
        return "/home/user";
    }

    let fullPath = path.startsWith("/")
        ? path
        : currentDirectory + "/" + path;

    const parts = [];

    for (const part of fullPath.split("/")) {
        if (!part || part === ".") continue;

        if (part === "..") {
            parts.pop();
        } else {
            parts.push(part);
        }
    }

    return "/" + parts.join("/");
}

// Get node from path
export function getNode(path) {
    const absolutePath = resolvePath(path);

    if (absolutePath === "/") return root;

    let current = root;

    for (const part of absolutePath.split("/").filter(Boolean)) {
        if (
            current.type !== "dir" ||
            !current.children[part]
        ) {
            return null;
        }

        current = current.children[part];
    }

    return current;
}

// Get parent directory
function getParent(path) {
    const absolutePath = resolvePath(path);

    if (absolutePath === "/") return null;

    const parts = absolutePath.split("/").filter(Boolean);
    const name = parts.pop();

    const parentPath = "/" + parts.join("/");

    const parent = getNode(parentPath);

    return {
        parent,
        name
    };
}

// Change directory
export function changeDirectory(path) {
    const target = getNode(path);

    if (!target) {
        return { success: false, message: "Directory not found." };
    }

    if (target.type !== "dir") {
        return { success: false, message: "Not a directory." };
    }

    currentDirectory = resolvePath(path);

    return { success: true };
}

// List directory contents
export function listDirectory(path = ".") {
    const target = getNode(path);

    if (!target) {
        return { success: false, message: "Path not found." };
    }

    if (target.type !== "dir") {
        return { success: false, message: "Not a directory." };
    }

    return {
        success: true,
        items: Object.entries(target.children).map(([name, node]) => ({
            name,
            type: node.type
        }))
    };
}

// Create directory
export function makeDirectory(path) {
    const result = getParent(path);

    if (!result || !result.parent) {
        return { success: false, message: "Invalid directory path." };
    }

    if (result.parent.type !== "dir") {
        return { success: false, message: "Parent is not a directory." };
    }

    if (result.parent.children[result.name]) {
        return { success: false, message: "File or directory already exists." };
    }

    result.parent.children[result.name] = {
        type: "dir",
        children: {}
    };

    return { success: true };
}

// Create file
export function createFile(path) {
    const result = getParent(path);

    if (!result || !result.parent) {
        return { success: false, message: "Invalid file path." };
    }

    if (result.parent.type !== "dir") {
        return { success: false, message: "Parent is not a directory." };
    }

    if (result.parent.children[result.name]) {
        return { success: false, message: "File already exists." };
    }

    result.parent.children[result.name] = {
        type: "file",
        content: ""
    };

    return { success: true };
}

// Read file
export function readFile(path) {
    const target = getNode(path);

    if (!target) {
        return { success: false, message: "File not found." };
    }

    if (target.type !== "file") {
        return { success: false, message: "Cannot read a directory." };
    }

    return {
        success: true,
        content: target.content
    };
}

// Delete file or directory
export function removePath(path, recursive = false) {
    const result = getParent(path);

    if (!result || !result.parent) {
        return { success: false, message: "Invalid path." };
    }

    const target = result.parent.children[result.name];

    if (!target) {
        return { success: false, message: "File or directory not found." };
    }

    if (target.type === "dir" &&
        Object.keys(target.children).length > 0 &&
        !recursive) {
        return {
            success: false,
            message: "Directory is not empty. Use rm -r."
        };
    }

    delete result.parent.children[result.name];

    return { success: true };
}

// Search for a file recursively
export function searchFile(filename) {
    const results = [];

    function search(node, path) {
        if (node.type !== "dir") return;

        for (const [name, child] of Object.entries(node.children)) {
            const childPath = path === "/"
                ? "/" + name
                : path + "/" + name;

            if (child.type === "file" && name === filename) {
                results.push(childPath);
            }

            if (child.type === "dir") {
                search(child, childPath);
            }
        }
    }

    search(root, "/");

    return results;
}

// Display directory tree
export function getTree(path = ".") {
    const target = getNode(path);

    if (!target || target.type !== "dir") {
        return null;
    }

    const lines = [resolvePath(path)];

    function buildTree(node, prefix) {
        const entries = Object.entries(node.children);

        entries.forEach(([name, child], index) => {
            const last = index === entries.length - 1;

            lines.push(
                prefix + (last ? "└── " : "├── ") + name +
                (child.type === "dir" ? "/" : "")
            );

            if (child.type === "dir") {
                buildTree(
                    child,
                    prefix + (last ? "    " : "│   ")
                );
            }
        });
    }

    buildTree(target, "");

    return lines.join("\n");
}

// Get current directory name
export function getDirectoryName() {
    if (currentDirectory === "/") return "/";

    return currentDirectory.split("/").pop();
}
