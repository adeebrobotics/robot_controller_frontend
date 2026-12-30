# Ubuntu 26.04 Desktop Launcher

The controller binary is launched with a configuration file and requires elevated permissions. Install the Linux controller binary and its `config_files` directory together, then install the desktop entry from a terminal:

```bash
sudo apt update
sudo apt install policykit-1 zenity xdg-utils
chmod +x /path/to/adeeb_robotics_controller
bash svui/scripts/linux/install-desktop-entry.sh /path/to/adeeb_robotics_controller
```

An alternate configuration directory can be passed as the second argument. The installer adds an application-menu entry and a double-clickable desktop shortcut, marking it trusted with GNOME when `gio` is available. The launcher opens a file picker, requests authorization through Polkit, starts the controller from its own directory, and opens `http://127.0.0.1:55000` when the service is ready.

The installer copies `svui/static/adeeb_robotics_logo.png` into the user's icon directory; PNG is supported directly by Ubuntu desktop entries, so no icon conversion is needed. If the desktop environment does not show desktop icons, the same launcher is available from the Applications menu.