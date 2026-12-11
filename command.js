
import {
    currentDirectory,
    resolvePath,
    listDirectory,
    changeDirectory,
    makeDirectory,
    createFile,
    readFile,
    removePath,
    searchFile,
    getTree
} from "./filesystem.js";

// Parse commands with support for quoted arguments
function tokenize(input) {
    const tokens = [];
    const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;

    let match;

    while ((match = regex.exec(input)) !== null) {
        tokens.push(match[1] ?? match[2] ?? match[3]);
    }

    return tokens;
}

// Main command processor
export function executeCommand(input, history) {
    const args = tokenize(input.trim());

    if (args.length === 0) return "";

    const command = args[0];
    const parameters = args.slice(1);

    switch (command) {

        // HELP
        case "help":
            return `
AVAILABLE COMMANDS

  help              Show available commands
  ls                List files and folders
  pwd               Show current directory
  cd <path>         Change directory
  mkdir <name>      Create a directory
  touch <name>      Create a file
  cat <file>        Read a file
  cpp <file.cpp>    Inspect C++ source
  rm <file>         Delete a file
  rm -r <folder>    Delete a directory
  find <filename>   Search for a file
  tree              Display directory structure
  echo <text>       Print text
  whoami            Display current user
  date              Display current date
  history           Show command history
  clear             Clear terminal
  exit              Close the terminal session

TIP: Use quotes for names containing spaces.
`;

        // LS
        case "ls": {
            const result = listDirectory(parameters[0] || ".");

            if (!result.success) return "ERROR: " + result.message;

            if (result.items.length === 0) return "Directory is empty.";

            return result.items.map(item =>
                item.name + (item.type === "dir" ? "/" : "")
            ).join("\n");
        }

        // PWD
        case "pwd":
            return currentDirectory;

        // CD
        case "cd": {
            const path = parameters[0] || "~";
            const result = changeDirectory(path);

            return result.success
                ? "Directory changed to " + currentDirectory
                : "ERROR: " + result.message;
        }

        // MKDIR
        case "mkdir": {
            if (!parameters[0]) return "Usage: mkdir <directory>";

            const result = makeDirectory(parameters[0]);

            return result.success
                ? "Directory created: " + parameters[0]
                : "ERROR: " + result.message;
        }

        // TOUCH
        case "touch": {
            if (!parameters[0]) return "Usage: touch <filename>";

            const result = createFile(parameters[0]);

            return result.success
                ? "File created: " + parameters[0]
                : "ERROR: " + result.message;
        }

        // CAT
        case "cat": {
            if (!parameters[0]) return "Usage: cat <filename>";

            const result = readFile(parameters[0]);

            return result.success
                ? (result.content || "(Empty file)")
                : "ERROR: " + result.message;
        }

        // C++
        case "cpp": {
            if (!parameters[0]) return "Usage: cpp <file.cpp>";

            const result = readFile(parameters[0]);

            if (!result.success) return "ERROR: " + result.message;
            if (!parameters[0].toLowerCase().endsWith(".cpp")) {
                return "ERROR: " + parameters[0] + " is not a C++ source file.";
            }

            return `C++ source: ${parameters[0]}

${result.content || "(Empty file)"}

Host compile command: g++ ${parameters[0]} -o autoshell`;
        }

        // RM
        case "rm": {
            let recursive = false;
            let path;

            if (parameters[0] === "-r") {
                recursive = true;
                path = parameters[1];
            } else {
                path = parameters[0];
            }

            if (!path) {
                return "Usage: rm <file> OR rm -r <directory>";
            }

            const result = removePath(path, recursive);

            return result.success
                ? "Deleted: " + path
                : "ERROR: " + result.message;
        }

        // FIND
        case "find": {
            if (!parameters[0]) return "Usage: find <filename>";

            const results = searchFile(parameters[0]);

            return results.length
                ? results.join("\n")
                : "File not found.";
        }

        // TREE
        case "tree": {
            const result = getTree(parameters[0] || ".");

            return result || "ERROR: Invalid directory.";
        }

        // ECHO
        case "echo":
            return parameters.join(" ");

        // WHOAMI
        case "whoami":
            return "user";

        // DATE
        case "date":
            return new Date().toString();

        // HISTORY
        case "history":
            return history.length
                ? history.map((item, index) =>
                    `${index + 1}  ${item}`
                ).join("\n")
                : "No command history.";

        // CLEAR
        case "clear":
            return { clear: true };

        // EXIT
        case "exit":
            return "Terminal session closed. Refresh the page to restart.";

        // UNKNOWN COMMAND
        default:
            return `Command not found: ${command}\nType 'help' to see available commands.`;
    }
}
