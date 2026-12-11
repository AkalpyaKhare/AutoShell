#include <iostream>
#include <string>
#include <vector>
#include <filesystem>
#include <sstream>
#include <algorithm>

#ifdef __EMSCRIPTEN__
#include <emscripten/bind.h>
#endif
#include <fstream>
#include <sstream>
#include <ctime>
#include <algorithm>

using namespace std;
namespace fs = filesystem;

#ifdef __EMSCRIPTEN__
// Browser-facing command API. Emscripten's virtual filesystem keeps commands
// inside the browser sandbox instead of touching the user's host filesystem.
static vector<string> browserHistory;

string executeBrowserCommand(const string& input) {
    istringstream line(input);
    string command;
    line >> command;
    if (command.empty()) return "";
    browserHistory.push_back(input);

    if (command == "help")
        return "Available commands: help, history, find <filename>, ls, pwd, clear, exit";
    if (command == "pwd") return fs::current_path().string();
    if (command == "clear") return "\x1b[CLEAR]";
    if (command == "exit") return "Terminal session closed.";
    if (command == "history") {
        ostringstream out;
        for (size_t i = 0; i < browserHistory.size(); ++i)
            out << i + 1 << ". " << browserHistory[i] << (i + 1 < browserHistory.size() ? "\n" : "");
        return out.str().empty() ? "No command history." : out.str();
    }
    if (command == "ls") {
        ostringstream out;
        for (const auto& item : fs::directory_iterator(fs::current_path()))
            out << item.path().filename().string() << (item.is_directory() ? "/" : "") << "\n";
        string result = out.str();
        if (!result.empty()) result.pop_back();
        return result.empty() ? "Directory is empty." : result;
    }
    if (command == "find") {
        string name;
        getline(line >> ws, name);
        if (name.empty()) return "Usage: find <filename>";
        ostringstream out;
        for (const auto& item : fs::recursive_directory_iterator(fs::current_path()))
            if (item.is_regular_file() && item.path().filename() == name)
                out << "Found: " << item.path().string() << "\n";
        string result = out.str();
        if (!result.empty()) { result.pop_back(); return result; }
        return "File not found.";
    }
    return "Command not found: " + command + "\nType 'help' to see available commands.";
}

void resetBrowserSession() {
    browserHistory.clear();
    fs::create_directories("/home/user");
    fs::current_path("/home/user");
}

EMSCRIPTEN_BINDINGS(autoshell) {
    emscripten::function("executeCommand", &executeBrowserCommand);
    emscripten::function("resetSession", &resetBrowserSession);
}
#endif

// Show available commands
void showHelp() {
    cout << "\nAvailable Commands:\n";
    cout << "help              - Show commands\n";
    cout << "history           - Show command history\n";
    cout << "find <filename>   - Search for a file\n";
    cout << "ls                - Show files in current folder\n";
    cout << "pwd               - Show current folder\n";
    cout << "cd <path>         - Change directory\n";
    cout << "mkdir <name>      - Create a directory\n";
    cout << "touch <file>      - Create a file\n";
    cout << "cat <file>        - Read a file\n";
    cout << "rm <path>         - Delete a file or empty directory\n";
    cout << "rm -r <path>      - Delete a directory recursively\n";
    cout << "tree [path]       - Display a directory tree\n";
    cout << "echo <text>       - Print text\n";
    cout << "whoami            - Show current user\n";
    cout << "date              - Show current date\n";
    cout << "clear             - Clear screen\n";
    cout << "exit              - Exit AutoShell\n";
}

vector<string> tokenize(const string& input) {
    vector<string> tokens;
    istringstream stream(input);
    string token;
    while (stream >> token)
        tokens.push_back(token);
    return tokens;
}

string joinTokens(const vector<string>& tokens, size_t start) {
    ostringstream result;
    for (size_t i = start; i < tokens.size(); ++i) {
        if (i > start) result << ' ';
        result << tokens[i];
    }
    return result.str();
}

void printTree(const fs::path& path, const string& prefix = "") {
    vector<fs::directory_entry> entries;
    try {
        for (const auto& entry : fs::directory_iterator(path))
            entries.push_back(entry);
    } catch (const fs::filesystem_error&) {
        cout << "Invalid directory.\n";
        return;
    }

    sort(entries.begin(), entries.end(), [](const fs::directory_entry& a, const fs::directory_entry& b) {
        return a.path().filename().string() < b.path().filename().string();
    });

    for (size_t i = 0; i < entries.size(); ++i) {
        const bool last = i + 1 == entries.size();
        cout << prefix << (last ? "└── " : "├── ")
             << entries[i].path().filename().string();
        if (entries[i].is_directory())
            cout << '/';
        cout << '\n';
        if (entries[i].is_directory())
            printTree(entries[i].path(), prefix + (last ? "    " : "│   "));
    }
}

