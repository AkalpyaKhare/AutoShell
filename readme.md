
# AutoShell

AutoShell is a browser terminal with a C++ command runtime compiled to WebAssembly. The JavaScript simulator remains available as a fallback when the generated module is absent.

## Features

- Interactive terminal interface
- Virtual filesystem
- Command execution
- Command history
- File explorer
- Light and dark themes
- Directory navigation
- File and folder management

## Technologies

- HTML5
- CSS3
- JavaScript ES6 Modules
- C++17
- WebAssembly via Emscripten

## Available Commands

| Command | Description |
|---------|-------------|
| help | Display commands |
| ls | List files |
| pwd | Current directory |
| cd | Change directory |
| mkdir | Create folder |
| touch | Create file |
| cat | Read file |
| cpp <file.cpp> | Inspect C++ source |
| rm | Delete file |
| find | Search for file |
| tree | Display directory tree |
| echo | Print text |
| whoami | Current user |
| date | Display date |
| history | Command history |
| clear | Clear terminal |
| exit | Close session |

## Installation

1. Clone the repository.
2. Open the project folder.
3. Install and activate the Emscripten SDK, then run `./build-wasm.sh` to generate the browser runtime.
4. Start a local development server.
5. Open the provided localhost address in your browser.

## Project Type

Browser application with a WebAssembly C++ command runtime.

The filesystem is simulated using JavaScript objects.
It does not execute actual operating system commands.

The WebAssembly runtime uses its own sandboxed filesystem and does not execute host operating system commands. The File Explorer currently displays the JavaScript virtual filesystem.
