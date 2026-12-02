/*
 * Copyright (C) 2025 SUSE LLC
 *
 * This program is free software; you can redistribute it and/or modify it
 * under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation; either version 2.1 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful, but
 * WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU
 * Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with Cockpit; If not, see <http://www.gnu.org/licenses/>.
 *
 * To contact SUSE LLC about this file by physical or electronic mail, you may
 * find current contact information at www.suse.com.
 */

export function listProfiles(result: string) {
    return result.split('\n')
            .filter(line => !line.includes('WARNING') && line.trim() !== '')
            .map(line => line.trim().split(':'));
}

export function determineFileName(osReleaseStr: string): string {
    let id = "";
    let versionId = "";
    osReleaseStr.split('\n').forEach(line => {
        if (line.startsWith("ID=")) {
            id = line.split("=")[1].replace(/"/g, '');
        }
        if (line.startsWith("VERSION_ID=")) {
            versionId = line.split("=")[1].replace(/"/g, '');
        }
    });

    let fileName = "";
    const majorVersion = versionId.split('.')[0];
    if (id === "sles") {
        fileName = "ssg-sle" + majorVersion + "-ds.xml";
    } else if (id.includes("opensuse") || id === "suse-microos") {
        fileName = "ssg-opensuse-ds.xml";
    } else if (id.includes("sl-micro") || id.includes("slmicro")) {
        fileName = "ssg-slmicro" + majorVersion + "-ds.xml";
    } else if (["rhel", "centos", "rocky", "almalinux", "ol"].includes(id)) {
        fileName = "ssg-" + id + majorVersion + "-ds.xml";
    } else if (id === "fedora") {
        fileName = "ssg-fedora-ds.xml";
    } else if (id === "ubuntu") {
        fileName = "ssg-ubuntu" + versionId.replace(/\./g, '') + "-ds.xml";
    } else if (id === "debian") {
        fileName = "ssg-debian" + majorVersion + "-ds.xml";
    } else {
        fileName = "ssg-sle15-ds.xml";
    }

    return fileName;
}