// Show command history
void showHistory(vector<string> history) {

    if (history.empty()) {
        cout << "No command history.\n";
        return;
    }

    for (int i = 0; i < history.size(); i++) {
        cout << i + 1 << ". " << history[i] << endl;
    }
}

// Show current directory
void showCurrentDirectory() {
    cout << "Current directory: "
         << fs::current_path() << endl;
}

// Show files and folders
void listFiles() {

    cout << "\nFiles and folders:\n";

    for (const auto& item : fs::directory_iterator(fs::current_path())) {

        cout << item.path().filename().string();

        if (item.is_directory())
            cout << " [Folder]";

        cout << endl;
    }
}

// Search for a file
void findFile(string filename) {

    bool found = false;

    cout << "Searching for " << filename << "...\n";

    for (const auto& item :
         fs::recursive_directory_iterator(fs::current_path())) {

        if (item.is_regular_file() &&
            item.path().filename() == filename) {

            cout << "Found: " << item.path() << endl;
            found = true;
        }
    }

    if (!found)
        cout << "File not found.\n";
}

#ifndef __EMSCRIPTEN__
int main() {

    string command;
    vector<string> history;

    cout << "=================================\n";
    cout << "          AutoShell\n";
    cout << "=================================\n";

    cout << "Type 'help' to see available commands.\n\n";

    while (true) {

        cout << "autoshell> ";
        getline(cin, command);
        vector<string> args = tokenize(command);

        // Save command to history
        if (command != "")
            history.push_back(command);

        // Exit
        if (command == "exit") {
            cout << "Goodbye!\n";
            break;
        }

        // Help
        else if (command == "help") {
            showHelp();
        }

        // History
        else if (command == "history") {
            showHistory(history);
        }

        // Current directory
        else if (command == "pwd") {
            showCurrentDirectory();
        }

        // List files
        else if (command == "ls") {
            listFiles();
        }

        // Change directory
        else if (!command.rfind("cd ", 0) && args.size() >= 2) {
            fs::path target = fs::absolute(args[1]);
            error_code ec;
            if (!fs::exists(target, ec) || !fs::is_directory(target, ec))
                cout << "Directory not found.\n";
            else
                fs::current_path(target, ec);
        }

        // Create directory
        else if (!command.rfind("mkdir ", 0) && args.size() >= 2) {
            error_code ec;
            if (fs::create_directory(args[1], ec))
                cout << "Directory created: " << args[1] << '\n';
            else
                cout << "Could not create directory.\n";
        }

        // Create file
        else if (!command.rfind("touch ", 0) && args.size() >= 2) {
            ofstream file(args[1], ios::app);
            cout << (file ? "File created: " + args[1] + "\n" : "Could not create file.\n");
        }

        // Read file
        else if (!command.rfind("cat ", 0) && args.size() >= 2) {
            ifstream file(args[1]);
            if (!file)
                cout << "File not found.\n";
            else
                cout << file.rdbuf();
        }

        // Remove file or directory
        else if (!command.rfind("rm ", 0) && args.size() >= 2) {
            error_code ec;
            bool recursive = args[1] == "-r";
            fs::path target = fs::path(recursive && args.size() >= 3 ? args[2] : args[1]);

            if (!fs::exists(target, ec))
                cout << "File or directory not found.\n";
            else if (recursive)
                cout << (fs::remove_all(target, ec) ? "Deleted: " : "Could not delete: ") << target << '\n';
            else
                cout << (fs::remove(target, ec) ? "Deleted: " : "Could not delete: ") << target << '\n';
        }

        // Directory tree
        else if (command == "tree" || !command.rfind("tree ", 0)) {
            fs::path target = args.size() >= 2 ? fs::path(args[1]) : fs::current_path();
            cout << target.string() << '\n';
            printTree(target);
        }

        // Echo
        else if (!command.rfind("echo ", 0)) {
            cout << joinTokens(args, 1) << '\n';
        }

        // Current user
        else if (command == "whoami") {
            cout << "user\n";
        }

        // Current date
        else if (command == "date") {
            time_t now = time(nullptr);
            cout << ctime(&now);
        }

        // Clear screen
        else if (command == "clear") {

#ifdef _WIN32
            system("cls");
#else
            system("clear");
#endif

        }

        // Find file
        else if (command.rfind("find ", 0) == 0) {

            string filename = command.substr(5);

            if (filename.empty()) {
                cout << "Please enter a filename.\n";
            }
            else {
                findFile(filename);
            }
        }

        // Empty command
        else if (command.empty()) {
            continue;
        }

        // Unknown command
        else {
            cout << "Unknown command: " << command << endl;
            cout << "Type 'help' for available commands.\n";
        }
    }

    return 0;
}
#endif
