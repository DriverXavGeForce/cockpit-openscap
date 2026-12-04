# Cockpit OpenSCAP

Cockpit OpenSCAP is a module for the [Cockpit](https://cockpit-project.org/) web-based server administration interface. It integrates the [OpenSCAP](https://www.open-scap.org/) scanner into Cockpit, allowing system administrators to easily perform security compliance scans, assess system vulnerabilities, and evaluate compliance with security policies directly from the web UI.

## Features

- **Security Compliance Scans:** Run XCCDF-based compliance scans against industry-standard profiles (e.g., CIS, STIG, PCI-DSS).
- **Vulnerability Assessment:** Evaluate your system against known security vulnerabilities.
- **Detailed Reporting:** View scan results and detailed compliance reports directly within the Cockpit interface.
- **Remediation Scripts:** Generate remediation scripts to automatically fix failing rules and bring the system into compliance.

## Prerequisites

To use the OpenSCAP module, the target system must have the OpenSCAP scanner and security policies installed:

* **Fedora / RHEL / CentOS:**
  ```bash
  sudo dnf install openscap-scanner scap-security-guide
  ```
* **openSUSE / SUSE Linux Enterprise Server (SLES):**
  ```bash
  sudo zypper install openscap-content scap-security-guide
  ```
* **Debian / Ubuntu:**
  ```bash
  sudo apt install libopenscap8 ssg-base ssg-debian ssg-ubuntu
  ```

## Development dependencies

To build this module from source, you need Node.js, npm, make, and gettext tools.

* **openSUSE / SUSE Linux Enterprise Server (SLES):**
  ```bash
  sudo zypper install gettext-tools gettext-runtime nodejs npm make
  ```
* **Fedora / RHEL / CentOS:**
  ```bash
  sudo dnf install gettext nodejs npm make
  ```
* **Debian / Ubuntu:**
  ```bash
  sudo apt install gettext nodejs npm make
  ```

## Getting and building the source

These commands check out the source and build it into the `dist/` directory:

```bash
git clone https://github.com/DriverXavGeForce/cockpit-openscap.git
cd cockpit-openscap
make
```

## Installing

`make install` compiles and installs the package in `/usr/local/share/cockpit/`. 

The convenience targets `srpm` and `rpm` build the source and binary RPMs, respectively. Both of these make use of the `dist` target, which is used to generate the distribution tarball. 

In `production` mode, source files are automatically minified and compressed. Set `NODE_ENV=production` if you want to duplicate this behavior.

## Development Workflow

For development, you usually want to run your module straight out of the git tree. To do that, run `make devel-install`, which links your checkout to the location where `cockpit-bridge` looks for packages. 

If you prefer to do this manually:

```bash
mkdir -p ~/.local/share/cockpit
ln -s $(pwd)/dist ~/.local/share/cockpit/openscap
```

After changing the code and running `make` again, reload the Cockpit page in your browser.

### Watch Mode

You can use [watch mode](https://esbuild.github.io/api/#watch) to automatically update the bundle on every code change:

```bash
./build.js -w
# or
make watch
```

When developing against a virtual machine, watch mode can automatically upload the code changes by setting the `RSYNC` environment variable to the remote hostname:

```bash
RSYNC=c make watch
```

When developing against a remote host as a normal user, `RSYNC_DEVEL` can be set to upload code changes to `~/.local/share/cockpit/` instead of `/usr/local/share/cockpit/`:

```bash
RSYNC_DEVEL=example.com make watch
```

### Uninstalling

To remove the locally installed development version, run `make devel-uninstall`, or manually remove the symlink:

```bash
rm ~/.local/share/cockpit/openscap
```

## License

This project is licensed under the LGPL-2.1 License. See the [LICENSE](LICENSE) file for details.
