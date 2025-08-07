# Adeeb Robot Controller - Tauri Backend

This directory contains the Tauri backend for the Adeeb Robot Controller application. Tauri is a framework that allows us to build lightweight, secure desktop applications by combining a Rust backend with a web frontend (Svelte in our case).

## What Tauri Does

Tauri compiles our Svelte web application into a native desktop executable by:

1. **Bundling the Web Frontend**: Packages the Svelte application (built from `../src/`) into static files
2. **Creating a Native Shell**: Uses Rust to create a native application window that hosts the web content
3. **Providing System APIs**: Exposes secure, controlled access to system functionality through Rust APIs
4. **Cross-Platform Compilation**: Generates platform-specific executables for Windows, macOS, and Linux

### Architecture

- **Frontend**: Svelte 5 application with TypeScript (located in `../src/`)
- **Backend**: Rust application using Tauri framework
- **Communication**: HTTP requests to external robot controller API (configured for `http://127.0.0.1:5000/*`)
- **Bundle**: Single executable file containing both frontend and backend

## Prerequisites

### System Requirements

#### Rust (Required)
```bash
# Install Rust via rustup
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# Verify installation
rustc --version
cargo --version
```

#### Node.js & pnpm (Required)
```bash
# Install Node.js (v18 or higher recommended)
# Then install pnpm globally
npm install -g pnpm

# Verify installation
node --version
pnpm --version
```

#### Platform-Specific Dependencies

##### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.0-dev \
    build-essential \
    curl \
    wget \
    file \
    libssl-dev \
    libgtk-3-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev
```

##### Linux (Fedora/RHEL/CentOS)
```bash
sudo dnf install webkit2gtk4.0-devel \
    openssl-devel \
    curl \
    wget \
    file \
    libappindicator-gtk3-devel \
    librsvg2-devel
sudo dnf group install "C Development Tools and Libraries"
```

##### macOS
```bash
# Install Xcode Command Line Tools
xcode-select --install

# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

##### Windows
```bash
# Install Microsoft Visual Studio Build Tools or Visual Studio
# Install WebView2 (usually pre-installed on Windows 11)
```

## Building the Application

### Development Build

From the project root (`../`):

```bash
# Install dependencies
pnpm install

# Start development server (frontend + tauri dev)
pnpm tauri dev
```

This will:
1. Start the Svelte dev server on `http://127.0.0.1:5173`
2. Compile and run the Tauri application
3. Enable hot reload for both frontend and backend changes

### Production Build

From the project root (`../`):

```bash
# Build frontend assets
pnpm build

# Build Tauri application
pnpm tauri build
```

The built executable will be available in:
- Linux: `src-tauri/target/release/app`
- macOS: `src-tauri/target/release/bundle/macos/Adeeb Robot Controller.app`
- Windows: `src-tauri/target/release/app.exe`

## Platform-Specific Compilation

### Cross-Platform Targets

Tauri supports building for multiple platforms. Add target architectures:

```bash
# Add target platforms
rustup target add x86_64-pc-windows-gnu     # Windows
rustup target add x86_64-apple-darwin       # macOS Intel
rustup target add aarch64-apple-darwin      # macOS Apple Silicon
rustup target add x86_64-unknown-linux-gnu  # Linux x64
rustup target add aarch64-unknown-linux-gnu # Linux ARM64
```

### Build for Specific Targets

```bash
# Build for Windows (from Linux/macOS)
pnpm tauri build --target x86_64-pc-windows-gnu

# Build for macOS (from Linux - requires additional setup)
pnpm tauri build --target x86_64-apple-darwin

# Build for Linux ARM64
pnpm tauri build --target aarch64-unknown-linux-gnu
```

**Note**: Cross-compilation to macOS from other platforms requires additional setup and may need macOS-specific dependencies.

### Bundle Types

Configure bundle types in `tauri.conf.json`:

```json
{
  "tauri": {
    "bundle": {
      "targets": "all", // or specify: ["deb", "appimage", "msi", "app", "dmg"]
    }
  }
}
```

Available bundle types:
- **Linux**: `deb`, `appimage`, `rpm`
- **macOS**: `app`, `dmg`
- **Windows**: `msi`, `exe`

## Distribution

### Linux

```bash
# Create .deb package
pnpm tauri build --target x86_64-unknown-linux-gnu

# Generated files:
# - src-tauri/target/release/bundle/deb/adeeb-robot-controller_0.1.0_amd64.deb
# - src-tauri/target/release/bundle/appimage/adeeb-robot-controller_0.1.0_amd64.AppImage
```

### macOS

```bash
# Create .app and .dmg
pnpm tauri build --target x86_64-apple-darwin

# Generated files:
# - src-tauri/target/release/bundle/macos/Adeeb Robot Controller.app
# - src-tauri/target/release/bundle/dmg/Adeeb Robot Controller_0.1.0_x64.dmg
```

### Windows

```bash
# Create .msi installer
pnpm tauri build --target x86_64-pc-windows-gnu

# Generated files:
# - src-tauri/target/release/bundle/msi/Adeeb Robot Controller_0.1.0_x64_en-US.msi
# - src-tauri/target/release/app.exe
```

## Testing

### Unit Tests (Rust)

```bash
cd src-tauri
cargo test
```

### Integration Tests

```bash
# Test the built application
pnpm tauri build --debug
./src-tauri/target/debug/app
```

### Frontend Tests

Frontend testing is handled in the parent directory:

```bash
cd ..
pnpm test          # Run frontend tests
pnpm check         # Type checking
```

## Configuration

### Key Configuration Files

- **`tauri.conf.json`**: Main Tauri configuration
  - App metadata (name, version, description)
  - Window settings (size, title, etc.)
  - Security settings (allowlist, CSP)
  - Bundle configuration (targets, icons)

- **`Cargo.toml`**: Rust dependencies and build configuration
- **`src/main.rs`**: Rust application entry point

### Security Configuration

The application has restricted API access configured in `tauri.conf.json`:

```json
{
  "allowlist": {
    "all": false,
    "http": {
      "all": true,
      "scope": [
        "http://127.0.0.1:5000/*",  // Robot controller API
        "https://*/*"               // External HTTPS requests
      ]
    }
  }
}
```

## Troubleshooting

### Common Issues

1. **Build fails with missing dependencies**
   - Ensure all platform-specific dependencies are installed
   - Update Rust: `rustup update`

2. **WebKit errors on Linux**
   - Install `libwebkit2gtk-4.0-dev`
   - Update system packages

3. **Permission errors on macOS**
   - Run `xcode-select --install`
   - Check Xcode license: `sudo xcodebuild -license accept`

4. **Windows build issues**
   - Install Visual Studio Build Tools
   - Ensure WebView2 is installed

### Debug Mode

For debugging builds:

```bash
pnpm tauri build --debug
```

This creates a debug build with:
- Larger executable size
- Debugging symbols included
- Console output enabled
- Faster compilation

## Project Structure

```
src-tauri/
├── src/
│   └── main.rs           # Rust application entry point
├── target/               # Build output directory
├── icons/                # Application icons
├── build.rs              # Build script
├── Cargo.toml           # Rust dependencies
├── Cargo.lock           # Dependency lock file
└── tauri.conf.json      # Tauri configuration
```

## Version Information

- **Tauri**: 1.8.1
- **Rust**: 1.60+ required
- **Target Application**: Adeeb Robot Controller v0.1.0 